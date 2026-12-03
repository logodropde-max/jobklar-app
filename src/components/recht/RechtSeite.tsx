import { texte, t } from "@/i18n";
import { Hinweis } from "@/components/ui/Karte";
import { Lesebalken } from "@/components/effekte/Lesebalken";

type Abschnitt = { id?: string; titel: string; text: readonly string[] };

/** Rechtliche Seite als klar markierter Platzhalter. */
export function RechtSeite({ inhalt }: { inhalt: { titel: string; abschnitte: readonly Abschnitt[] } }) {
  const tx = texte().recht;
  return (
    <article className="mx-auto max-w-3xl px-4 pt-10 sm:pt-16">
      <Lesebalken />
      <h1 className="text-3xl font-bold">{inhalt.titel}</h1>
      <div className="mt-4"><Hinweis art="warnung">{tx.pruefHinweis}</Hinweis></div>
      <div className="mt-8 space-y-8">
        {inhalt.abschnitte.map((a) => (
          <section key={a.titel} id={a.id} className="scroll-mt-24">
            <h2 className="text-xl font-bold">{a.titel}</h2>
            <div className="mt-2 space-y-2 text-leise">
              {a.text.map((z) => (
                <p key={z}>{t(z)}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-leise">{tx.stand}</p>
    </article>
  );
}
