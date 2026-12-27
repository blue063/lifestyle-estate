"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUpRight, BedDouble, Check, ChevronDown, MapPin, PanelsTopLeft, UsersRound } from "lucide-react";
import { useEstate } from "./site-context";
import { HeroSlideshow } from "./hero-slideshow";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const layouts = [["signature","Signature","/"],["terrace","Terrace","/terrace/"],["gallery","Gallery","/gallery/"]];
const spring = {type:"spring", stiffness:380, damping:32};

export function LayoutPicker({layout, t, detail, open, onOpenChange}) {
  const {site}=useEstate();
  return <Popover open={open} onOpenChange={onOpenChange}>
    <PopoverTrigger className="layout-trigger" aria-label={t.layouts} title={t.layouts}>
      <PanelsTopLeft size={17}/><span>{layouts.find(([id])=>id===layout)[1]}</span><ChevronDown size={11}/>
    </PopoverTrigger>
    <PopoverContent className="layout-options" align="end" aria-label={t.layouts}>
      {layouts.map(([id,name,path])=><a key={id} href={(id==="signature"&&site.layout!=="signature"?"/?layout=signature":path)+(detail?"#villa-"+detail.id:"")}
        aria-current={id===layout?"page":undefined}>{name}{id===layout && <Check size={15}/>}</a>)}
    </PopoverContent>
  </Popover>;
}

function VillaFacts({villa,t}) {
  return <div className="layout-facts">
    <span><BedDouble size={16}/>{t.count("bedrooms",villa.beds)}</span>
    <span><UsersRound size={16}/>{t.count("guestsUnit",villa.capacity)}</span>
  </div>;
}

function VillaLink({villa,t,onVilla}) {
  const reduced=useReducedMotion();
  return <motion.a className="layout-villa-link" href={"/villas/"+villa.id+"/"}
    whileTap={reduced?undefined:{scale:.96}} transition={spring}
    onClick={event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();onVilla(villa);}}>
    {t.exploreVilla}<ArrowUpRight size={16}/>
  </motion.a>;
}

export function TerraceHome({t,onVilla,onExplore,suspended,searchForm}) {
  const {villas}=useEstate();
  const reduced=useReducedMotion();
  return <>
    <section className="terrace-opening frame">
      <div className="terrace-intro"><p className="layout-place"><MapPin size={15}/>{t.island}</p>
        <h1>{t.terraceTitle}</h1><p>{t.terraceIntro}</p>
        <Button className="terrace-explore" onClick={onExplore}>{t.explore}<ArrowDown size={16}/></Button>
      </div>
      <HeroSlideshow t={t} suspended={suspended} caption/>
    </section>
    {searchForm}
    <section id="villas" className="terrace-stories frame" aria-label={t.navVillas}>
      {villas.map((villa,i)=><article className="terrace-story" key={villa.id}>
        <motion.a className="terrace-photo" href={"/villas/"+villa.id+"/"} aria-label={t.exploreVilla+" · "+villa.name}
          style={{viewTransitionName:"photo-"+villa.id}} whileHover={reduced?undefined:{scale:1.012}}
          whileTap={reduced?undefined:{scale:.984}} transition={spring}
          onClick={event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();onVilla(villa);}}>
          <img src={villa.photo} alt={villa.name} loading="lazy"/>
        </motion.a>
        <div className="terrace-story-copy"><p className="layout-place">{i?t.area1:t.area0}</p>
          <h2>{villa.name}</h2><p>{i?t.desc1:t.desc0}</p><VillaFacts villa={villa} t={t}/>
          <VillaLink villa={villa} t={t} onVilla={onVilla}/>
        </div>
      </article>)}
    </section>
  </>;
}

export function GalleryHome({t,onVilla,onBook,suspended,searchForm,initialVilla}) {
  const {villas}=useEstate();
  const [id,setId]=useState(initialVilla || villas[0].id);
  const villa=villas.find(item=>item.id===id) || villas[0];
  const first=villa.id==="rung";
  const reduced=useReducedMotion();
  const slides=[{src:villa.photo,caption:"exterior"}, {src:villa.terrace,caption:"terrace"},
    {src:villa.rooms[2],caption:first?"dining":"garden"}].map(slide=>({...slide,villa:villa.name}));
  return <div className="gallery-home frame">
    <header className="gallery-heading"><h1>{t.galleryTitle}</h1></header>
    {searchForm}
    <section id="villas" aria-label={t.navVillas}>
      <div className="villa-choices" role="group" aria-label={t.navVillas}>
        {villas.map((item,i)=><button key={item.id} type="button" aria-pressed={item.id===villa.id}
          onClick={()=>setId(item.id)}>
          {item.id===villa.id && <motion.span aria-hidden className="villa-choice-active" layoutId="gallery-choice"
            transition={reduced?{duration:0}:spring}/>}
          <img src={item.photo} alt=""/><span><strong>{item.name}</strong><small>{i?t.area1:t.area0}</small></span>
        </button>)}
      </div>
      <motion.article key={villa.id} className="gallery-selection" initial={reduced?false:{opacity:.65,y:5}}
        animate={{opacity:1,y:0}} transition={{duration:reduced?0:.22,ease:"easeOut"}}>
        <div className="gallery-mosaic">
          <HeroSlideshow t={t} suspended={suspended} slides={slides} transitionName={"photo-"+villa.id}/>
          {[t.living,t.sleep].map((label,i)=><figure key={label}><img src={villa.rooms[i]} alt={label}/>
            <figcaption>{label}</figcaption></figure>)}
        </div>
        <div className="gallery-info"><div><h2>{villa.name}</h2><VillaFacts villa={villa} t={t}/></div>
          <div className="gallery-actions"><VillaLink villa={villa} t={t} onVilla={onVilla}/>
            <Button onClick={()=>onBook(villa)}>{t.check}</Button></div>
        </div>
      </motion.article>
    </section>
  </div>;
}
