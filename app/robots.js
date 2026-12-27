import { getSite } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function robots() {
  const { seo } = await getSite();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/admin/" },
    ...(seo.index ? { sitemap: new URL("sitemap.xml", seo.url).href } : {}),
  };
}
