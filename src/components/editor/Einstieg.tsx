"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, FileText, Files, Mail, type LucideIcon } from "lucide-react";
import type { Projekt, Ziel } from "@/lib/types";
import { neuesProjekt } from "@/lib/leer";
import { ladeProjekt, speichereProjekt } from "@/lib/speicher";
import { VORLAGEN } from "@/vorlagen/vorlagen";
import { texte } from "@/i18n";
import { KnopfLink } from "@/components/ui/Knopf";

const ZIELE: { ziel: Ziel; symbol: LucideIcon }[] = [
  { ziel: "lebenslauf", symbol: FileText },
  { ziel: "anschreiben", symbol: Mail },
  { ziel: "beides", symbol: Files },
];

/**
 * Einstieg mit genau einer Frage: „Was brauchst du?“ Ein Klick auf eine Karte genügt, dann geht es in den Editor.
 * Alles Weitere fragt die KI später im Chat. ?ziel=<ziel> (Auswahl im Hero der Startseite) startet sofort. ?vorlage=<id> (aus dem Raster der Startseite) wird ins Projekt übernommen.
 */
export function Einstieg() {
  const tx = texte().startseite.einstieg;
  const router = useRouter();
  const params = useSearchParams();
  const vorlage = VORLAGEN.find((v) => v.id === params.get("vorlage"));
  // ?ziel=… kommt von der Auswahl im Hero der Startseite: ohne vorhandenen Entwurf geht es sofort los
  const zielWunsch = ZIELE.find((z) => z.ziel === params.get("ziel"))?.ziel;
  const [vorhanden, setVorhanden] = useState<Projekt | null>(null);
  const [bereit, setBereit] = useState(false);
  const gestartet = useRef(false);

  const los = useCallback(
    (ziel: Ziel, ersetzen = false) => {
      const p = neuesProjekt(ziel);
      if (vorlage) p.lebenslauf.design = { ...p.lebenslauf.design, vorlage: vorlage.id, schrift: vorlage.schrift };
      speichereProjekt(p);
      if (ersetzen) router.replace("/editor");
      else router.push("/editor");
    },
    [router, vorlage],
  );

  useEffect(() => {
    if (gestartet.current) return;
    gestartet.current = true;
    const p = ladeProjekt();
    const angefangen = !!p && !!(p.lebenslauf.persoenlich.vorname || p.lebenslauf.erfahrung.length || p.lebenslauf.ausbildung.length || p.anschreiben?.absaetze.length);
    if (angefangen) setVorhanden(p);
    // Ein angefangener Entwurf wird nie stillschweigend ersetzt: dann erscheint die Frage mit „Weitermachen“
    if (zielWunsch && !angefangen) los(zielWunsch, true);
    else setBereit(true);
  }, [zielWunsch, los]);

  if (!bereit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-leise" role="status">
        {texte().allgemein.laden}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-20">
      {vorhanden && (
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-haupt/20 bg-haupt-hell p-4 sm:px-5">
          <p className="font-bold text-haupt-dunkel">{tx.weitermachen}</p>
          <KnopfLink href={vorlage ? `/editor?vorlage=${vorlage.id}` : "/editor"}>{tx.weitermachenKnopf}</KnopfLink>
        </div>
      )}

      <h1 id="einstieg-titel" className="text-4xl font-bold tracking-tight sm:text-6xl">
        {tx.titel}
      </h1>
      <p className="mt-3 text-lg text-leise">{tx.text}</p>

      <ul aria-labelledby="einstieg-titel" className="mt-8 grid gap-4 sm:grid-cols-3">
        {ZIELE.map(({ ziel, symbol: Symbol }) => (
          <li key={ziel}>
            <button
              type="button"
              onClick={() => los(ziel)}
              className="group flex h-full min-h-24 w-full items-center gap-4 rounded-lg border border-linie bg-flaeche p-5 text-left shadow-leise transition-colors hover:border-haupt hover:bg-haupt-hell sm:min-h-52 sm:flex-col sm:items-start sm:p-6"
            >
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-haupt-hell text-haupt transition-colors group-hover:bg-haupt group-hover:text-white">
                <Symbol aria-hidden className="size-7" />
              </span>
              <span className="min-w-0 flex-1 sm:mt-auto sm:flex-none">
                <span className="block text-2xl font-bold">{tx.ziele[ziel].titel}</span>
                <span className="mt-0.5 block text-leise">{tx.ziele[ziel].text}</span>
              </span>
              <ArrowRight aria-hidden className="size-6 shrink-0 text-haupt sm:hidden" />
            </button>
          </li>
        ))}
      </ul>

      {vorhanden && <p className="mt-5 text-sm text-leise">{tx.neuHinweis}</p>}
    </div>
  );
}
