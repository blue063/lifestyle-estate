"use client";
import {useEffect,useRef,useState} from "react";
import { Check, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SearchFields, StayCalendar, shortDate } from "./search-fields";
import { BookingSteps } from "./booking-steps";
import { Button } from "./ui/button";
import { Panel } from "./ui/dialog";
import {available,nightsBetween,rate,villas} from "@/lib/content";
export const initialSearch={start:"",end:"",guests:0,villa:"any"};
export function Booking({t,lang,search,setSearch,today,entry,onClose,onDone,restoreFocus}){
 const [step,setStep]=useState(entry),[showResults,setShowResults]=useState(entry===1&&Boolean(search.start&&search.end)),[error,setError]=useState(false),[chosen,setChosen]=useState(null),[reference,setReference]=useState("");
 const resultsRef=useRef(null);
 const reduceMotion=useReducedMotion();
 const valid=search.start>=today&&search.end>search.start;
 const guests=search.guests || 2;
 const matches=valid?villas.filter(v=>(search.villa==="any"||v.id===search.villa)&&available(v,search.start,search.end,guests)):[];
 const duration=valid?nightsBetween(search.start,search.end):0;
 const titles=[t.plan,t.select,t.pay,t.confirmation];
 function find(){if(!valid){setError(true);setShowResults(false);return;}setError(false);setShowResults(true);setStep(1);requestAnimationFrame(()=>resultsRef.current?.scrollIntoView({block:"nearest"}));}
 function change(update){setError(false);setShowResults(false);setSearch(update);}
 function confirm(){setReference("LE-"+crypto.randomUUID().slice(0,8).toUpperCase());setStep(3);}
 useEffect(()=>{if(step>=2)document.querySelector(".panel-body")?.scrollTo(0,0);},[step]);
 return <Panel open onClose={onClose} title={titles[step]} closeLabel={t.close} restoreFocus={restoreFocus} wide>
 <BookingSteps step={step} labels={[t.s1,t.s2,t.s3,t.s4]}/>
 <motion.div key={step} className="booking-step-page" initial={reduceMotion?false:{opacity:0.3,y:14}}
   animate={{opacity:1,y:0}} transition={{duration:reduceMotion?0:.34,ease:"easeOut"}}>
 {step<=1&&<><SearchFields {...{t,lang,search,today}} setSearch={change} compact/>{step===1&&<StayCalendar {...{t,lang,search,today}} setSearch={change}/>}
 {error&&<p role="alert" className="error">{t.rangeError}</p>}
 <div className="booking-actions"><small>{t.demo}</small><Button onClick={()=>{if(step===0){setStep(1);setShowResults(false);}else find();}}><Search size={16}/>{step===0?t.select:t.find}</Button></div>
 {step===1&&showResults&&<section ref={resultsRef} className="matches" aria-live="polite"><h3>{t.result}</h3>{matches.length?matches.map(v=><div className="match" key={v.id}><img src={v.photo} alt=""/><div><strong>{v.name}</strong><small>{rate(v.rate,lang)} / {t.perNight}</small></div><Button variant="outline" onClick={()=>{setChosen(v);setStep(2);}}>{t.choose}</Button></div>):<p>{t.empty}</p>}</section>}</>}
 {step>=2&&chosen&&<>{step===3&&<div className="receipt"><Check size={22}/><div>{t.receipt}<strong>{reference}</strong></div></div>}
 <div className="summary"><img src={chosen.photo} alt={chosen.name}/><div><h3>{chosen.name}</h3><p>{shortDate(search.start,lang)} – {shortDate(search.end,lang)}</p><p>{t.count("night",duration)} · {t.count("guestsUnit",guests)}</p></div></div>
 <div className="sumline"><span>{rate(chosen.rate,lang)} × {t.count("night",duration)}</span><strong>{rate(chosen.rate*duration,lang)}</strong></div>
 <div className="sumline grand"><span>{t.total}</span><strong>{rate(chosen.rate*duration,lang)}</strong></div>
 <p className="demo-note">{step===2?t.paymentMethod+" · ":""}{t.demo}</p><div className="booking-actions">{step===2?<><Button variant="outline" onClick={()=>setStep(1)}>{t.back}</Button><Button onClick={confirm}>{t.confirm}</Button></>:<Button onClick={onDone}>{t.done}</Button>}</div></>}
 </motion.div></Panel>;
}
