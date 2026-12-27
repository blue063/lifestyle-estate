import "@fontsource/libre-caslon-display/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/noto-serif-thai/thai-400.css";
import "@fontsource/noto-sans-thai/thai-400.css";
import "@fontsource/noto-serif-sc/400.css";
import "./globals.css";
import "./signature.css";
import "./mobile.css";
import "./chat.css";
import "./estate-layouts.css";
export const viewport = {width:"device-width",initialScale:1,viewportFit:"cover",interactiveWidget:"resizes-content"};
export const metadata={title:"Lifestyle Estate | Private Villas in Phuket",description:"Explore two private Phuket villas and plan your stay."};
export default function RootLayout({children}) {return <html lang="en"><body>{children}</body></html>;}
