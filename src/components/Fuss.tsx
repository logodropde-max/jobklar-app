"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { cn } from "@/lib/utils";

/** Untere Leiste mit den Pflicht-Links. Wird auch vom Fuß der Startseite (mit Unterschrift) benutzt. */
export function FussLeiste({ className }: { className?: string }) {
  const tx = texte().allgemein.footer;
  const links = [
    { href: "/impressum", text: tx.impressum },
    { href: "/datenschutz", text: tx.datenschutz },
    { href: "/agb", text: tx.agb },
    { href: "/widerruf", text: tx.widerruf },
  ];
  return (
    <div className={cn("mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-[15px] text-leise sm:flex-row sm:items-center sm:justify-between", className)}>
      <p>
        © {new Date().getFullYear()} {PRODUKT.name}
      </p>
      <nav aria-label={tx.titel} className="-mx-2 flex flex-wrap">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-text">
            {l.text}
          </Link>
        ))}
        <a href={`mailto:${PRODUKT.supportEmail}`} className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-text">
          {tx.kontakt}
        </a>
      </nav>
    </div>
  );
}

/** Schlanker Fuß für alle Seiten außer der Startseite (dort steht der Fuß mit Unterschrift). */
export function Fuss() {
  if (usePathname() === "/") return null;
  return (
    <footer className="mt-24 border-t border-linie">
      <FussLeiste />
    </footer>
  );
}
