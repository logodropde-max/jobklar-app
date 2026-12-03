"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Welche Stellen sollen aufleuchten? `nr` zählt hoch, damit dieselbe Stelle erneut aufleuchten kann. */
export interface AufleuchtSignal {
  felder: string[];
  nr: number;
}

/**
 * Lässt geänderte Stellen der Vorschau kurz grün aufleuchten.
 * Sucht im Inhalt nach `data-feld` und setzt für rund zwei Sekunden `data-neu` (Aussehen: globals.css).
 * Eine Stelle mit `data-feld="alles"` leuchtet bei jeder Änderung auf (Mini-Vorschau am Handy).
 * Bei „Bewegung reduzieren“ gibt es nur kurz einen grünen Rand.
 */
export function AufleuchtRahmen({
  signal,
  mitScrollen = false,
  className,
  children,
}: {
  signal: AufleuchtSignal;
  /** Die erste geänderte Stelle in den sichtbaren Bereich holen (nur für die große Vorschau am PC). */
  mitScrollen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || signal.felder.length === 0) return;
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const treffer = Array.from(el.querySelectorAll<HTMLElement>("[data-feld]")).filter(
      (e) => e.dataset.feld === "alles" || signal.felder.includes(e.dataset.feld ?? ""),
    );
    for (const e of treffer) {
      e.removeAttribute("data-neu");
      void e.offsetWidth; // Animation neu starten
      e.setAttribute("data-neu", "1");
    }
    if (mitScrollen && el.offsetParent !== null) {
      treffer.find((e) => e.dataset.feld !== "alles")?.scrollIntoView({ block: "nearest", behavior: ruhig ? "auto" : "smooth" });
    }
    const wecker = window.setTimeout(() => treffer.forEach((e) => e.removeAttribute("data-neu")), ruhig ? 1200 : 2200);
    return () => {
      window.clearTimeout(wecker);
      treffer.forEach((e) => e.removeAttribute("data-neu"));
    };
  }, [signal, mitScrollen]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
