import Link from "next/link";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { KnopfLink } from "@/components/ui/Knopf";
import { BeispielVorschau } from "@/components/editor/BeispielVorschau";

export default function Startseite() {
  const tx = texte().startseite;

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 pb-16 pt-12 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.12em] text-haupt">{tx.hero.kicker}</p>
          <h1 className="text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">{PRODUKT.slogan}</h1>
          <p className="mt-5 max-w-xl text-lg text-leise sm:text-xl">{tx.hero.unterzeile}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <KnopfLink href="/start" gross>
              {tx.hero.knopf}
            </KnopfLink>
            <a href="#beispiel" className="inline-flex min-h-14 items-center justify-center rounded-xl px-5 font-semibold text-haupt hover:bg-haupt-hell">
              {tx.hero.beispielZeigen}
            </a>
          </div>
          <p className="mt-3 text-[15px] text-leise">{tx.hero.klein}</p>
        </div>
        <div id="beispiel" className="scroll-mt-24">
          <div className="mx-auto max-w-md rotate-[0.6deg] lg:max-w-none">
            <BeispielVorschau />
          </div>
        </div>
      </section>

      {/* Schritte */}
      <section className="border-y border-linie bg-flaeche">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">{tx.schritte.titel}</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-3">
            {tx.schritte.liste.map((s, i) => (
              <li key={s.titel}>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-haupt-hell text-lg font-bold text-haupt">{i + 1}</span>
                <h3 className="mt-4 text-xl font-bold">{s.titel}</h3>
                <p className="mt-2 text-leise">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Vorteile */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">{tx.vorteile.titel}</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {tx.vorteile.liste.map((v) => (
            <div key={v.titel} className="border-l-2 border-haupt pl-5">
              <h3 className="text-xl font-bold">{v.titel}</h3>
              <p className="mt-1 text-leise">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Preise */}
      <section className="border-y border-linie bg-flaeche">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">{tx.preise.titel}</h2>
          <p className="mt-3 max-w-2xl text-lg text-leise">{tx.preise.text}</p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {[tx.preise.monat, tx.preise.drei].map((plan) => (
              <div key={plan.name} className="rounded-2xl border border-linie bg-grund p-6 sm:p-8">
                <p className="text-lg font-bold">{plan.name}</p>
                <p className="mt-3 text-4xl font-bold tracking-tight">{t(plan.preis)}</p>
                <p className="text-leise">{plan.einheit}</p>
                <ul className="mt-6 space-y-2">
                  {plan.punkte.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span aria-hidden className="font-bold text-haupt">✓</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[15px] text-leise">{tx.preise.hinweis}</p>
          <Link href="/preise" className="mt-4 inline-block font-semibold text-haupt underline underline-offset-4">
            {tx.preise.knopf}
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">{tx.faq.titel}</h2>
        <div className="mt-8 divide-y divide-linie border-y border-linie">
          {tx.faq.liste.map((f) => (
            <details key={f.frage} className="group py-1">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                {f.frage}
                <span aria-hidden className="text-2xl text-haupt transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pb-5 text-leise">{t(f.antwort)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Schluss */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="rounded-3xl bg-haupt px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <h2 className="text-3xl font-bold sm:text-4xl">{tx.schluss.titel}</h2>
          <p className="mt-3 text-lg text-white/85">{tx.schluss.text}</p>
          <Link
            href="/start"
            className="mt-8 inline-flex min-h-14 items-center justify-center rounded-xl bg-white px-8 text-lg font-semibold text-haupt-dunkel hover:bg-white/90"
          >
            {tx.hero.knopf}
          </Link>
        </div>
      </section>
    </>
  );
}
