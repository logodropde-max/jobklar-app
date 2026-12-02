/**
 * Startseite, Punkt 10: sechs Fragen als Karten. Alle Antworten stehen im HTML (ohne JavaScript lesbar).
 * Vorlage: 21st.dev „FAQ 13“, angepasst (Texte deutsch, Spezial-Knopf durch normalen Knopf ersetzt).
 */
import { Mail } from "lucide-react";
import { GRENZEN, PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { knopfKlassen } from "@/components/ui/Knopf";
import { cn } from "@/lib/utils";

export function Fragen() {
  const tx = texte().marketing.fragen;
  return (
    <section id="fragen" aria-labelledby="fragen-titel" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:py-28">
      <Einblenden>
        <h2 id="fragen-titel" className="text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-leise">{tx.text}</p>
      </Einblenden>

      <ul className="mt-10 grid gap-4 md:grid-cols-2">
        {tx.liste.map((f, i) => (
          <Einblenden als="li" key={f.frage} verzoegerung={(i % 2) * 80} className="flex gap-4 rounded-lg border border-border bg-card p-6 shadow-leise">
            <span aria-hidden className="pt-0.5 text-[15px] font-bold tabular-nums text-haupt">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-bold leading-snug">{f.frage}</h3>
              <p className="mt-2 text-leise [overflow-wrap:anywhere]">{t(f.antwort, { tage: GRENZEN.selfiesLoeschenNachTagen })}</p>
            </div>
          </Einblenden>
        ))}
      </ul>

      <div className="mt-10 flex justify-start md:justify-center">
        <a href={`mailto:${PRODUKT.supportEmail}`} className={cn(knopfKlassen("zweit"), "max-w-full")}>
          <Mail aria-hidden />
          {tx.knopf}
        </a>
      </div>
    </section>
  );
}
