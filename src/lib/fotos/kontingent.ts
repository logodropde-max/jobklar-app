import { GRENZEN } from "@/config/produkt";

export type FotoAbrechnung = { art: "probe" | "set"; bezahltMit: "probe" | "abo" | "guthaben"; anzahl: number };

/**
 * Entscheidet, was der Nutzer gerade erzeugen darf.
 * Ohne Abo: genau 1 Probebild mit Wasserzeichen. Mit Abo: 1 Set pro Monat, danach Zusatzkäufe.
 */
export function abrechnungBestimmen(o: {
  hatAbo: boolean;
  aboSetsDiesenMonat: number;
  zusatzSets: number;
  probeSchonGenutzt: boolean;
}): FotoAbrechnung | { fehler: "probe_genutzt" | "kein_kontingent" } {
  if (!o.hatAbo) {
    if (o.zusatzSets > 0) return { art: "set", bezahltMit: "guthaben", anzahl: GRENZEN.fotosProDurchgang };
    return o.probeSchonGenutzt ? { fehler: "probe_genutzt" } : { art: "probe", bezahltMit: "probe", anzahl: 1 };
  }
  if (o.aboSetsDiesenMonat < GRENZEN.fotosetsProMonatImAbo) return { art: "set", bezahltMit: "abo", anzahl: GRENZEN.fotosProDurchgang };
  if (o.zusatzSets > 0) return { art: "set", bezahltMit: "guthaben", anzahl: GRENZEN.fotosProDurchgang };
  return { fehler: "kein_kontingent" };
}

/** Beginn des laufenden Kalendermonats (Europe/Berlin genügt hier auf Tagesgenauigkeit in UTC). */
export function monatsbeginn(jetzt = new Date()): string {
  return new Date(Date.UTC(jetzt.getUTCFullYear(), jetzt.getUTCMonth(), 1)).toISOString();
}

/** Ausdrückliche Einwilligung: nur der Wert "true" zählt, nichts ist vorausgewählt. */
export function einwilligungErteilt(wert: FormDataEntryValue | null | undefined): boolean {
  return wert === "true";
}
