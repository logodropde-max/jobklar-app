"use client";
import { useEffect, useRef } from "react";
import { texte } from "@/i18n";
import { istTestKontoBrowser } from "@/lib/konto-speicher";
import { melde } from "@/components/ui/toaster";

/** Meldung nach der Rückkehr von der Zahlung (`?bezahlt=1`), über den zentralen Toaster. */
export function KontoMeldung({ bezahlt }: { bezahlt: boolean }) {
  const gezeigt = useRef(false);

  useEffect(() => {
    if (!bezahlt || gezeigt.current) return;
    gezeigt.current = true;
    const tx = texte();
    if (istTestKontoBrowser()) melde.erfolg(tx.testmodus.aboFrei, tx.testmodus.aboFreiText);
    else melde.erfolg(tx.konto.bezahltTitel, tx.konto.bezahlt);
    // Hinweis nur einmal: Parameter aus der Adresse nehmen, ohne neu zu laden
    const url = new URL(window.location.href);
    url.searchParams.delete("bezahlt");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [bezahlt]);

  return null;
}
