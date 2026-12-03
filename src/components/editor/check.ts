import type { CheckPunkt, Lebenslauf, Station } from "@/lib/types";
import { datumWert, sortiereStationen } from "@/vorlagen/vorlagen";
import { texte, t } from "@/i18n";

const tx = () => texte().editor.check.lokal;

function monatIndex(d: string): number | null {
  const w = datumWert(d);
  if (!w) return null;
  if (w === 999999) {
    const h = new Date();
    return h.getFullYear() * 12 + h.getMonth();
  }
  return Math.floor(w / 100) * 12 + ((w % 100) - 1);
}

const gueltigesDatum = (d: string) => /^(0[1-9]|1[0-2])\/\d{4}$/.test(d.trim()) || /^heute$/i.test(d.trim());

/** Schneller Check ohne KI: Kontaktdaten, Lücken über 3 Monate, Datumsformat, Länge. */
export function lokalerCheck(l: Lebenslauf): CheckPunkt[] {
  const punkte: CheckPunkt[] = [];
  const p = l.persoenlich;
  if (!p.vorname?.trim() || !p.nachname?.trim()) punkte.push({ art: "fehlt", text: tx().name, vorschlag: tx().nameVorschlag, abschnitt: "persoenlich" });
  const fehlend = [
    !p.telefon?.trim() && "Telefon",
    !p.email?.trim() && "E-Mail",
    !(p.ort?.trim() || p.plz?.trim()) && "Wohnort",
  ].filter(Boolean) as string[];
  if (fehlend.length) punkte.push({ art: "fehlt", text: t(tx().kontakt, { felder: fehlend.join(", ") }), vorschlag: tx().kontaktVorschlag, abschnitt: "persoenlich", feld: "kontakt" });

  if (!l.erfahrung.length && !l.ausbildung.length) punkte.push({ art: "fehlt", text: tx().leer, vorschlag: tx().leerVorschlag, abschnitt: "erfahrung" });

  for (const s of [...l.erfahrung, ...l.ausbildung]) {
    for (const d of [s.von, s.bis]) {
      if (d && !gueltigesDatum(d)) {
        punkte.push({ art: "datum", text: t(tx().datum, { station: s.titel || s.organisation, datum: d }), vorschlag: tx().datumVorschlag, abschnitt: l.erfahrung.includes(s) ? "erfahrung" : "ausbildung", feld: `${l.erfahrung.includes(s) ? "erfahrung" : "ausbildung"}:${s.id}` });
        break;
      }
    }
  }

  // Lücken über 3 Monate über alle Stationen
  const alle: Station[] = sortiereStationen([...l.erfahrung, ...l.ausbildung]).reverse();
  let ende: number | null = null;
  let endeText = "";
  for (const s of alle) {
    const von = monatIndex(s.von);
    const bis = monatIndex(s.bis);
    if (von === null || bis === null) continue;
    if (ende !== null && von - ende - 1 > 3) {
      punkte.push({ art: "luecke", text: t(tx().luecke, { monate: von - ende - 1, von: endeText, bis: s.von }), vorschlag: tx().lueckeVorschlag, abschnitt: "erfahrung" });
    }
    if (ende === null || bis > ende) {
      ende = bis;
      endeText = s.bis;
    }
  }

  const seiten = geschaetzteSeiten(l);
  if (seiten > 2) punkte.push({ art: "laenge", text: t(tx().laenge, { seiten }), vorschlag: tx().laengeVorschlag });
  return punkte;
}

/** Grobe Schätzung der Seitenzahl über die Zeilenzahl. */
export function geschaetzteSeiten(l: Lebenslauf): number {
  const zeilenJeStation = (s: Station) => 3 + s.punkte.reduce((n, p) => n + Math.ceil(p.length / 80), 0);
  const zeilen =
    12 +
    Math.ceil((l.persoenlich.kurzprofil?.length ?? 0) / 90) +
    l.erfahrung.reduce((n, s) => n + zeilenJeStation(s), 0) +
    l.ausbildung.reduce((n, s) => n + zeilenJeStation(s), 0) +
    Math.ceil(l.kenntnisse.length / 1) +
    l.sprachen.length +
    3 +
    6 * 3; // Überschriften und Abstände
  return Math.max(1, Math.ceil(zeilen / 52));
}
