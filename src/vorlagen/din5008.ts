import type { Anschreiben, Lebenslauf } from "@/lib/types";
import { vollerName } from "./vorlagen";

/** Maße nach DIN 5008 Form B in Millimetern (A4 210 × 297). */
export const DIN = {
  links: 25,
  rechts: 20,
  kopfOben: 15, // Briefkopf mit Absender
  anschriftOben: 45, // Beginn Anschriftfeld (Form B)
  anschriftBreite: 85,
  vermerkzone: 17.7, // Rücksendeangabe und Vermerke vor der Anschrift
  datumOben: 97.4, // Informationsblock bzw. Datumszeile
  betreffOben: 107, // Betreff etwa zwei Leerzeilen unter dem Anschriftfeld
} as const;

export function absenderZeilen(l: Lebenslauf): string[] {
  const p = l.persoenlich;
  const ort = [p.plz, p.ort].filter(Boolean).join(" ");
  return [p.strasse, ort, p.telefon, p.email].filter((x): x is string => !!x && !!x.trim());
}

/** Kleine Absenderzeile über der Anschrift, z. B. „Lena Hoffmann · Lindenstraße 12 · 50667 Köln“. */
export function ruecksendeZeile(l: Lebenslauf): string {
  const p = l.persoenlich;
  const ort = [p.plz, p.ort].filter(Boolean).join(" ");
  return [vollerName(l), p.strasse, ort].filter((x) => x && x.trim()).join(" · ");
}

export function empfaengerZeilen(a: Anschreiben): string[] {
  const e = a.empfaenger;
  return [e.firma, e.ansprechpartner, e.strasse, e.plzOrt].filter((x): x is string => !!x && !!x.trim());
}
