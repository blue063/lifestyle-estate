import "@fontsource/libre-caslon-display/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/noto-serif-thai/thai-400.css";
import "@fontsource/noto-sans-thai/thai-400.css";
import "@fontsource/noto-serif-sc/400.css";
import { getSite } from "@/lib/site";
import "./globals.css";
import "./signature.css";
import "./mobile.css";
import "./chat.css";
import "./estate-layouts.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export const dynamic = "force-dynamic";
export default async function RootLayout({ children }) {
  const { language } = await getSite();
  return (
    <html lang={language === "zh" ? "zh-CN" : language}>
      <body>{children}</body>
    </html>
  );
}
