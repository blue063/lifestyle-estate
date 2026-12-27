import { useState, useEffect } from "react";
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  House,
  Inbox,
  Mail,
  MessageCircle,
} from "lucide-react";
import { langs, villas } from "@/lib/content";

const num = (n) => Number(n).toLocaleString("th-TH");
const dates = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Bangkok",
});
const exact = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
const labels = {
  new: "มาใหม่",
  contacted: "ติดต่อแล้ว",
  confirmed: "ยืนยันแล้ว",
  declined: "ปฏิเสธ",
  cancelled: "ยกเลิกแล้ว",
};
const sum = (rows, field, key) =>
  rows.reduce((total, r) => total + (r[field] === key ? r.hits : 0), 0);
const items = [
  ["page", "การเข้าชมเว็บ", Eye],
  ["villa", "ดูรายละเอียดวิลล่า", House],
  ["reply", "AI ตอบสำเร็จ", MessageCircle],
  ["request", "ส่งคำขอเข้าพัก", CalendarCheck],
];
function dayList(today, count) {
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(today) - (count - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
}
function Series({ values, datesList, label }) {
  const [hover, setHover] = useState(null);
  const peak = Math.max(4, Math.ceil(Math.max(...values) / 4) * 4);
  const pts = values.map((v, i) => [
    (i * 900) / (values.length - 1),
    206 - (190 * v) / peak,
  ]);
  const line = pts.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
  const selected =
    hover === null || hover >= values.length ? values.length - 1 : hover;
  const date = (i) => dates.format(new Date(datesList[i]));
  return (
    <div className="trend">
      <div className="trend-caption">
        <span>{label}</span>
        <strong>
          {date(selected)} · {num(values[selected])} ครั้ง
        </strong>
      </div>
      <div className="graph">
        {[0, 1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="guide"
            style={{ top: (16 + n * 47.5) / 2.2 + "%" }}
          >
            <span>{num(peak - (n * peak) / 4)}</span>
          </div>
        ))}
        <svg viewBox="0 0 900 220" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#829b78" stopOpacity=".4" />
              <stop offset="1" stopColor="#829b78" stopOpacity=".03" />
            </linearGradient>
          </defs>
          <path d={line + " L900 206 L0 206Z"} fill="url(#fill)" />
          <path
            d={line}
            stroke="#365d45"
            strokeWidth="2.5"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {!values.some(Boolean) && (
          <span className="empty-chart">ยังไม่มีเหตุการณ์ในช่วงนี้</span>
        )}
        <div className="hit-grid" onPointerLeave={() => setHover(null)}>
          {values.map((v, i) => (
            <button
              type="button"
              key={i}
              aria-label={date(i) + " " + num(v) + " ครั้ง"}
              onClick={() => setHover(i)}
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              className={selected === i ? "hot" : ""}
              style={{
                left: pts[i][0] / 9 + "%",
                width: 100 / values.length + "%",
              }}
            >
              {selected === i && <i style={{ top: pts[i][1] / 2.2 + "%" }} />}
            </button>
          ))}
        </div>
      </div>
      <div className="xlabels">
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n}>{date(Math.round((n * (values.length - 1)) / 4))}</span>
        ))}
      </div>
    </div>
  );
}
function Bars({ items }) {
  const total = items.reduce((sum, [, v]) => sum + v, 0);
  return (
    <div className="bars">
      {items.map(([name, v], i) => (
        <div key={i}>
          <span>
            {name}
            <b>{num(v)}</b>
          </span>
          <div>
            <i style={{ width: (total ? (v / total) * 100 : 0) + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
export function Overview({ data, range, days, busy, navigate }) {
  const [selected, setSelected] = useState("page");
  const { metrics, site, totals } = data,
    series = dayList(data.today, days);
  const count = (e) => sum(metrics, "event", e);
  const pages = metrics.filter((r) => r.event === "page"),
    views = metrics.filter((r) => r.event === "villa");
  const label = items.find(([id]) => id === selected)[1];
  return (
    <>
      <div className="report-tools">
        <span>สถิติรายวัน · เวลาไทย</span>
        <div className="tabs">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              aria-pressed={days === d}
              disabled={busy}
              onClick={() => range(d)}
            >
              {d} วัน
            </button>
          ))}
        </div>
      </div>
      {!site.analytics && (
        <p className="hint">ปิดเก็บสถิติอยู่ ข้อมูลคำขอเข้าพักยังบันทึกตามปกติ</p>
      )}
      <div className="metrics">
        {items.map(([id, name, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            onClick={() => setSelected(id)}
          >
            <span>
              {name} <Icon size={19} strokeWidth={1.6} />
            </span>
            <strong>{num(count(id))}</strong>
          </button>
        ))}
      </div>
      <div className="report-grid">
        <section className="box chart-box">
          <h2>แนวโน้มรายวัน</h2>
          <Series
            key={selected + days}
            label={label}
            datesList={series}
            values={series.map((date) =>
              sum(
                metrics.filter((r) => r.day === date),
                "event",
                selected,
              ),
            )}
          />
        </section>
        <section className="box villa-ranks">
          <h2>ความสนใจตามวิลล่า</h2>
          {villas.map((v) => (
            <div key={v.id} className="rank">
              <img src={site.villas[v.id].photo || v.photo} alt="" />
              <div>
                <strong>{site.villas[v.id].name}</strong>
                <span>
                  {num(sum(views, "villa", v.id))} ครั้ง ·{" "}
                  {num(
                    sum(
                      metrics.filter((r) => r.event === "request"),
                      "villa",
                      v.id,
                    ),
                  )}{" "}
                  คำขอ
                </span>
              </div>
            </div>
          ))}
          <button className="text-action" onClick={() => navigate("requests")}>
            คำขอใหม่ทั้งหมด ({num(totals.pending)}) <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <div className="report-grid equal">
        <section className="box">
          <h2>ภาษาขณะเปิดหน้าเว็บ</h2>
          <Bars
            items={Object.entries(langs).map(([k, label]) => [
              label,
              sum(pages, "lang", k),
            ])}
          />
        </section>
        <section className="box">
          <h2>การใช้งานและยอดจอง</h2>
          <dl className="breakdown">
            {[
              ["ค้นหาวันเข้าพัก", count("search")],
              ["เปิดแชท", count("open_chat")],
              ["AI ตอบไม่สำเร็จ", count("chat_error")],
              [
                "คำขอต่อการเปิดหน้า",
                pages.length
                  ? ((count("request") / count("page")) * 100).toFixed(1) + "%"
                  : "—",
              ],
              ["มูลค่าคำขอที่ยืนยันแล้ว", "฿" + num(totals.confirmed)],
            ].map(([n, v]) => (
              <div key={n}>
                <dt>{n}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <small>คิดจากวันที่ส่งคำขอ ไม่ใช่ยอดรับชำระเงิน</small>
        </section>
      </div>
      <p className="explain">
        ยอดการเข้าชมนับทุกครั้งที่เปิดหน้า รวมการเข้าชมซ้ำ เลือกตัวเลขด้านบนเพื่อเปลี่ยนกราฟ
      </p>
    </>
  );
}
export function Requests({ data, page, more, busy, change }) {
  return (
    <section className="box">
      <h2>รายการเข้าพัก ({num(data.totals.total)})</h2>
      <p className="explain">
        เมื่อยืนยัน ระบบจะกันคืนที่เข้าพักให้ทันที การเปลี่ยนสถานะจากยืนยันแล้วจะคืนวันว่าง
        กรุณาแจ้งผลแก่ลูกค้าทางอีเมลด้วยตนเอง
      </p>
      {!data.requests.length && (
        <div className="quiet">
          <Inbox size={32} strokeWidth={1.4} />
          <p>ยังไม่มีคำขอเข้าพัก</p>
        </div>
      )}
      {data.requests.map((row) => (
        <article className="request-row" key={row.id}>
          <div>
            <small>
              {row.reference} · {exact.format(new Date(row.created_at))}
            </small>
            <strong>{row.guest}</strong>
            <a href={"mailto:" + row.email}>
              <Mail size={13} />
              {row.email}
            </a>
          </div>
          <div>
            <strong>{data.site.villas[row.villa].name}</strong>
            <span>
              {row.arrival} → {row.departure}
            </span>
            <small>
              {row.guests} คน · ฿{num(row.total_thb)}
            </small>
          </div>
          <select
            aria-label={"สถานะ " + row.reference}
            disabled={busy}
            value={row.status}
            onChange={(e) => {
              const next = e.target.value;
              if (
                confirm(
                  "เปลี่ยน " +
                    row.reference +
                    " เป็น “" +
                    labels[next] +
                    "” หรือไม่",
                )
              )
                change(row.id, next);
            }}
          >
            {Object.entries(labels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </article>
      ))}
      {data.totals.total > 20 && (
        <div className="pages">
          <button
            className="secondary"
            aria-label="หน้าก่อน"
            disabled={!page || busy}
            onClick={() => more(page - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            {page + 1} / {Math.ceil(data.totals.total / 20)}
          </span>
          <button
            className="secondary"
            aria-label="หน้าถัดไป"
            disabled={(page + 1) * 20 >= data.totals.total || busy}
            onClick={() => more(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
export function History({ rows }) {
  const names = {
    save: "บันทึกการตั้งค่า",
    add_staff: "เพิ่มพนักงานแชท",
    remove_staff: "ถอนสิทธิ์พนักงานแชท",
    rotate_key: "บันทึกคีย์ Gemini ใหม่",
    remove_key: "ลบคีย์ Gemini",
    ...labels,
  };
  return (
    <section className="box">
      <h2>กิจกรรมล่าสุด</h2>
      <p className="explain">แสดงการแก้ไข 12 รายการล่าสุดตามเวลาประเทศไทย</p>
      {!rows.length && <div className="quiet">ยังไม่มีการเปลี่ยนแปลง</div>}
      <dl className="breakdown">
        {rows.map((r, i) => (
          <div key={i}>
            <dt>
              {names[r.action]} {r.ref}
            </dt>
            <dd>{exact.format(new Date(r.created_at))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function Messages({ data, call, fail, busy, change }) {
  const [page, setPage] = useState(0);
  const [inbox, setInbox] = useState(null);
  useEffect(() => {
    let current = true;
    setInbox(null);
    call({ action: "inbox", page })
      .then((rows) => {
        if (current) setInbox(rows);
      })
      .catch((err) => {
        if (current) {
          setInbox({ error: true });
          fail(err);
        }
      });
    return () => {
      current = false;
    };
  }, [data, page]);
  return (
    <section className="box">
      <h2>ข้อความถึงทีมงาน ({num(data.totals.unread || 0)} รอตอบ)</h2>
      <p className="explain">
        เฉพาะข้อความที่ลูกค้ากดส่งถึงพนักงานโดยตรง กดอีเมลเพื่อตอบกลับ
        แล้วทำเครื่องหมายว่าตอบแล้ว
      </p>
      {!inbox ? (
        <p role="status">กำลังโหลด…</p>
      ) : inbox.error ? (
        <p role="alert">โหลดข้อความไม่ได้ โปรดลองโหลดใหม่</p>
      ) : (
        <>
          {!inbox.rows.length && (
            <div className="quiet">
              <Inbox size={32} />
              <p>ยังไม่มีข้อความ</p>
            </div>
          )}
          {inbox.rows.map((row) => (
            <article key={row.id} className="staff-message">
              <div>
                <strong>{row.done ? "ตอบแล้ว" : "รอตอบ"}</strong> ·{" "}
                {exact.format(new Date(row.created_at))}
                {row.villa && " · " + data.site.villas[row.villa].name}
              </div>
              <p>{row.message}</p>
              <div>
                <a href={"mailto:" + row.email}>
                  <Mail size={15} />
                  {row.email}
                </a>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => change(row.id, !row.done)}
                >
                  {row.done ? "เปลี่ยนเป็นรอตอบ" : "ทำเครื่องหมายว่าตอบแล้ว"}
                </button>
              </div>
            </article>
          ))}
          {(page > 0 || inbox.more) && (
            <div className="pages">
              <button
                type="button"
                className="secondary"
                aria-label="หน้าก่อน"
                disabled={!page || busy}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span>{page + 1}</span>
              <button
                type="button"
                className="secondary"
                aria-label="หน้าถัดไป"
                disabled={!inbox.more || busy}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
