import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { PreisKarten } from "@/components/zahlung/PreisKarten";

export const metadata: Metadata = { title: `Preise – ${PRODUKT.name}` };

function Liste({ punkte }: { punkte: readonly string[] }) {
  return (
    <ul className="space-y-3 rounded-lg border border-border bg-card p-6 shadow-leise sm:p-7">
      {punkte.map((p) => (
        <li key={p} className="flex items-start gap-3">
          <span aria-hidden className="mt-1 grid size-[18px] shrink-0 place-items-center rounded-full bg-haupt text-white">
            <Check className="size-3" strokeWidth={3.5} />
          </span>
          {p}
        </li>
      ))}
    </ul>
  );
}

export default function PreisSeite() {
  const tx = texte().zahlung;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 sm:pt-20">
      <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{tx.titel}</h1>
      <p className="mt-4 max-w-2xl text-lg text-leise">{tx.unterzeile}</p>

      <PreisKarten className="mt-10" />

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        <Liste punkte={tx.enthalten} />
        <Liste punkte={tx.versprechen} />
      </div>
    </div>
  );
}
