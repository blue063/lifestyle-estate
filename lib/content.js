export const langs = { en: "English", th: "ไทย", zh: "简体中文", ru: "Русский" };
export const locales = { en: "en-GB", th: "th-TH", zh: "zh-CN", ru: "ru-RU" };
export const villas = [
 { id:"rung", name:"Villa Rung Arun", area:"Ao Po", beds:6, capacity:13, rate:24000, photo:"/images/rung-arun.webp", terrace:"/images/rung-0.webp", rooms:["/images/rung-1.webp","/images/rung-2.webp","/images/rung-3.webp"],
  gallery:[
   ["/images/rung-g01.webp",{en:"Aerial view over Ao Po Bay",th:"มุมสูงเหนืออ่าวปอ",zh:"奥波湾航拍",ru:"Вид сверху на залив Ао По"}],
   ["/images/rung-g02.webp",{en:"Pool deck with sea view",th:"ลานสระพร้อมวิวทะเล",zh:"海景泳池露台",ru:"Терраса у бассейна с видом на море"}],
   ["/images/rung-g03.webp",{en:"Sea-view sala",th:"ศาลาชมวิวทะเล",zh:"海景凉亭",ru:"Беседка с видом на море"}],
   ["/images/rung-g04.webp",{en:"Teak bar",th:"บาร์ไม้สัก",zh:"柚木吧台",ru:"Бар из тика"}],
   ["/images/rung-g05.webp",{en:"Master suite lounge",th:"มุมนั่งเล่นในห้องนอนใหญ่",zh:"主卧休息区",ru:"Гостиная в главной спальне"}],
   ["/images/rung-g06.webp",{en:"Master bathroom",th:"ห้องน้ำในห้องนอนใหญ่",zh:"主卧浴室",ru:"Ванная главной спальни"}],
   ["/images/rung-g07.webp",{en:"Garden and sala",th:"สนามหญ้าและศาลา",zh:"花园与凉亭",ru:"Сад и беседка"}],
   ["/images/rung-g08.webp",{en:"Outdoor dining at dusk",th:"โต๊ะอาหารกลางแจ้งยามเย็น",zh:"黄昏户外用餐区",ru:"Ужин на открытом воздухе на закате"}],
   ["/images/rung-g09.webp",{en:"Living room at dusk",th:"ห้องนั่งเล่นยามค่ำ",zh:"黄昏时分的起居室",ru:"Гостиная вечером"}],
   ["/images/rung-g10.webp",{en:"Pool at dusk",th:"สระว่ายน้ำยามค่ำ",zh:"黄昏泳池",ru:"Бассейн вечером"}],
   ["/images/rung-g11.webp",{en:"The villa at twilight",th:"วิลล่ายามพลบค่ำ",zh:"暮色中的别墅",ru:"Вилла в сумерках"}]
  ] },
 { id:"rapee", name:"Villa Arun Rapee", area:"Surin", beds:4, capacity:8, rate:18000, photo:"/images/arun-rapee.webp", terrace:"/images/rapee-0.webp", rooms:["/images/rapee-1.webp","/images/rapee-2.webp","/images/rapee-3.webp"],
  gallery:[
   ["/images/rapee-g01.webp",{en:"Aerial view",th:"มุมสูง",zh:"航拍",ru:"Вид сверху"}],
   ["/images/rapee-g02.webp",{en:"Infinity pool",th:"สระอินฟินิตี้",zh:"无边泳池",ru:"Инфинити-бассейн"}],
   ["/images/rapee-g03.webp",{en:"Poolside sala",th:"ศาลาริมสระ",zh:"池畔凉亭",ru:"Беседка у бассейна"}],
   ["/images/rapee-g04.webp",{en:"Outdoor dining",th:"โต๊ะอาหารกลางแจ้ง",zh:"户外用餐区",ru:"Обеденная зона на открытом воздухе"}],
   ["/images/rapee-g05.webp",{en:"Kitchen and breakfast bar",th:"ห้องครัวและบาร์",zh:"厨房与早餐吧台",ru:"Кухня и барная стойка"}],
   ["/images/rapee-g06.webp",{en:"Bedroom with pool view",th:"ห้องนอนวิวสระ",zh:"泳池景观卧室",ru:"Спальня с видом на бассейн"}],
   ["/images/rapee-g07.webp",{en:"Carved teak bathroom",th:"ห้องน้ำไม้สักแกะสลัก",zh:"雕花柚木浴室",ru:"Ванная с резным тиком"}],
   ["/images/rapee-g08.webp",{en:"A Thai welcome",th:"การต้อนรับแบบไทย",zh:"泰式迎宾",ru:"Тайское приветствие"}],
   ["/images/rapee-g09.webp",{en:"Sala at sunset",th:"ศาลายามเย็น",zh:"日落时分的凉亭",ru:"Беседка на закате"}],
   ["/images/rapee-g10.webp",{en:"Pool at dusk",th:"สระว่ายน้ำยามค่ำ",zh:"黄昏泳池",ru:"Бассейн вечером"}],
   ["/images/rapee-g11.webp",{en:"The villa at twilight",th:"วิลล่ายามพลบค่ำ",zh:"暮色中的别墅",ru:"Вилла в сумерках"}],
   ["/images/rapee-g12.webp",{en:"Sunset over the Andaman Sea",th:"พระอาทิตย์ตกทะเลอันดามัน",zh:"安达曼海日落",ru:"Закат над Андаманским морем"}]
  ] }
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
