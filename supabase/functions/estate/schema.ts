import { z } from "npm:zod@4.6.7";

const string = (max: number) => z.string().trim().max(max);
const field = (max: number) => string(max).min(1);
const count = (max: number) => z.int().min(1).max(max);
const day = z.iso.date();
const lang = z.enum(["en", "th", "zh", "ru"]);
const id = z.enum(["rung", "rapee"]);
const room = id.or(z.literal("")).default("");
const textKeys = [
  "heroA",
  "heroB",
  "intro",
  "island",
  "check",
  "explore",
  "collection",
  "collectionIntro",
  "terraceTitle",
  "terraceIntro",
  "galleryTitle",
  "storyText",
  "article1",
  "article1body",
  "article2",
  "article2body",
  "services",
  "chef",
  "chefText",
  "event",
  "eventText",
  "transfer",
  "transferText",
  "area0",
  "area1",
  "villaHead0",
  "villaHead1",
  "desc0",
  "desc1",
  "chatWelcome",
  "chatTitle",
  "policies",
] as const;
const localized = z.partialRecord(z.enum(textKeys), string(1800));
const secureUrl = z.url({ protocol: /^https$/ }).max(700).refine((s) => {
  if (!URL.canParse(s)) return false;
  const u = new URL(s);
  return !u.username && !u.password;
});
const mapLink = secureUrl.refine((s) => {
  if (!URL.canParse(s)) return false;
  const u = new URL(s);
  return !u.port && (
    (["www.google.com", "google.com", "www.google.co.th", "google.co.th"]
      .includes(u.hostname) &&
      /^\/maps(?:\/|$)/.test(u.pathname)) ||
    (["maps.google.com", "maps.google.co.th"].includes(u.hostname) &&
      (u.pathname === "/" || /^\/maps(?:\/|$)/.test(u.pathname))) ||
    (u.hostname === "maps.app.goo.gl" && /^\/[\w-]+\/?$/.test(u.pathname)) ||
    (u.hostname === "goo.gl" && /^\/maps\/[\w-]+\/?$/.test(u.pathname))
  );
});
const image = secureUrl.or(z.string().regex(/^\/images\/[a-z0-9-]+\.webp$/)).or(
  z.literal(""),
);
const settingsFor = (
  name: string,
  beds: number,
  capacity: number,
  rate: number,
) =>
  z.object({
    name: field(64).default(name),
    beds: count(30).default(beds),
    capacity: count(50).default(capacity),
    rate: count(1000000).default(rate),
    fee: z.int().min(0).max(1000000).default(0),
    minimum: count(365).default(1),
    address: string(350).default(""),
    mapUrl: mapLink.or(z.literal("")).default(""),
    airportMinutes: count(600).or(z.literal("")).default(""),
    directions: string(700).default(""),
    photo: image.default(""),
    terrace: image.default(""),
    collection: image.default(""),
    rooms: z.array(image).length(3).default(["", "", ""]),
    closed: z.array(
      z.object({ start: day, end: day }).refine((s) => s.start < s.end),
    ).max(150).default([]),
  }).prefault({});
export const siteSchema = z.object({
  brand: field(50).default("Lifestyle Estate"),
  language: lang.default("en"),
  layout: z.enum(["signature", "gallery", "terrace"]).default("signature"),
  picker: z.boolean().default(true),
  analytics: z.boolean().default(true),
  requests: z.boolean().default(true),
  email: z.email().max(254).or(z.literal("")).default(""),
  phone: z.string().trim().regex(/^[+0-9 ()-]{6,28}$/).or(z.literal(""))
    .default(""),
  contact: secureUrl.or(z.literal("")).default(""),
  hours: string(180).default(""),
  inquiries: z.boolean().default(true),
  checkIn: z.iso.time({ precision: -1 }).or(z.literal("")).default(""),
  checkOut: z.iso.time({ precision: -1 }).or(z.literal("")).default(""),
  seo: z.object({
    title: field(110).default("Lifestyle Estate | Private Villas in Phuket"),
    description: field(320).default(
      "Explore two private Phuket villas and plan your stay.",
    ),
    url: secureUrl.refine((s) =>
      URL.canParse(s) && new URL(s).href === new URL(s).origin + "/"
    )
      .default("https://lifestyle-estate.vercel.app/"),
    image: image.default("/images/rung-0.webp"),
    index: z.boolean().default(false),
    verification: z.string().regex(/^[a-zA-Z0-9_-]{0,160}$/).default(""),
  }).prefault({}),
  copy: z.partialRecord(lang, localized).default({}),
  villas: z.object({
    rung: settingsFor("Villa Rung Arun", 6, 13, 24000),
    rapee: settingsFor("Villa Arun Rapee", 4, 8, 18000),
  }).prefault({}),
});
export const assistantSchema = z.object({
  enabled: z.boolean().default(false),
  model: z.string().regex(/^gemini-[a-z0-9.-]{2,64}$/).default(
    "gemini-3.1-flash-lite",
  ),
  prompt: string(3500).default(""),
  faq: z.array(z.object({ question: field(180), answer: field(1000) })).max(30)
    .default([]),
  dailyLimit: count(10000).default(100),
});
export type Site = z.infer<typeof siteSchema>;
export type Assistant = z.infer<typeof assistantSchema>;
const language = lang.default("en");
const newKey = z.string().trim().min(20).max(512).regex(/^[\x21-\x7e]+$/)
  .optional();
export const shortcuts = [
  "chatDates",
  "chatRates",
  "chatHours",
  "chatMap",
  "chatContact",
  "chatServices",
] as const;
const visitor = z.string().regex(/^[0-9a-f]{64}$/);
const older = z.number().int().positive().safe().optional();
const chatId = z.uuid();
export const actions = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("event"),
    event: z.enum(["page", "villa", "search", "open_chat"]),
    villa: room,
    lang: language,
  }),
  z.object({
    action: z.literal("chat"),
    visitor: visitor.optional(),
    messageId: chatId.optional(),
    handoff: z.boolean().default(false),
    lang: language,
    topic: string(180).default(""),
    shortcut: z.enum(shortcuts).optional(),
    stay: z.object({
      start: day.or(z.literal("")),
      end: day.or(z.literal("")),
      guests: z.int().min(0).max(50),
      villa: id.or(z.literal("any")),
    }).optional(),
    villa: room,
    messages: z.array(
      z.object({ role: z.enum(["user", "model"]), text: field(1500) }),
    ).min(1).max(9)
      .refine((ms) =>
        ms.length % 2 === 1 &&
        ms.every((m, i) => m.role === (i % 2 ? "model" : "user"))
      ),
  }),
  z.object({ action: z.literal("visitorRoom"), visitor, before: older }),
  z.object({
    action: z.literal("rooms"),
    page: z.int().min(0).max(100000).default(0),
    filter: z.enum(["all", "unread", "ai", "waiting", "staff", "closed"])
      .default("all"),
    search: string(100).default(""),
  }),
  z.object({ action: z.literal("room"), id: chatId, before: older }),
  z.object({
    action: z.literal("readRoom"),
    id: chatId,
    through: z.int().positive(),
  }),
  z.object({
    action: z.literal("mode"),
    id: chatId,
    mode: z.enum(["ai", "staff", "closed"]),
    revision: z.int().nonnegative(),
  }),
  z.object({
    action: z.literal("reply"),
    id: chatId,
    messageId: chatId,
    text: field(1500),
  }),
  z.object({ action: z.literal("chatStaff") }),
  z.object({
    action: z.literal("addStaff"),
    email: z.email().max(254).toLowerCase(),
  }),
  z.object({ action: z.literal("removeStaff"), id: z.uuid() }),
  z.object({ action: z.literal("pushKey") }),
  z.object({
    action: z.literal("pushDevice"),
    endpoint: z.url({ protocol: /^https$/ }).max(2048),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("inquiry"),
    email: z.email().max(254),
    message: field(1200),
    consent: z.literal(true),
    villa: room,
  }),
  z.object({
    action: z.literal("inbox"),
    page: z.int().min(0).max(50000).default(0),
  }),
  z.object({
    action: z.literal("handled"),
    id: z.uuid(),
    done: z.boolean(),
  }),
  z.object({
    action: z.literal("request"),
    lang: language,
    villa: id,
    start: day,
    end: day,
    guests: count(50),
    name: field(100),
    email: z.email().max(254),
    total: count(366000000),
    consent: z.literal(true),
  }),
  z.object({
    action: z.literal("dashboard"),
    days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30),
    page: z.int().min(0).max(50000).default(0),
  }),
  z.object({
    action: z.literal("save"),
    revision: count(2147483647),
    site: siteSchema,
    assistant: assistantSchema,
    key: newKey,
    removeKey: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("test"),
    assistant: assistantSchema,
    key: newKey,
  }),
  z.object({
    action: z.literal("status"),
    id: z.uuid(),
    status: z.enum(["new", "contacted", "confirmed", "declined", "cancelled"]),
  }),
]);

export type Action = z.infer<typeof actions>;
export type ChatQuery = Extract<z.infer<typeof actions>, { action: "chat" }>;
export class Failure extends Error {
  constructor(public status: number, code: string) {
    super(code);
  }
}
export function quote(
  site: Site,
  villa: "rung" | "rapee",
  start: string,
  end: string,
  guests: number,
  today: string,
) {
  const v = site.villas[villa];
  const n = (Date.parse(end) - Date.parse(start)) / 86400000;
  if (
    !Number.isInteger(n) || start < today || n < v.minimum || n > 365 ||
    guests > v.capacity ||
    v.closed.some((b) => b.start < end && b.end > start)
  ) throw new Failure(409, "unavailable");
  return n * v.rate + v.fee;
}

export async function generate(
  key: string,
  assistant: Assistant,
  instruction: string,
  messages: { role: "model" | "user"; text: string }[],
  responseJsonSchema?: object,
) {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${assistant.model}:generateContent`;
  const response = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruction }] },
      contents: messages.map(({ role, text }) => ({ role, parts: [{ text }] })),
      generationConfig: responseJsonSchema
        ? {
          maxOutputTokens: 1400,
          responseMimeType: "application/json",
          responseJsonSchema,
        }
        : { maxOutputTokens: 850 },
    }),
  }).catch(() => {
    throw new Failure(503, "provider");
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Failure(
      502,
      response.status === 429
        ? "quota"
        : response.status === 404
        ? "model"
        : [400, 401, 403].includes(response.status)
        ? "credentials"
        : "provider",
    );
  }
  const data = await response.json();
  const answer = data?.candidates?.[0]?.content?.parts?.filter((
    p: { thought?: boolean },
  ) => !p.thought)
    .map((p: { text: string }) => p.text).join("").trim();
  if (!answer) throw new Failure(502, "no_answer");
  return answer.slice(0, 1500);
}
