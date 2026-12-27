import postgres from "npm:postgres@3.4.12";
import {
  contextFor,
  deskAction,
  finishTurn,
  startTurn,
  visitorRoom,
} from "./live.ts";
import { notifyDevices, pushDevice, pushKey } from "./notify.ts";
import { websiteCopy } from "../_shared/website.js";
declare const EdgeRuntime: { waitUntil(job: Promise<unknown>): void };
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
  const [member] = await sql`select a.is_admin from estate.chat_operators a
    join auth.sessions s on s.user_id=a.user_id
    where a.user_id=${user.id}::uuid and a.email=lower(${user.email}) and s.id=${session}::uuid order by a.is_admin desc limit 1`;
  if (!member) throw new Failure(403, "forbidden");
  return {
    user: user.id as string,
    session: session as string,
    isAdmin: member.is_admin as boolean,
  };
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
  if (b.action === "visitorRoom") {
    await guestLimit(req, b.action);
    return json(await visitorRoom(sql, b.visitor, b.before));
  }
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
    const day = today();
    const turn = await startTurn(sql, b, site, assistant.enabled && configured);
    if (turn.notify) {
      const work = notifyDevices(sql).catch(() =>
        console.warn("chat notification unavailable")
      );
      if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work);
      else await work;
    }
    if (turn.ai) {
      let reply = null;
      try {
        await limit("chat-global", assistant.dailyLimit, true);
        const context = await contextFor(sql, turn.id, b);
        const plan = await route(context, site, assistant, day, secret);
        reply = await answer(context, site, assistant, plan, day, occupied);
      } catch {
        // Preserve the question and bring it to staff if the provider or quota is unavailable.
      }
      const saved = await finishTurn(
        sql,
        turn.id,
        turn.revision,
        reply,
        websiteCopy(site, b.lang).liveWaiting,
      );
      if (saved && site.analytics) {
        await metric(reply ? "reply" : "chat_error", b.villa, b.lang).catch(
          () => {},
        );
      }
    }
    return json(await visitorRoom(sql, b.visitor!));
  }

  const identity = await admin(req);
  const actor = identity.user;
  if (
    b.action === "rooms" || b.action === "room" || b.action === "readRoom" ||
    b.action === "mode" || b.action === "reply"
  ) {
    const config = b.action === "mode" ? await settings() : null;
    if (
      b.action === "mode" && b.mode === "ai" &&
      (!config?.assistant.enabled || !config.configured)
    ) throw new Failure(409, "offline");
    return json(await deskAction(sql, b, identity, config?.site));
  }
  if (b.action === "pushKey") return json(await pushKey(sql));
  if (b.action === "pushDevice") {
    await limit("device:" + actor, 12);
    return json(await pushDevice(sql, identity, b.endpoint, b.enabled));
  }
  if (!identity.isAdmin) {
    if (b.action !== "dashboard") throw new Failure(403, "forbidden");
    const { site } = await settings();
    return json({
      staffOnly: true,
      site: {
        brand: site.brand,
        villas: {
          rung: { name: site.villas.rung.name },
          rapee: { name: site.villas.rapee.name },
        },
      },
    });
  }
  if (
    b.action === "chatStaff" || b.action === "addStaff" ||
    b.action === "removeStaff"
  ) {
    if (b.action === "addStaff") {
      await limit("staff-add:" + actor, 6);
      const [adminAccount] =
        await sql`select 1 from estate.admins where email=${b.email}`;
      if (adminAccount) throw new Failure(409, "already_admin");
      const [known] =
        await sql`select id from auth.users where lower(email)=${b.email} and deleted_at is null`;
      let id = known?.id;
      if (!id) {
        // Provision an unconfirmed account. Only the mailbox owner can complete the usual email login.
        const key =
          JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ||
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        if (!key) throw new Failure(503, "provision");
        const response = await fetch(origin + "/auth/v1/admin/users", {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(9000),
          headers: {
            apikey: key,
            ...(key.startsWith("sb_secret_")
              ? {}
              : { Authorization: "Bearer " + key }),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: b.email, email_confirm: false }),
        });
        if (!response.ok) {
          await response.body?.cancel();
          throw new Failure(503, "provision");
        }
        id = (await response.json()).id;
        if (!id) throw new Failure(503, "provision");
      }
      await sql.begin(async (tx) => {
        await tx`insert into estate.chat_staff(email,user_id) values(${b.email},${id}) on conflict do nothing`;
        await audit(tx, actor, "add_staff", id);
      });
    }
    if (b.action === "removeStaff") {
      await sql.begin(async (tx) => {
        const [removed] =
          await tx`delete from estate.chat_staff where user_id=${b.id} returning user_id`;
        if (!removed) throw new Failure(404, "missing");
        await tx`delete from estate.chat_devices where owner_id=${b.id}`;
        await tx`update estate.conversations set assigned=null,mode='waiting',revision=revision+1,updated_at=clock_timestamp() where assigned=${b.id} and mode='staff'`;
        await tx`select realtime.send('{}'::jsonb,'refresh','estate-desk',true)`;
        await audit(tx, actor, "remove_staff", b.id);
      });
    }
    const rows =
      await sql`select s.user_id as id,s.email,u.email_confirmed_at is not null as verified from estate.chat_staff s join auth.users u on u.id=s.user_id order by s.created_at`;
    return json({ rows });
  }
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
