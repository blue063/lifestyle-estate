import { cache } from "react";
import { estateApi } from "./api";
import { villas, copy } from "./content";

const fallback = {
  brand: "Lifestyle Estate",
  language: "en",
  layout: "signature",
  picker: true,
  villas: {},
  copy: {},
  requests: false,
  chatReady: false,
  analytics: false,
  offline: true,
  seo: {
    title: "Lifestyle Estate | Private Villas in Phuket",
    description: "Explore two private Phuket villas and plan your stay.",
    index: false,
    url: "https://lifestyle-estate.vercel.app/",
    image: "/images/rung-0.webp",
  },
};
export const getSite = cache(async () => {
  try {
    return await estateApi();
  } catch {
    return fallback;
  }
});
export async function metadataFor(id, alternate = false) {
  const site = await getSite(),
    seo = site.seo;
  const i = villas.findIndex((v) => v.id === id);
  const villa = i < 0 ? null : site.villas[id] || villas[i];
  const title = villa ? villa.name + " | " + site.brand : seo.title;
  const description = villa
    ? site.copy[site.language]?.["desc" + i] || copy(site.language)["desc" + i]
    : seo.description;
  const url = new URL(villa ? "/villas/" + id + "/" : "/", seo.url);
  const image = villa ? villa.photo || villas[i].photo : seo.image;
  const index = seo.index && !alternate && process.env.VERCEL_ENV !== "preview";
  return {
    title,
    description,
    metadataBase: new URL(seo.url),
    alternates: { canonical: url.href },
    robots: { index, follow: seo.index },
    verification: seo.verification ? { google: seo.verification } : undefined,
    openGraph: {
      url,
      siteName: site.brand,
      title,
      description,
      type: "website",
      images: image ? [new URL(image, seo.url)] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [new URL(image, seo.url)] : [],
    },
  };
}
