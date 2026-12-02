"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface KontoBereich {
  id: string;
  text: string;
  gefahr?: boolean;
}

/**
 * Bereichsnavigation der Kontoseite: am Desktop schmale Spalte links (bleibt beim Scrollen stehen),
 * am Handy Reiter oben (waagerecht scrollbar innerhalb der Leiste). Ohne JavaScript sind es normale Sprunglinks.
 */
export function KontoNavigation({ bereiche, titel }: { bereiche: KontoBereich[]; titel: string }) {
  const [aktiv, setAktiv] = useState(bereiche[0]?.id ?? "");
  const leiste = useRef<HTMLUListElement>(null);

  // Aktuellen Bereich beim Scrollen markieren
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sichtbar = new Set<string>();
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) {
          if (e.isIntersecting) sichtbar.add(e.target.id);
          else sichtbar.delete(e.target.id);
        }
        const erster = bereiche.find((b) => sichtbar.has(b.id));
        if (erster) setAktiv(erster.id);
      },
      { rootMargin: "-25% 0px -55% 0px" },
    );
    bereiche.forEach((b) => {
      const el = document.getElementById(b.id);
      if (el) beobachter.observe(el);
    });
    return () => beobachter.disconnect();
  }, [bereiche]);

  // Am Handy den aktiven Reiter in der Leiste sichtbar halten (scrollt nur die Leiste, nicht die Seite)
  useEffect(() => {
    const l = leiste.current;
    const el = l?.querySelector<HTMLElement>("[aria-current='true']");
    if (!l || !el || l.scrollWidth <= l.clientWidth) return;
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    l.scrollTo({ left: el.offsetLeft - (l.clientWidth - el.offsetWidth) / 2, behavior: ruhig ? "auto" : "smooth" });
  }, [aktiv]);

  return (
    <nav
      aria-label={titel}
      className="sticky top-[calc(var(--band)+4rem)] z-20 -mx-4 border-b border-linie/70 bg-grund/95 backdrop-blur lg:top-[calc(var(--band)+5rem)] lg:mx-0 lg:self-start lg:border-0 lg:bg-transparent lg:backdrop-blur-none"
    >
      <ul
        ref={leiste}
        className="relative flex gap-1 overflow-x-auto overscroll-x-contain px-4 py-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:p-0 [&::-webkit-scrollbar]:hidden"
      >
        {bereiche.map((b) => (
          <li key={b.id} className="shrink-0">
            <a
              href={`#${b.id}`}
              aria-current={aktiv === b.id ? "true" : undefined}
              onClick={() => setAktiv(b.id)}
              className={cn(
                "flex min-h-11 items-center rounded-full px-4 text-[15px] whitespace-nowrap text-leise transition-colors hover:text-text",
                "aria-[current=true]:bg-haupt-hell aria-[current=true]:font-bold aria-[current=true]:text-haupt-dunkel",
                b.gefahr && "aria-[current=true]:bg-fehler/5 aria-[current=true]:text-fehler",
              )}
            >
              {b.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
