"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  BedDouble,
  MapPin,
  Clock,
  Headphones,
  ConciergeBell,
  Mail,
  MessageCircle,
  Plus,
  X,
} from "lucide-react";
import { estateApi } from "@/lib/api";
import { useEstate, ContactLinks } from "./site-context";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

const options = [
  ["chatDates", CalendarDays],
  ["chatRates", BedDouble],
  ["chatHours", Clock],
  ["chatMap", MapPin],
  ["chatContact", Headphones],
  ["chatServices", ConciergeBell],
];

function StaffForm({ t, villa, back }) {
  const [state, setState] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    const fields = new FormData(e.currentTarget);
    setState("sending");
    try {
      await estateApi({
        action: "inquiry",
        email: fields.get("email"),
        message: fields.get("message"),
        consent: fields.has("consent"),
        villa,
      });
      setState("sent");
    } catch (err) {
      setState(err.message === "limit" ? "limit" : "failed");
    }
  }
  return (
    <form className="chat-staff" onSubmit={submit}>
      <button
        type="button"
        className="chat-return"
        onClick={back}
        disabled={state === "sending"}
      >
        <ArrowLeft size={15} />
        {t.back}
      </button>
      <h3>{t.chatInquiry}</h3>
      {state === "sent" ? (
        <p role="status">{t.inquirySent}</p>
      ) : (
        <>
          <label>
            {t.email}
            <input
              type="email"
              required
              name="email"
              autoComplete="email"
              maxLength={254}
            />
          </label>
          <label>
            {t.message}
            <textarea required name="message" rows={4} maxLength={1200} />
          </label>
          <label className="chat-permission">
            <input type="checkbox" required name="consent" />
            {t.inquiryConsent}
          </label>
          {state === "failed" || state === "limit" ? (
            <p role="alert">
              {state === "limit" ? t.tryLater : t.requestError}
            </p>
          ) : null}
          <Button type="submit" disabled={state === "sending"}>
            {state === "sending" ? "…" : t.chatSend}
          </Button>
        </>
      )}
    </form>
  );
}
function ChatHistory({
  t,
  messages,
  busy,
  error,
  onBook,
  onPick,
  optionsOpen,
}) {
  const { site } = useEstate();
  const log = useRef(null);
  useLayoutEffect(() => {
    const box = log.current,
      last = box.lastElementChild;
    if (last) box.scrollTop = last.offsetTop - 14;
  }, [messages, busy, error, optionsOpen]);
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
      {messages.map(({ text, topic, role, links, stay, book }, index) =>
        role === "model" ? (
          <div key={index} className="chat-incoming">
            <span className="chat-author">{t.chatTeam}</span>
            <p>{text}</p>
            {(links?.length > 0 || book) && (
              <div className="chat-actions">
                {links?.map(({ label, href }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {label}
                    <ArrowUpRight size={14} />
                  </a>
                ))}
                {book && site.requests && (
                  <button type="button" onClick={() => onBook(stay)}>
                    <CalendarDays size={15} />
                    {stay?.start ? t.chatReview : t.check}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="chat-outgoing" key={index}>
            <span className="sr-only">{t.chatYou}</span>
            {topic && <small>{topic}</small>}
            <p>{text}</p>
          </div>
        ),
      )}
      {!busy && site.chatReady && optionsOpen && (
        <div className="chat-options" aria-label={t.chatOptions}>
          {options.map(([key, Icon]) => (
            <button key={key} type="button" onClick={() => onPick(key)}>
              <Icon size={15} />
              {t[key]}
            </button>
          ))}
        </div>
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
  search,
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

  const [staff, setStaff] = useState(null);
  const [optionsOpen, setOptionsOpen] = useState(true);
  const previous = messages.findLast((m) => m.stay)?.stay;
  const selected = previous || { ...search, villa: detail?.id || search.villa };
  const openStaff = (villa) => setStaff(villa && villa !== "any" ? villa : "");
  async function send(event, shortcut) {
    event?.preventDefault();
    const text = shortcut ? t[shortcut] : draft.trim();
    if (!text || busy || !site.chatReady) return;
    const next = [...messages, { role: "user", text, topic }];
    setMessages(next);
    if (!shortcut) setDraft("");
    setBusy(true);
    setOptionsOpen(false);
    setError("");
    if (!shortcut) input.current?.focus({ preventScroll: true });
    try {
      const reply = await estateApi({
        action: "chat",
        lang,
        topic: topic.slice(0, 180),
        villa: detail?.id || "",
        shortcut,
        stay: selected,
        messages: next.slice(-9).map(({ role, text }) => ({
          role,
          text: role === "model" ? "…" : text,
        })),
      });
      setMessages([...next, { role: "model", ...reply }]);
    } catch (e) {
      setError(
        e.message === "limit" || e.message === "quota"
          ? t.tryLater
          : t.chatError,
      );
      setMessages(messages);
      if (!shortcut) setDraft(text);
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
          {staff !== null ? (
            <>
              <Dialog.Description className="sr-only">
                {t.chatInquiry}
              </Dialog.Description>
              <StaffForm {...{ t, villa: staff }} back={() => setStaff(null)} />
            </>
          ) : (
            <>
              <ChatHistory
                {...{ t, messages, busy, error, onBook, optionsOpen }}
                onPick={(key) => send(null, key)}
              />
              <form className="chat-compose" onSubmit={send}>
                {topic && (
                  <p className="chat-topic">
                    {t.chatAbout} · {topic}
                  </p>
                )}
                {(!site.chatReady || error) && (
                  <ContactLinks site={site} t={t} />
                )}
                {(site.inquiries || (site.chatReady && !optionsOpen)) && (
                  <div className="chat-tools">
                    {site.chatReady && !optionsOpen && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setOptionsOpen(true)}
                      >
                        <Plus size={14} />
                        {t.chatOptions}
                      </button>
                    )}
                    {site.inquiries && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openStaff(selected.villa)}
                      >
                        <Mail size={14} />
                        {t.chatInquiry}
                      </button>
                    )}
                  </div>
                )}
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
                  <Button type="button" onClick={() => onBook(selected)}>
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
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
