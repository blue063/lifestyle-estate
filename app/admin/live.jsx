"use client";
import { useEffect, useState, useRef } from "react";
import { useSignal, mergeHistory } from "@/lib/live";
import {
  ArrowLeft,
  Bell,
  BellOff,
  ChevronRight,
  CheckCheck,
  Headphones,
  MessageCircle,
  Search,
  Send,
  CornerUpLeft,
  X,
} from "lucide-react";
import { langs } from "@/lib/content";

const filters = {
  all: "ทุกห้อง",
  unread: "ยังไม่อ่าน",
  waiting: "รอพนักงาน",
  staff: "พนักงานดูแล",
  ai: "AI ดูแล",
  closed: "จบแล้ว",
};
const time = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
const stamp = (iso) => time.format(new Date(iso));
const labels = {
  user: "ลูกค้า",
  staff: "พนักงาน",
  model: "Gemini",
  system: "ระบบ",
};
const empty = { rows: [], more: false, unread: 0 };
const first = { page: 0, search: "", filter: "all" };

export function useDesk(active, tab, client, call, fail, open) {
  const [result, setResult] = useState(empty),
    [selected, setSelected] = useState(""),
    [room, setRoom] = useState(null);
  const [filter, setFilter] = useState(first),
    [alert, setAlert] = useState(null);
  const sequence = useRef(0),
    latest = useRef(null),
    mark = useRef(""),
    current = useRef(null);
  const viewing = tab === "live";
  current.current = { active, viewing, selected, filter };
  async function refresh() {
    const seq = ++sequence.current;
    if (!active) return;
    try {
      const [list, detail] = await Promise.all([
        call({ action: "rooms", ...(viewing ? filter : first) }),
        viewing && selected ? call({ action: "room", id: selected }) : null,
      ]);
      if (seq !== sequence.current || !current.current.active) return;
      if (latest.current !== null && list.newest > latest.current) {
        if (
          !viewing ||
          selected !== list.latest ||
          document.hidden ||
          !document.hasFocus()
        )
          setAlert({ id: list.latest, key: list.newest });
      }
      latest.current = list.newest;
      setResult(list);
      if (
        detail &&
        current.current.selected === selected &&
        current.current.viewing
      ) {
        setRoom((prev) =>
          mergeHistory(prev?.id === selected ? prev : null, {
            id: selected,
            ...detail,
          }),
        );
        const tag = selected + "-" + detail.through;
        if (
          detail.through &&
          mark.current !== tag &&
          !document.hidden &&
          document.hasFocus()
        ) {
          mark.current = tag;
          setAlert((a) => (a?.id === selected ? null : a));
          await call({
            action: "readRoom",
            id: selected,
            through: detail.through,
          }).catch((e) => {
            mark.current = "";
            throw e;
          });
          if (seq === sequence.current && list.unread) refresh();
        }
      }
    } catch (e) {
      if (seq === sequence.current && current.current.active) fail(e);
    }
  }
  const online = useSignal(
    active ? client : null,
    active ? "estate-desk" : "",
    true,
    refresh,
  );
  useEffect(() => {
    if (active) refresh();
    else {
      latest.current = null;
      mark.current = "";
      setRoom(null);
      setResult(empty);
      setSelected("");
      setAlert(null);
      setFilter(first);
    }
    return () => {
      ++sequence.current;
    };
  }, [active, viewing, selected, filter]);
  useEffect(() => {
    if (!active) return;
    const original = document.title;
    if (result.unread)
      document.title = "(" + result.unread + ") แชทลูกค้า · " + original;
    return () => {
      document.title = original;
    };
  }, [active, result.unread]);
  useEffect(() => {
    if (!active) return;
    const jump = () => {
      open();
      setFilter(first);
      setSelected("");
      setAlert(null);
    };
    if (new URLSearchParams(location.search).get("chat") === "1") {
      jump();
      history.replaceState(null, "", location.pathname);
    }
    function message(e) {
      if (e.data === "show-estate-chat") jump();
    }
    navigator.serviceWorker?.addEventListener("message", message);
    return () =>
      navigator.serviceWorker?.removeEventListener("message", message);
  }, [active]);
  async function older() {
    if (!room?.more) return;
    try {
      const page = await call({
        action: "room",
        id: selected,
        before: room.messages[0].id,
      });
      if (current.current.selected === selected)
        setRoom((prev) =>
          prev?.id === selected ? mergeHistory(prev, page, true) : prev,
        );
    } catch (e) {
      fail(e);
    }
  }
  function select(id) {
    if (id !== selected) setRoom(null);
    setSelected(id);
    setAlert(null);
    if (!viewing) open();
  }
  return {
    result,
    alert,
    select,
    hide: () => setAlert(null),
    room: room?.id === selected ? room : null,
    selected,
    online,
    call,
    older,
    refresh,
    filter,
    setFilter,
  };
}

export function DeskAlert({ desk }) {
  if (!desk.alert) return null;
  return (
    <aside className="desk-alert" role="status">
      <button type="button" onClick={() => desk.select(desk.alert.id)}>
        <span>
          <Bell size={19} />
        </span>
        <span>
          <strong>ลูกค้าส่งข้อความใหม่</strong>
          <small>เปิดห้องแชทเพื่ออ่านและตอบกลับ</small>
        </span>
        <ChevronRight size={16} />
      </button>
      <button type="button" aria-label="ปิดการแจ้งเตือน" onClick={desk.hide}>
        <X size={16} />
      </button>
    </aside>
  );
}

function PushSwitch({ call }) {
  const [state, setState] = useState("loading"),
    [note, setNote] = useState("");
  const registration = useRef(null);
  useEffect(() => {
    let alive = true;
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setState("unsupported");
      return;
    }
    async function load() {
      const reg = await navigator.serviceWorker.getRegistration("/admin/");
      const subscription = await reg?.pushManager.getSubscription();
      if (!alive) return;
      if (subscription && Notification.permission === "granted") {
        registration.current = reg;
        await call({
          action: "pushDevice",
          endpoint: subscription.endpoint,
          enabled: true,
        });
        if (alive) setState("on");
      } else if (alive)
        setState(Notification.permission === "denied" ? "denied" : "off");
    }
    load().catch(() => {
      if (alive) setState("off");
    });
    return () => {
      alive = false;
    };
  }, []);
  async function toggle() {
    if (state === "loading") return;
    const wasOn = state === "on";
    setState("loading");
    setNote("");
    try {
      if (wasOn) {
        const subscription =
          await registration.current.pushManager.getSubscription();
        if (subscription) {
          await call({
            action: "pushDevice",
            endpoint: subscription.endpoint,
            enabled: false,
          });
          await subscription.unsubscribe();
        }
        setState("off");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const { key } = await call({ action: "pushKey" });
      await navigator.serviceWorker.register("/admin/alerts.js", {
        scope: "/admin/",
      });
      const reg = await navigator.serviceWorker.ready;
      registration.current = reg;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      await call({
        action: "pushDevice",
        endpoint: sub.endpoint,
        enabled: true,
      });
      setState("on");
    } catch {
      setState(wasOn ? "on" : "off");
      setNote("เปลี่ยนการแจ้งเตือนไม่สำเร็จ โปรดตรวจสิทธิ์และบริการ Push ของเบราว์เซอร์");
    }
  }
  if (state === "unsupported" || state === "denied")
    return (
      <small>
        {state === "denied"
          ? "เปิดสิทธิ์แจ้งเตือนในเบราว์เซอร์เพื่อรับนอกหน้าเว็บ"
          : "อุปกรณ์นี้รองรับการแจ้งเตือนในแดชบอร์ดเท่านั้น"}
      </small>
    );
  return (
    <div className="desk-push">
      <button
        type="button"
        className="secondary"
        disabled={state === "loading"}
        onClick={toggle}
      >
        {state === "on" ? <BellOff size={16} /> : <Bell size={16} />}
        {state === "loading"
          ? "กำลังตรวจสอบ…"
          : state === "on"
            ? "ปิดแจ้งเตือนอุปกรณ์นี้"
            : "เปิดแจ้งเตือนอุปกรณ์นี้"}
      </button>
      {note && <small role="alert">{note}</small>}
    </div>
  );
}
function Thread({ desk, site }) {
  const { room, selected, select, refresh, call } = desk;
  const [draft, setDraft] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const list = useRef(null),
    last = useRef(0),
    retry = useRef(null),
    previous = useRef(null);
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const tail = room?.messages.at(-1)?.id;
    if (tail !== last.current) {
      box.scrollTop = box.scrollHeight;
      last.current = tail;
    } else if (previous.current !== null)
      box.scrollTop = box.scrollHeight - previous.current;
    previous.current = null;
  }, [room]);
  if (!room)
    return (
      <div className="desk-placeholder">
        <small>กำลังเปิดแชท…</small>
      </div>
    );
  const mine = room.mode === "staff" && room.mine;
  async function act(mode) {
    if (pending) return;
    if (
      mode === "staff" &&
      room.mode === "staff" &&
      !window.confirm("พนักงานอีกคนกำลังดูแลอยู่ ต้องการรับช่วงต่อหรือไม่")
    )
      return;
    if (
      mode === "closed" &&
      !window.confirm("จบการสนทนาห้องนี้หรือไม่ ประวัติทั้งหมดจะยังอยู่")
    )
      return;
    const text = draft.trim();
    if (!mode && (!mine || !text)) return;
    setPending(true);
    setError("");
    try {
      if (mode)
        await call({
          action: "mode",
          id: selected,
          mode,
          revision: room.revision,
        });
      else {
        const id =
          retry.current?.text === text ? retry.current.id : crypto.randomUUID();
        retry.current = { id, text };
        await call({ action: "reply", id: selected, messageId: id, text });
        retry.current = null;
        setDraft("");
      }
    } catch (e) {
      setError(
        e.message === "changed" || e.message === "not_owner"
          ? "สถานะห้องเปลี่ยนแล้ว ตรวจข้อความล่าสุดและลองใหม่"
          : e.message === "offline"
            ? "เปิดใช้งาน Gemini ก่อนส่งคืนให้ AI"
            : "ดำเนินการไม่สำเร็จ โปรดลองใหม่",
      );
    } finally {
      await refresh();
      setPending(false);
    }
  }
  return (
    <section className="desk-thread">
      <div className="thread-header">
        <button
          className="thread-back"
          type="button"
          aria-label="กลับไปรายการแชท"
          onClick={() => select("")}
        >
          <ArrowLeft size={19} />
        </button>
        <div>
          <strong>ลูกค้า #{room.number}</strong>
          <small>
            {room.villa ? site.villas[room.villa].name : site.brand} ·{" "}
            {langs[room.lang]}
          </small>
        </div>
        <span className={"desk-tag " + room.mode}>
          {mine ? "คุณกำลังตอบ" : filters[room.mode]}
        </span>
      </div>
      <div className="thread-log" role="log" aria-live="polite" ref={list}>
        {room.more && (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              previous.current = list.current.scrollHeight;
              desk.older();
            }}
          >
            โหลดข้อความก่อนหน้า
          </button>
        )}
        {room.messages.map((m) => (
          <div key={m.id} className={"thread-line " + m.role}>
            <small>
              {labels[m.role]} · {stamp(m.created_at)}
            </small>
            <div>
              {m.topic && <small>{m.topic}</small>}
              {m.text}
              {m.links?.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {l.label} ↗
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="thread-foot">
        {error && <small role="alert">{error}</small>}
        {mine && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act();
            }}
          >
            <textarea
              required
              maxLength={1500}
              readOnly={pending}
              rows={2}
              aria-label="ตอบลูกค้า"
              placeholder="พิมพ์ตอบในนามทีมวิลล่า…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  e.currentTarget.form.requestSubmit();
                }
              }}
            />
            <button
              type="submit"
              className="primary"
              disabled={pending || !draft.trim()}
            >
              <Send size={16} />
              ส่ง
            </button>
          </form>
        )}
        {!mine && (
          <small>
            {room.mode === "ai"
              ? "AI กำลังดูแล รับช่วงเพื่อหยุด AI และตอบลูกค้าเอง"
              : room.mode === "waiting"
                ? "ลูกค้ารอคำตอบจากพนักงาน ขณะนี้ AI หยุดตอบ"
                : room.mode === "closed"
                  ? "จบการสนทนาแล้ว ประวัติยังเปิดอ่านได้"
                  : "พนักงานอีกคนกำลังตอบห้องนี้"}
          </small>
        )}
        <div className="thread-actions">
          {!mine && (
            <button
              type="button"
              className="primary"
              disabled={pending}
              onClick={() => act("staff")}
            >
              <Headphones size={16} />
              {room.mode === "closed" ? "เปิดห้องอีกครั้ง" : "รับช่วงตอบ"}
            </button>
          )}
          {(mine || room.mode === "waiting") && (
            <button
              type="button"
              className="secondary"
              disabled={pending}
              onClick={() => act("ai")}
            >
              <CornerUpLeft size={15} />
              คืนให้ AI
            </button>
          )}
          {(mine || room.mode === "ai" || room.mode === "waiting") && (
            <button
              type="button"
              disabled={pending}
              onClick={() => act("closed")}
            >
              <CheckCheck size={16} />
              จบแชท
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
function StaffAccess({ call }) {
  const [rows, setRows] = useState([]),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [hint, setHint] = useState("");
  async function change(body) {
    if (busy) return;
    setBusy(true);
    setHint("");
    try {
      const result = await call(body);
      setRows(result.rows);
      if (body.action === "addStaff") {
        setEmail("");
        setHint("เพิ่มสิทธิ์แล้ว ให้พนักงานขอลิงก์จากหน้า /admin/ ด้วยอีเมลนี้");
      }
      if (body.action === "removeStaff") setHint("ถอนสิทธิ์แชทแล้ว");
    } catch (e) {
      setHint(
        e.message === "already_admin"
          ? "บัญชีผู้ดูแลมีสิทธิ์อยู่แล้ว"
          : "ดำเนินการไม่ได้ ตรวจสอบอีเมลและ Supabase Auth",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="staff-access"
      onToggle={(e) => {
        if (e.currentTarget.open) change({ action: "chatStaff" });
      }}
    >
      <summary>จัดการสิทธิ์พนักงานแชท</summary>
      <small>
        พนักงานอ่านประวัติและตอบได้ทุกห้อง โดยไม่มีสิทธิ์ตั้งค่าเว็บไซต์ ให้พนักงานเข้าที่ /admin/
        แล้วยืนยันอีเมล หากใช้บริการอีเมลเริ่มต้นของ Supabase อาจต้องตั้งค่า SMTP
        ก่อนรับอีเมลภายนอก
      </small>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const address = email.trim().toLowerCase();
          if (
            address &&
            confirm("ให้ " + address + " อ่านประวัติทั้งหมดและตอบแชทได้หรือไม่")
          )
            change({ action: "addStaff", email: address });
        }}
      >
        <input
          type="email"
          required
          maxLength={254}
          aria-label="อีเมลพนักงานแชท"
          placeholder="อีเมลพนักงาน"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="primary" disabled={busy}>
          เพิ่มพนักงาน
        </button>
      </form>
      {hint && <p role="status">{hint}</p>}
      {rows.map((row) => (
        <div key={row.id}>
          <span>
            {row.email}
            <small>{row.verified ? "ยืนยันอีเมลแล้ว" : "รอยืนยันอีเมล"}</small>
          </span>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (confirm("ถอนสิทธิ์แชทของ " + row.email + " หรือไม่"))
                change({ action: "removeStaff", id: row.id });
            }}
          >
            ถอนสิทธิ์
          </button>
        </div>
      ))}
    </details>
  );
}
export function LiveDesk({ desk, site, staffOnly = false }) {
  const { result, selected, select, filter, setFilter, online } = desk;
  const [phrase, setPhrase] = useState(filter.search);
  useEffect(() => {
    if (phrase === filter.search) return;
    const task = setTimeout(
      () => setFilter((f) => ({ ...f, page: 0, search: phrase })),
      350,
    );
    return () => clearTimeout(task);
  }, [phrase, filter.search]);
  const page = filter.page;
  return (
    <>
      <div className="desk-tools">
        <div>
          <span className={"desk-connection" + (online ? " connected" : "")}>
            <i />
            {online ? "เชื่อมต่อแบบเรียลไทม์" : "กำลังเชื่อมต่อ · ตรวจข้อความเป็นระยะ"}
          </span>
          <small>ยังไม่อ่าน {result.unread} ข้อความ · เวลาไทย</small>
        </div>
        <PushSwitch call={desk.call} />
      </div>
      {!staffOnly && <StaffAccess call={desk.call} />}
      <div className={"desk-chat" + (selected ? " selected" : "")}>
        <div className="desk-rooms">
          <div className="desk-find">
            <Search size={16} />
            <input
              type="search"
              aria-label="ค้นหาประวัติแชท"
              maxLength={100}
              placeholder="ค้นหาข้อความหรือเลขห้อง"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
            />
            <select
              aria-label="กรองสถานะแชท"
              value={filter.filter}
              onChange={(e) =>
                setFilter({ ...filter, page: 0, filter: e.target.value })
              }
            >
              {Object.entries(filters).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="desk-room-list">
            {result.rows.map((row) => (
              <button
                type="button"
                key={row.id}
                className="desk-room"
                aria-current={row.id === selected ? "true" : undefined}
                onClick={() => select(row.id)}
              >
                <span>
                  <strong>ลูกค้า #{row.number}</strong>
                  <small>{stamp(row.updated_at)}</small>
                </span>
                <span className="desk-preview">{row.preview}</span>
                <span>
                  <span className={"desk-tag " + row.mode}>
                    {row.mine ? "คุณกำลังตอบ" : filters[row.mode]}
                  </span>
                  <small>
                    {row.villa ? site.villas[row.villa].name : langs[row.lang]}
                  </small>
                  {row.unread > 0 && <b>{row.unread}</b>}
                </span>
              </button>
            ))}
            {!result.rows.length && (
              <div className="desk-placeholder">
                <MessageCircle size={26} />
                <small>
                  {filter.search || filter.filter !== "all"
                    ? "ไม่พบแชทที่ตรงกัน"
                    : "ยังไม่มีบทสนทนา"}
                </small>
              </div>
            )}
          </div>
          {(page > 0 || result.more) && (
            <div className="desk-paging">
              <button
                disabled={!page}
                onClick={() => setFilter({ ...filter, page: page - 1 })}
              >
                ก่อนหน้า
              </button>
              <small>หน้า {page + 1}</small>
              <button
                disabled={!result.more}
                onClick={() => setFilter({ ...filter, page: page + 1 })}
              >
                ถัดไป
              </button>
            </div>
          )}
        </div>
        {selected ? (
          <Thread key={selected} {...{ desk, site }} />
        ) : (
          <div className="desk-placeholder">
            <span>
              <MessageCircle size={27} />
            </span>
            <strong>เลือกบทสนทนา</strong>
            <small>อ่านประวัติและรับช่วงตอบจาก AI ได้ที่นี่</small>
          </div>
        )}
      </div>
    </>
  );
}
