"use client";
import { useEffect, useRef, useState } from "react";

// Broadcast carries a wake-up only. Always fetch from the authenticated API.
// A reconnect or lost socket must not strand either participant.
export function useSignal(client, topic, privateChannel, reload) {
  const callback = useRef(reload);
  callback.current = reload;
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    setConnected(false);
    if (!topic || !client) return;
    let active = true,
      online = false,
      timer,
      scheduled;
    const sync = () => {
      if (!active || scheduled) return;
      scheduled = setTimeout(() => {
        scheduled = null;
        if (active) callback.current();
      }, 120);
    };
    const heartbeat = () => {
      clearTimeout(timer);
      if (active)
        timer = setTimeout(
          () => {
            sync();
            heartbeat();
          },
          online ? 60000 : 7000,
        );
    };
    const channel = client
      .channel(topic, { config: { private: privateChannel } })
      .on("broadcast", { event: "refresh" }, sync)
      .on("broadcast", { event: "guest" }, sync);
    channel.subscribe((status) => {
      if (!active) return;
      online = status === "SUBSCRIBED";
      setConnected(online);
      sync();
      heartbeat();
    });
    heartbeat();
    const focus = () => {
      if (!document.hidden) sync();
    };
    window.addEventListener("online", sync);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(scheduled);
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
      client.removeChannel(channel).catch(() => {});
    };
  }, [client, topic, privateChannel]);
  return connected;
}

export function mergeHistory(existing, incoming, older = false) {
  if (!existing) return incoming;
  if (!older && incoming.revision <= existing.revision) return existing;
  if (
    !older &&
    incoming.more &&
    incoming.messages[0]?.id > existing.messages.at(-1)?.id
  )
    return incoming;
  const rows = new Map(existing.messages.map((m) => [m.id, m]));
  for (const msg of incoming.messages) rows.set(msg.id, msg);
  // Preserve the oldest page's cursor while applying the latest room state.
  const messages = [...rows.values()].sort((a, b) => a.id - b.id);
  const more =
    older ||
    !existing.messages.length ||
    incoming.messages[0]?.id <= existing.messages[0]?.id
      ? incoming.more
      : existing.more;
  return { ...(older ? existing : incoming), more, messages };
}
