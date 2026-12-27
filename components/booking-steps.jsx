"use client";
import { motion, useReducedMotion } from "motion/react";

// The four glyphs share one coordinate system with the circular marker.
const digitPaths = [
  "M9 9.2 12 6.5v11M9.2 17.5h5.6",
  "M8.3 9.6c0-1.9 1.5-3.1 3.7-3.1s3.7 1.3 3.7 3.2c0 1.4-.8 2.4-2.1 3.5l-5.3 4.3h7.4",
  "M8.5 8.5c.9-1.3 2-2 3.7-2 2.1 0 3.4 1.1 3.4 2.7 0 1.7-1.4 2.7-3.6 2.7 2.3 0 3.7 1 3.7 2.8s-1.5 2.8-3.7 2.8c-1.9 0-3.1-.7-3.8-2",
  "M14 17.5v-11l-6.3 7.6h8.6",
];
export function BookingSteps({step, labels}) {
  const reduced = useReducedMotion();
  return <ol className="steps">{labels.map((label,index)=>{
    const complete=index<step, current=index===step;
    return <li key={index} aria-current={current?"step":undefined} className={current?"active":complete?"past":""}>
      <svg className="step-marker" viewBox="0 0 24 24" aria-hidden="true">
        <motion.circle cx="12" cy="12" r="12" initial={false}
          animate={{fill:complete||current?"#292c24":"#ece9e0"}} transition={{duration:reduced?0:.22}}/>
        <motion.path key={complete?"check":"digit"} d={complete?"M6.8 12.1 10.1 15.4 17.2 8.6":digitPaths[index]}
          fill="none" stroke={complete||current?"#fffdf8":"#55584d"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          initial={complete&&!reduced?{pathLength:0}:false} animate={{pathLength:1}} transition={{duration:reduced?0:.24}}/>
      </svg><span>{label}</span>
    </li>;
  })}</ol>;
}
