"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUp, MessageCircle, X } from "lucide-react";
import { estateApi } from "@/lib/api";
import { useEstate, ContactLinks } from "./site-context";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

function ChatHistory({ t, messages, busy, error }) {
  const { site } = useEstate();
  const log = useRef(null);
  useLayoutEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [messages, busy, error]);
  return (
    <div
      className="chat-log"
      role="log"
      aria-label={t.chatTitle}
      aria-live="polite"
      ref={log}
    >
      <div className="chat-incoming">
        <span className="chat-author">{t.chatTeam}</span>
        <p>
          {site.chatReady
            ? t.chatWelcome
            : site.requests
              ? t.chatOffline
              : t.paused}
        </p>
      </div>
      {messages.map(({ text, topic, role }, index) =>
        role === "model" ? (
          <div key={index} className="chat-incoming">
            <span className="chat-author">{t.chatTeam}</span>
            <p>{text}</p>
          </div>
        ) : (
          <div className="chat-outgoing" key={index}>
            <span className="sr-only">{t.chatYou}</span>
            {topic && <small>{topic}</small>}
            <p>{text}</p>
          </div>
        ),
      )}
      {busy && <small role="status">{t.thinking}</small>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminChat({
  t,
  open,
  onOpen,
  onClose,
  hidden,
  topic,
  restoreFocus,
  onBook,
}) {
  const { site, lang, detail } = useEstate();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const launcher = useRef(null);
  const panel = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    function fitScreen() {
      const keyboardInset = Math.max(
        0,
        document.documentElement.clientHeight -
          viewport.height -
          viewport.offsetTop,
      );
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

  async function send(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy || !site.chatReady) return;
    const next = [...messages, { role: "user", text, topic }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    input.current?.focus({ preventScroll: true });
    try {
      const reply = await estateApi({
        action: "chat",
        lang,
        topic,
        villa: detail?.id || "",
        messages: next.slice(-9).map(({ role, text }) => ({ role, text })),
      });
      setMessages([...next, { role: "model", text: reply.text }]);
    } catch (e) {
      setError(
        e.message === "limit" || e.message === "quota"
          ? t.tryLater
          : t.chatError,
      );
      setMessages(messages);
      setDraft(text);
    } finally {
      setBusy(false);
    }
  }

  function handleKey(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing &&
      event.nativeEvent.keyCode !== 229
    ) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => (value ? onOpen() : onClose())}
    >
      <Dialog.Trigger asChild>
        <Button
          ref={launcher}
          className="chat-launcher"
          aria-label={t.chatTitle}
          hidden={hidden || open}
        >
          <MessageCircle size={23} aria-hidden />
          <span>{t.chatTitle}</span>
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="chat-scrim" />
        <Dialog.Content
          ref={panel}
          tabIndex={-1}
          className="chat-panel"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (input.current && window.matchMedia("(pointer: fine)").matches)
              input.current?.focus({ preventScroll: true });
            else panel.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const opener = restoreFocus.current;
            (opener?.isConnected &&
            opener !== document.body &&
            opener.getClientRects().length
              ? opener
              : launcher.current
            )?.focus({ preventScroll: true });
          }}
        >
          <header className="chat-head">
            <div>
              <p>{site.brand}</p>
              <Dialog.Title>{t.chatTitle}</Dialog.Title>
            </div>
            <Dialog.Close className="chat-close" aria-label={t.close}>
              <X size={20} />
            </Dialog.Close>
          </header>
          <ChatHistory {...{ t, messages, busy, error }} />
          <form className="chat-compose" onSubmit={send}>
            {topic && (
              <p className="chat-topic">
                {t.chatAbout} · {topic}
              </p>
            )}
            <ContactLinks site={site} t={t} />
            {site.chatReady && (
              <div className="chat-input-row">
                <Textarea
                  readOnly={busy}
                  rows={2}
                  maxLength={1500}
                  value={draft}
                  ref={input}
                  aria-label={t.message}
                  placeholder={t.chatPlaceholder}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleKey}
                />
                <Button
                  className="chat-send"
                  size="icon"
                  type="submit"
                  disabled={!draft.trim() || busy}
                  aria-label={t.chatSend}
                >
                  <ArrowUp size={21} />
                </Button>
              </div>
            )}
            {site.requests && (!site.chatReady || error) && (
              <Button type="button" onClick={onBook}>
                {t.ask}
              </Button>
            )}
            <Dialog.Description className="chat-note">
              {site.chatReady
                ? t.chatNote
                : site.requests
                  ? t.requestNote
                  : t.contact}
            </Dialog.Description>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
