/**
 * Drei Fakten direkt unter dem Einstieg.
 * Vorlage: 21st.dev „Stats 2“, angepasst (echte Aussagen statt Prozentzahlen,
 * ohne Bewertungs-Block und ohne zweiten Knopf).
 */
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

export function Fakten() {
  const tx = texte().startseite.fakten;

  // Liegt wie eine Karte über dem Einstieg: runde Ecken oben, schiebt sich beim Scrollen darüber.
  return (
    <div className="relative z-10 -mt-8 rounded-t-[28px] bg-grund shadow-[0_-24px_48px_-24px_rgba(0,0,0,0.55)] sm:-mt-10 sm:rounded-t-[36px]">
    <section aria-labelledby="fakten-titel" className="mx-auto max-w-6xl px-4 pb-4 pt-16 sm:pb-6 sm:pt-24">
      <h2 id="fakten-titel" className="sr-only">
        {tx.titel}
      </h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {tx.liste.map((f, i) => (
          <Einblenden
            key={f.wert}
            als="li"
            verzoegerung={i * 90}
            className="flex min-h-48 flex-col justify-between gap-8 rounded-lg border border-linie bg-flaeche p-6 shadow-leise sm:min-h-60 sm:p-7"
          >
            <p className="flex items-center gap-2.5 text-[15px] text-leise">
              <span aria-hidden className="size-2 rounded-full bg-haupt" />
              {f.kopf}
            </p>
            <p>
              <span className="block text-5xl font-bold leading-none tracking-tight sm:text-6xl">{f.wert}</span>
              <span className="mt-3 block text-leise">{f.text}</span>
            </p>
          </Einblenden>
        ))}
      </ul>
    </section>
    </div>
  );
}
