import { type ChatQuery, quote, type Site } from "./schema.ts";
import { type Lang, length, type Plan, shift, type Villa } from "./route.ts";
import { websiteCopy } from "../_shared/website.js";

export type Inventory = (
  start: string,
  end: string,
) => Promise<{ villa: Villa; date: string }[]>;
export type Stay = NonNullable<ChatQuery["stay"]>;
export function words(lang: Lang) {
  return (en: string, th: string, zh: string, ru: string) =>
    ({ en, th, zh, ru })[lang];
}
export function money(n: number) {
  return "฿" + n.toLocaleString("en-US");
}
function openRanges(
  site: Site,
  id: Villa,
  start: string,
  end: string,
  nights: number,
) {
  const v = site.villas[id];
  const need = Math.max(v.minimum, nights);
  const spans: string[] = [];
  let cursor = start;
  for (
    const block of [...v.closed, { start: end, end }].sort((a, b) =>
      a.start.localeCompare(b.start)
    )
  ) {
    if (block.end <= cursor) continue;
    const until = block.start < end ? block.start : end;
    if (length(cursor, until) >= need) spans.push(cursor + " → " + until);
    if (spans.length === 3 || block.end >= end) break;
    cursor = block.end;
  }
  return spans;
}
export async function calendar(
  site: Site,
  p: Plan,
  stay: Stay,
  today: string,
  selected: Villa[],
  inventory: Inventory,
) {
  const tr = words(p.lang), t = websiteCopy(site, p.lang);
  const guests = p.guests || stay.guests;
  const inherited = p.mode === "context";
  const arriving = inherited ? stay.start : p.start;
  const flexible = p.mode === "window" || (inherited && !arriving);
  const start = arriving || today;
  const end = (!inherited ? p.end : (!p.nights && stay.end)) ||
    shift(start, flexible ? 30 : p.nights || 1);
  const nights = length(start, end);
  const invalid = p.mode === "unclear" || (!arriving && !flexible) ||
    start < today || start > "9998-12-31" ||
    nights < 1 || nights > 365 || !Number.isInteger(nights) ||
    (!flexible && p.nights && p.nights !== nights);
  if (invalid || guests > 50) {
    return {
      text: guests > 50 ? t.empty : tr(
        "Please give check-in and check-out dates (YYYY-MM-DD), up to 365 nights, starting today or later in Phuket.",
        "ขอวันเข้าและวันออกอีกครั้ง เช่น ปี-เดือน-วัน เริ่มตั้งแต่วันนี้ตามเวลาภูเก็ต พักได้ไม่เกิน 365 คืน",
        "请提供入住和退房日期（年-月-日），最早为普吉岛的今天，最长 365 晚。",
        "Укажите даты заезда и выезда (ГГГГ-ММ-ДД), начиная с сегодняшнего дня на Пхукете, до 365 ночей.",
      ),
      stay: { ...stay, start: "", end: "" },
      book: false,
    };
  }
  // Load only occupied nights. Guest identities, references and other stay details are never queried.
  const villas = structuredClone(site.villas);
  for (const row of await inventory(start, end)) {
    villas[row.villa].closed.push({ start: row.date, end: shift(row.date, 1) });
  }
  const current = { ...site, villas };
  const lines = [
    start + " → " + end + " · " + (flexible
      ? tr(
        "Open stays (up to 3 ranges, end = check-out)",
        "ช่วงที่พักได้สูงสุด 3 ช่วง วันท้ายคือวันออก",
        "最多显示 3 个可订时段，末日为退房日",
        "До 3 свободных периодов, конец — выезд",
      )
      : t.count("night", nights)) +
    (guests ? " · " + t.count("guestsUnit", guests) : ""),
  ];
  let available = false;
  for (const id of selected) {
    const v = villas[id];
    const label = v.name + " · ";
    if (guests > v.capacity) {
      lines.push(
        label + tr("Maximum ", "รองรับสูงสุด ", "最多 ", "Максимум ") +
          t.count("guestsUnit", v.capacity),
      );
    } else if (
      !flexible && nights < v.minimum ||
      flexible && p.nights > 0 && p.nights < v.minimum
    ) {
      lines.push(label + t.minimum + " " + t.count("night", v.minimum));
    } else if (flexible) {
      const open = openRanges(current, id, start, end, p.nights);
      if (open.length) available = true;
      lines.push(
        label + (open.length
          ? open.join(", ") + " · " + t.minimum + " " +
            t.count("night", v.minimum)
          : t.blocked),
      );
    } else if (v.closed.some((c) => c.start < end && c.end > start)) {
      lines.push(label + t.blocked);
    } else {
      const total = quote(current, id, start, end, guests || 1, today);
      available = true;
      lines.push(
        label + t.free + " · " + money(total) +
          (v.fee
            ? " (" + t.fee + " " + money(v.fee) +
              tr(" included", " รวมแล้ว", " 已包含", " включён") + ")"
            : ""),
      );
    }
  }
  if (available) {
    lines.push(
      flexible
        ? tr(
          "Send your dates for a quote. The team confirms every stay.",
          "ส่งวันเข้าและวันออกเพื่อดูราคา ทีมงานจะยืนยันการเข้าพักอีกครั้ง",
          "请发送具体日期以查询价格。最终以团队确认为准。",
          "Пришлите даты для расчёта цены. Бронь подтверждает команда.",
        )
        : t.estimate,
    );
  } else {lines.push(
      tr(
        "Try other dates or check another villa.",
        "ลองเปลี่ยนวันเข้าพักหรือดูวิลล่าอีกหลังค่ะ",
        "请换日期或查看另一栋别墅。",
        "Попробуйте другие даты или другую виллу.",
      ),
    );}
  return {
    text: lines.join("\n"),
    stay: {
      ...stay,
      start: flexible ? "" : start,
      end: flexible ? "" : end,
      guests,
    },
    book: site.requests,
  };
}
