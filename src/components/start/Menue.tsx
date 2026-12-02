"use client";

/**
 * Kopfzeile der Startseite mit Vollbild-Menü.
 * Vorlage: 21st.dev „Sterling Gate Kinetic Navigation“, angepasst
 * (deutsche Texte, Grüntöne, Tailwind statt eigener CSS-Datei, Fokusfalle, Scroll-Sperre,
 * eine Zeitleiste für Öffnen und Schließen, „Bewegung reduzieren“).
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Plus } from "lucide-react";
import { produktnameAnzeige } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MENUE_ID = "hauptmenue";

const PUNKTE = [
  { schluessel: "soGehts", ziel: "#so-gehts" },
  { schluessel: "vorlagen", ziel: "#vorlagen" },
  { schluessel: "fotos", ziel: "#bewerbungsfotos" },
  { schluessel: "preise", ziel: "#preise" },
  { schluessel: "fragen", ziel: "#fragen" },
  { schluessel: "anmelden", ziel: "/login" },
] as const;

// Grüntöne der Palette (#4ADE80 und #15803D) und der helle Textton, jeweils durchscheinend.
const HELL = (a: number) => `rgba(74,222,128,${a})`;
const GRUEN = (a: number) => `rgba(21,128,61,${a})`;
const WEISS = (a: number) => `rgba(236,245,239,${a})`;

function bewegungReduziert() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Menue() {
  const tx = texte().startseite;
  const name = produktnameAnzeige();

  const [offen, setOffen] = useState(false);
  const [gescrollt, setGescrollt] = useState(false);

  const wurzel = useRef<HTMLDivElement>(null);
  const huelle = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const zeitleiste = useRef<gsap.core.Timeline | null>(null);
  const kontext = useRef<gsap.Context | null>(null);
  const wecker = useRef<number | undefined>(undefined);

  // Zeitleiste einmal bauen: vorwärts öffnet, rückwärts schließt.
  useEffect(() => {
    const el = wurzel.current;
    if (!el) return;
    gsap.registerPlugin(CustomEase);
    const ctx = gsap.context(() => {
      const kurve = CustomEase.create("jobklar-menue", "0.65, 0.01, 0.05, 0.99");
      zeitleiste.current = gsap
        .timeline({
          paused: true,
          defaults: { ease: kurve, duration: 0.7 },
          onReverseComplete: () => {
            if (huelle.current) huelle.current.style.display = "";
          },
        })
        .fromTo(".menue-schleier", { autoAlpha: 0 }, { autoAlpha: 1 }, 0)
        .fromTo(".menue-lage", { xPercent: 101 }, { xPercent: 0, stagger: 0.12, duration: 0.575 }, 0)
        .fromTo(".menue-wort", { yPercent: 0 }, { yPercent: -100, duration: 0.5 }, 0)
        .fromTo(".menue-plus", { rotate: 0 }, { rotate: 135 }, 0)
        .fromTo(".menue-link", { yPercent: 140, rotate: 10 }, { yPercent: 0, rotate: 0, stagger: 0.05 }, 0.35)
        // Die farbigen Lagen verschwinden, sobald die dunkle, durchscheinende Lage sie verdeckt.
        .to(".menue-lage-farbe", { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.85);
    }, el);
    kontext.current = ctx;
    return () => {
      ctx.revert();
      zeitleiste.current = null;
      kontext.current = null;
    };
  }, []);

  // Öffnen und Schließen abspielen
  useEffect(() => {
    const tl = zeitleiste.current;
    const h = huelle.current;
    if (!tl || !h) return;
    if (offen) {
      h.style.display = "block";
      if (bewegungReduziert()) tl.pause().progress(1);
      else tl.timeScale(1).play();
    } else if (bewegungReduziert()) {
      tl.pause().progress(0);
      h.style.display = "";
    } else {
      tl.timeScale(1.5).reverse();
    }
  }, [offen]);

  // Offenes Menü: Seite nicht scrollen, Escape schließt, Fokus bleibt in Kopfzeile und Menü.
  useEffect(() => {
    const el = wurzel.current;
    if (!offen || !el) return;

    const html = document.documentElement;
    const balken = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    document.body.style.paddingRight = `${balken}px`;
    el.style.setProperty("--rollbalken", `${balken}px`);

    const fokussierbare = () =>
      Array.from(el.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")).filter((e) => e.getClientRects().length > 0);

    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOffen(false);
        knopf.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const liste = fokussierbare();
      if (liste.length === 0) return;
      const erstes = liste[0];
      const letztes = liste[liste.length - 1];
      const aktiv = document.activeElement as HTMLElement | null;
      if (!aktiv || !el.contains(aktiv)) {
        e.preventDefault();
        erstes.focus();
      } else if (e.shiftKey && aktiv === erstes) {
        e.preventDefault();
        letztes.focus();
      } else if (!e.shiftKey && aktiv === letztes) {
        e.preventDefault();
        erstes.focus();
      }
    };
    document.addEventListener("keydown", taste);

    // Fokus auf den ersten Menüpunkt, sobald das Menü sichtbar ist
    const fokus = window.setTimeout(() => {
      el.querySelector<HTMLElement>(".menue-link")?.focus({ preventScroll: true });
    }, 60);

    return () => {
      window.clearTimeout(fokus);
      document.removeEventListener("keydown", taste);
      html.style.overflow = "";
      document.body.style.paddingRight = "";
      el.style.removeProperty("--rollbalken");
    };
  }, [offen]);

  // Kopfzeile bekommt einen dunklen Grund, sobald gescrollt wurde (lesbar über hellen Abschnitten).
  useEffect(() => {
    const pruefen = () => setGescrollt(window.scrollY > 24);
    pruefen();
    window.addEventListener("scroll", pruefen, { passive: true });
    return () => window.removeEventListener("scroll", pruefen);
  }, []);

  useEffect(() => () => window.clearTimeout(wecker.current), []);

  function schliessen() {
    setOffen(false);
    knopf.current?.focus();
  }

  /** Anker: Menü schließen, dann weich zum Abschnitt scrollen und den Fokus dorthin setzen. */
  function zumZiel(e: MouseEvent<HTMLAnchorElement>, ziel: string) {
    const abschnitt = ziel.startsWith("#") ? document.getElementById(ziel.slice(1)) : null;
    setOffen(false);
    if (!abschnitt) return; // Seitenwechsel oder fehlender Abschnitt: der Link arbeitet normal
    e.preventDefault();
    window.clearTimeout(wecker.current);
    // Kurz warten, bis die Scroll-Sperre aufgehoben ist
    wecker.current = window.setTimeout(() => {
      window.history.pushState(null, "", ziel);
      abschnitt.scrollIntoView({ behavior: bewegungReduziert() ? "auto" : "smooth", block: "start" });
      if (!abschnitt.hasAttribute("tabindex")) abschnitt.setAttribute("tabindex", "-1");
      abschnitt.focus({ preventScroll: true });
    }, 80);
  }

  /** Hintergrundform zum Menüpunkt ein- oder ausblenden. */
  function form(nr: number, an: boolean) {
    kontext.current?.add(() => {
      const teile = gsap.utils.toArray<SVGElement>(`.menue-form-${nr} .form-teil`);
      if (teile.length === 0) return;
      if (bewegungReduziert()) {
        gsap.set(teile, { opacity: an ? 1 : 0 });
      } else if (an) {
        gsap.fromTo(
          teile,
          { scale: 0.5, opacity: 0, rotation: -10, transformOrigin: "50% 50%" },
          { scale: 1, opacity: 1, rotation: 0, duration: 0.6, stagger: 0.08, ease: "back.out(1.7)", overwrite: "auto" },
        );
      } else {
        gsap.to(teile, { scale: 0.8, opacity: 0, duration: 0.3, ease: "power2.in", overwrite: "auto" });
      }
    });
  }

  return (
    <div ref={wurzel}>
      <header
        className={cn(
          "fixed inset-x-0 top-[var(--band,0px)] z-[60] border-b pr-[var(--rollbalken,0px)] text-white transition-colors duration-300",
          gescrollt && !offen ? "border-white/10 bg-[#0b1210]/80 backdrop-blur-md" : "border-transparent",
        )}
      >
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 md:px-10">
          <Link
            href="/"
            aria-label={t(tx.menue.logoLabel, { name })}
            onClick={() => setOffen(false)}
            className="-mx-2 inline-flex min-h-11 items-center rounded-full px-2 text-xl font-bold tracking-tight sm:text-2xl"
          >
            {name}
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/start" className={cn(buttonVariants({ size: "sm" }), "hover:bg-haupt/85")}>
              {tx.hero.knopf}
            </Link>
            <button
              ref={knopf}
              type="button"
              aria-expanded={offen}
              aria-controls={MENUE_ID}
              aria-label={offen ? tx.menue.schliessen : tx.menue.oeffnen}
              onClick={() => setOffen((o) => !o)}
              className="inline-flex size-11 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 text-[15px] font-semibold backdrop-blur-md transition-colors hover:bg-white/20 sm:w-auto sm:pl-4 sm:pr-3"
            >
              <span aria-hidden className="hidden h-[1.5em] overflow-hidden text-right leading-[1.5] sm:block">
                <span className="menue-wort block">{tx.menue.menue}</span>
                <span className="menue-wort block">{tx.menue.zu}</span>
              </span>
              <Plus aria-hidden className="menue-plus size-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Menü: geschlossen ausgeblendet (display none), GSAP blendet es ein */}
      <div ref={huelle} id={MENUE_ID} className="fixed inset-x-0 bottom-0 top-[var(--band,0px)] z-[55] hidden">
        <div className="menue-schleier absolute inset-0 bg-black/55" onClick={schliessen} />

        <nav
          aria-label={tx.menue.navLabel}
          className="bereich-dunkel absolute inset-y-0 right-0 w-full overflow-hidden md:w-[min(46rem,60vw)]"
          // durchscheinend: die einzelnen Lagen bringen die Farbe mit
          style={{ background: "transparent" }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="menue-lage menue-lage-farbe absolute inset-0 bg-haupt" />
            <div className="menue-lage menue-lage-farbe absolute inset-0 bg-akzent-hell" />
            <div className="menue-lage absolute inset-0 border-l border-white/10 bg-[#0b1210]/85 backdrop-blur-xl">
              <Formen />
            </div>
          </div>

          <div className="relative flex h-full flex-col justify-center overflow-y-auto px-6 pb-10 pt-24 sm:px-12 sm:pt-28">
            <ul className="flex flex-col gap-1 sm:gap-2">
              {PUNKTE.map((p, i) => (
                <li key={p.schluessel} className="overflow-hidden">
                  <Link
                    href={p.ziel}
                    onClick={(e) => zumZiel(e, p.ziel)}
                    onMouseEnter={() => form(i + 1, true)}
                    onMouseLeave={() => form(i + 1, false)}
                    onFocus={() => form(i + 1, true)}
                    onBlur={() => form(i + 1, false)}
                    className="menue-link group flex min-h-11 origin-bottom-left items-baseline gap-4 py-1 text-[clamp(2.1rem,7.2vh,4.25rem)] font-bold leading-[1.12] tracking-tight outline-none transition-colors hover:text-akzent-hell focus-visible:text-akzent-hell focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-8"
                  >
                    <span aria-hidden className="w-7 shrink-0 text-sm font-semibold tabular-nums tracking-normal text-akzent-hell">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {tx.menue.punkte[p.schluessel]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
}

/** Sechs ruhige Hintergrundformen, eine je Menüpunkt. Sichtbar wird immer nur die zum aktiven Punkt. */
function Formen() {
  const klasse = "absolute inset-0 h-full w-full";
  const teil = "form-teil opacity-0";
  return (
    <>
      {/* 1: schwebende Kreise */}
      <svg className={cn(klasse, "menue-form-1")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <circle className={teil} cx="80" cy="120" r="40" fill={HELL(0.16)} />
        <circle className={teil} cx="300" cy="80" r="60" fill={GRUEN(0.3)} />
        <circle className={teil} cx="210" cy="300" r="80" fill={HELL(0.1)} />
        <circle className={teil} cx="350" cy="280" r="30" fill={WEISS(0.1)} />
      </svg>
      {/* 2: Wellen */}
      <svg className={cn(klasse, "menue-form-2")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <path className={teil} d="M0 200 Q100 100, 200 200 T 400 200" stroke={HELL(0.16)} strokeWidth="60" />
        <path className={teil} d="M0 290 Q100 190, 200 290 T 400 290" stroke={GRUEN(0.3)} strokeWidth="40" />
      </svg>
      {/* 3: Punktraster */}
      <svg className={cn(klasse, "menue-form-3")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        {[
          [50, 50, 8],
          [150, 50, 8],
          [250, 50, 8],
          [350, 50, 8],
          [100, 150, 12],
          [200, 150, 12],
          [300, 150, 12],
          [50, 250, 10],
          [150, 250, 10],
          [250, 250, 10],
          [350, 250, 10],
          [100, 350, 6],
          [200, 350, 6],
          [300, 350, 6],
        ].map(([cx, cy, r], i) => (
          <circle key={i} className={teil} cx={cx} cy={cy} r={r} fill={i % 3 === 0 ? HELL(0.3) : i % 3 === 1 ? GRUEN(0.5) : WEISS(0.16)} />
        ))}
      </svg>
      {/* 4: weiche Flächen */}
      <svg className={cn(klasse, "menue-form-4")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <path className={teil} d="M100 100 Q150 50, 200 100 Q250 150, 200 200 Q150 250, 100 200 Q50 150, 100 100" fill={HELL(0.14)} />
        <path className={teil} d="M250 200 Q300 150, 350 200 Q400 250, 350 300 Q300 350, 250 300 Q200 250, 250 200" fill={GRUEN(0.32)} />
      </svg>
      {/* 5: schräge Linien */}
      <svg className={cn(klasse, "menue-form-5")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <line className={teil} x1="0" y1="100" x2="300" y2="400" stroke={HELL(0.14)} strokeWidth="30" />
        <line className={teil} x1="100" y1="0" x2="400" y2="300" stroke={GRUEN(0.3)} strokeWidth="25" />
        <line className={teil} x1="200" y1="0" x2="400" y2="200" stroke={WEISS(0.08)} strokeWidth="20" />
      </svg>
      {/* 6: Ringe */}
      <svg className={cn(klasse, "menue-form-6")} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <circle className={teil} cx="260" cy="210" r="150" stroke={GRUEN(0.4)} strokeWidth="2" />
        <circle className={teil} cx="260" cy="210" r="105" stroke={HELL(0.28)} strokeWidth="2" />
        <circle className={teil} cx="260" cy="210" r="60" fill={HELL(0.1)} />
      </svg>
    </>
  );
}
