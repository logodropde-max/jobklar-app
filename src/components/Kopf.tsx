import Link from "next/link";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";

export function Kopf() {
  const tx = texte().allgemein;
  return (
    <header className="sticky top-0 z-30 border-b border-linie/70 bg-grund/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold tracking-tight text-text">
          {PRODUKT.name}
        </Link>
        <nav className="flex items-center gap-1 text-[15px]">
          <Link href="/preise" className="rounded-lg px-3 py-2 text-leise hover:text-text">{tx.preise}</Link>
          <Link href="/konto" className="rounded-lg px-3 py-2 text-leise hover:text-text">{tx.konto}</Link>
        </nav>
      </div>
    </header>
  );
}
