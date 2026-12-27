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
  MessagesSquare,
  RefreshCw,
  Save,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { estateApi, supabaseUrl, publishable } from "@/lib/api";
import { Overview, Requests, History } from "./reports";
import { General, Content, Villas, Chat, Seo } from "./settings";

const nav = [
  ["overview", "ภาพรวม", ChartNoAxesCombined],
  ["requests", "คำขอเข้าพัก", CalendarDays],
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
    [message, setMessage] = useState("");
  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await auth().signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: "https://lifestyle-estate.vercel.app/admin/",
        },
      });
      setMessage(
        error
          ? error.status === 429
            ? "ส่งลิงก์บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"
            : "ส่งลิงก์ไม่สำเร็จ กรุณาตรวจสอบอีเมลผู้ดูแลและลองใหม่"
          : "ตรวจสอบกล่องจดหมายและสแปม แล้วกดลิงก์ในอีเมลเพื่อเข้าสู่ระบบ",
      );
    } catch {
      setMessage("เชื่อมต่อไม่ได้ กรุณาลองใหม่");
    } finally {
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
              <p>กรอกอีเมลผู้ดูแลระบบเพื่อรับลิงก์เข้าใช้งานแบบครั้งเดียว</p>
              <form onSubmit={login}>
                <label>
                  อีเมลผู้ดูแล
                  <input
                    placeholder="name@example.com"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <button disabled={busy} className="primary">
                  <Mail size={18} />
                  {busy ? "กำลังส่ง…" : "ส่งลิงก์เข้าสู่ระบบ"}
                </button>
              </form>
              {message && (
                <p role="status" className="hint">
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
  if (!data || !draft)
    return <Login checking={waiting} error={loginError} logout={logout} />;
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
