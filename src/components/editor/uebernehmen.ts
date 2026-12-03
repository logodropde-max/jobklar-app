import type { AbschnittDaten, AbschnittId, Kenntnis, Lebenslauf, Sprache, Station } from "@/lib/types";
import { neueId } from "@/lib/leer";

const gleich = (a?: string, b?: string) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

function stationSchluessel(s: Station) {
  return `${s.titel}|${s.organisation}|${s.von}`.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Stationen zusammenführen: gleiche Station (Titel, Firma, Beginn) wird ersetzt, neue angehängt. */
export function stationenMischen(alt: Station[], neu: Station[]): Station[] {
  const erg = [...alt];
  for (const s of neu) {
    const sauber: Station = { ...s, id: s.id || neueId(), punkte: (s.punkte ?? []).filter((p) => p && p.trim()) };
    const i = erg.findIndex((x) => stationSchluessel(x) === stationSchluessel(sauber) || x.id === sauber.id);
    if (i >= 0) erg[i] = { ...sauber, id: erg[i].id };
    else erg.push(sauber);
  }
  return erg;
}

function nachNameMischen<T extends { id: string; name: string }>(alt: T[], neu: T[]): T[] {
  const erg = [...alt];
  for (const x of neu) {
    const i = erg.findIndex((y) => gleich(y.name, x.name));
    if (i >= 0) erg[i] = { ...x, id: erg[i].id };
    else erg.push({ ...x, id: x.id || neueId() });
  }
  return erg;
}

/** Übernimmt einen KI-Vorschlag in den Lebenslauf, ohne Vorhandenes zu verlieren. */
export function datenUebernehmen(l: Lebenslauf, d: AbschnittDaten): Lebenslauf {
  const n = { ...l, aktualisiert: new Date().toISOString() };
  switch (d.abschnitt) {
    case "persoenlich": {
      const p = { ...l.persoenlich };
      for (const [k, v] of Object.entries(d.persoenlich ?? {})) {
        if (typeof v === "string" && v.trim() && k !== "fotoUrl") (p as Record<string, unknown>)[k] = v.trim();
      }
      return { ...n, persoenlich: p };
    }
    case "erfahrung":
      return { ...n, erfahrung: stationenMischen(l.erfahrung, d.stationen ?? []) };
    case "ausbildung":
      return { ...n, ausbildung: stationenMischen(l.ausbildung, d.stationen ?? []) };
    case "kenntnisse":
      return { ...n, kenntnisse: nachNameMischen<Kenntnis>(l.kenntnisse, d.kenntnisse ?? []) };
    case "sprachen":
      return { ...n, sprachen: nachNameMischen<Sprache>(l.sprachen, d.sprachen ?? []) };
    case "hobbys": {
      const alle = [...l.hobbys];
      for (const h of d.hobbys ?? []) if (h.trim() && !alle.some((x) => gleich(x, h))) alle.push(h.trim());
      return { ...n, hobbys: alle };
    }
  }
}

/** Ausgelesene Daten eines alten Lebenslaufs übernehmen (ohne Design und ID zu verändern). */
export function ausgelesenUebernehmen(l: Lebenslauf, d: Partial<Lebenslauf>): Lebenslauf {
  let n = l;
  if (d.persoenlich) n = datenUebernehmen(n, { abschnitt: "persoenlich", persoenlich: d.persoenlich });
  if (d.erfahrung?.length) n = datenUebernehmen(n, { abschnitt: "erfahrung", stationen: d.erfahrung });
  if (d.ausbildung?.length) n = datenUebernehmen(n, { abschnitt: "ausbildung", stationen: d.ausbildung });
  if (d.kenntnisse?.length) n = datenUebernehmen(n, { abschnitt: "kenntnisse", kenntnisse: d.kenntnisse });
  if (d.sprachen?.length) n = datenUebernehmen(n, { abschnitt: "sprachen", sprachen: d.sprachen });
  if (d.hobbys?.length) n = datenUebernehmen(n, { abschnitt: "hobbys", hobbys: d.hobbys });
  return n;
}

/** Ersetzt einen Abschnitt komplett (für den Feinschliff). */
export function abschnittErsetzen(l: Lebenslauf, d: AbschnittDaten): Lebenslauf {
  const n = { ...l, aktualisiert: new Date().toISOString() };
  switch (d.abschnitt) {
    case "persoenlich":
      return { ...n, persoenlich: { ...l.persoenlich, ...d.persoenlich, fotoUrl: l.persoenlich.fotoUrl } };
    case "erfahrung":
      return { ...n, erfahrung: d.stationen ?? l.erfahrung };
    case "ausbildung":
      return { ...n, ausbildung: d.stationen ?? l.ausbildung };
    case "kenntnisse":
      return { ...n, kenntnisse: d.kenntnisse ?? l.kenntnisse };
    case "sprachen":
      return { ...n, sprachen: d.sprachen ?? l.sprachen };
    case "hobbys":
      return { ...n, hobbys: d.hobbys ?? l.hobbys };
  }
}

/** Aktueller Inhalt eines Abschnitts als AbschnittDaten (für Feinschliff und Anfragen). */
export function abschnittDaten(l: Lebenslauf, a: AbschnittId): AbschnittDaten {
  switch (a) {
    case "persoenlich": {
      const { fotoUrl: _f, ...rest } = l.persoenlich;
      void _f;
      return { abschnitt: "persoenlich", persoenlich: rest };
    }
    case "erfahrung":
      return { abschnitt: "erfahrung", stationen: l.erfahrung };
    case "ausbildung":
      return { abschnitt: "ausbildung", stationen: l.ausbildung };
    case "kenntnisse":
      return { abschnitt: "kenntnisse", kenntnisse: l.kenntnisse };
    case "sprachen":
      return { abschnitt: "sprachen", sprachen: l.sprachen };
    case "hobbys":
      return { abschnitt: "hobbys", hobbys: l.hobbys };
  }
}

/** Ist der Abschnitt schon ausgefüllt? */
export function abschnittAusgefuellt(l: Lebenslauf, a: AbschnittId): boolean {
  switch (a) {
    case "persoenlich":
      return !!(l.persoenlich.vorname && l.persoenlich.nachname);
    case "erfahrung":
      return l.erfahrung.length > 0;
    case "ausbildung":
      return l.ausbildung.length > 0;
    case "kenntnisse":
      return l.kenntnisse.length > 0;
    case "sprachen":
      return l.sprachen.length > 0;
    case "hobbys":
      return l.hobbys.length > 0;
  }
}

/** Lebenslauf ohne Foto (für KI-Anfragen: spart Daten und schützt das Bild). */
export function ohneFoto(l: Lebenslauf): Lebenslauf {
  return { ...l, persoenlich: { ...l.persoenlich, fotoUrl: undefined } };
}
