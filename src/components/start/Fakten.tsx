/**
 * Drei Fakten direkt unter dem Einstieg.
 * Vorlage: 21st.dev „Stats 2“, angepasst (echte Aussagen statt Prozentzahlen,
 * ohne Bewertungs-Block und ohne zweiten Knopf).
 */
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";

export function Fakten() {
  const tx = texte().startseite.fakten;

  return (
    <section aria-labelledby="fakten-titel" className="mx-auto max-w-6xl px-4 pb-4 pt-20 sm:pb-6 sm:pt-28">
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
  );
}
