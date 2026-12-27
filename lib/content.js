export const langs = { en: "English", th: "ไทย", zh: "简体中文", ru: "Русский" };
export const locales = { en: "en-GB", th: "th-TH", zh: "zh-CN", ru: "ru-RU" };
export const villas = [
 { id:"rung", name:"Villa Rung Arun", area:"Ao Po", beds:6, capacity:13, rate:24000, photo:"/images/rung-arun.webp", terrace:"/images/rung-0.webp", rooms:["/images/rung-1.webp","/images/rung-2.webp","/images/rung-3.webp"] },
 { id:"rapee", name:"Villa Arun Rapee", area:"Surin", beds:4, capacity:8, rate:18000, photo:"/images/arun-rapee.webp", terrace:"/images/rapee-0.webp", rooms:["/images/rapee-1.webp","/images/rapee-2.webp","/images/rapee-3.webp"] }
];
export { copy, websiteCopy, areas } from "../supabase/functions/_shared/website.js";
export function dayKey(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return [y,m,d].join("-");}
export function nextDay(key){const d=new Date(key+"T12:00:00");d.setDate(d.getDate()+1);return dayKey(d);}
export function nightsBetween(start,end){return Math.round((Date.parse(end+"T12:00:00Z")-Date.parse(start+"T12:00:00Z"))/86400000);}
export function phuketToday(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Bangkok"}).format(new Date());}
export function blocked(villa,date){return villa.closed?.some(b=>b.start<=date&&b.end>date)||false;}
export function available(villa,start,end,guests){
 const n=nightsBetween(start,end);
 return guests<=villa.capacity&&n>=(villa.minimum||1)&&n<=365&&!villa.closed?.some(b=>b.start<end&&b.end>start);
}
export function rate(v,lang){return new Intl.NumberFormat(locales[lang],{style:"currency",currency:"THB",maximumFractionDigits:0}).format(v);}
