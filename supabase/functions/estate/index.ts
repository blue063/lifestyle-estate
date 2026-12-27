import postgres from "npm:postgres@3.4.12";
import {
  actions,
  assistantSchema,
  Failure,
  generate,
  quote,
  siteSchema,
} from "./schema.ts";
import { route, type Villa } from "./route.ts";
import { answer } from "./concierge.ts";

// One transaction-pool connection per worker. The estate schema is not exposed to PostgREST.
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 1,
  idle_timeout: 15,
  connect_timeout: 8,
  onnotice: () => {},
});
const origin = Deno.env.get("SUPABASE_URL")!;
const publicKey =
  JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default ||
  Deno.env.get("SUPABASE_ANON_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "content-type,authorization,apikey,x-region,x-client-info",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: cors });
const tokenName = "estate_gemini";
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok" }).format(
    new Date(),
  );
type Tx = postgres.TransactionSql;
async function settings(db: typeof sql | Tx = sql, lock = false) {
  const [r] = await db`select site, assistant, revision,
    exists(select 1 from vault.secrets where name=${tokenName}) configured
    from estate.settings where id ${lock ? db`for update` : db``}`;
  return {
    site: siteSchema.parse(r.site),
    assistant: assistantSchema.parse(r.assistant),
    revision: r.revision,
    configured: r.configured,
  };
}
async function secret() {
  const [r] =
    await sql`select decrypted_secret as key from vault.decrypted_secrets where name=${tokenName}`;
  if (!r?.key) throw new Failure(503, "missing_key");
  return String(r.key);
}
async function publicSite() {
  const { site, assistant, configured } = await settings();
  const nights =
    await sql`select villa, to_char(arrival, 'YYYY-MM-DD') as start,
    to_char(departure, 'YYYY-MM-DD') as end from estate.requests
    where status='confirmed' and departure>${today()}::date`;
  for (const { villa, start, end } of nights) {
    site.villas[villa as "rung" | "rapee"].closed.push({ start, end });
  }
  return { ...site, chatReady: assistant.enabled && configured };
}
async function admin(req: Request) {
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ") || authorization.length > 6000) {
    throw new Failure(401, "auth");
  }
  // Auth verifies signature, expiry and user. Check the current session and live membership as well.
  const res = await fetch(origin + "/auth/v1/user", {
    headers: { authorization, apikey: publicKey },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Failure(401, "auth");
  const user = await res.json();
  if (!user.email_confirmed_at || user.is_anonymous) {
    throw new Failure(403, "forbidden");
  }
  const payload = authorization.split(".")[1].replace(/-/g, "+").replace(
    /_/g,
    "/",
  );
  const session = JSON.parse(atob(payload)).session_id;
  if (!session) throw new Failure(401, "auth");
  const [member] = await sql`select 1 from estate.admins a
    join auth.sessions s on s.user_id=a.user_id
    where a.user_id=${user.id}::uuid and a.email=lower(${user.email}) and s.id=${session}::uuid`;
  if (!member) throw new Failure(403, "forbidden");
  return user.id as string;
}
async function limit(bucket: string, max: number, daily = false) {
  const [row] = await sql`insert into estate.quotas(bucket,window_start)
    values(${bucket}, date_trunc(${
    daily ? "day" : "minute"
  },now(),'Asia/Bangkok'))
    on conflict(bucket,window_start) do update set hits=estate.quotas.hits+1
    where estate.quotas.hits<${max} returning hits`;
  if (!row) throw new Failure(429, "limit");
  if (row.hits === 1 && Math.random() < 0.05) {
    await sql`delete from estate.quotas where window_start<now()-interval '2 days'`;
  }
}
async function guestLimit(req: Request, action: string) {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${today()}:${ip}:${action}`),
  );
  await limit(
    btoa(String.fromCharCode(...new Uint8Array(digest))),
    action === "request" || action === "inquiry"
      ? 4
      : action === "chat"
      ? 8
      : 80,
  );
}
async function metric(
  event: string,
  villa: string,
  lang: string,
  db: typeof sql | Tx = sql,
) {
  await db`insert into estate.metrics(event,villa,lang) values(${event},${villa},${lang})
    on conflict(day,event,villa,lang) do update set hits=estate.metrics.hits+1`;
}
async function audit(
  db: Tx,
  user: string,
  action: string,
  ref: string | null = null,
) {
  await db`insert into estate.audit(actor,action,ref) values(${user},${action},${ref})`;
}
async function occupied(start: string, end: string) {
  const rows = await sql<
    { villa: Villa; date: string }[]
  >`select villa,to_char(stay_date,'YYYY-MM-DD') as date from estate.nights
 where stay_date>=${start}::date and stay_date<${end}::date`;
  return rows;
}

async function handle(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method === "GET") return json(await publicSite());
  if (req.method !== "POST") throw new Failure(405, "method");
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    throw new Failure(415, "format");
  }
  if (Number(req.headers.get("content-length")) > 520000) {
    throw new Failure(413, "size");
  }
  const reader = req.body?.getReader();
  if (!reader) throw new Failure(400, "input");
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 520000) {
      await reader.cancel();
      throw new Failure(413, "size");
    }
    chunks.push(value as Uint8Array<ArrayBuffer>);
  }
  const input = await new Response(new Blob(chunks)).json().catch(() => null);
  const parsed = actions.safeParse(input);
  if (!parsed.success) throw new Failure(400, "input");
  const b = parsed.data;
  if (
    b.action === "event" || b.action === "chat" || b.action === "request" ||
    b.action === "inquiry"
  ) {
    await guestLimit(req, b.action);
    if (b.action === "inquiry") {
      const { site } = await settings();
      if (!site.inquiries) throw new Failure(409, "offline");
      await limit("inquiries-global", 250, true);
      await sql`insert into estate.inquiries(email,message,villa) values(${b.email},${b.message},${b.villa})`;
      return json({ ok: true }, 201);
    }
    if (b.action === "request") {
      const ref = await sql.begin(async (tx) => {
        const { site } = await settings(tx, true);
        if (!site.requests) throw new Failure(409, "unavailable");
        const total = quote(site, b.villa, b.start, b.end, b.guests, today());
        const [conflict] =
          await tx`select 1 from estate.nights where villa=${b.villa}
          and stay_date>=${b.start}::date and stay_date<${b.end}::date limit 1`;
        if (conflict || b.total !== total) {
          throw new Failure(409, "unavailable");
        }
        const [r] =
          await tx`insert into estate.requests(guest,email,villa,arrival,departure,guests,total_thb)
          values(${b.name},${b.email},${b.villa},${b.start},${b.end},${b.guests},${total}) returning reference`;
        if (site.analytics) await metric("request", b.villa, b.lang, tx);
        return r.reference;
      });
      return json({ reference: ref }, 201);
    }
    const { site, assistant, configured } = await settings();
    if (b.action === "event") {
      if (site.analytics) await metric(b.event, b.villa, b.lang);
      return json({ ok: true });
    }
    if (!assistant.enabled || !configured) throw new Failure(503, "offline");
    await limit("chat-global", assistant.dailyLimit, true);
    try {
      const day = today();
      const plan = await route(b, site, assistant, day, secret);
      const reply = await answer(b, site, assistant, plan, day, occupied);
      if (site.analytics) await metric("reply", b.villa, b.lang);
      return json(reply);
    } catch (e) {
      if (site.analytics) await metric("chat_error", b.villa, b.lang);
      throw e;
    }
  }

  const actor = await admin(req);
  if (b.action === "inbox") {
    const rows =
      await sql`select id,created_at,email,message,villa,done from estate.inquiries order by created_at desc,id limit 21 offset ${
        20 * b.page
      }`;
    return json({ rows: rows.slice(0, 20), more: rows.length > 20 });
  }
  if (b.action === "handled") {
    const [row] =
      await sql`update estate.inquiries set done=${b.done} where id=${b.id}::uuid returning id`;
    if (!row) throw new Failure(404, "missing");
    return json({ ok: true });
  }
  if (b.action === "dashboard") {
    const config = await settings();
    const metrics =
      await sql`select day::text,event,villa,lang,hits from estate.metrics
      where day>=${today()}::date-(${b.days}::integer-1) order by day`;
    const requests =
      await sql`select id,reference,guest,email,guests,arrival::text,departure::text,villa,
      total_thb,status,created_at from estate.requests order by created_at desc, id limit 20 offset ${
        20 * b.page
      }`;
    const [totals] =
      await sql`select (select count(*)::int from estate.inquiries where not done) as unread,
      count(*)::int as total,count(*) filter(where status='new')::int as pending,
      coalesce(sum(total_thb) filter(where status='confirmed' and created_at>=(${today()}::date-(${b.days}::integer-1))::timestamp at time zone 'Asia/Bangkok'),0)::text as confirmed from estate.requests`;
    const changes =
      await sql`select action,created_at,ref from estate.audit order by created_at desc limit 12`;
    return json({
      ...config,
      metrics,
      requests,
      totals,
      changes,
      today: today(),
    });
  }
  if (b.action === "save") {
    const revision = await sql.begin(async (tx) => {
      const old = await settings(tx, true);
      if (old.revision !== b.revision) throw new Failure(409, "changed");
      if (b.assistant.enabled && (b.removeKey || (!old.configured && !b.key))) {
        throw new Failure(400, "missing_key");
      }
      if (b.removeKey) {
        await tx`delete from vault.secrets where name=${tokenName}`;
      } else if (b.key) {
        if (old.configured) {
          await tx`select vault.update_secret(id,${b.key}) from vault.secrets where name=${tokenName}`;
        } else await tx`select vault.create_secret(${b.key},${tokenName})`;
      }
      const [r] = await tx`update estate.settings set site=${
        tx.json(b.site)
      },assistant=${tx.json(b.assistant)},
        revision=revision+1,updated_at=now() where id returning revision`;
      await audit(
        tx,
        actor,
        b.removeKey ? "remove_key" : b.key ? "rotate_key" : "save",
      );
      return r.revision;
    });
    return json({ revision });
  }
  if (b.action === "test") {
    await limit("test:" + actor, 5);
    await generate(b.key || await secret(), b.assistant, "Reply with OK.", [{
      role: "user",
      text: "Test connection",
    }]);
    return json({ ok: true });
  }
  if (b.action === "status") {
    await sql.begin(async (tx) => {
      const { site } = await settings(tx, true);
      const [r] =
        await tx`select id,villa,arrival::text,departure::text,guests,reference,status
        from estate.requests where id=${b.id} for update`;
      if (!r) throw new Failure(404, "missing");
      if (r.status === b.status) return;
      if (b.status === "confirmed") {
        quote(site, r.villa, r.arrival, r.departure, r.guests, today());
        await tx`insert into estate.nights(villa,stay_date,request_id)
          select ${r.villa},${r.arrival}::date+i,${b.id} from generate_series(0,${r.departure}::date-${r.arrival}::date-1) i`;
      } else if (r.status === "confirmed") {
        await tx`delete from estate.nights where request_id=${b.id}`;
      }
      await tx`update estate.requests set status=${b.status},updated_at=now() where id=${b.id}`;
      await audit(tx, actor, b.status, r.reference);
    });
    return json({ ok: true });
  }
  throw new Failure(400, "input");
}
Deno.serve(async (req) => {
  try {
    return await handle(req);
  } catch (e) {
    if (e instanceof Failure) return json({ error: e.message }, e.status);
    if (e instanceof postgres.PostgresError && e.code === "23505") {
      return json({ error: "unavailable" }, 409);
    }
    // Never log inputs, generated text, SQL parameters, credentials or raw provider errors.
    console.error(
      "estate: request failed",
      e instanceof postgres.PostgresError ? e.code : "internal",
    );
    return json({ error: "service" }, 500);
  }
});
