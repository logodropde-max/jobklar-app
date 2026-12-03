"use client";

/**
 * Kopfzeile der Startseite: Logo, drei Links und ein Knopf „Lebenslauf erstellen“.
 * Am Handy klappt ein schlankes Menü mit denselben drei Links auf.
 * Liegt über dem Hero (weiße Schrift) und bekommt beim Scrollen einen dunklen Grund.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { produktnameAnzeige } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MENUE_ID = "hauptmenue";

const PUNKTE = [
  { schluessel: "soGehts", ziel: "#so-gehts" },
  { schluessel: "vorlagen", ziel: "#vorlagen" },
  { schluessel: "preise", ziel: "#preise" },
] as const;

export function Menue() {
  const tx = texte().startseite.menue;
  const name = produktnameAnzeige();
  const [offen, setOffen] = useState(false);
  const [gescrollt, setGescrollt] = useState(false);
  const knopf = useRef<HTMLButtonElement>(null);

  // Dunkler Grund, sobald gescrollt wurde (lesbar über hellen Abschnitten)
  useEffect(() => {
    const pruefen = () => setGescrollt(window.scrollY > 24);
    pruefen();
    window.addEventListener("scroll", pruefen, { passive: true });
    return () => window.removeEventListener("scroll", pruefen);
  }, []);

  // Escape schließt das Handy-Menü
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOffen(false);
      knopf.current?.focus();
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen]);

  return (
    <header
      className={cn(
        "bereich-dunkel fixed inset-x-0 top-[var(--band,0px)] z-[60] border-b transition-colors duration-300",
        gescrollt || offen ? "border-white/10 !bg-[#0b1210]/90 backdrop-blur-md" : "border-transparent !bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          aria-label={t(tx.logoLabel, { name })}
          onClick={() => setOffen(false)}
          className="-mx-2 inline-flex min-h-11 items-center rounded-full px-2 text-xl font-bold tracking-tight text-white"
        >
          {name}
        </Link>

        <nav aria-label={tx.navLabel} className="hidden items-center gap-1 md:flex">
          {PUNKTE.map((p) => (
            <a key={p.schluessel} href={p.ziel} className="inline-flex min-h-11 items-center rounded-full px-4 text-[16px] font-semibold text-white/85 transition-colors hover:text-white">
              {tx.punkte[p.schluessel]}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/start" onClick={() => setOffen(false)} className={buttonVariants({ size: "sm" })}>
            {tx.knopf}
          </Link>
          <button
            ref={knopf}
            type="button"
            aria-expanded={offen}
            aria-controls={MENUE_ID}
            aria-label={offen ? tx.schliessen : tx.oeffnen}
            onClick={() => setOffen((o) => !o)}
            className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 md:hidden"
          >
            {offen ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

      {/* Schlankes Menü am Handy */}
      <nav id={MENUE_ID} aria-label={tx.navLabel} hidden={!offen} className="border-t border-white/10 px-4 pb-3 pt-1 md:hidden">
        <ul>
          {PUNKTE.map((p) => (
            <li key={p.schluessel}>
              <a href={p.ziel} onClick={() => setOffen(false)} className="flex min-h-12 items-center rounded-md px-2 text-lg font-semibold text-white">
                {tx.punkte[p.schluessel]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
