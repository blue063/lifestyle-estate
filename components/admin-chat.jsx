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
import { useConversation } from "./use-conversation";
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
  mode,
  room,
  older,
}) {
  const { site } = useEstate();
  const log = useRef(null);
  const previousTop = useRef(null);
  useLayoutEffect(() => {
    const box = log.current,
      last = box.lastElementChild;
    if (previousTop.current && messages[0]?.id !== previousTop.current.id) {
      box.scrollTop = box.scrollHeight - previousTop.current.height;
      previousTop.current = null;
    } else if (last) box.scrollTop = last.offsetTop - 14;
  }, [messages.at(-1)?.id, messages[0]?.id, busy, error, optionsOpen]);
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
      {room?.more && (
        <button
          type="button"
          className="chat-return"
          onClick={() => {
            previousTop.current = {
              id: messages[0].id,
              height: log.current.scrollHeight,
            };
            older();
          }}
        >
          {t.liveOlder}
        </button>
      )}
      {messages.map(
        ({ id, text, topic, role, links, stay, book, created_at }, index) =>
          role === "system" ? (
            <div key={id} className="chat-system">
              {text}
            </div>
          ) : role === "model" || role === "staff" ? (
            <div
              key={id || index}
              className={
                "chat-incoming " + (role === "staff" ? "chat-from-team" : "")
              }
            >
              <span className="chat-author">
                {role === "staff" ? t.liveAgent : t.chatTeam}
                {created_at &&
                  " · " +
                    new Date(created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
              </span>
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
            <div className="chat-outgoing" key={id || "sending"}>
              <span className="sr-only">{t.chatYou}</span>
              {topic && <small>{topic}</small>}
              <p>{text}</p>
            </div>
          ),
      )}
      {!busy && mode === "ai" && site.chatReady && optionsOpen && (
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
  const { room, mode, busy, error, post, reset, optimistic, older, unread } =
    useConversation(open, t);
  const messages = optimistic
    ? [...(room?.messages || []), optimistic]
    : room?.messages || [];
  const human = mode === "staff" || mode === "waiting";
  const canWrite = mode !== "closed" && (site.chatReady || human);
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
  const [optionsRequested, setOptionsOpen] = useState(false);
  const optionsOpen = optionsRequested || !messages.length;
  const previous = messages.findLast((m) => m.stay)?.stay;
  const selected = previous || { ...search, villa: detail?.id || search.villa };
  const openStaff = (villa) => setStaff(villa && villa !== "any" ? villa : "");
  async function send(event, shortcut, handoff = false) {
    event?.preventDefault();
    const text = handoff ? t.liveAsk : shortcut ? t[shortcut] : draft.trim();
    if (!text || busy || !canWrite) return;
    if (!shortcut && !handoff) setDraft("");
    setOptionsOpen(false);
    if (!shortcut && !handoff) input.current?.focus({ preventScroll: true });
    const ok = await post(
      {
        lang,
        topic: topic.slice(0, 180),
        villa: detail?.id || "",
        shortcut,
        handoff,
        stay: selected,
      },
      text,
    );
    if (!ok && !shortcut && !handoff) setDraft(text);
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
          aria-label={unread ? t.liveAlert + " · " + t.chatTitle : t.chatTitle}
          hidden={hidden || open}
        >
          <MessageCircle size={23} aria-hidden />
          <span>{t.chatTitle}</span>
          {unread && <i className="chat-new-dot" />}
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
              <p>
                {site.brand}
                {room?.number ? " · #" + room.number : ""}
              </p>
              <Dialog.Title>
                {mode === "staff"
                  ? t.liveAgent
                  : mode === "waiting"
                    ? t.liveQueue
                    : t.chatTitle}
              </Dialog.Title>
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
                {...{
                  t,
                  messages,
                  busy,
                  error,
                  onBook,
                  optionsOpen,
                  mode,
                  room,
                  older,
                }}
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
                {(site.inquiries || site.chatReady) && mode !== "closed" && (
                  <div className="chat-tools">
                    {site.chatReady && !human && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => send(null, undefined, true)}
                      >
                        <Headphones size={14} />
                        {t.liveAsk}
                      </button>
                    )}
                    {!human && site.chatReady && !optionsOpen && (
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
                {mode === "closed" && (
                  <Button
                    type="button"
                    onClick={() => {
                      reset();
                      setOptionsOpen(false);
                      setDraft("");
                    }}
                  >
                    {t.liveNew}
                  </Button>
                )}
                {canWrite && (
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
                  {human
                    ? t.livePrivate
                    : site.chatReady
                      ? t.liveNote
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
