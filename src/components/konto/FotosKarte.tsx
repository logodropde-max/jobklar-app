"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Images } from "lucide-react";
import { texte, t } from "@/i18n";
import { Karte } from "@/components/ui/Karte";
import { Button } from "@/components/ui/button";
import { Leer } from "@/components/ui/leer";

/**
 * „Meine Bewerbungsfotos“: Anzahl oder leerer Zustand.
 * `anzahl` kommt vom Server (Supabase). Ist sie `null` (Testmodus ohne Supabase), fragt der Browser `/api/fotos/liste`.
 */
export function FotosKarte({ anzahl }: { anzahl: number | null }) {
  const tx = texte().konto.fotos;
  const [n, setN] = useState<number | null>(anzahl);

  useEffect(() => {
    if (anzahl !== null) return;
    let aktiv = true;
    fetch("/api/fotos/liste")
      .then((r) => (r.ok ? r.json() : { fotos: [] }))
      .then((j: { fotos?: unknown[] }) => aktiv && setN(j.fotos?.length ?? 0))
      .catch(() => aktiv && setN(0));
    return () => {
      aktiv = false;
    };
  }, [anzahl]);

  return (
    <Karte>
      <h2 className="text-xl font-bold tracking-tight">{tx.titel}</h2>
      {n === null ? (
        <div role="status" className="mt-4">
          <span className="sr-only">{tx.laden}</span>
          <div aria-hidden className="h-16 animate-pulse rounded-md bg-muted" />
        </div>
      ) : n === 0 ? (
        <Leer className="mt-4" symbole={[Camera]} titel={tx.leerTitel} text={tx.leerText} aktion={{ text: tx.leerKnopf, href: "/fotos#hochladen" }} />
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-3">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-md bg-haupt-hell text-haupt">
              <Images className="size-5" strokeWidth={1.75} />
            </span>
            <span className="font-semibold">{n === 1 ? tx.einFoto : t(tx.anzahl, { n })}</span>
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/fotos">{tx.neu}</Link>
          </Button>
        </div>
      )}
    </Karte>
  );
}
