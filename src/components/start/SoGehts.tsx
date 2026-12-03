/**
 * „So geht's“: drei Schritte mit Nummern, Linie und kurzen Vorteilen.
 * Vorlage: 21st.dev „How It Works“, angepasst (deutsche Texte aus der Sprachdatei,
 * Nummern und Linie auch am Handy, ruhiger Hover ohne Vergrößern).
 */
import { Check, Download, ListChecks, MessageCircle, type LucideIcon } from "lucide-react";
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

const SYMBOLE: LucideIcon[] = [MessageCircle, ListChecks, Download];

export function SoGehts() {
  const tx = texte().startseite.schritte;

  return (
    <section id="so-gehts" aria-labelledby="so-gehts-titel" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:py-28">
      <Einblenden className="mx-auto max-w-2xl md:text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-haupt">{tx.kicker}</p>
        <h2 id="so-gehts-titel" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
        <p className="mt-4 text-lg text-leise">{tx.text}</p>
      </Einblenden>

      <div data-schritte className="relative mt-12 sm:mt-16">
        {/* Verbindungslinie zwischen den Nummern (ab Tablet waagerecht) */}
        <div aria-hidden className="absolute left-[16.667%] right-[16.667%] top-5 hidden h-px bg-linie md:block">
          {/* Füllt sich beim Scrollen grün (ScrollEffekte) */}
          <div data-schritte-voll className="h-full origin-left scale-x-0 bg-haupt" />
        </div>

        <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
          {tx.liste.map((schritt, i) => {
            const Symbol = SYMBOLE[i] ?? Check;
            const vorteile: readonly string[] = tx.vorteile[i] ?? [];
            return (
              <Einblenden key={schritt.titel} als="li" verzoegerung={i * 120} className="relative flex flex-col pl-16 md:pl-0">
                {/* Am Handy läuft die Linie senkrecht an den Nummern entlang */}
                {i < tx.liste.length - 1 && (
                  <span aria-hidden className="absolute -bottom-8 left-5 top-10 w-px bg-linie md:hidden">
                    <span data-schritt-voll-senkrecht className="block h-full origin-top scale-y-0 bg-haupt" />
                  </span>
                )}
                <span
                  aria-hidden
                  data-schritt-nummer
                  className="absolute left-0 top-0 flex size-10 items-center justify-center rounded-full bg-haupt font-bold text-white ring-8 ring-grund md:static md:mx-auto"
                >
                  {i + 1}
                </span>

                <div className="flex flex-1 flex-col rounded-lg border border-linie bg-flaeche p-6 shadow-leise transition-colors duration-300 hover:border-haupt/40 md:mt-8">
                  <span className="mb-4 flex size-12 items-center justify-center rounded-md bg-haupt-hell text-haupt">
                    <Symbol aria-hidden className="size-6" />
                  </span>
                  <h3 className="text-xl font-bold">{schritt.titel}</h3>
                  <p className="mt-2 text-leise">{schritt.text}</p>
                  <ul className="mt-5 space-y-2.5 border-t border-linie pt-5">
                    {vorteile.map((v) => (
                      <li key={v} className="flex items-start gap-3 text-[16px]">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-haupt-hell text-haupt">
                          <Check aria-hidden className="size-3.5" strokeWidth={3} />
                        </span>
                        {v}
                      </li>
                    ))}
                  </ul>
                </div>
              </Einblenden>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
