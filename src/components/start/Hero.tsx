"use client";

/**
 * Einstieg der Startseite: Vollbild-Video (ein Mensch sitzt mit Laptop in einer Landschaft), darüber
 * eine Überschrift, ein Satz und ein großer Knopf.
 * Vorlage: 21st.dev „Prisma Hero“, angepasst (deutsche Texte, lokales Video mit Standbild, ruhige Abdunklung
 * unten, Einblenden per CSS statt framer-motion, damit der Text auch ohne JavaScript sichtbar ist).
 *
 * ÜBERGANGSLÖSUNG: Das Video stammt aus der Vorlage und wird durch ein eigenes Video ersetzt.
 * Dafür nur die drei Dateien in public/hero/ austauschen, die Namen bleiben gleich:
 * hero-1080.mp4 (PC), hero-720.mp4 (Handy, kleiner) und hero-poster.webp (Standbild).
 */
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { texte } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const POSTER = "/hero/hero-poster.webp";
const VIDEO_PC = "/hero/hero-1080.mp4";
const VIDEO_HANDY = "/hero/hero-720.mp4";

// Einblenden von unten. Läuft als CSS-Animation, also auch ohne JavaScript.
const HERO_CSS = `
@keyframes hero-auf { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.hero-auf { animation: hero-auf 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: var(--warten, 0ms); }
@media (prefers-reduced-motion: reduce) { .hero-auf { animation: none !important; } }
`;

function warten(ms: number): CSSProperties {
  return { ["--warten" as string]: `${ms}ms` };
}

export function Hero() {
  const tx = texte().startseite.hero;

  return (
    <section className="bereich-dunkel relative isolate flex min-h-[calc(100svh_-_var(--band,0px))] flex-col justify-end overflow-hidden">
      <style>{HERO_CSS}</style>

      {/* Standbild als CSS-Hintergrund: sofort sichtbar, kein kaputtes Bild-Symbol, falls die Datei fehlt */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${POSTER})` }} />
      <HeroVideo />
      {/* Dezente Abdunklung: oben für das Menü, unten für den Text */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-black/45 via-black/5 via-40% to-black/80" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-28 sm:pb-16">
        <div className="max-w-3xl">
          <h1 className="hero-auf text-balance text-[2.6rem] font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {tx.titel.map((zeile) => (
              <span key={zeile} className="block">
                {zeile}
              </span>
            ))}
          </h1>
          <p className="hero-auf mt-4 max-w-xl text-lg leading-snug text-white/90 sm:mt-5 sm:text-xl" style={warten(120)}>
            {tx.unterzeile}
          </p>
          <div className="hero-auf mt-7 flex flex-col items-start gap-3" style={warten(240)}>
            <Link href="/start" className={cn(buttonVariants({ size: "lg" }), "min-h-16 w-full px-8 text-xl sm:w-auto")}>
              {tx.knopf}
              <ArrowRight aria-hidden />
            </Link>
            <p className="text-[15px] text-white/80">{tx.klein}</p>
          </div>
          <ul className="hero-auf mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] text-white/90" style={warten(360)}>
            {tx.fakten.map((f) => (
              <li key={f} className="flex items-center gap-1.5">
                <Check aria-hidden className="size-4 text-akzent-hell" strokeWidth={3} />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * Das Video wird erst eingehängt, wenn die Seite geladen ist (blockiert den ersten Bildaufbau nicht).
 * Bei „Bewegung reduzieren“, im Datensparmodus oder wenn das Video nicht lädt, bleibt das Standbild.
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
      onError={() => setEinhaengen(false)}
      className="absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-700"
      style={{ opacity: laeuft ? 1 : 0 }}
    >
      {/* Die schmale Fassung steht zuerst: Der Browser nimmt die erste passende Quelle. */}
      <source src={VIDEO_HANDY} media="(max-width: 768px)" type="video/mp4" />
      {/* Lädt auch die letzte Quelle nicht, wird das Video wieder entfernt und das Standbild bleibt. */}
      <source src={VIDEO_PC} type="video/mp4" onError={() => setEinhaengen(false)} />
    </video>
  );
}
