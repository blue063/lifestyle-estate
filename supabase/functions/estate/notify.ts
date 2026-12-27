import { base64url, importJWK, SignJWT } from "npm:jose@6.3.1";
import type postgres from "npm:postgres@3.4.12";
import { Failure } from "./schema.ts";
type DB = postgres.Sql;
const keyName = "estate_chat_vapid";
function endpointUrl(value: string) {
  const u = new URL(value);
  const allowed = [
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "push.apple.com",
    "push.services.mozilla.com",
  ];
  if (
    u.protocol !== "https:" || u.username || u.password || u.port || u.hash ||
    u.pathname.length < 2 ||
    !(allowed.includes(u.hostname) || u.hostname.endsWith(".push.apple.com") ||
      u.hostname.endsWith(".notify.windows.com"))
  ) throw new Failure(400, "push_endpoint");
  return u;
}
// Generated only on opt-in. The private key stays in Vault.
function keys(sql: DB) {
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${keyName}))`;
    const [stored] =
      await tx`select decrypted_secret as value from vault.decrypted_secrets where name=${keyName}`;
    if (stored) {
      return JSON.parse(stored.value) as {
        privateKey: JsonWebKey;
        publicKey: string;
      };
    }
    const pair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"],
    );
    const value = {
      privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
      publicKey: base64url.encode(
        new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
      ),
    };
    await tx`select vault.create_secret(${JSON.stringify(value)},${keyName})`;
    return value;
  });
}
export async function pushKey(sql: DB) {
  return { key: (await keys(sql)).publicKey };
}
export async function pushDevice(
  sql: DB,
  actor: { user: string; session: string },
  endpoint: string,
  enabled: boolean,
) {
  const href = endpointUrl(endpoint).href;
  if (enabled) {
    await sql`insert into estate.chat_devices(endpoint,owner_id,session_id) values(${href},${actor.user},${actor.session})
  on conflict(endpoint) do update set owner_id=excluded.owner_id,session_id=excluded.session_id,updated_at=now()`;
  } else {
    await sql`delete from estate.chat_devices where endpoint=${href} and owner_id=${actor.user}`;
  }
  return { ok: true };
}
// Send a payload-free Web Push wakeup. No text, contact, secret or thread identifier leaves the server.
export async function notifyDevices(sql: DB) {
  const devices = await sql`select d.endpoint from estate.chat_devices d
 join estate.chat_operators a on a.user_id=d.owner_id join auth.sessions s on s.user_id=d.owner_id and s.id=d.session_id
 join auth.users u on u.id=d.owner_id and lower(u.email)=a.email and u.email_confirmed_at is not null
 where (s.not_after is null or s.not_after>now()) order by d.updated_at desc limit 50`;
  if (!devices.length) return;
  const { publicKey, privateKey } = await keys(sql);
  const key = await importJWK(privateKey, "ES256");
  await Promise.allSettled(devices.map(async (row) => {
    const url = endpointUrl(row.endpoint);
    const token = await new SignJWT({}).setProtectedHeader({
      alg: "ES256",
      typ: "JWT",
    }).setAudience(url.origin)
      .setSubject("https://lifestyle-estate.vercel.app/").setExpirationTime(
        "10m",
      ).sign(key);
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      body: new Uint8Array(),
      signal: AbortSignal.timeout(5500),
      headers: {
        "Authorization": "vapid t=" + token + ", k=" + publicKey,
        "TTL": "300",
        "Urgency": "high",
        "Topic": "estate-chat",
      },
    });
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) {
      await sql`delete from estate.chat_devices where endpoint=${url.href}`;
    } else if (!res.ok) console.warn("chat notification failed", res.status);
  }));
}
