"use client";
import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useReducedMotion, useScroll } from "motion/react";
import { X } from "lucide-react";

function PanelContents({title, closeLabel, children}) {
  const body = useRef(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({container:body,trackContentSize:true});
  return <>
    <header className="panel-head">
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Close aria-label={closeLabel} className="round"><X size={19}/></Dialog.Close>
      {!reduced && <motion.div aria-hidden className="panel-scroll-progress" style={{scaleX:scrollYProgress}}/>}
    </header>
    <div className="panel-body" ref={body}>{children}</div>
  </>;
}
export function Panel({open, onClose, title, closeLabel, children, wide=false, restoreFocus}) {
  return <Dialog.Root open={open} onOpenChange={value=>{if(!value) onClose();}}>
    <Dialog.Portal><Dialog.Overlay className="scrim"/>
      <Dialog.Content aria-describedby={undefined} className={wide?"panel panel-wide":"panel"}
        onCloseAutoFocus={event=>{
          if(restoreFocus?.current?.isConnected){event.preventDefault();restoreFocus.current.focus();}
        }}>
        <PanelContents title={title} closeLabel={closeLabel}>{children}</PanelContents>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
