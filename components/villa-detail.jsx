"use client";
import { useEffect, useRef, useState } from "react";
import { AreaChart, BedDouble, ChevronLeft, ChevronRight, Play, UsersRound, Waves } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { areas, available, nightsBetween, rate } from "@/lib/content";
import { SearchFields, StayCalendar } from "./search-fields";
import { Panel } from "./ui/dialog";
import { Button } from "./ui/button";
import { useEstate } from "./site-context";
import { VillaTour } from "./movement";

export function VillaDetail({villa, t, lang, today, search, setSearch, onBook, layout}) {
  const {site}=useEstate();
  const [photo,setPhoto]=useState(0);
  const [viewer,setViewer]=useState(null);
  const opener=useRef(null),tour=useRef(null),thumbs=useRef(null);
  const reduced=useReducedMotion();
  const first=villa.id==="rung";
  const location=first?t.area0:t.area1;
  const pictures=[
    [villa.photo,t.overview],[villa.rooms[0],t.living],[villa.rooms[1],t.sleep],
    [villa.rooms[2],first?t.dining:t.garden],[villa.terrace,t.terrace]
  ];
  const shots=[...pictures,...(villa.gallery||[]).map(([src,label])=>[src,label[lang]||label.en])];
  const thumb=src=>src.startsWith("/images/")?src.replace("/images/","/images/thumbs/"):src;
  const scoped={...search,villa:villa.id};
  const nights=nightsBetween(scoped.start,scoped.end);
  const rateLabel=Number.isFinite(nights)&&nights>0&&scoped.start>=today?
    (available(villa,scoped.start,scoped.end,scoped.guests||2)?rate(villa.rate*nights+villa.fee,lang):t.blocked):t.onRequest;
  function changeSearch(update) { setSearch(prev=>update({...prev,villa:villa.id})); }
  function openViewer(type) {opener.current=document.activeElement;setViewer(type);}
  useEffect(()=>{thumbs.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});},[photo,viewer]);
  function jumpToTour() {tour.current?.scrollIntoView({behavior:reduced?"instant":"smooth",block:"start"});}
  return <>
    <section className="villa-mast">
      <motion.img key={shots[photo][0]} src={shots[photo][0]} alt={shots[photo][1]}
        style={{viewTransitionName:layout==="signature"?undefined:"photo-"+villa.id}}
        initial={reduced || layout!=="signature"?false:{opacity:.45}} animate={{opacity:1}} transition={{duration:.32}}/>
      <div className="mast-overlay"/><div className="frame mast-inner">
        <p>{location}</p><h1>{villa.name}</h1>
        <div className="photo-strip"><Button className="phone-availability" onClick={()=>onBook(villa)}>{t.check}</Button>{pictures.slice(1).map(([src,name],i)=><button key={src}
          aria-label={name} aria-pressed={photo===i+1} onClick={()=>setPhoto(i+1)}><img src={src} alt=""/></button>)}
          <button className="all-photos" onClick={()=>openViewer("gallery")}>{t.photos}<ChevronRight size={13}/></button>
        </div>
      </div>
      {layout==="gallery" && <div className="mast-gallery-side">{[1,4].map(i=>
        <button key={i} onClick={()=>{setPhoto(i);openViewer("gallery");}} aria-label={t.photos+" · "+pictures[i][1]}>
          <img src={pictures[i][0]} alt=""/><span>{pictures[i][1]}</span>
        </button>)}</div>}
    </section>
    <div className="frame villa-overview">
      <section className="villa-description">
        <h2>{first?t.villaHead0:t.villaHead1}</h2><p>{first?t.desc0:t.desc1}</p>
        {(site.checkIn||site.checkOut)&&<p>{[site.checkIn&&t.in+" "+site.checkIn,site.checkOut&&t.out+" "+site.checkOut].filter(Boolean).join(" · ")}</p>}
        {t.policies&&<p style={{whiteSpace:"pre-line"}}>{t.policies}</p>}
        <div className="villa-facts">{[[BedDouble,t.count("bedrooms",villa.beds)],[UsersRound,t.count("guestsUnit",villa.capacity)],
          [AreaChart,areas[villa.id]+" m²"],[Waves,first?t.seaView:t.pool]].map(([Icon,value])=><span key={value}><Icon size={16}/>{value}</span>)}
          {first && <span><Waves size={16}/>{t.pool}</span>}</div>
        <div className="villa-tiles">
          <button onClick={jumpToTour}><span><img src={villa.terrace} alt=""/><i><Play size={15} fill="currentColor"/></i></span>{t.tour}</button>
          <button onClick={()=>openViewer("plan")}><span><img src={"/images/"+villa.id+"-plan.webp"} alt=""/></span>{t.floorPlan}</button>
          <button onClick={()=>openViewer("map")}><span><img src={"/images/"+villa.id+"-map.webp"} alt=""/></span>{t.mapTile}</button>
        </div>
      </section>
      <aside className="availability-card" aria-label={t.check}>
        <h2>{t.check}</h2>
        <SearchFields detail compact {...{t,lang,today}} search={scoped} setSearch={changeSearch}/>
        <StayCalendar {...{t,lang,today}} search={scoped} setSearch={changeSearch}/>
        <div className="availability-key"><span><i/>{t.free}</span><span><i/>{t.booked}</span><small>{t.calendarSource}</small></div>
        {villa.minimum>1&&<small>{t.minimum} {t.count("night",villa.minimum)}</small>}<div className="stay-rate"><span>{t.stayRate}</span><strong>{rateLabel}</strong></div>
        <Button className="date-cta" onClick={()=>onBook(villa)}>{t.checkDates}</Button>
      </aside>
    </div>
    <div ref={tour}><VillaTour villa={villa} t={t}/></div>
    <div className="tour-end"><Button onClick={()=>onBook(villa)}>{t.book}</Button></div>
    {viewer && <Panel open wide title={viewer==="gallery"?t.photos:viewer==="plan"?t.floorPlan:t.mapTile}
      closeLabel={t.close} onClose={()=>setViewer(null)} restoreFocus={opener}>
      {viewer==="gallery"?<div className="gallery-preview"><img src={shots[photo][0]} alt={shots[photo][1]}/>
        <div><button className="round" aria-label={t.prevPhoto} onClick={()=>setPhoto((photo+shots.length-1)%shots.length)}><ChevronLeft/></button>
        <span>{shots[photo][1]} · {photo+1}/{shots.length}</span><button className="round" aria-label={t.nextPhoto} onClick={()=>setPhoto((photo+1)%shots.length)}><ChevronRight/></button></div>
        <div className="gallery-thumbs" ref={thumbs}>{shots.map(([src,name],i)=><button key={src} aria-label={name} aria-pressed={photo===i}
          onClick={()=>setPhoto(i)}><img src={thumb(src)} alt="" loading="lazy" decoding="async"/></button>)}</div></div>
      :<figure className="tile-preview"><img src={"/images/"+villa.id+"-"+viewer+".webp"} alt={viewer==="plan"?t.planPreview:t.mapPreview}/>
        <figcaption>{viewer==="plan"?t.planPreview:t.mapPreview} · {villa.name} · {location}</figcaption></figure>}
    </Panel>}
  </>;
}
