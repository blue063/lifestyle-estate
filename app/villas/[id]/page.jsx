import { notFound } from "next/navigation";
import Estate from "@/components/estate";
import { getSite, metadataFor } from "@/lib/site";
import { villas } from "@/lib/content";

export async function generateMetadata({ params }) {
  return metadataFor((await params).id);
}
export default async function VillaPage({ params }) {
  const { id } = await params;
  const base = villas.find((v) => v.id === id);
  if (!base) notFound();
  const site = await getSite(),
    villa = site.villas[id] || base;
  const schema = {
    "@context": "https://schema.org",
    "@type": "House",
    name: villa.name,
    url: new URL("/villas/" + id + "/", site.seo.url),
    image: new URL(villa.photo || base.photo, site.seo.url),
    numberOfBedrooms: villa.beds,
    occupancy: { "@type": "QuantitativeValue", maxValue: villa.capacity },
    address: {
      "@type": "PostalAddress",
      addressLocality: base.area,
      addressRegion: "Phuket",
      addressCountry: "TH",
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Estate site={site} layout={site.layout} initialVilla={id} />
    </>
  );
}
