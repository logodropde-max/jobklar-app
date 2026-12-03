"use client";

/**
 * Scroll-Effekte der Startseite (GSAP ScrollTrigger, an den Scrollweg gekoppelt):
 * 1. Einstieg: Bild zoomt leicht und wird dunkler, der große Schriftzug wandert nach oben und blendet aus.
 * 2. „So geht's“: die Linie zwischen den Nummern füllt sich grün, erreichte Nummern werden grün.
 * Bei „Bewegung reduzieren“ passiert nichts, alles bleibt im Endzustand sichtbar.
 * Ohne JavaScript bleibt die Seite unverändert (Nummern grün, Linie grau).
 */
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function ScrollEffekte() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add(
      {
        gross: "(min-width: 760px) and (prefers-reduced-motion: no-preference)",
        klein: "(max-width: 759.98px) and (prefers-reduced-motion: no-preference)",
      },
      (kontext) => {
        const gross = Boolean(kontext.conditions?.gross);
        einstieg(gross);
        return schritte();
      },
    );

    return () => mm.revert();
  }, []);

  return null;
}

/** Einstieg: am Handy schwächer, damit es ruhig bleibt. */
function einstieg(gross: boolean) {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (!hero) return;
  const bild = hero.querySelector("[data-hero-bild]");
  const dunkel = hero.querySelector("[data-hero-dunkel]");
  const text = hero.querySelector("[data-hero-text]");

  const zeit = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: gross ? 0.4 : true },
  });
  if (bild) zeit.fromTo(bild, { scale: 1, yPercent: 0 }, { scale: gross ? 1.12 : 1.06, yPercent: gross ? 14 : 8 }, 0);
  if (dunkel) zeit.fromTo(dunkel, { opacity: 0 }, { opacity: 0.6 }, 0);
  if (text) zeit.fromTo(text, { yPercent: 0, opacity: 1 }, { yPercent: gross ? -28 : -14, opacity: 0.1 }, 0);
}

/** „So geht's“: Linie füllen, Nummern einfärben. */
function schritte() {
  const bereich = document.querySelector<HTMLElement>("[data-schritte]");
  if (!bereich) return;
  const nummern = Array.from(bereich.querySelectorAll<HTMLElement>("[data-schritt-nummer]"));
  if (!nummern.length) return;

  bereich.classList.add("schritte-js");
  const erreicht = (i: number, an: boolean) => nummern[i]?.classList.toggle("ist-erreicht", an);
  const breit = window.matchMedia("(min-width: 768px)").matches;

  if (breit) {
    // Waagerechte Linie: Nummer i ist bei Fortschritt i / (Anzahl - 1) erreicht.
    const linie = bereich.querySelector("[data-schritte-voll]");
    const letzte = Math.max(1, nummern.length - 1);
    gsap.fromTo(
      linie,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: bereich,
          start: "top 75%",
          end: "top 25%",
          scrub: 0.3,
          onUpdate: (st) => nummern.forEach((_, i) => erreicht(i, st.progress >= i / letzte - 0.02)),
          onLeaveBack: () => nummern.forEach((_, i) => erreicht(i, false)),
        },
      },
    );
  } else {
    // Am Handy: jede Nummer einzeln, senkrechte Linien füllen sich zum nächsten Schritt.
    nummern.forEach((nummer, i) => {
      ScrollTrigger.create({
        trigger: nummer,
        start: "top 70%",
        onEnter: () => erreicht(i, true),
        onLeaveBack: () => erreicht(i, false),
      });
    });
    bereich.querySelectorAll("[data-schritt-voll-senkrecht]").forEach((strich) => {
      gsap.fromTo(
        strich,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: strich.parentElement, start: "top 70%", end: "bottom 70%", scrub: true },
        },
      );
    });
  }

  return () => {
    bereich.classList.remove("schritte-js");
    nummern.forEach((_, i) => erreicht(i, false));
  };
}
