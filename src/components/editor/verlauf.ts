import type { AbschnittDaten, AbschnittId, Lebenslauf, Projekt, Schnappschuss } from "@/lib/types";
import { neueId } from "@/lib/leer";
import { abschnittDaten, datenUebernehmen } from "./uebernehmen";

/** So viele Schnappschüsse bleiben im Projekt. */
export const VERLAUF_MAX = 20;

const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Feld in Vorschau und Editor: "persoenlich", "profil", "erfahrung:<id>", "kenntnisse" … */
export function feldAbschnitt(feld: string): AbschnittId {
  const a = feld.split(":")[0];
  return a === "profil" ? "persoenlich" : (a as AbschnittId);
}

/** Welche Stellen der Vorschau unterscheiden sich zwischen zwei Ständen? */
export function geaenderteFelder(alt: Lebenslauf, neu: Lebenslauf): string[] {
  const felder: string[] = [];
  const { kurzprofil: profilAlt, fotoUrl: _a, ...restAlt } = alt.persoenlich;
  const { kurzprofil: profilNeu, fotoUrl: _b, ...restNeu } = neu.persoenlich;
  void _a;
  void _b;
  if (!gleich(restAlt, restNeu)) felder.push("persoenlich");
  if ((profilAlt ?? "") !== (profilNeu ?? "")) felder.push("profil");
  for (const a of ["erfahrung", "ausbildung"] as const) {
    for (const s of neu[a]) {
      const vorher = alt[a].find((x) => x.id === s.id);
      if (!vorher || !gleich(vorher, s)) felder.push(`${a}:${s.id}`);
    }
    if (alt[a].length > neu[a].length) felder.push(a);
  }
  for (const a of ["kenntnisse", "sprachen", "hobbys"] as const) {
    if (!gleich(alt[a], neu[a])) felder.push(a);
  }
  return felder;
}

/** Setzt genau einen Abschnitt auf einen früheren Stand. Das Foto bleibt, wie es ist. */
export function abschnittZuruecksetzen(l: Lebenslauf, d: AbschnittDaten): Lebenslauf {
  const n = { ...l, aktualisiert: new Date().toISOString() };
  switch (d.abschnitt) {
    case "persoenlich":
      return { ...n, persoenlich: { vorname: "", nachname: "", ...d.persoenlich, fotoUrl: l.persoenlich.fotoUrl } };
    case "erfahrung":
      return { ...n, erfahrung: d.stationen };
    case "ausbildung":
      return { ...n, ausbildung: d.stationen };
    case "kenntnisse":
      return { ...n, kenntnisse: d.kenntnisse };
    case "sprachen":
      return { ...n, sprachen: d.sprachen };
    case "hobbys":
      return { ...n, hobbys: d.hobbys };
  }
}

/** Steht der Abschnitt noch genau so da, wie die KI ihn hinterlassen hat? */
export function istUnveraendert(l: Lebenslauf, s: Schnappschuss): boolean {
  return gleich(abschnittDaten(l, s.abschnitt), s.nachher);
}

export interface KiAenderung {
  projekt: Projekt;
  schnappschuss: Schnappschuss;
  /** Stellen, die in der Vorschau aufleuchten sollen */
  felder: string[];
}

/**
 * Übernimmt einen KI-Vorschlag und legt vorher einen Schnappschuss an.
 * `ersetzt`: Schnappschuss einer anderen Variante derselben Antwort. Steht der Abschnitt noch unverändert da,
 * wird diese Variante sauber ausgetauscht. Sonst kommt der neue Vorschlag zum aktuellen Stand dazu.
 * Gibt null zurück, wenn sich nichts ändern würde.
 */
export function kiUebernehmen(p: Projekt, daten: AbschnittDaten, ersetzt?: Schnappschuss): KiAenderung | null {
  const tauschen = !!ersetzt && ersetzt.abschnitt === daten.abschnitt && istUnveraendert(p.lebenslauf, ersetzt);
  const basis = tauschen ? abschnittZuruecksetzen(p.lebenslauf, ersetzt!.vorher) : p.lebenslauf;
  const neu = datenUebernehmen(basis, daten);
  if (geaenderteFelder(basis, neu).length === 0) return null;
  const schnappschuss: Schnappschuss = {
    id: neueId(),
    zeit: new Date().toISOString(),
    abschnitt: daten.abschnitt,
    vorher: abschnittDaten(basis, daten.abschnitt),
    nachher: abschnittDaten(neu, daten.abschnitt),
  };
  const rest = (p.verlauf ?? []).filter((s) => !tauschen || s.id !== ersetzt!.id);
  return {
    projekt: { ...p, lebenslauf: neu, verlauf: [...rest, schnappschuss].slice(-VERLAUF_MAX) },
    schnappschuss,
    felder: geaenderteFelder(p.lebenslauf, neu),
  };
}

/**
 * Nimmt eine KI-Änderung zurück. Geht nur sauber, solange der Abschnitt danach nicht von Hand geändert wurde:
 * dann wird genau dieser Abschnitt zurückgesetzt, alles andere bleibt. Sonst null.
 */
export function kiRueckgaengig(p: Projekt, schnappschussId: string): { projekt: Projekt; felder: string[] } | null {
  const s = (p.verlauf ?? []).find((x) => x.id === schnappschussId);
  if (!s || !istUnveraendert(p.lebenslauf, s)) return null;
  const neu = abschnittZuruecksetzen(p.lebenslauf, s.vorher);
  return {
    projekt: { ...p, lebenslauf: neu, verlauf: (p.verlauf ?? []).filter((x) => x.id !== s.id) },
    felder: geaenderteFelder(p.lebenslauf, neu),
  };
}
