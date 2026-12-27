"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUp, MessageCircle, X } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

function ChatHistory({t, messages}) {
  const log = useRef(null);
  useLayoutEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);
  return <div className="chat-log" role="log" aria-label={t.chatTitle} aria-live="polite" ref={log}>
    <div className="chat-incoming"><span className="chat-author">{t.chatTeam}</span><p>{t.chatWelcome}</p></div>
    {messages.map(({text, topic}, index) => <div className="chat-outgoing" key={index}>
      <span className="sr-only">{t.chatYou}</span>
      {topic && <small>{topic}</small>}
      <p>{text}</p>
    </div>)}
  </div>;
}

export function AdminChat({t, open, onOpen, onClose, hidden, topic, restoreFocus}) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const launcher = useRef(null);
  const panel = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    function fitScreen() {
      const keyboardInset = Math.max(0, document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
      panel.current?.style.setProperty("--chat-keyboard", keyboardInset + "px");
      panel.current?.style.setProperty("--chat-height", viewport.height + "px");
    }
    fitScreen();
    viewport.addEventListener("resize", fitScreen);
    viewport.addEventListener("scroll", fitScreen);
    return () => {
      viewport.removeEventListener("resize", fitScreen);
      viewport.removeEventListener("scroll", fitScreen);
    };
  }, [open]);

  function send(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages(previous => [...previous, {text, topic}]);
    setDraft("");
    input.current?.focus({preventScroll: true});
  }

  function handleKey(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  }

  return <Dialog.Root open={open} onOpenChange={value => value ? onOpen() : onClose()}>
    <Dialog.Trigger asChild>
      <Button ref={launcher} className="chat-launcher" aria-label={t.chatTitle} hidden={hidden || open}>
        <MessageCircle size={23} aria-hidden/><span>{t.chatTitle}</span>
      </Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="chat-scrim"/>
      <Dialog.Content ref={panel} tabIndex={-1} className="chat-panel" onOpenAutoFocus={event => {
        event.preventDefault();
        if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({preventScroll:true});
        else panel.current?.focus({preventScroll:true});
      }} onCloseAutoFocus={event => {
        event.preventDefault();
        const opener = restoreFocus.current;
        (opener?.isConnected && opener !== document.body && opener.getClientRects().length ? opener : launcher.current)?.focus({preventScroll:true});
      }}>
        <header className="chat-head">
          <div><p>Lifestyle Estate</p><Dialog.Title>{t.chatTitle}</Dialog.Title></div>
          <Dialog.Close className="chat-close" aria-label={t.close}><X size={20}/></Dialog.Close>
        </header>
        <ChatHistory t={t} messages={messages}/>
        <form className="chat-compose" onSubmit={send}>
          {topic && <p className="chat-topic">{t.chatAbout} · {topic}</p>}
          <div className="chat-input-row">
            <Textarea rows={2} maxLength={1500} value={draft} ref={input} aria-label={t.message}
              placeholder={t.chatPlaceholder} onChange={event => setDraft(event.target.value)} onKeyDown={handleKey}/>
            <Button className="chat-send" size="icon" type="submit" disabled={!draft.trim()} aria-label={t.chatSend}><ArrowUp size={21}/></Button>
          </div>
          <Dialog.Description className="chat-note">{t.chatDemo}</Dialog.Description>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
