import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CircleOff,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { copy, langs, villas } from "@/lib/content";

function Block({ title, help, children }) {
  return (
    <section className="box">
      <h2>{title}</h2>
      {help && <p className="explain">{help}</p>}
      <div className="controls">{children}</div>
    </section>
  );
}
function Field({
  label,
  value,
  onChange,
  wide,
  multiline,
  hint,
  type = "text",
  ...props
}) {
  const Component = multiline ? "textarea" : "input";
  return (
    <label className={wide ? "full" : ""}>
      {label}
      <Component
        type={multiline ? undefined : type}
        rows={multiline || undefined}
        value={value ?? ""}
        onChange={(e) =>
          onChange(
            type === "number" && e.target.value !== ""
              ? Number(e.target.value)
              : e.target.value,
          )
        }
        {...props}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Switch({ label, value, onChange, help, disabled }) {
  return (
    <label className="switch">
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        disabled={disabled}
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs">
      {Object.entries(items).map(([key, name]) => (
        <button
          type="button"
          key={key}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
const bind = (data, update) => (name) => ({
  value: data[name],
  onChange: (v) => update({ [name]: v }),
});

export function General({ site, update }) {
  const item = bind(site, update);
  return (
    <>
      <Block
        title="หน้าหลัก"
        help="กำหนดหน้าที่ผู้เข้าชมจะเห็นครั้งแรก ผู้ที่เคยเลือกภาษาจะยังใช้ภาษาที่บันทึกไว้"
      >
        <Field label="ชื่อเว็บไซต์" required maxLength={50} {...item("brand")} />
        <label>
          ภาษาเริ่มต้น
          <select
            value={site.language}
            onChange={(e) => update({ language: e.target.value })}
          >
            {Object.entries(langs).map(([key, name]) => (
              <option value={key} key={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div className="full layout-options-admin">
          <span>รูปแบบหน้าแรก</span>
          <Tabs
            items={{
              signature: "Signature",
              terrace: "Terrace",
              gallery: "Gallery",
            }}
            {...item("layout")}
          />
        </div>
        <Switch label="ให้ผู้เข้าชมสลับรูปแบบหน้าเว็บ" {...item("picker")} />
        <Switch
          label="เก็บสถิติการใช้งาน"
          help="นับเหตุการณ์รวมรายวัน ไม่บันทึกข้อความแชทลงในกราฟ"
          {...item("analytics")}
        />
      </Block>
      <Block
        title="ติดต่อทีมวิลล่า"
        help="ข้อมูลนี้เปิดเผยต่อสาธารณะในหน้าต่างแชท เว้นว่างเพื่อซ่อน"
      >
        <Field label="อีเมล" type="email" maxLength={254} {...item("email")} />
        <Field
          label="เบอร์โทรศัพท์"
          type="tel"
          maxLength={28}
          {...item("phone")}
        />
        <Field
          label="ลิงก์ LINE หรือ WhatsApp"
          type="url"
          placeholder="https://…"
          wide
          {...item("contact")}
        />
        <Field
          label="เวลาทำการของทีมงาน (เวลาไทย)"
          wide
          placeholder="เช่น ทุกวัน 09:00 – 18:00"
          maxLength={180}
          {...item("hours")}
        />
        <Switch
          label="ให้ลูกค้าฝากข้อความถึงพนักงาน"
          help="ข้อความและอีเมลจะไปที่เมนูข้อความฝากถึงทีม ทีมงานตอบกลับเองทางอีเมล ข้อมูลส่วนนี้จะไม่ส่งไปยัง Gemini"
          {...item("inquiries")}
        />
      </Block>
      <Block title="การเข้าพัก">
        <Switch
          label="เปิดรับคำขอเข้าพัก"
          help="ทีมงานตรวจและยืนยันคำขอแต่ละรายการ ไม่มีการตัดเงินออนไลน์"
          {...item("requests")}
        />
        <Field label="เวลาเช็กอิน" type="time" {...item("checkIn")} />
        <Field label="เวลาเช็กเอาต์" type="time" {...item("checkOut")} />
      </Block>
    </>
  );
}
const groups = {
  หน้าแรก: {
    heroA: "พาดหัวบรรทัดแรก",
    heroB: "พาดหัวบรรทัดที่สอง",
    intro: "ข้อความแนะนำ",
    island: "สถานที่",
    check: "ปุ่มตรวจวันว่าง",
    explore: "ปุ่มดูวิลล่า",
    collection: "หัวข้อส่วนวิลล่า",
    collectionIntro: "คำอธิบายวิลล่ารวม",
    terraceTitle: "หัวข้อ Terrace",
    terraceIntro: "คำอธิบาย Terrace",
    galleryTitle: "หัวข้อ Gallery",
  },
  รายละเอียดวิลล่า: {
    area0: "ทำเลวิลล่า 1",
    villaHead0: "หัวข้อวิลล่า 1",
    desc0: "รายละเอียดวิลล่า 1",
    area1: "ทำเลวิลล่า 2",
    villaHead1: "หัวข้อวิลล่า 2",
    desc1: "รายละเอียดวิลล่า 2",
    policies: "เงื่อนไขเข้าพักและการยกเลิก",
  },
  บริการและแชท: {
    services: "หัวข้อบริการ",
    chef: "เชฟ",
    chefText: "รายละเอียดเชฟ",
    event: "กิจกรรม",
    eventText: "รายละเอียดกิจกรรม",
    transfer: "รถรับส่ง",
    transferText: "รายละเอียดรถรับส่ง",
    chatTitle: "ชื่อหน้าต่างแชท",
    chatWelcome: "คำทักทายในแชท",
  },
  เรื่องราวและบทความ: {
    storyText: "เกี่ยวกับเรา",
    article1: "หัวข้อบทความ 1",
    article1body: "บทความ 1",
    article2: "หัวข้อบทความ 2",
    article2body: "บทความ 2",
  },
};
export function Content({ site, update }) {
  const [lang, setLang] = useState(site.language);
  const defaults = copy(lang),
    current = site.copy[lang] || {};
  return (
    <>
      <Tabs items={langs} value={lang} onChange={setLang} />
      {Object.entries(groups).map(([title, fields], index) => (
        <Block
          title={title}
          key={title}
          help={
            index === 0
              ? "เว้นว่างเพื่อใช้ข้อความเดิมที่แสดงเป็นสีจาง สามารถบันทึกการเปลี่ยนแปลงหลายภาษาพร้อมกันได้"
              : ""
          }
        >
          {Object.entries(fields).map(([name, label]) => {
            const long =
              (defaults[name] || "").length > 65 ||
              name === "policies" ||
              name.endsWith("body");
            return (
              <Field
                key={name}
                label={label}
                placeholder={defaults[name] || ""}
                value={current[name] || ""}
                wide={long}
                multiline={long ? 3 : undefined}
                maxLength={long ? 1800 : 180}
                onChange={(v) =>
                  update({
                    copy: { ...site.copy, [lang]: { ...current, [name]: v } },
                  })
                }
              />
            );
          })}
        </Block>
      ))}
    </>
  );
}
export function Villas({ site, update }) {
  const [id, setId] = useState("rung");
  const v = site.villas[id],
    base = villas.find((v) => v.id === id);
  const patch = (diff) =>
    update({ villas: { ...site.villas, [id]: { ...v, ...diff } } });
  const field = bind(v, patch);
  const changeDate = (i, diff) =>
    patch({
      closed: v.closed.map((b, j) => (i === j ? { ...b, ...diff } : b)),
    });
  return (
    <>
      <Tabs
        items={Object.fromEntries(
          Object.entries(site.villas).map(([id, v]) => [id, v.name]),
        )}
        value={id}
        onChange={setId}
      />
      <Block
        title="รายละเอียดและราคา"
        help="ระบุราคาสุทธิเป็นบาท รวมภาษีที่เกี่ยวข้อง ค่าบริการต่อการเข้าพักจะบวกครั้งเดียว"
      >
        <Field label="ชื่อวิลล่า" required wide maxLength={64} {...field("name")} />
        {[
          ["rate", "ราคาต่อคืน (บาท)", 1000000],
          ["fee", "ค่าบริการต่อการเข้าพัก (บาท)", 1000000],
          ["minimum", "จำนวนคืนขั้นต่ำ", 365],
          ["capacity", "ผู้เข้าพักสูงสุด", 50],
          ["beds", "ห้องนอน", 30],
        ].map(([name, label, max]) => (
          <Field
            key={name}
            label={label}
            type="number"
            required
            min={name === "fee" ? 0 : 1}
            max={max}
            step={1}
            {...field(name)}
          />
        ))}
      </Block>
      <Block
        title="ที่ตั้งและการเดินทาง"
        help="แชทใช้ข้อมูลของวิลล่าที่เลือก ให้ระบุเฉพาะข้อมูลที่เผยแพร่ได้ หากไม่มีที่อยู่และหมุด ระบบจะแสดงแผนที่ระดับย่าน"
      >
        <Field
          label="ที่อยู่สำหรับลูกค้า"
          wide
          maxLength={350}
          {...field("address")}
        />
        <Field
          label="ลิงก์หมุด Google Maps"
          type="url"
          wide
          maxLength={700}
          placeholder="https://maps.app.goo.gl/…"
          hint="ใช้ลิงก์แชร์จาก Google Maps เท่านั้น"
          {...field("mapUrl")}
        />
        <Field
          label="ขับรถจากสนามบินภูเก็ตโดยประมาณ (นาที)"
          type="number"
          min={1}
          max={600}
          step={1}
          wide
          {...field("airportMinutes")}
        />
        <Field
          label="วิธีเดินทางและจุดสังเกต"
          multiline={3}
          maxLength={700}
          wide
          {...field("directions")}
        />
      </Block>
      <Block
        title="ปิดรับจองเป็นช่วง"
        help="ปิดคืนแรกจนถึงคืนก่อนวันเปิดรับ วันที่ยืนยันจองแล้วจะปิดอัตโนมัติ"
      >
        {v.closed.length === 0 && (
          <p className="full explain">ยังไม่มีช่วงที่ปิดเอง</p>
        )}
        {v.closed.map((b, i) => (
          <div key={i} className="close-dates full">
            <Field
              type="date"
              label="คืนแรกที่ปิด"
              required
              value={b.start}
              onChange={(start) => changeDate(i, { start })}
            />
            <Field
              type="date"
              label="วันเปิดรับอีกครั้ง"
              required
              value={b.end}
              min={b.start}
              onChange={(end) => changeDate(i, { end })}
            />
            <button
              type="button"
              className="secondary"
              aria-label="ลบช่วงวัน"
              onClick={() =>
                patch({ closed: v.closed.filter((_, j) => j !== i) })
              }
            >
              <Trash2 size={17} />
            </button>
            {b.start && b.end && b.start >= b.end && (
              <small className="full">วันเปิดรับต้องอยู่หลังคืนแรกที่ปิด</small>
            )}
          </div>
        ))}
        <button
          type="button"
          className="secondary"
          onClick={() =>
            patch({ closed: [...v.closed, { start: "", end: "" }] })
          }
        >
          <Plus size={16} /> เพิ่มช่วงวัน
        </button>
      </Block>
      <Block
        title="รูปภาพ"
        help="ใส่ URL แบบ https จากที่จัดเก็บภาพของคุณ เว้นว่างเพื่อใช้ภาพเดิม"
      >
        <img
          className="photo-sample full"
          src={v.photo || base.photo}
          alt={v.name}
        />
        {[
          ["photo", "ภาพหลัก"],
          ["terrace", "ภาพสระว่ายน้ำ"],
          ["collection", "ภาพการ์ดหน้าแรก"],
        ].map(([k, label]) => (
          <Field
            key={k}
            label={label}
            placeholder={base[k] || "/images/" + id + "-collection.webp"}
            {...field(k)}
          />
        ))}
        {v.rooms.map((url, i) => (
          <Field
            key={i}
            label={
              ["ห้องนั่งเล่น", "ห้องนอน", id === "rung" ? "ห้องอาหาร" : "สวน"][i]
            }
            placeholder={base.rooms[i]}
            value={url}
            onChange={(u) =>
              patch({ rooms: v.rooms.map((r, j) => (i === j ? u : r)) })
            }
          />
        ))}
      </Block>
    </>
  );
}
export function Chat({
  site,
  assistant,
  update,
  configured,
  remove,
  apiKey,
  changeKey,
  toggleRemove,
  test,
}) {
  const field = bind(assistant, update);
  const faq = assistant.faq || [];
  const changeFaq = (i, diff) =>
    update({ faq: faq.map((f, j) => (i === j ? { ...f, ...diff } : f)) });
  return (
    <>
      <Block
        title="การเชื่อมต่อ Gemini"
        help="คีย์ถูกเก็บใน Supabase Vault เว็บจะแสดงเพียงสถานะการตั้งค่า"
      >
        <div className="key-state full">
          {configured && !remove ? (
            <>
              <Check size={18} /> บันทึกคีย์แล้ว
            </>
          ) : (
            <>
              <CircleOff size={18} /> {remove ? "กำลังจะลบคีย์" : "ยังไม่มีคีย์"}
            </>
          )}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google AI Studio <ArrowUpRight size={15} />
          </a>
        </div>
        <Field
          label="Gemini API key"
          type="password"
          wide
          autoComplete="new-password"
          value={apiKey}
          disabled={remove}
          placeholder={configured ? "เว้นว่างเพื่อใช้คีย์เดิม" : "วางคีย์สำหรับเว็บนี้"}
          onChange={changeKey}
          minLength={20}
          maxLength={512}
        />
        <Field
          label="ชื่อโมเดล"
          required
          {...field("model")}
          pattern="gemini-[a-z0-9.\-]+"
        />
        <Field
          label="จำนวนคำถามสูงสุดต่อวัน"
          type="number"
          required
          min={1}
          max={10000}
          {...field("dailyLimit")}
        />
        <div className="full">
          <button
            type="button"
            className="secondary"
            disabled={remove || (!apiKey.trim() && !configured)}
            onClick={test}
          >
            <Zap size={16} /> ทดสอบการเชื่อมต่อ
          </button>
          <small>การทดสอบส่งข้อความสั้น ๆ ถึง Gemini และใช้โควตา API ของบัญชีนี้</small>
        </div>
        <Switch
          label="เปิดแชท AI"
          help="ใช้ Gemini ตีความคำถามและบริบทล่าสุด ปุ่มหัวข้อด่วนตอบจากข้อมูลในระบบโดยตรง เมื่อปิดจะแสดงช่องทางติดต่อแทน"
          disabled={remove}
          {...field("enabled")}
        />
        {configured && (
          <Switch label="ลบคีย์เมื่อบันทึก" value={remove} onChange={toggleRemove} />
        )}
      </Block>
      <Block
        title="ข้อมูลที่แชทใช้ตอบลูกค้า"
        help="ระบบตรวจปฏิทิน วันปิด ราคาสุทธิ และจำนวนผู้พักจากข้อมูลปัจจุบัน คำถามนอกเรื่องจะไม่ได้รับคำตอบ แชทไม่สามารถจองแทนลูกค้าได้"
      >
        <div className="full chat-coverage">
          {[
            [
              "ช่องทางติดต่อ",
              site.phone || site.email || site.contact,
              "ตั้งค่าเว็บไซต์",
            ],
            ["เวลาทำการ", site.hours, "ตั้งค่าเว็บไซต์"],
            [
              "เวลาเช็กอินและเช็กเอาต์",
              site.checkIn && site.checkOut,
              "ตั้งค่าเว็บไซต์",
            ],
            ...Object.values(site.villas).flatMap((v) => [
              [v.name + " · หมุด Google Maps", v.mapUrl, "วิลล่าและราคา"],
              [v.name + " · เวลาจากสนามบิน", v.airportMinutes, "วิลล่าและราคา"],
            ]),
          ].map(([label, ready, where], i) => (
            <div key={i}>
              <span>{label}</span>
              <small>{ready ? "✓ พร้อมใช้" : "เพิ่มที่ " + where}</small>
            </div>
          ))}
        </div>
      </Block>
      <Block
        title="คำถามที่พบบ่อย"
        help="เพิ่มข้อมูลที่ลูกค้าอ่านได้ เช่น ที่จอดรถ สัตว์เลี้ยง หรือบริการเสริม Gemini จะจับคู่คำถามกับคำตอบที่บันทึกไว้ และใช้ภาษาตามที่คุณเขียน สูงสุด 30 ข้อ"
      >
        {faq.map((entry, i) => (
          <div key={i} className="full faq-edit">
            <Field
              label={"คำถาม " + (i + 1)}
              required
              maxLength={180}
              value={entry.question}
              onChange={(question) => changeFaq(i, { question })}
            />
            <Field
              label="คำตอบสำหรับลูกค้า"
              required
              multiline={3}
              maxLength={1000}
              value={entry.answer}
              onChange={(answer) => changeFaq(i, { answer })}
            />
            <button
              type="button"
              className="secondary"
              onClick={() => update({ faq: faq.filter((_, j) => i !== j) })}
            >
              <Trash2 size={15} /> ลบข้อ {i + 1}
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secondary"
          disabled={faq.length >= 30}
          onClick={() =>
            update({ faq: [...faq, { question: "", answer: "" }] })
          }
        >
          <Plus size={15} /> เพิ่มคำถาม
        </button>
      </Block>
      <Block
        title="แนวทางสำหรับผู้ช่วย"
        help="ระบุคำเรียกอื่นของวิลล่าหรือวิธีแยกหัวข้อสำหรับ Gemini ข้อมูลที่ต้องการให้ลูกค้าได้รับให้เพิ่มในคำถามที่พบบ่อย"
      >
        <Field
          label="คำแนะนำในการตีความคำถาม"
          multiline={8}
          wide
          maxLength={3500}
          placeholder="เช่น เมื่อลูกค้าถามถึงบ้านบนเนิน ให้เลือก Villa Rung Arun"
          hint="ใส่เฉพาะข้อมูลที่ผู้เข้าพักอ่านได้ ห้ามใส่รหัสผ่านหรือข้อมูลลูกค้า"
          {...field("prompt")}
        />
      </Block>
    </>
  );
}
export function Seo({ site, update }) {
  const { seo } = site;
  const field = bind(seo, (diff) => update({ seo: { ...seo, ...diff } }));
  return (
    <>
      <Block
        title="ผลการค้นหา"
        help="ปรับชื่อเว็บไซต์และข้อความบนหน้าผลการค้นหา หน้าวิลล่าแต่ละหลังจะใช้ชื่อและคำอธิบายของวิลล่านั้น"
      >
        <Field
          label="ชื่อหน้าแรก"
          wide
          required
          maxLength={110}
          hint={seo.title.length + " / 110"}
          {...field("title")}
        />
        <Field
          label="คำอธิบาย"
          wide
          required
          multiline={3}
          maxLength={320}
          hint={seo.description.length + " / 320"}
          {...field("description")}
        />
        <Field
          label="โดเมนหลัก (Canonical URL)"
          type="url"
          required
          wide
          hint="ใช้โดเมน https ของเว็บจริง ไม่ใส่เส้นทางย่อย"
          {...field("url")}
        />
        <Field label="รูปภาพเมื่อแชร์ (Open Graph)" wide {...field("image")} />
        <div className="snippet full">
          {seo.image && <img alt="" src={seo.image} />}
          <div>
            <small>{seo.url}</small>
            <strong>{seo.title}</strong>
            <p>{seo.description}</p>
          </div>
        </div>
      </Block>
      <Block title="การจัดทำดัชนี">
        <Switch
          label="อนุญาตให้เครื่องมือค้นหาจัดทำดัชนี"
          help="เปิดหลังตรวจชื่อ ราคาและนโยบายแล้ว ระบบจะเพิ่มหน้าหลักและหน้าวิลล่าลงใน Sitemap โดยเว้นหน้าผู้ดูแล"
          {...field("index")}
        />
        <Field
          label="รหัสยืนยัน Google Search Console"
          hint="กรอกเฉพาะค่า content ของแท็กยืนยันเว็บไซต์"
          wide
          {...field("verification")}
        />
        <div className="full doc-links">
          <a href="/sitemap.xml" target="_blank">
            Sitemap ↗
          </a>
          <a href="/robots.txt" target="_blank">
            Robots.txt ↗
          </a>
        </div>
      </Block>
    </>
  );
}
