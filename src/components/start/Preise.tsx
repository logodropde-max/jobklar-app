import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { texte, t } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { KnopfLink } from "@/components/ui/Knopf";

/** Startseite, Abschnitt „Preis“: eine einzige, klare Preiskarte mit Leistungen und Knopf. Alle Pläne stehen auf /preise. */
export function Preise() {
  const tx = texte().startseite.preise;
  const k = tx.karte;
  return (
    <section id="preise" aria-labelledby="preise-titel" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:py-28">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <Einblenden>
          <h2 id="preise-titel" className="text-3xl font-bold tracking-tight sm:text-5xl">
            {tx.titel}
          </h2>
          <p className="mt-4 max-w-lg text-lg text-leise">{tx.text}</p>
        </Einblenden>

        <Einblenden verzoegerung={80}>
          <div className="rounded-lg border border-linie bg-flaeche p-6 shadow-leise sm:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-haupt">{k.name}</p>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-3">
              <span className="text-5xl font-bold tracking-tight [overflow-wrap:anywhere]">{t(k.preis)}</span>
              <span className="text-leise">{k.einheit}</span>
            </p>
            <ul className="mt-6 space-y-3">
              {k.punkte.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span aria-hidden className="mt-1 grid size-[18px] shrink-0 place-items-center rounded-full bg-haupt text-white">
                    <Check className="size-3" strokeWidth={3.5} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <KnopfLink href="/start" gross className="mt-8 w-full">
              {k.knopf}
              <ArrowRight aria-hidden />
            </KnopfLink>
            <p className="mt-3 text-center text-[15px] text-leise">{k.klein}</p>
            <p className="mt-5 border-t border-linie pt-4 text-[15px] text-leise">
              {t(k.alternative)}{" "}
              <Link href="/preise" className="inline-flex min-h-11 items-center font-semibold text-haupt underline underline-offset-4 hover:no-underline">
                {k.details}
              </Link>
            </p>
          </div>
        </Einblenden>
      </div>
    </section>
  );
}
