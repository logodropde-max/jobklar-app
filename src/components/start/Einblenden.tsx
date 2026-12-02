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

    el.style.opacity = "0";
    el.style.transform = "translateY(18px)";
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        if (!eintraege.some((e) => e.isIntersecting)) return;
        el.style.transition = `opacity 600ms ease ${verzoegerung}ms, transform 600ms cubic-bezier(0.22, 1, 0.36, 1) ${verzoegerung}ms`;
        el.style.opacity = "1";
        el.style.transform = "none";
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
