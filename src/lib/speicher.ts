import type { Projekt } from "./types";
import { leererLebenslauf } from "./leer";

/** Lokaler Zwischenspeicher. Nichts geht verloren, auch ohne Konto und ohne Netz. */
export const SPEICHER_SCHLUESSEL = "bewerbung.projekt.v1";

interface Ablage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

function ablage(): Ablage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Ergänzt fehlende Felder (z. B. nach Updates) und verwirft Unbrauchbares. */
export function normalisiereProjekt(roh: unknown): Projekt | null {
  if (!roh || typeof roh !== "object") return null;
  const p = roh as Partial<Projekt>;
  if (typeof p.id !== "string" || !p.lebenslauf || typeof p.lebenslauf !== "object") return null;
  const leer = leererLebenslauf();
  const l = p.lebenslauf;
  return {
    id: p.id,
    ziel: p.ziel === "lebenslauf" || p.ziel === "anschreiben" ? p.ziel : "beides",
    stellenanzeige: p.stellenanzeige && typeof p.stellenanzeige.text === "string" ? p.stellenanzeige : undefined,
    lebenslauf: {
      ...leer,
      ...l,
      persoenlich: { ...leer.persoenlich, ...(l.persoenlich ?? {}) },
      erfahrung: Array.isArray(l.erfahrung) ? l.erfahrung.map((s) => ({ ...s, punkte: Array.isArray(s.punkte) ? s.punkte : [] })) : [],
      ausbildung: Array.isArray(l.ausbildung) ? l.ausbildung.map((s) => ({ ...s, punkte: Array.isArray(s.punkte) ? s.punkte : [] })) : [],
      kenntnisse: Array.isArray(l.kenntnisse) ? l.kenntnisse : [],
      sprachen: Array.isArray(l.sprachen) ? l.sprachen : [],
      hobbys: Array.isArray(l.hobbys) ? l.hobbys : [],
      design: { ...leer.design, ...(l.design ?? {}) },
    },
    anschreiben: p.anschreiben ? { ...p.anschreiben, absaetze: Array.isArray(p.anschreiben.absaetze) ? p.anschreiben.absaetze : [] } : undefined,
    chat: p.chat && typeof p.chat === "object" ? p.chat : {},
    verlauf: Array.isArray(p.verlauf) ? p.verlauf.filter((s) => s && typeof s.id === "string" && s.vorher && s.nachher).slice(-20) : [],
    aktualisiert: typeof p.aktualisiert === "string" ? p.aktualisiert : new Date().toISOString(),
  };
}

export function ladeProjekt(a: Ablage | null = ablage()): Projekt | null {
  if (!a) return null;
  try {
    const roh = a.getItem(SPEICHER_SCHLUESSEL);
    return roh ? normalisiereProjekt(JSON.parse(roh)) : null;
  } catch {
    return null;
  }
}

/** Speichert lokal. Gibt false zurück, wenn der Speicher voll oder gesperrt ist. */
export function speichereProjekt(p: Projekt, a: Ablage | null = ablage()): boolean {
  if (!a) return false;
  try {
    a.setItem(SPEICHER_SCHLUESSEL, JSON.stringify({ ...p, aktualisiert: new Date().toISOString() }));
    return true;
  } catch {
    // Meist ist ein großes Foto schuld: ohne Foto erneut versuchen, damit der Text sicher ist.
    try {
      const ohneFoto = { ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: undefined } } };
      a.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(ohneFoto));
    } catch {
      /* nichts zu tun */
    }
    return false;
  }
}

export function loescheProjekt(a: Ablage | null = ablage()) {
  a?.removeItem(SPEICHER_SCHLUESSEL);
}
