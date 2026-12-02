import type { Metadata } from "next";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { FotoStudio } from "@/components/fotos/FotoStudio";
import { FotoAnleitung } from "@/components/fotos/FotoAnleitung";

export const metadata: Metadata = { title: `Bewerbungsfotos – ${PRODUKT.name}` };

export default function FotoSeite() {
  const tx = texte().fotos;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 sm:pt-16">
      <h1 className="text-3xl font-bold sm:text-4xl">{tx.titel}</h1>
      <p className="mt-3 max-w-2xl text-lg text-leise">{tx.unterzeile}</p>
      <ol className="mt-6 flex flex-wrap gap-2 text-[15px]">
        {tx.schritte.map((s, i) => (
          <li key={s} className="rounded-full border border-linie bg-flaeche px-3 py-1">
            <span className="font-semibold text-haupt">{i + 1}.</span> {s}
          </li>
        ))}
      </ol>
      <div className="mt-8 space-y-6">
        <FotoAnleitung />
        <FotoStudio />
      </div>
    </div>
  );
}
