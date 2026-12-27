"use client";
import { createContext, useContext } from "react";
import { villas as originals, copy } from "@/lib/content";
export const SiteContext = createContext(null);
export const useEstate = () => useContext(SiteContext);
export function resolveVillas(site) {
  return originals.map((base) => {
    const settings = site.villas[base.id] || {};
    return {
      ...base,
      minimum: 1,
      fee: 0,
      closed: [],
      ...settings,
      photo: settings.photo || base.photo,
      terrace: settings.terrace || base.terrace,
      rooms: base.rooms.map((url, i) => settings.rooms?.[i] || url),
      collection:
        settings.collection ||
        settings.photo ||
        "/images/" + base.id + "-collection.webp",
    };
  });
}
export function resolveCopy(site, lang) {
  const t = copy(lang);
  for (const key of Object.keys(t)) {
    if (typeof t[key] === "string")
      t[key] =
        site.copy[lang]?.[key] ||
        t[key].replaceAll("Lifestyle Estate", () => site.brand);
  }
  t.policies = site.copy[lang]?.policies || "";
  return t;
}
export function ContactLinks({ site, t }) {
  return (
    <div className="direct-contact">
      {site.email && <a href={"mailto:" + site.email}>{site.email}</a>}
      {site.phone && (
        <a href={"tel:" + site.phone.replace(/[^+0-9]/g, "")}>{site.phone}</a>
      )}
      {site.contact && (
        <a target="_blank" rel="noopener noreferrer" href={site.contact}>
          {t.contact} ↗
        </a>
      )}
    </div>
  );
}
