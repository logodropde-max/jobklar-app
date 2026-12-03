import type { Metadata } from "next";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { FotoStudio } from "@/components/fotos/FotoStudio";
import { FotoAnleitung } from "@/components/fotos/FotoAnleitung";
import { FotoVergleich } from "@/components/start/FotoVergleich";

export const metadata: Metadata = { title: `Bewerbungsfotos – ${PRODUKT.name}` };

export default function FotoSeite() {
  const tx = texte().fotos;
  return (
    <div className="relative isolate">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,var(--haupt-hell),transparent)]"
      />
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:pt-16">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">{tx.titel}</h1>
        <p className="mt-4 max-w-2xl text-lg text-leise">{tx.unterzeile}</p>
        <ol className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
          {tx.schritte.map((s, i) => (
            <li key={s} className="flex items-center gap-2.5 font-semibold">
              <span aria-hidden className="grid size-7 place-items-center rounded-full bg-haupt text-sm text-white">
                {i + 1}
              </span>
              <span>
                <span className="sr-only">{i + 1}. </span>
                {s}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {/* Vorher-Nachher-Vergleich (stand früher auf der Startseite) */}
      <FotoVergleich eingebettet />
      <div className="mx-auto max-w-4xl px-4 pb-20">
        <div className="space-y-6">
          <FotoAnleitung />
          <FotoStudio />
        </div>
      </div>
    </div>
  );
}
