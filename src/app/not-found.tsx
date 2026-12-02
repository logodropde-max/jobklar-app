import type { Metadata } from "next";
import Link from "next/link";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: `${texte().allgemein.nichtGefunden.seitentitel} – ${PRODUKT.name}` };

/** 404: ruhig und hell, mit zwei klaren Wegen zurück. */
export default function NichtGefunden() {
  const tx = texte().allgemein.nichtGefunden;
  return (
    <div className="relative isolate flex min-h-[70dvh] items-center px-4 py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(55%_100%_at_50%_0%,var(--haupt-hell),transparent)]"
      />
      <div className="mx-auto max-w-xl text-center">
        <p className="text-[7rem] leading-none font-bold tracking-tighter text-haupt sm:text-[10rem]">{tx.code}</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{tx.titel}</h1>
        <p className="mx-auto mt-3 max-w-md text-leise">{tx.text}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/">{tx.start}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/start">{tx.lebenslauf}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
