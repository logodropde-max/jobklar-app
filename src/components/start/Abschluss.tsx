/**
 * Startseite, Punkt 11: Abschluss mit einer Überschrift, einem Satz und einem großen Knopf.
 * Vorlage: 21st.dev „CTA Section 2“, angepasst (kein E-Mail-Feld, keine Avatare, keine Zahlen).
 */
import { ArrowRight } from "lucide-react";
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { KnopfLink } from "@/components/ui/Knopf";

export function Abschluss() {
  const tx = texte().marketing.abschluss;
  return (
    <section aria-labelledby="abschluss-titel" className="mx-auto max-w-6xl px-4 pb-20 pt-4 sm:pb-28">
      <Einblenden>
        <div className="bereich-dunkel relative isolate overflow-hidden rounded-lg px-6 py-14 text-center sm:px-12 sm:py-20">
          {/* Leiser grüner Schein von oben, reine Zierde */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-2/3 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_srgb,var(--akzent-hell)_16%,transparent),transparent)]"
          />
          <h2 id="abschluss-titel" className="mx-auto max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            {tx.titel}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-leise">{tx.text}</p>
          <div className="mt-8 flex justify-center">
            <KnopfLink href="/start" gross className="max-sm:w-full">
              {tx.knopf}
              <ArrowRight aria-hidden />
            </KnopfLink>
          </div>
        </div>
      </Einblenden>
    </section>
  );
}
