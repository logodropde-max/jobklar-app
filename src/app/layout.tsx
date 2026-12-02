import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { PRODUKT, hauptfarbeCss } from "@/config/produkt";
import { Kopf } from "@/components/Kopf";
import { Fuss } from "@/components/Fuss";

// Lato, SIL Open Font License 1.1 (kommerziell nutzbar), Lizenz in public/fonts/OFL-Lato.txt
const lato = localFont({
  src: [
    { path: "../../public/fonts/Lato-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Lato-Italic.ttf", weight: "400", style: "italic" },
    { path: "../../public/fonts/Lato-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-lato",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${PRODUKT.name} – ${PRODUKT.slogan}`,
  description: "Lebenslauf und Anschreiben in Minuten. Erzähl einfach, was du gemacht hast. Wir machen den Rest.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbfaf7" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={lato.variable} style={{ ["--haupt" as string]: hauptfarbeCss() }}>
      <body className="min-h-dvh antialiased">
        <Kopf />
        <main>{children}</main>
        <Fuss />
      </body>
    </html>
  );
}
