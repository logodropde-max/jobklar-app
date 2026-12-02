/**
 * Funktionen als Raster.
 * Kartenstil nach Vorlage 21st.dev „FAQ 13“ (flache Karte, Kennung links, Titel und Text rechts),
 * angepasst: Symbol statt laufender Nummer, drei Spalten am Desktop.
 */
import { Camera, ClipboardCheck, LayoutTemplate, MessagesSquare, Mic, PenLine, type LucideIcon } from "lucide-react";
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

// Gleiche Reihenfolge wie startseite.funktionen.liste
const SYMBOLE: LucideIcon[] = [MessagesSquare, Mic, ClipboardCheck, PenLine, LayoutTemplate, Camera];

export function Funktionen() {
  const tx = texte().startseite.funktionen;

  return (
    <section aria-labelledby="funktionen-titel" className="border-y border-linie bg-flaeche">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <Einblenden className="flex flex-col gap-3 md:items-center md:text-center">
          <p className="w-fit rounded-md bg-haupt-hell px-2.5 py-1.5 text-sm font-bold text-haupt">{tx.kicker}</p>
          <h2 id="funktionen-titel" className="text-3xl font-bold tracking-tight sm:text-5xl">
            {tx.titel}
          </h2>
          <p className="max-w-2xl text-lg text-leise">{tx.text}</p>
        </Einblenden>

        <ul className="mt-12 grid gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-3">
          {tx.liste.map((f, i) => {
            const Symbol = SYMBOLE[i] ?? MessagesSquare;
            return (
              <Einblenden
                key={f.titel}
                als="li"
                verzoegerung={(i % 3) * 90}
                className="flex gap-4 rounded-lg border border-linie bg-grund p-6 shadow-leise"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-haupt-hell text-haupt">
                  <Symbol aria-hidden className="size-5" />
                </span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="text-lg font-bold leading-snug">{f.titel}</h3>
                  <p className="text-[16px] text-leise">{f.text}</p>
                </div>
              </Einblenden>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
