/**
 * Startseite, Punkt 9: Kundenstimmen als Laufband. Ohne Einträge in STIMMEN wird nichts angezeigt.
 * Vorlage: 21st.dev „Testimonials with Marquee“, angepasst. Das Laufband ist selbst gebaut (reines CSS):
 * Es hält bei Zeigen und Fokus an. Bei „Bewegung reduzieren“ wird daraus ein ruhiges Raster.
 * Statt Fotos von fremden Servern zeigt jede Karte einen Kreis mit Initialen.
 */
import type { CSSProperties } from "react";
import { STIMMEN, type Stimme } from "@/config/produkt";
import { texte } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { cn } from "@/lib/utils";

const CSS = `
.stimmen-band{display:flex;gap:1.25rem;overflow:hidden;-webkit-mask-image:linear-gradient(to right,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(to right,transparent,#000 6%,#000 94%,transparent)}
.stimmen-reihe{display:flex;flex:none;gap:1.25rem;margin:0;padding:.25rem 0 1rem;list-style:none;animation:stimmen-lauf var(--stimmen-dauer,40s) linear infinite}
.stimmen-band:hover .stimmen-reihe,.stimmen-band:focus .stimmen-reihe,.stimmen-band:focus-within .stimmen-reihe{animation-play-state:paused}
@keyframes stimmen-lauf{from{transform:translateX(0)}to{transform:translateX(calc(-100% - 1.25rem))}}
@media (prefers-reduced-motion:reduce){
.stimmen-band{display:block;overflow:visible;-webkit-mask-image:none;mask-image:none}
.stimmen-reihe{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));animation:none}
.stimmen-reihe > li{width:auto}
.stimmen-kopie{display:none}
}
`;

function initialen(name: string): string {
  const teile = name.trim().split(/\s+/).filter(Boolean);
  const erste = teile[0]?.[0] ?? "";
  const letzte = teile.length > 1 ? (teile[teile.length - 1]?.[0] ?? "") : "";
  return (erste + letzte).toLocaleUpperCase("de-DE");
}

function Karte({ stimme, kopie }: { stimme: Stimme; kopie?: boolean }) {
  return (
    <li
      aria-hidden={kopie || undefined}
      className={cn("flex w-[min(22rem,80vw)] flex-none flex-col rounded-lg border border-border bg-card p-6 shadow-leise", kopie && "stimmen-kopie")}
    >
      <figure className="flex h-full flex-col">
        <blockquote className="flex-1 text-text">„{stimme.text}“</blockquote>
        <figcaption className="mt-5 flex items-center gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-haupt-hell text-[15px] font-bold text-haupt-dunkel">
            {initialen(stimme.name)}
          </span>
          <span className="min-w-0">
            <span className="block font-bold leading-tight">{stimme.name}</span>
            {stimme.zusatz && <span className="block text-[15px] text-leise">{stimme.zusatz}</span>}
          </span>
        </figcaption>
      </figure>
    </li>
  );
}

export function Stimmen() {
  if (STIMMEN.length === 0) return null;
  const tx = texte().marketing.stimmen;
  // Bei wenigen Stimmen wird die Reihe wiederholt, damit das Band auch auf breiten Bildschirmen keine Lücke hat.
  const wiederholungen = Math.ceil(6 / STIMMEN.length);
  const reihe = Array.from({ length: wiederholungen }, (_, runde) => STIMMEN.map((stimme, i) => ({ stimme, runde, i }))).flat();
  // Gleichmäßiges Tempo, egal wie viele Stimmen es sind
  const dauer = `${reihe.length * 8}s`;

  return (
    <section aria-labelledby="stimmen-titel" className="py-20 sm:py-28">
      <style>{CSS}</style>
      <Einblenden className="mx-auto max-w-6xl px-4">
        <h2 id="stimmen-titel" className="text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-leise">{tx.text}</p>
      </Einblenden>

      <div
        role="group"
        aria-label={tx.laufband}
        tabIndex={0}
        className="stimmen-band mx-auto mt-10 max-w-[100rem] px-4"
        style={{ "--stimmen-dauer": dauer } as CSSProperties}
      >
        <ul className="stimmen-reihe">
          {reihe.map((e) => (
            <Karte key={`${e.runde}-${e.i}`} stimme={e.stimme} kopie={e.runde > 0} />
          ))}
        </ul>
        {/* Zweite Reihe nur für den nahtlosen Lauf, für Vorlesehilfen versteckt */}
        <ul className="stimmen-reihe stimmen-kopie" aria-hidden>
          {reihe.map((e) => (
            <Karte key={`${e.runde}-${e.i}`} stimme={e.stimme} kopie />
          ))}
        </ul>
      </div>
    </section>
  );
}
