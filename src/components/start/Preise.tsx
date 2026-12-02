import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { PreisKarten } from "@/components/zahlung/PreisKarten";

/** Startseite, Punkt 8: Überschrift und dieselben Preis-Karten wie auf /preise. */
export function Preise() {
  const tx = texte().startseite.preise;
  return (
    <section id="preise" aria-labelledby="preise-titel" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:py-28">
      <Einblenden>
        <h2 id="preise-titel" className="text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-leise">{tx.text}</p>
        <p className="mt-2 max-w-2xl text-leise">{tx.hinweis}</p>
      </Einblenden>
      <Einblenden className="mt-10" verzoegerung={80}>
        <PreisKarten />
      </Einblenden>
    </section>
  );
}
