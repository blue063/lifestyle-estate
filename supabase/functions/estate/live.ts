import type postgres from "npm:postgres@3.4.12";
import { type Action, type ChatQuery, Failure, type Site } from "./schema.ts";
import { websiteCopy } from "../_shared/website.js";
type DB = postgres.Sql;
type Tx = postgres.TransactionSql;
type Session = { user: string; session: string };
type Desk = Extract<
  Action,
  { action: "rooms" | "room" | "mode" | "reply" | "readRoom" }
>;
type ChatRow = {
  id: string;
  number: number;
  lang: ChatQuery["lang"];
  villa: ChatQuery["villa"];
  mode: "ai" | "staff" | "closed" | "waiting";
  revision: number;
  assigned: string | null;
  signal: string;
  last_guest: string;
};
async function tokenHash(token: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(
    new Uint8Array(bytes),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
// A visitor never supplies an actor, a role, booking links or stored assistant messages.
export async function startTurn(
  sql: DB,
  b: ChatQuery,
  site: Site,
  enabled: boolean,
) {
  if (!b.visitor || !b.messageId) throw new Failure(400, "refresh");
  const hash = await tokenHash(b.visitor);
  const text = b.messages.at(-1)!.text;
  const request = b.messageId;
  return sql.begin(async (tx) => {
    if (enabled) {
      await tx`insert into estate.conversations(visitor_hash,lang,villa)
   values(${hash},${b.lang},${b.villa}) on conflict(visitor_hash) do nothing`;
    }
    const [room] = await tx<
      ChatRow[]
    >`select * from estate.conversations where visitor_hash=${hash} for update`;
    if (!room) throw new Failure(503, "offline");
    const [dupe] =
      await tx`select 1 from estate.chat_entries where room=${room.id} and role='user' and request_id=${request}`;
    if (dupe) {
      return { id: room.id, notify: false, ai: false, revision: room.revision };
    }
    if (room.mode === "closed") throw new Failure(409, "closed");
    const handoff = b.handoff ||
      /^(?:ขอ)?คุยกับ(?:พนักงาน|เจ้าหน้าที่|คนจริง)(?:หน่อย|ได้ไหม|ค่ะ|ครับ|คะ|\s|\?)*$|^(?:(?:talk|speak) to (?:a )?)?(?:human|live agent|staff)(?: please)?[.!?]*$|^转人工$|^оператор$/iu
        .test(text);
    const mode = room.mode === "ai" && (!enabled || handoff)
      ? "waiting"
      : room.mode;
    const ai = mode === "ai";
    const [msg] =
      await tx`insert into estate.chat_entries(room,role,body,topic,ai_context,request_id)
   values(${room.id},'user',${text},${b.topic},${ai},${request}) returning id`;
    if (mode !== room.mode) {
      await tx`insert into estate.chat_entries(room,role,body)
   values(${room.id},'system',${websiteCopy(site, b.lang).liveWaiting})`;
    }
    const [state] =
      await tx`update estate.conversations set mode=${mode},last_guest=${msg.id},revision=revision+1,
   lang=${b.lang},villa=coalesce(nullif(${b.villa},''),villa),updated_at=clock_timestamp()
   where id=${room.id} returning revision`;
    return {
      id: room.id,
      notify: true,
      ai,
      revision: state.revision as number,
    };
  });
}
// Limit Gemini to guest questions from the current AI stretch. Staff messages never enter its context.
export async function contextFor(
  sql: DB,
  id: string,
  b: ChatQuery,
): Promise<ChatQuery> {
  const rows =
    await sql`select body from estate.chat_entries where room=${id} and role='user' and ai_context
 and id>coalesce((select max(id) from estate.chat_entries where room=${id} and role='system'),0)
 order by id desc limit 4`;
  return {
    ...b,
    messages: rows.reverse().map((row) => ({
      role: "user" as const,
      text: row.body as string,
    })),
  };
}
export function finishTurn(
  sql: DB,
  id: string,
  version: number,
  reply: { text: string } | null,
  fallback: string,
) {
  return sql.begin(async (tx) => {
    const [room] =
      await tx`select revision,mode from estate.conversations where id=${id} for update`;
    // An agent may have claimed, replied, released or closed while Gemini was running.
    if (!room || room.mode !== "ai" || room.revision !== version) return false;
    const { text, ...details } = reply || { text: fallback };
    await tx`insert into estate.chat_entries(room,role,body,details)
   values(${id},${reply ? "model" : "system"},${text},${tx.json(details)})`;
    await tx`update estate.conversations set mode=${
      reply ? "ai" : "waiting"
    },revision=revision+1,
   updated_at=clock_timestamp() where id=${id}`;
    return true;
  });
}
async function transcript(tx: Tx, room: ChatRow, before?: number) {
  const rows =
    await tx`select id::int,role,body as text,topic,details,created_at from estate.chat_entries
 where room=${room.id} and id<${
      before || Number.MAX_SAFE_INTEGER
    } order by id desc limit 41`;
  return {
    mode: room.mode,
    revision: room.revision,
    number: room.number,
    lang: room.lang,
    villa: room.villa,
    through: Number(room.last_guest),
    more: rows.length > 40,
    messages: rows.slice(0, 40).reverse().map(({ details, ...msg }) => ({
      ...details,
      ...msg,
    })),
  };
}
export async function visitorRoom(sql: DB, visitor: string, before?: number) {
  const hash = await tokenHash(visitor);
  return sql.begin(async (tx) => {
    const [row] = await tx<
      ChatRow[]
    >`select id,number,lang,villa,mode,revision,signal,last_guest from estate.conversations
   where visitor_hash=${hash} for share`;
    if (!row) return { mode: "ai", revision: 0, more: false, messages: [] };
    return { ...await transcript(tx, row, before), signal: row.signal };
  });
}
export async function deskAction(
  sql: DB,
  b: Desk,
  actor: Session,
  site?: Site,
) {
  if (b.action === "rooms") {
    const [counts] = await sql`select count(*)::int as unread
    from estate.conversations c join estate.chat_entries m on m.room=c.id
    where m.role='user' and m.id>c.read_through`;
    const [latest] =
      await sql`select id::int,room from estate.chat_entries where role='user' order by id desc limit 1`;
    const rows =
      await sql`select c.id,c.number,c.lang,c.villa,c.mode,c.revision,c.updated_at,c.assigned=${actor.user}::uuid as mine,
   (select count(*)::int from estate.chat_entries where room=c.id and role='user' and id>c.read_through) as unread,
   (select left(body,140) from estate.chat_entries where room=c.id and role='user' order by id desc limit 1) as preview
   from estate.conversations c
   where (${b.filter}='all' or (${b.filter}='unread' and c.last_guest>c.read_through) or c.mode=${b.filter})
   and (${b.search}='' or position(${
        b.search.replace(/^#/, "")
      } in c.number::text)>0 or exists(select 1 from estate.chat_entries
    where room=c.id and position(lower(${b.search}) in lower(body))>0))
   order by c.updated_at desc,c.number desc limit 21 offset ${20 * b.page}`;
    return {
      rows: rows.slice(0, 20),
      more: rows.length > 20,
      unread: counts.unread,
      newest: latest?.id || 0,
      latest: latest?.room || null,
    };
  }
  if (b.action === "readRoom") {
    await sql`update estate.conversations set read_through=least(last_guest,${b.through})
    where id=${b.id} and read_through<least(last_guest,${b.through})`;
    return { ok: true };
  }
  return sql.begin(async (tx) => {
    const [room] = await tx<
      ChatRow[]
    >`select * from estate.conversations where id=${b.id} ${
      b.action === "room" ? tx`for share` : tx`for update`
    }`;
    if (!room) throw new Failure(404, "missing");
    if (b.action === "room") {
      return {
        ...await transcript(tx, room, b.before),
        mine: room.assigned === actor.user,
      };
    }
    if (b.action === "reply") {
      if (room.mode !== "staff" || room.assigned !== actor.user) {
        throw new Failure(409, "not_owner");
      }
      const [sent] =
        await tx`insert into estate.chat_entries(room,role,body,actor,request_id)
     values(${room.id},'staff',${b.text},${actor.user},${b.messageId}) on conflict do nothing returning id`;
      if (sent) {
        await tx`update estate.conversations set revision=revision+1,updated_at=clock_timestamp() where id=${room.id}`;
      }
    } else {
      if (room.revision !== b.revision) throw new Failure(409, "changed");
      if (
        room.mode === b.mode &&
        (b.mode !== "staff" || room.assigned === actor.user)
      ) return { ok: true };
      const copy = websiteCopy(site!, room.lang);
      const text = b.mode === "staff"
        ? copy.liveTaken
        : b.mode === "ai"
        ? copy.liveAuto
        : copy.liveClosed;
      await tx`insert into estate.chat_entries(room,role,body,actor) values(${room.id},'system',${text},${actor.user})`;
      await tx`update estate.conversations set mode=${b.mode},assigned=${
        b.mode === "staff" ? actor.user : null
      },
     revision=revision+1,updated_at=clock_timestamp() where id=${room.id}`;
    }
    return { ok: true };
  });
}
