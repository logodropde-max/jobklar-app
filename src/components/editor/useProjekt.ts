"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AboInfo, Projekt } from "@/lib/types";
import { neuesProjekt } from "@/lib/leer";
import { ladeProjekt, speichereProjekt } from "@/lib/speicher";
import { angemeldeterNutzer, ausKontoLaden, imKontoSpeichern } from "@/lib/konto-speicher";

export type SpeicherStand = "lokal" | "konto" | "laeuft" | "fehler";

/**
 * Projekt-Zustand des Editors. Speichert jede Änderung sofort lokal (verzögert um 400 ms)
 * und mit Konto zusätzlich alle paar Sekunden in Supabase.
 */
export function useProjekt(kontoId?: string | null) {
  const [projekt, setProjekt] = useState<Projekt | null>(null);
  const [nutzer, setNutzer] = useState<{ id: string; email?: string } | null>(null);
  const [abo, setAbo] = useState<AboInfo | null>(null);
  const [stand, setStand] = useState<SpeicherStand>("lokal");
  const lokalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kontoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geladen = useRef(false);
  // Immer der neueste Stand, auch bevor React neu gezeichnet hat (für Abläufe mit await).
  const neuester = useRef<Projekt | null>(null);

  // Laden: Konto-Projekt (per ?id=), sonst lokal, sonst neu.
  useEffect(() => {
    let aktiv = true;
    (async () => {
      const lokal = ladeProjekt();
      const n = await angemeldeterNutzer();
      if (!aktiv) return;
      setNutzer(n);
      let p: Projekt | null = null;
      if (n && kontoId) p = await ausKontoLaden(kontoId).catch(() => null);
      if (!p) p = lokal;
      if (!p && n) p = await ausKontoLaden().catch(() => null);
      if (!aktiv) return;
      neuester.current = p ?? neuesProjekt();
      setProjekt(neuester.current);
      geladen.current = true;
      if (n) {
        fetch("/api/konto/abo")
          .then((r) => (r.ok ? r.json() : null))
          .then((a) => aktiv && a && typeof a.status === "string" && setAbo(a as AboInfo))
          .catch(() => {});
      }
    })();
    return () => {
      aktiv = false;
    };
  }, [kontoId]);

  const imKonto = useCallback(
    async (p: Projekt) => {
      if (!nutzer) return false;
      setStand("laeuft");
      const ok = await imKontoSpeichern(p, nutzer.id).catch(() => false);
      setStand(ok ? "konto" : "fehler");
      return ok;
    },
    [nutzer],
  );

  // Autosave
  useEffect(() => {
    if (!projekt || !geladen.current) return;
    if (lokalTimer.current) clearTimeout(lokalTimer.current);
    lokalTimer.current = setTimeout(() => speichereProjekt(projekt), 400);
    if (nutzer) {
      if (kontoTimer.current) clearTimeout(kontoTimer.current);
      kontoTimer.current = setTimeout(() => void imKonto(projekt), 4000);
    }
  }, [projekt, nutzer, imKonto]);

  // Beim Verlassen sofort lokal sichern
  useEffect(() => {
    const sichern = () => projekt && speichereProjekt(projekt);
    window.addEventListener("pagehide", sichern);
    document.addEventListener("visibilitychange", sichern);
    return () => {
      window.removeEventListener("pagehide", sichern);
      document.removeEventListener("visibilitychange", sichern);
    };
  }, [projekt]);

  const aendern = useCallback((f: (p: Projekt) => Projekt) => {
    if (!neuester.current) return;
    neuester.current = { ...f(neuester.current), aktualisiert: new Date().toISOString() };
    setProjekt(neuester.current);
  }, []);
  const aktuell = useCallback(() => neuester.current!, []);

  const hatAbo = !!abo?.zugangBis && new Date(abo.zugangBis) > new Date() && abo.status !== "abgelaufen";

  return { projekt, aendern, aktuell, nutzer, abo, hatAbo, stand, jetztSpeichern: () => projekt && imKonto(projekt) };
}
