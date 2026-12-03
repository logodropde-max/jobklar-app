"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Blendet Inhalt beim Scrollen einmalig weich ein.
 * Ohne JavaScript und bei „Bewegung reduzieren“ ist der Inhalt sofort sichtbar:
 * Versteckt wird erst nach dem Laden und nur, was noch unterhalb des Bildschirms liegt.
 */
export function Einblenden({
  children,
  className,
  verzoegerung = 0,
  als: Als = "div",
}: {
  children: ReactNode;
  className?: string;
  /** Verzögerung in Millisekunden (für gestaffelte Karten) */
  verzoegerung?: number;
  als?: "div" | "li" | "section";
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // schon sichtbar: nichts tun

    // Am Handy ohne Unschärfe: spart Rechenleistung und wirkt ruhiger.
    const unschaerfe = window.matchMedia("(min-width: 760px)").matches;
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    if (unschaerfe) el.style.filter = "blur(6px)";
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        if (!eintraege.some((e) => e.isIntersecting)) return;
        el.style.transition = `opacity 700ms ease ${verzoegerung}ms, transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${verzoegerung}ms, filter 700ms ease ${verzoegerung}ms`;
        el.style.opacity = "1";
        el.style.transform = "none";
        el.style.filter = "none";
        // Nach dem Einblenden alle Reste entfernen (kein Filter oder Transform bleibt hängen)
        el.addEventListener(
          "transitionend",
          () => {
            el.style.removeProperty("transition");
            el.style.removeProperty("transform");
            el.style.removeProperty("filter");
          },
          { once: true },
        );
        beobachter.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [verzoegerung]);

  return (
    <Als ref={ref as never} className={cn(className)}>
      {children}
    </Als>
  );
}
