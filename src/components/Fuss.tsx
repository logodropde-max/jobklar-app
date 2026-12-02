import Link from "next/link";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";

export function Fuss() {
  const tx = texte().allgemein.footer;
  return (
    <footer className="mt-24 border-t border-linie">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-[15px] text-leise sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} {PRODUKT.name}</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/impressum">{tx.impressum}</Link>
          <Link href="/datenschutz">{tx.datenschutz}</Link>
          <Link href="/agb">{tx.agb}</Link>
          <Link href="/widerruf">{tx.widerruf}</Link>
          <a href={`mailto:${PRODUKT.supportEmail}`}>{tx.kontakt}</a>
        </nav>
      </div>
    </footer>
  );
}
