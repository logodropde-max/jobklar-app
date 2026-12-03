"use client";

/**
 * Startseite, Abschnitt „Vorlagen“: einfaches Raster mit den sechs Vorlagen (Handy 2 Spalten, PC 3).
 * Jede Karte zeigt ein echtes Beispiel. Ein Klick startet mit dieser Vorlage (/start?vorlage=…).
 */
import { memo, useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { VorlageDef } from "@/vorlagen/vorlagen";
import { VORLAGEN } from "@/vorlagen/vorlagen";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { texte, t } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

export function VorlagenRaster() {
  const tx = texte().startseite.vorlagen;
  return (
    <section id="vorlagen" aria-labelledby="vorlagen-titel" className="scroll-mt-16 border-y border-linie bg-flaeche">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <Einblenden className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-haupt">{tx.kicker}</p>
          <h2 id="vorlagen-titel" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
            {tx.titel}
          </h2>
          <p className="mt-4 text-lg text-leise">{tx.text}</p>
        </Einblenden>

        <ul className="mt-10 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-6 lg:grid-cols-3">
          {VORLAGEN.map((v) => (
            <li key={v.id}>
              <Link
                href={`/start?vorlage=${v.id}`}
                aria-label={t(tx.label, { name: v.name, beschreibung: v.beschreibung })}
                className="group flex h-full flex-col rounded-lg border border-linie bg-grund p-2.5 transition-colors hover:border-haupt sm:p-4"
              >
                <Bild vorlage={v} />
                <span className="mt-3 flex items-center justify-between gap-2 px-1 text-lg font-bold">
                  {v.name}
                  <ArrowRight aria-hidden className="size-5 shrink-0 text-haupt transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-0.5 hidden px-1 text-[15px] text-leise sm:block">{v.beschreibung}</span>
                <span className="mt-2 px-1 pb-1 text-[15px] font-semibold text-haupt max-sm:sr-only">{tx.waehlen}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Erste Seite des Beispiel-Lebenslaufs in dieser Vorlage. Rein zur Ansicht. */
const Bild = memo(function Bild({ vorlage }: { vorlage: VorlageDef }) {
  const lebenslauf = useMemo(
    () => ({ ...BEISPIEL_LEBENSLAUF, design: { ...BEISPIEL_LEBENSLAUF.design, vorlage: vorlage.id, schrift: vorlage.schrift } }),
    [vorlage],
  );
  return (
    <div aria-hidden className="pointer-events-none aspect-[210/297] w-full select-none overflow-hidden rounded-md border border-linie bg-white">
      <LebenslaufVorschau lebenslauf={lebenslauf} />
    </div>
  );
});
