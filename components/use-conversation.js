"use client";
import { useRef, useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { estateApi, publishable, supabaseUrl } from "@/lib/api";
import { mergeHistory, useSignal } from "@/lib/live";
const storage = "estate-visitor-v1";
const readPosition = storage + "-seen";
function visitorKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
let socket;
function guestClient() {
  return (socket ??= createClient(supabaseUrl, publishable, {
    auth: {
      storageKey: "estate-guest-events",
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
    },
  }));
}
export function useConversation(open, t) {
  const token = useRef(""),
    retry = useRef(null),
    pending = useRef(null);
  const [room, setRoom] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [optimistic, setOptimistic] = useState(null);
  const [lastSeen, setLastSeen] = useState(0);
  const last = room?.messages.at(-1);
  const mode = room?.mode || "ai";
  function accept(key, value, older = false) {
    if (key !== token.current) return;
    setRoom((previous) => mergeHistory(previous, value, older));
    if (!older && value.revision > 0) setOptimistic(null);
    if (value.mode !== "ai" && !older) {
      setBusy(false);
      pending.current = null;
    }
  }
  async function refresh(before) {
    const key = token.current;
    if (!key) return;
    try {
      accept(
        key,
        await estateApi({ action: "visitorRoom", visitor: key, before }),
        !!before,
      );
    } catch {
      if (before) setError(t.liveFailed);
    }
  }
  useEffect(() => {
    try {
      const key = sessionStorage.getItem(storage);
      if (/^[a-f0-9]{64}$/.test(key)) {
        token.current = key;
        setLastSeen(Number(sessionStorage.getItem(readPosition)) || 0);
        refresh();
      }
    } catch {}
  }, []);
  useEffect(() => {
    if (!open || !last) return;
    const visible = () => {
      if (document.hidden || !document.hasFocus()) return;
      setLastSeen(last.id);
      try {
        sessionStorage.setItem(readPosition, String(last.id));
      } catch {}
    };
    visible();
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [open, last?.id]);
  useEffect(() => {
    if (open && token.current) refresh();
  }, [open]);
  useSignal(
    room?.signal ? guestClient() : null,
    room?.signal ? "estate-visit-" + room.signal : "",
    false,
    () => refresh(),
  );
  async function post(body, text) {
    if (pending.current) return false;
    if (!token.current) token.current = visitorKey();
    const key = token.current;
    try {
      sessionStorage.setItem(storage, key);
    } catch {}
    const id =
      retry.current?.text === text ? retry.current.id : crypto.randomUUID();
    pending.current = id;
    setOptimistic({ role: "user", text, topic: body.topic });
    setBusy(true);
    setError("");
    const timer = setTimeout(() => {
      if (pending.current === id) refresh();
    }, 850);
    try {
      const result = await estateApi({
        action: "chat",
        ...body,
        visitor: key,
        messageId: id,
        messages: [{ role: "user", text }],
      });
      accept(key, result);
      retry.current = null;
      return true;
    } catch (err) {
      if (key !== token.current || pending.current !== id) return true;
      retry.current = { id, text };
      setError(err.message === "limit" ? t.tryLater : t.liveFailed);
      refresh();
      return false;
    } finally {
      clearTimeout(timer);
      if (pending.current === id) {
        pending.current = null;
        setBusy(false);
        setOptimistic(null);
      }
    }
  }
  function reset() {
    token.current = "";
    pending.current = null;
    retry.current = null;
    try {
      sessionStorage.removeItem(storage);
      sessionStorage.removeItem(readPosition);
    } catch {}
    setRoom(null);
    setError("");
    setBusy(false);
    setOptimistic(null);
    setLastSeen(0);
  }
  return {
    room,
    mode,
    post,
    busy,
    error,
    reset,
    optimistic,
    older: () => refresh(room?.messages[0]?.id),
    unread:
      !open && last?.id > lastSeen && ["staff", "model"].includes(last?.role),
  };
}
