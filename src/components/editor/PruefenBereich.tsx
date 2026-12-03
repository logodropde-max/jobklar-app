"use client";

import { useEffect, type ReactNode } from "react";
import { texte } from "@/i18n";
import { BearbeitenBereich } from "./BearbeitenBereich";
import { DesignBereich } from "./DesignBereich";
import { CheckBereich } from "./CheckBereich";
import type { EditorKontext } from "./kontext";

/** Feld-Schlüssel für den Block „Vorlage und Foto“ (z. B. nach der Übernahme eines Bewerbungsfotos). */
export const FELD_AUSSEHEN = "aussehen";

/** Schritt „Prüfen“: Angaben, Aussehen und Abschluss-Check stehen untereinander auf einer Seite. */
export function PruefenBereich({ ctx, fokus }: { ctx: EditorKontext; fokus: { feld: string; nr: number } | null }) {
  const tx = texte().editor.pruefen;

  useEffect(() => {
    if (fokus?.feld !== FELD_AUSSEHEN) return;
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("block-aussehen")?.scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" });
  }, [fokus]);

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
        <p className="mt-1 text-leise">{tx.text}</p>
      </div>
      <Block nr={1} titel={tx.angaben}>
        <BearbeitenBereich ctx={ctx} fokus={fokus && fokus.feld !== FELD_AUSSEHEN ? fokus : null} />
      </Block>
      <Block nr={2} titel={tx.aussehen} id="block-aussehen">
        <DesignBereich ctx={ctx} />
      </Block>
      <Block nr={3} titel={tx.check}>
        <CheckBereich ctx={ctx} />
      </Block>
    </div>
  );
}

function Block({ nr, titel, id, children }: { nr: number; titel: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={titel} className="scroll-mt-40">
      <h3 className="mb-3 flex items-center gap-2.5 text-xl font-bold tracking-tight">
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-haupt-hell text-sm text-haupt-dunkel">
          {nr}
        </span>
        {titel}
      </h3>
      {children}
    </section>
  );
}
