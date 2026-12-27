import { getSite } from "@/lib/site";
import { villas } from "@/lib/content";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const { seo } = await getSite();
  if (!seo.index || process.env.VERCEL_ENV === "preview") return [];
  return ["/", ...villas.map((v) => "/villas/" + v.id + "/")].map((path) => ({
    url: new URL(path, seo.url).href,
  }));
}
