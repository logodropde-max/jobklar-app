"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";

/** Schlanker Kopf für alle Seiten außer der Startseite (dort liegt das Vollbild-Menü über dem Hero). */
export function Kopf() {
  const pfad = usePathname();
  const tx = texte().allgemein;
  if (pfad === "/") return null;
  const links = [
    { href: "/fotos", text: tx.fotos, nurBreit: true },
    { href: "/preise", text: tx.preise, nurBreit: false },
    { href: "/konto", text: tx.konto, nurBreit: false },
  ];
  return (
    <header className="sticky top-[var(--band)] z-30 border-b border-linie/70 bg-grund/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex min-h-11 min-w-0 items-center truncate text-lg font-bold tracking-tight text-text">
          {PRODUKT.name}
        </Link>
        <nav aria-label={tx.hauptmenue} className="flex shrink-0 items-center gap-1 text-[15px]">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pfad === l.href ? "page" : undefined}
              className={`min-h-11 items-center rounded-full px-3 text-leise transition-colors hover:text-text aria-[current=page]:font-bold aria-[current=page]:text-text ${
                l.nurBreit ? "hidden sm:inline-flex" : "inline-flex"
              }`}
            >
              {l.text}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
