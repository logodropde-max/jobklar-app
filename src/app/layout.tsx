import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { PRODUKT, hauptfarbeCss } from "@/config/produkt";
import { texte } from "@/i18n";
import { istTestmodus } from "@/lib/testmodus";
import { Kopf } from "@/components/Kopf";
import { Fuss } from "@/components/Fuss";
import { Meldungen } from "@/components/ui/toaster";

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
  const testmodus = istTestmodus();
  return (
    <html
      lang="de"
      className={lato.variable}
      // --band: Höhe des Testmodus-Bands. Feste Köpfe nutzen top-[var(--band)], damit nichts überdeckt wird.
      style={{ ["--haupt" as string]: hauptfarbeCss(), ["--band" as string]: testmodus ? "2rem" : "0px" }}
    >
      <body className="min-h-dvh pt-[var(--band)] antialiased">
        {testmodus && (
          <div
            role="status"
            className="fixed inset-x-0 top-0 z-[70] flex h-8 items-center justify-center bg-[#fde047] px-3 text-center text-[13px] font-bold leading-none text-[#3f3200]"
          >
            {texte().testmodus.band}
          </div>
        )}
        <Kopf />
        <main>{children}</main>
        <Fuss />
        <Meldungen />
      </body>
    </html>
  );
}
