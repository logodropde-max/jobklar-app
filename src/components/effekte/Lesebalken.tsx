"use client";

/**
 * Dünner grüner Balken oben am Rand: zeigt, wie weit die Seite gelesen ist.
 * Läuft direkt mit dem Scrollen (ein Frame pro Bewegung), ohne Animation, auch bei „Bewegung reduzieren“.
 */
import { useEffect, useRef } from "react";

export function Lesebalken() {
  const balken = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let wartet = false;
    const zeichnen = () => {
      wartet = false;
      const el = balken.current;
      if (!el) return;
      const weg = document.documentElement.scrollHeight - window.innerHeight;
      const anteil = weg > 0 ? Math.min(1, Math.max(0, window.scrollY / weg)) : 0;
      el.style.transform = `scaleX(${anteil})`;
    };
    const planen = () => {
      if (wartet) return;
      wartet = true;
      requestAnimationFrame(zeichnen);
    };
    zeichnen();
    window.addEventListener("scroll", planen, { passive: true });
    window.addEventListener("resize", planen);
    return () => {
      window.removeEventListener("scroll", planen);
      window.removeEventListener("resize", planen);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[var(--band,0px)] z-[60] h-0.5">
      <div ref={balken} className="h-full origin-left bg-haupt" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
