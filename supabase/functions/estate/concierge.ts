import { areas, websiteCopy } from "../_shared/website.js";
import {
  calendar,
  type Inventory,
  money,
  type Stay,
  words,
} from "./calendar.ts";
import { ids, type Plan } from "./route.ts";
import type { Assistant, ChatQuery, Site } from "./schema.ts";

type Link = { label: string; href: string };
export async function answer(
  b: ChatQuery,
  site: Site,
  assistant: Assistant,
  p: Plan,
  today: string,
  inventory: Inventory,
) {
  const tr = words(p.lang), t = websiteCopy(site, p.lang);
  const topics = new Set(p.topics);
  if (topics.has("refuse")) {
    return {
      text: tr(
        "I can only help with this estate’s villas, dates, services and getting here. What would you like to know about your stay?",
        "ช่วยตอบได้เฉพาะเรื่องวิลล่า วันว่าง บริการ และการเดินทางของที่พักนี้ค่ะ สนใจสอบถามเรื่องไหนเกี่ยวกับการเข้าพักคะ",
        "我只能回答本网站的别墅、空房、服务及交通问题。想了解哪方面？",
        "Я могу помочь только с виллами этого сайта, датами, услугами и проездом. Что вас интересует?",
      ),
    };
  }
  const villa = p.villa === "context"
    ? b.stay?.villa || b.villa || "any"
    : p.villa === "both"
    ? "any"
    : p.villa;
  const selected = villa === "any" ? ids.slice() : [villa];
  let stay: Stay = { start: "", end: "", guests: 0, ...b.stay, villa };
  if (p.guests > 0 && p.guests <= 50) stay.guests = p.guests;
  const sections: string[] = [], links: Link[] = [];
  let book = false, contact = false;
  const add = (text: string) => {
    if (text && !sections.includes(text)) sections.push(text);
  };
  const link = (label: string, href: string) => {
    if (!links.some((l) => l.href === href)) links.push({ label, href });
  };
  const unavailable = tr(
    "Please check this detail with the team.",
    "ข้อมูลนี้ยังไม่ได้ระบุ กรุณาสอบถามทีมงานค่ะ",
    "此信息尚未提供，请咨询团队。",
    "Уточните эту информацию у команды виллы.",
  );
  const hasDates = topics.has("availability") ||
    topics.has("rates") && (!!p.start || !!stay.start || p.mode !== "context");
  if (hasDates) {
    const result = await calendar(site, p, stay, today, selected, inventory);
    stay = result.stay;
    book = result.book;
    add(result.text);
  }
  if (topics.has("greeting")) add(t.chatWelcome);
  if (
    (topics.has("rates") && !hasDates) || topics.has("overview") ||
    topics.has("photos")
  ) {
    for (const id of selected) {
      const v = site.villas[id], i = ids.indexOf(id);
      const details = [v.name + " · " + t["area" + i]];
      if (topics.has("overview")) details.push(t["desc" + i]);
      details.push(
        [
          t.count("bedrooms", v.beds),
          t.count("guestsUnit", v.capacity),
          areas[id] + " m²",
          t.pool,
        ].join(" · "),
      );
      if (!topics.has("photos") || topics.has("rates")) {
        details.push(
          [
            money(v.rate) + " " + t.perNight,
            t.minimum + " " + t.count("night", v.minimum),
            v.fee ? t.fee + " " + money(v.fee) : "",
          ].filter(Boolean).join(" · "),
        );
        if (p.nights && !hasDates && p.nights >= v.minimum) {
          details.push(
            t.count("night", p.nights) + " ≈ " +
              money(v.rate * p.nights + v.fee),
          );
        }
      }
      add(details.join("\n"));
      link(v.name + " · " + t.detail, "/villas/" + id + "/");
    }
    book = site.requests;
  }
  if (topics.has("hours")) {
    const clock = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Bangkok",
    }).format(new Date());
    add(
      t.phuket + " · " + today + " " + clock + " (UTC+7)\n" +
        [
          t.in + " " + (site.checkIn || "—"),
          t.out + " " + (site.checkOut || "—"),
        ].join(" · "),
    );
    if (!site.checkIn || !site.checkOut) {
      add(unavailable);
      contact = true;
    }
  }
  if (
    topics.has("location") || topics.has("travel")
  ) {
    const travel = topics.has("travel");
    for (const id of selected) {
      const v = site.villas[id], i = ids.indexOf(id);
      const area = t["area" + i], dest = v.address || area;
      const lines = [v.name + " · " + area];
      if (v.address) lines.push(v.address);
      const map = "https://www.google.com/maps/";
      const label = !v.address && !v.mapUrl
        ? tr("Area only", "เฉพาะย่าน", "仅区域", "Только район")
        : "Google Maps";
      link(
        label + " · " + v.name,
        v.mapUrl || map + "search/?api=1&query=" + encodeURIComponent(dest),
      );
      if (!v.address && !v.mapUrl) {
        lines.push(
          tr(
            "Area map only. Ask the team for the villa pin.",
            "แผนที่แสดงย่านเท่านั้น ขอหมุดวิลล่าจากทีมงานได้ค่ะ",
            "地图仅显示区域，准确定位请联系团队。",
            "На карте только район. Точную точку уточните у команды.",
          ),
        );
        contact = true;
      }
      if (travel) {
        if (v.airportMinutes) {
          lines.push(
            tr(
              "From Phuket Airport by car ≈ ",
              "ขับรถจากสนามบินภูเก็ตประมาณ ",
              "从普吉机场驾车约 ",
              "Из аэропорта Пхукета на машине ≈ ",
            ) + v.airportMinutes +
              tr(
                " min, depending on traffic.",
                " นาที ขึ้นกับการจราจร",
                " 分钟，视路况而定。",
                " мин, зависит от движения.",
              ),
          );
        }
        if (v.directions) lines.push(v.directions);
        if (v.address || !v.mapUrl) {
          link(
            (v.address
              ? tr("From airport", "จากสนามบิน", "从机场", "Из аэропорта")
              : tr(
                "Airport to area",
                "จากสนามบินถึงย่าน",
                "从机场到该区域",
                "Из аэропорта в район",
              )) +
              " · " +
              v.name,
            map +
              "dir/?api=1&origin=Phuket+International+Airport&destination=" +
              encodeURIComponent(dest) + "&travelmode=driving",
          );
        }
      }
      add(lines.join("\n"));
    }
    if (travel) {
      add(
        tr(
          "For the current driving time, open Google Maps and set your starting point.",
          "ดูเวลาเดินทางตามสภาพจราจรได้ใน Google Maps โดยเลือกจุดเริ่มต้นของคุณ",
          "请在 Google 地图设置出发地，查看当前车程。",
          "Задайте точку отправления в Google Картах, чтобы увидеть время в пути.",
        ),
      );
    }
  }
  for (const key of ["chef", "event", "transfer"] as const) {
    if (topics.has("services") || topics.has(key)) {
      add(t[key] + " · " + t[key + "Text"]);
      contact = true;
    }
  }
  if (topics.has("story")) add(t.storyText);
  if (topics.has("journal")) {
    for (const key of ["article1", "article2"]) {
      add(t[key] + "\n" + t[key + "body"]);
    }
  }
  if (topics.has("policy")) {
    add(t.policies || site.copy[site.language]?.policies || unavailable);
    contact = true;
  }
  if (topics.has("booking")) {
    if (site.requests) {
      add(
        tr(
          "Select your dates, guest count and villa, then send a stay request. Chat cannot place a booking.",
          "เลือกวันเข้าพัก จำนวนคน และวิลล่า แล้วส่งคำขอเข้าพัก แชทไม่สามารถจองแทนคุณได้ค่ะ",
          "选择日期、人数和别墅后提交入住申请。聊天不能代订。",
          "Выберите даты, число гостей и виллу и отправьте запрос. В чате бронь не оформляется.",
        ) + "\n" + t.estimate,
      );
    }
    book = site.requests;
    contact = !site.requests;
  }
  if (topics.has("faq") && assistant.faq[p.faq - 1]) {
    add(assistant.faq[p.faq - 1].answer);
  }
  if (topics.has("unknown") || !sections.length && !topics.has("contact")) {
    add(unavailable);
    contact = true;
  }
  if (
    !site.requests && (hasDates || topics.has("booking") || topics.has("rates"))
  ) {
    add(t.paused);
    contact = true;
  }
  if (topics.has("contact") || contact) {
    contact = true;
    const lines = [
      site.hours
        ? tr(
          "Team hours (Phuket)",
          "เวลาติดต่อทีมงาน (ภูเก็ต)",
          "服务时间（普吉岛）",
          "Часы работы (Пхукет)",
        ) + " · " + site.hours
        : "",
      site.phone,
      site.email,
    ].filter(Boolean);
    if (site.phone) {
      link(site.phone, "tel:" + site.phone.replace(/[^+0-9]/g, ""));
    }
    if (site.email) link(site.email, "mailto:" + site.email);
    if (site.contact) link(t.chatContact, site.contact);
    if (site.inquiries) {
      lines.push(
        tr(
          "Leave a message below for an email reply.",
          "กด «ฝากข้อความถึงทีม» ด้านล่างเพื่อให้พนักงานติดต่อกลับทางอีเมลค่ะ",
          "点击下方留言，团队可通过电子邮件与您联系。",
          "Оставьте сообщение ниже, чтобы получить ответ по почте.",
        ),
      );
    } else if (!site.phone && !site.email && !site.contact) {
      lines.push(
        site.requests ? t.ask + " · " + t.requestNote : tr(
          "No direct contact is listed yet.",
          "ยังไม่มีช่องทางติดต่อโดยตรง",
          "尚未提供直接联系方式。",
          "Контактные данные пока не указаны.",
        ),
      );
      book = site.requests;
    }
    add(lines.join("\n") || t.chatContact);
  }
  return {
    text: sections.join("\n\n"),
    links,
    stay,
    book,
    contact: contact && site.inquiries,
  };
}
