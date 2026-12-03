"use client";

/**
 * Einstieg der Startseite: großer Schriftzug über einem ruhigen Video.
 * Vorlage: 21st.dev „Prisma Hero“, angepasst (deutsche Texte, lokales Video mit Standbild
 * und grünem Verlauf als Rückfall, Einblenden per CSS statt framer-motion, damit der Text
 * auch ohne JavaScript sichtbar ist; die kleine Navigation der Vorlage entfällt).
 */
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { produktnameAnzeige } from "@/config/produkt";
import { texte } from "@/i18n";

const POSTER = "/hero/hero-poster.webp";

// Einblenden von unten. Läuft als CSS-Animation, also auch ohne JavaScript.
const HERO_CSS = `
@keyframes hero-auf { from { opacity: 0; transform: translateY(0.28em); } to { opacity: 1; transform: none; } }
.hero-auf { animation: hero-auf 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: var(--warten, 0ms); }
@media (prefers-reduced-motion: reduce) { .hero-auf { animation: none !important; } }
`;

function warten(ms: number): CSSProperties {
  return { ["--warten" as string]: `${ms}ms` };
}

export function Hero() {
  const tx = texte().startseite.hero;
  const name = produktnameAnzeige();
  const woerter = name.split(/\s+/).filter(Boolean);
  // Schriftgröße so, dass das längste Wort in die Breite passt (Lato fett: rund 0,54 em je Zeichen).
  const laengstes = Math.max(4, ...woerter.map((w) => w.length));
  const groesse: CSSProperties = {
    ["--hero-schmal" as string]: `${(86 / (laengstes * 0.54)).toFixed(1)}vw`,
    ["--hero-breit" as string]: `min(${(58 / (laengstes * 0.54)).toFixed(1)}vw, 21rem)`,
  };
  let zeichen = 0;

  return (
    <section data-hero className="bereich-dunkel relative isolate flex min-h-[calc(100svh_-_var(--band,0px))] flex-col justify-end overflow-hidden">
      <style>{HERO_CSS}</style>

      {/* Rückfall: dunkelgrüner Verlauf. Liegt immer unter Standbild und Video. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-30"
        style={{
          background:
            "radial-gradient(110% 80% at 72% 18%, rgba(21,128,61,0.55), transparent 62%), radial-gradient(80% 60% at 12% 88%, rgba(74,222,128,0.16), transparent 60%), #0b1210",
        }}
      />
      {/* Bild-Ebene: Standbild und Video. Beim Scrollen zoomt sie leicht (ScrollEffekte). */}
      <div aria-hidden data-hero-bild className="absolute inset-0 -z-20 will-change-transform">
        {/* Standbild als CSS-Hintergrund: sofort sichtbar, kein kaputtes Bild-Symbol, falls die Datei fehlt */}
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${POSTER})` }} />
        <HeroVideo />
      </div>
      {/* Verlauf von oben und unten, damit Menü und Schrift lesbar bleiben */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-black/60 via-black/15 to-black/80" />
      {/* Wird beim Wegscrollen dunkler (ScrollEffekte) */}
      <div aria-hidden data-hero-dunkel className="pointer-events-none absolute inset-0 -z-10 bg-black opacity-0" />

      <div data-hero-text className="px-4 pb-14 pt-28 sm:px-6 sm:pb-16 md:px-10">
        <div className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
          <div className="col-span-12 lg:col-span-8">
            <p className="hero-auf mb-3 flex items-center gap-2.5 text-sm font-bold uppercase tracking-[0.14em] text-white/85 sm:mb-4">
              <span aria-hidden className="size-2 rounded-full bg-akzent-hell" />
              {tx.kicker}
            </p>
            <h1
              style={groesse}
              className="text-[length:var(--hero-schmal)] font-bold leading-[0.86] tracking-[-0.055em] text-[#ecf5ef] lg:text-[length:var(--hero-breit)]"
            >
              <span className="sr-only">
                {name}: {tx.h1Zusatz}
              </span>
              <span aria-hidden className="flex flex-wrap gap-x-[0.22em]">
                {woerter.map((wort, w) => (
                  <span key={w} className="inline-block whitespace-nowrap pb-[0.08em]">
                    {Array.from(wort).map((buchstabe, b) => (
                      <span key={b} className="hero-auf inline-block" style={warten(120 + zeichen++ * 60)}>
                        {buchstabe}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </h1>
          </div>

          <div className="col-span-12 flex flex-col gap-5 pb-6 sm:max-w-md lg:col-span-4 lg:max-w-none lg:pb-10">
            <p className="hero-auf text-lg leading-snug text-white/90" style={warten(550)}>
              {tx.unterzeile}
            </p>
            <div className="hero-auf flex flex-col items-start gap-3" style={warten(700)}>
              <Link
                href="/start"
                className="group inline-flex min-h-14 items-center gap-3 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-lg font-bold text-[#0b1210] shadow-sm transition-colors hover:bg-white/90"
              >
                {tx.knopf}
                <span className="flex size-11 items-center justify-center rounded-full bg-haupt text-white transition-transform duration-300 group-hover:translate-x-0.5">
                  <ArrowRight aria-hidden className="size-5" />
                </span>
              </Link>
              <p className="text-[15px] text-white/75">{tx.klein}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Das Video wird erst eingehängt, wenn die Seite geladen ist (blockiert den ersten Bildaufbau nicht).
 * Bei „Bewegung reduzieren“, im Datensparmodus oder wenn die Dateien fehlen, bleibt das Standbild.
 */
function HeroVideo() {
  const [einhaengen, setEinhaengen] = useState(false);
  const [laeuft, setLaeuft] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const netz = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (netz?.saveData) return;

    let leerlauf: number | undefined;
    let wecker: number | undefined;
    const start = () => {
      if (typeof window.requestIdleCallback === "function") {
        leerlauf = window.requestIdleCallback(() => setEinhaengen(true), { timeout: 2000 });
      } else {
        wecker = window.setTimeout(() => setEinhaengen(true), 300);
      }
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      if (leerlauf !== undefined) window.cancelIdleCallback(leerlauf);
      window.clearTimeout(wecker);
    };
  }, []);

  if (!einhaengen) return null;

  return (
    <video
      aria-hidden
      tabIndex={-1}
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="metadata"
      poster={POSTER}
      onPlaying={() => setLaeuft(true)}
      className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
      style={{ opacity: laeuft ? 1 : 0 }}
    >
      {/* Die schmale Fassung steht zuerst: Der Browser nimmt die erste passende Quelle. */}
      <source src="/hero/hero-720.mp4" media="(max-width: 768px)" type="video/mp4" />
      <source src="/hero/hero.webm" type="video/webm" />
      {/* Fehlt auch die letzte Quelle, wird das Video wieder entfernt und das Standbild bleibt. */}
      <source src="/hero/hero-1080.mp4" type="video/mp4" onError={() => setEinhaengen(false)} />
    </video>
  );
}
