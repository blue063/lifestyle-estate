"use client";
import {useRef} from "react";
import { motion,useScroll,useTransform,useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
export function Reveal({children,className=""}) {
  const anchor = useRef(null);
  const reduce = useReducedMotion();
  const {scrollYProgress} = useScroll({target:anchor,offset:["start end","end start"]});
  const photoY = useTransform(scrollYProgress,[0,1],["-6%","6%"]);
  return <div ref={anchor} className={className}><motion.div className="card-reveal"
    style={{"--photo-y":reduce?"0%":photoY}}>{children}</motion.div></div>;
}
export function VillaTour({villa,t}){
 const track=useRef(null),reduce=useReducedMotion();
 const {scrollYProgress}=useScroll({target:track,offset:["start start","end end"]});
 const fade=useTransform(scrollYProgress,[0.13,0.42],[0,1]);
 const interior=useTransform(scrollYProgress,[0.57,0.82],[0,1]);
 const interiorY=useTransform(scrollYProgress,[0.57,0.86],[24,0]);
 const roomNames=[t.living,t.sleep,villa.id==="rung"?t.dining:t.garden];
 const firstCaption=useTransform(scrollYProgress,[0.13,0.28],[1,0]);
 const secondCaption=useTransform(scrollYProgress,[0.28,0.43,0.58,0.72],[0,1,1,0]);
 const scale=useTransform(scrollYProgress,[0,1],[1,1.045]);
 if(reduce)return <div className="still-tour">{[[villa.photo,t.exterior],[villa.terrace,t.terrace],...villa.rooms.map((src,i)=>[src,roomNames[i]])].map(([photo,caption])=><figure key={photo}><img src={photo} alt={caption}/><figcaption>{caption}</figcaption></figure>)}</div>;
 return <div className="tour-track" ref={track}><div className="tour-sticky"><motion.img src={villa.photo} alt={t.exterior} style={{scale}}/><motion.img src={villa.terrace} alt={t.terrace} style={{opacity:fade}}/><div className="tour-shade"/><div className="tour-text"><span>{t.tour} / {villa.name}</span><div><motion.h2 style={{opacity:firstCaption}}>{t.exterior}</motion.h2><motion.h2 style={{opacity:secondCaption}}>{t.terrace}</motion.h2></div></div><motion.div className="tour-interior" style={{opacity:interior,y:interiorY}}><div><span>{villa.name}</span><h2>{t.rooms}</h2><div className="tour-cards">{villa.rooms.map((src,i)=><figure key={src}><img src={src} alt={roomNames[i]}/><figcaption>{roomNames[i]}</figcaption></figure>)}</div></div></motion.div><span className="tour-hint"><ChevronDown size={16}/>{t.scrollTour}</span><motion.div className="tour-progress" style={{scaleX:scrollYProgress}}/></div></div>;
}
