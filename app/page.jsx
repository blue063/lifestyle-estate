import Estate from "@/components/estate";
import { getSite, metadataFor } from "@/lib/site";

export const generateMetadata = () => metadataFor();
export default async function Home({ searchParams }) {
  const site = await getSite();
  const layout =
    (await searchParams).layout === "signature" ? "signature" : site.layout;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.brand,
    url: site.seo.url,
    ...(site.email ? { email: site.email } : {}),
    ...(site.phone ? { telephone: site.phone } : {}),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Estate site={site} layout={layout} />
    </>
  );
}
