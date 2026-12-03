/**
 * „So geht's“: genau drei Schritte mit Symbol, je einem kurzen Satz und einem kleinen Zusatz.
 * Vorlage: 21st.dev „How It Works“, stark vereinfacht.
 */
import { Check, Download, LayoutTemplate, MessageCircle, type LucideIcon } from "lucide-react";
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

const SYMBOLE: LucideIcon[] = [MessageCircle, LayoutTemplate, Download];

export function SoGehts() {
  const tx = texte().startseite.schritte;

  return (
    <section id="so-gehts" aria-labelledby="so-gehts-titel" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:py-28">
      <Einblenden className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-haupt">{tx.kicker}</p>
        <h2 id="so-gehts-titel" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
      </Einblenden>

      <ol className="mt-10 grid gap-5 sm:mt-14 md:grid-cols-3">
        {tx.liste.map((schritt, i) => {
          const Symbol = SYMBOLE[i] ?? Check;
          return (
            <Einblenden key={schritt.titel} als="li" verzoegerung={i * 100} className="flex flex-col rounded-lg border border-linie bg-flaeche p-6 shadow-leise sm:p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-14 items-center justify-center rounded-full bg-haupt-hell text-haupt">
                  <Symbol aria-hidden className="size-7" />
                </span>
                <span aria-hidden className="text-5xl font-bold leading-none text-linie">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-2xl font-bold">
                <span className="sr-only">{i + 1}. </span>
                {schritt.titel}
              </h3>
              <p className="mt-2 flex-1 text-leise">{schritt.text}</p>
              <p className="mt-5 flex items-center gap-2 border-t border-linie pt-4 text-[15px] font-semibold">
                <Check aria-hidden className="size-4 shrink-0 text-haupt" strokeWidth={3} />
                {schritt.zusatz}
              </p>
            </Einblenden>
          );
        })}
      </ol>
    </section>
  );
}
