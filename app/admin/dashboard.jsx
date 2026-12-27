"use client";
import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ExternalLink,
  House,
  Languages,
  LogOut,
  Mail,
  MessageCircle,
  MessagesSquare,
  RefreshCw,
  Save,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { estateApi, supabaseUrl, publishable } from "@/lib/api";
import { Overview, Requests, History, Messages } from "./reports";
import { useDesk, DeskAlert, LiveDesk } from "./live";
import { General, Content, Villas, Chat, Seo } from "./settings";

const nav = [
  ["overview", "ภาพรวม", ChartNoAxesCombined],
  ["requests", "คำขอเข้าพัก", CalendarDays],
  ["live", "แชทสด", MessageCircle],
  ["inbox", "ข้อความฝากถึงทีม", Mail],
  ["villas", "วิลล่าและราคา", House],
  ["general", "ตั้งค่าเว็บไซต์", Settings2],
  ["content", "เนื้อหา 4 ภาษา", Languages],
  ["chat", "แชท Gemini", MessagesSquare],
  ["seo", "SEO และการแชร์", Search],
  ["activity", "ประวัติการแก้ไข", Activity],
];
const errors = {
  auth: "กรุณาเข้าสู่ระบบอีกครั้ง",
  forbidden: "บัญชีนี้ไม่มีสิทธิ์จัดการเว็บไซต์",
  changed: "มีการแก้ไขจากหน้าต่างอื่น กรุณาโหลดข้อมูลใหม่ก่อนบันทึก",
  missing_key: "ใส่ Gemini API key ก่อนเปิดใช้งานแชท",
  input: "โปรดตรวจสอบข้อความ ตัวเลข และ URL ในแบบฟอร์ม",
  unavailable: "ยืนยันไม่ได้ วันที่ซ้อนกับการจองหรือวันปิด หรือไม่ตรงกับเงื่อนไขของวิลล่า",
  limit: "ใช้งานถี่เกินไป กรุณารอสักครู่",
  quota: "โควตา Gemini ไม่เพียงพอ โปรดตรวจสอบใน Google AI Studio",
  credentials: "Gemini ปฏิเสธคำขอ โปรดตรวจสอบคีย์และสิทธิ์ของโมเดล",
  model: "ไม่พบโมเดลนี้ โปรดตรวจชื่อโมเดล",
  no_answer: "Gemini ไม่ส่งข้อความกลับมา",
  provider: "ติดต่อ Gemini ไม่สำเร็จ กรุณาลองใหม่",
};
let client;
const auth = () =>
  (client ??= createClient(supabaseUrl, publishable, {
    auth: { storageKey: "estate-admin-auth", flowType: "implicit" },
  })).auth;
function identity() {
  return (
    <span className="emblem" aria-hidden>
      L<span>E</span>
    </span>
  );
}
function Login({ checking, error, logout }) {
  const [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(false),
    [remaining, setRemaining] = useState(0);
  const sending = useRef(false);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(
      () => setRemaining((n) => Math.max(0, n - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [remaining]);
  async function login(e) {
    e.preventDefault();
    if (sending.current || remaining > 0 || !email.trim()) return;
    sending.current = true;
    setBusy(true);
    setFailed(false);
    setMessage("");
    const address = email.trim().toLowerCase();
    const emailRedirectTo = "https://lifestyle-estate.vercel.app/admin/";
    try {
      const provider = auth();
      let { error: issue } = await provider.signInWithOtp({
        email: address,
        options: { shouldCreateUser: false, emailRedirectTo },
      });
      // GoTrue routes the first OTP for an unconfirmed account through signup.
      // Resending confirmation reaches only an existing user and keeps signups closed.
      if (
        issue?.code === "signup_disabled" ||
        issue?.code === "email_not_confirmed"
      ) {
        const confirmation = await provider.resend({
          type: "signup",
          email: address,
          options: { emailRedirectTo },
        });
        issue = confirmation.error;
      }
      if (issue) {
        setFailed(true);
        if (issue.status === 429) {
          setRemaining(60);
          setMessage(
            "ขอลิงก์ถี่เกินไป โปรดเปิดอีเมลล่าสุดหรือตรวจสแปม หากยังไม่พบ ให้รอแล้วลองอีกครั้ง",
          );
        } else if (issue.code === "email_address_not_authorized") {
          setMessage(
            "บริการอีเมลของ Supabase ยังไม่อนุญาตให้ส่งถึงที่อยู่นี้ โปรดตรวจสอบสมาชิกทีมและการตั้งค่า SMTP",
          );
        } else {
          setMessage("ส่งอีเมลไม่สำเร็จ โปรดตรวจสอบอีเมลผู้ดูแลแล้วลองอีกครั้ง");
        }
        return;
      }
      setRemaining(60);
      setMessage(
        "หากเป็นอีเมลผู้ดูแล ให้เปิดอีเมลล่าสุดจาก Supabase แล้วกดยืนยันอีเมลหรือเข้าสู่ระบบ หากไม่พบ โปรดตรวจสอบสแปม",
      );
    } catch {
      setFailed(true);
      setMessage("เชื่อมต่อไม่ได้ กรุณาลองใหม่");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="entrance">
      <aside>
        <div>{identity()} Lifestyle Estate</div>
        <div>
          <span>PHUKET &nbsp; / &nbsp; THAILAND</span>
          <h2>Villa Rung Arun</h2>
        </div>
      </aside>
      <section>
        <div className="auth-body">
          <a href="/" className="subtle">
            <ArrowUpRight size={16} /> กลับไปหน้าเว็บไซต์
          </a>
          <div className="kicker">ESTATE ADMIN</div>
          <h1>เข้าสู่ระบบผู้ดูแล</h1>
          {checking ? (
            <p role="status">กำลังตรวจสอบสิทธิ์…</p>
          ) : error ? (
            <>
              <p role="alert">{error}</p>
              <button className="primary" onClick={logout}>
                กลับไปหน้าเข้าสู่ระบบ
              </button>
            </>
          ) : (
            <>
              <p>
                กรอกอีเมลผู้ดูแลหรือพนักงานแชทเพื่อรับลิงก์เข้าสู่ระบบ ครั้งแรกให้กดยืนยันอีเมลจาก
                Supabase
              </p>
              <form onSubmit={login}>
                <label>
                  อีเมลผู้ดูแล
                  <input
                    placeholder="name@example.com"
                    type="email"
                    autoComplete="email"
                    readOnly={busy}
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setMessage("");
                    }}
                  />
                </label>
                <button disabled={busy || remaining > 0} className="primary">
                  <Mail size={18} />
                  {busy
                    ? "กำลังส่ง…"
                    : remaining > 0
                      ? "ขอใหม่ได้ใน " + remaining + " วินาที"
                      : "ส่งลิงก์เข้าสู่ระบบ"}
                </button>
              </form>
              {message && (
                <p
                  role={failed ? "alert" : "status"}
                  className={failed ? "hint bad" : "hint"}
                >
                  {message}
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
export default function Dashboard() {
  const [waiting, setWaiting] = useState(true),
    [loginError, setLoginError] = useState("");
  const [data, setData] = useState(null),
    [tab, setTab] = useState("overview"),
    [days, setDays] = useState(30),
    [page, setPage] = useState(0);
  const [draft, setDraft] = useState(null),
    [dirty, setDirty] = useState(false),
    [key, setKey] = useState(""),
    [remove, setRemove] = useState(false);
  const [notice, setNotice] = useState(null),
    [busy, setBusy] = useState(false);
  const active = useRef(0);
  const loadedSession = useRef(null);
  function notify(text, problem = false) {
    setNotice({ text, problem });
  }
  function reset(values) {
    setDraft({
      site: values.site,
      assistant: values.assistant,
      revision: values.revision,
    });
    setKey("");
    setRemove(false);
    setDirty(false);
  }
  async function call(body) {
    const {
      data: { session },
    } = await auth().getSession();
    if (!session) throw new Error("auth");
    return estateApi(body, session.access_token);
  }
  function fail(err) {
    const text = errors[err.message] || "ติดต่อระบบไม่ได้ กรุณาลองอีกครั้ง";
    if (["auth", "forbidden"].includes(err.message)) {
      setData(null);
      setDraft(null);
      setKey("");
      setDirty(false);
      setLoginError(text);
    } else notify(text, true);
  }
  async function load(range = days, p = page, reload = false) {
    const turn = ++active.current;
    setBusy(true);
    try {
      const result = await call({ action: "dashboard", days: range, page: p });
      if (turn !== active.current) return;
      setData(result);
      if (result.staffOnly) setTab("live");
      setPage(p);
      setDays(range);
      setLoginError("");
      if (reload || !dirty) reset(result);
    } catch (e) {
      if (turn !== active.current) return;
      if (!data)
        setLoginError(errors[e.message] || "โหลดข้อมูลไม่สำเร็จ โปรดลองอีกครั้ง");
      else fail(e);
    } finally {
      if (turn === active.current) {
        setWaiting(false);
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    let alive = true;
    const {
      data: { subscription },
    } = auth().onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (!session && event === "INITIAL_SESSION")) {
        ++active.current;
        loadedSession.current = null;
        setData(null);
        setDraft(null);
        setKey("");
        setWaiting(false);
        setDirty(false);
        setBusy(false);
        if (
          location.hash.includes("error=") ||
          location.search.includes("error=")
        )
          setLoginError("ลิงก์หมดอายุหรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่");
      } else if (
        session &&
        (event === "INITIAL_SESSION" || event === "SIGNED_IN") &&
        loadedSession.current !== session.user.id
      ) {
        loadedSession.current = session.user.id;
        setTimeout(() => {
          if (alive) load(30, 0, true);
        }, 0);
      }
    });
    return () => {
      alive = false;
      loadedSession.current = null;
      subscription.unsubscribe();
      ++active.current;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(e) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function logout() {
    if (dirty && !window.confirm("ออกจากระบบและทิ้งการแก้ไขที่ยังไม่ได้บันทึกหรือไม่"))
      return;
    setDirty(false);
    setKey("");
    setLoginError("");
    await auth().signOut({ scope: "local" });
    location.replace("/admin/");
  }
  async function perform(body, message) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await call(body);
      if (body.action === "save") {
        reset({ ...draft, revision: result.revision });
        setData((old) => ({
          ...old,
          ...draft,
          revision: result.revision,
          configured: remove ? false : Boolean(key || old.configured),
        }));
      }
      notify(message);
      if (body.action !== "test")
        await load(days, page, body.action === "save");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  const desk = useDesk(!!data && !!draft, tab, client, call, fail, () => {
    setNotice(null);
    setTab("live");
  });
  if (!data || !draft)
    return <Login checking={waiting} error={loginError} logout={logout} />;
  if (data.staffOnly)
    return (
      <div className="workspace">
        <DeskAlert desk={desk} />
        <header className="desk-head">
          <div>
            <small>{data.site.brand}</small>
            <h1>แชทสด</h1>
          </div>
          <button className="secondary" onClick={logout}>
            <LogOut size={16} />
            ออกจากระบบ
          </button>
        </header>
        {notice && (
          <div className="feedback bad" role="alert">
            {notice.text}
          </div>
        )}
        <LiveDesk desk={desk} site={data.site} staffOnly />
      </div>
    );
  const { site, assistant } = draft;
  const update = (part, changes) => {
    setDraft((prev) => ({ ...prev, [part]: { ...prev[part], ...changes } }));
    setDirty(true);
    setNotice(null);
  };
  const props = { site, update: (changes) => update("site", changes) };
  const payload = {
    assistant,
    key: remove ? undefined : key.trim() || undefined,
  };
  const save = (e) => {
    e.preventDefault();
    if (remove && !window.confirm("ลบคีย์ที่บันทึกไว้และปิดแชทหรือไม่")) return;
    perform(
      { action: "save", ...draft, ...payload, removeKey: remove },
      "บันทึกแล้ว เปิดหน้าเว็บใหม่เพื่อดูการเปลี่ยนแปลง",
    );
  };
  const route = (id) => {
    setTab(id);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <div className="desk">
      <aside className="rail">
        <div className="wordmark">
          {identity()}
          <div>
            Lifestyle Estate<small>ADMINISTRATION</small>
          </div>
        </div>
        <label className="compact-nav">
          <select
            aria-label="เมนูผู้ดูแล"
            value={tab}
            onChange={(e) => route(e.target.value)}
          >
            {nav.map(([id, title]) => (
              <option value={id} key={id}>
                {title}
                {id === "live" && desk.result.unread > 0
                  ? " (" + desk.result.unread + ")"
                  : ""}
                {id === "inbox" && data.totals.unread > 0
                  ? " (" + data.totals.unread + ")"
                  : ""}
                {id === "requests" && data.totals.pending > 0
                  ? " (" + data.totals.pending + ")"
                  : ""}
              </option>
            ))}
          </select>
        </label>
        <nav>
          {nav.map(([id, title, Icon]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => route(id)}
            >
              <Icon size={18} />
              {title}
              {id === "live" && desk.result.unread > 0 && (
                <b>{desk.result.unread}</b>
              )}
              {id === "inbox" && data.totals.unread > 0 && (
                <b>{data.totals.unread}</b>
              )}
              {id === "requests" && data.totals.pending > 0 && (
                <b>{data.totals.pending}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="rail-end">
          <a href="/" target="_blank" rel="noopener">
            <ExternalLink size={17} /> ดูเว็บไซต์
          </a>
          <button onClick={logout}>
            <LogOut size={17} /> ออกจากระบบ
          </button>
        </div>
      </aside>
      <main className="workspace">
        <DeskAlert desk={desk} />
        <header className="desk-head">
          <div>
            <span className="kicker">
              LIFESTYLE ESTATE &nbsp; / &nbsp; PHUKET
            </span>
            <h1>{nav.find((n) => n[0] === tab)[1]}</h1>
          </div>
          <div className="desk-actions">
            <button
              type="button"
              className="secondary"
              aria-label="โหลดข้อมูลใหม่"
              disabled={busy}
              onClick={() => {
                if (
                  !dirty ||
                  confirm("โหลดข้อมูลใหม่และทิ้งการแก้ไขที่ยังไม่บันทึกหรือไม่")
                ) {
                  setNotice(null);
                  load(days, page, true);
                }
              }}
            >
              <RefreshCw size={16} />
            </button>
            {dirty ? (
              <button form="settings" className="primary" disabled={busy}>
                <Save size={16} /> บันทึก
              </button>
            ) : (
              <a className="secondary" href="/" target="_blank" rel="noopener">
                ดูเว็บไซต์ <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </header>
        {notice && (
          <div
            className={"feedback" + (notice.problem ? " bad" : "")}
            role={notice.problem ? "alert" : "status"}
          >
            {notice.problem ? <Activity size={17} /> : <Check size={17} />}
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)} aria-label="ปิด">
              <X size={17} />
            </button>
          </div>
        )}
        <form id="settings" onSubmit={save}>
          <fieldset disabled={busy}>
            {tab === "general" && <General {...props} />}
            {tab === "villas" && <Villas {...props} />}
            {tab === "content" && <Content {...props} />}
            {tab === "seo" && <Seo {...props} />}
            {tab === "chat" && (
              <Chat
                site={site}
                {...{
                  assistant,
                  configured: data.configured,
                  remove,
                  apiKey: key,
                }}
                update={(v) => update("assistant", v)}
                changeKey={(v) => {
                  setKey(v);
                  setDirty(true);
                }}
                toggleRemove={(v) => {
                  setRemove(v);
                  setKey("");
                  update("assistant", v ? { enabled: false } : {});
                }}
                test={() =>
                  perform({ action: "test", ...payload }, "Gemini ตอบกลับสำเร็จ")
                }
              />
            )}
          </fieldset>
          {dirty && (
            <div className="save-bar">
              <span>มีการแก้ไขที่ยังไม่ได้บันทึก</span>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  reset(data);
                  setNotice(null);
                }}
              >
                ยกเลิก
              </button>
              <button className="primary" disabled={busy}>
                <Save size={16} /> บันทึกทั้งหมด
              </button>
            </div>
          )}
        </form>
        {tab === "live" && <LiveDesk desk={desk} site={data.site} />}
        {tab === "overview" && (
          <Overview
            {...{ data, days, busy }}
            range={(v) => load(v, 0)}
            navigate={route}
          />
        )}
        {tab === "requests" && (
          <Requests
            {...{ data, page, busy }}
            more={(p) => load(days, p)}
            change={(id, status) =>
              perform({ action: "status", id, status }, "อัปเดตสถานะแล้ว")
            }
          />
        )}
        {tab === "inbox" && (
          <Messages
            {...{ data, call, fail, busy }}
            change={(id, done) =>
              perform({ action: "handled", id, done }, "อัปเดตข้อความแล้ว")
            }
          />
        )}
        {tab === "activity" && <History rows={data.changes} />}
        <div className="mobile-end">
          <button onClick={logout}>
            <LogOut size={16} /> ออกจากระบบ
          </button>
        </div>
      </main>
    </div>
  );
}
