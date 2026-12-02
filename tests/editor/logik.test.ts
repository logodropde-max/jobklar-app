import { describe, expect, it } from "vitest";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { leererLebenslauf, neuesProjekt } from "@/lib/leer";
import { datenUebernehmen, abschnittErsetzen, abschnittDaten } from "@/components/editor/uebernehmen";
import { lokalerCheck, geschaetzteSeiten } from "@/components/editor/check";
import { ladeProjekt, normalisiereProjekt, speichereProjekt, SPEICHER_SCHLUESSEL } from "@/lib/speicher";

class Ablage {
  daten = new Map<string, string>();
  voll = false;
  getItem(k: string) { return this.daten.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.voll && v.length > 200) throw new Error("voll"); this.daten.set(k, v); }
  removeItem(k: string) { this.daten.delete(k); }
}

describe("KI-Vorschläge übernehmen", () => {
  it("hängt neue Stationen an und ersetzt gleiche", () => {
    const l = BEISPIEL_LEBENSLAUF;
    const gleich = { ...l.erfahrung[0], id: "neu", punkte: ["Neu formuliert"] };
    const neu = { id: "x", titel: "Aushilfe", organisation: "Bäckerei", von: "01/2019", bis: "06/2019", punkte: ["Verkauf"] };
    const n = datenUebernehmen(l, { abschnitt: "erfahrung", stationen: [gleich, neu] });
    expect(n.erfahrung).toHaveLength(3);
    expect(n.erfahrung[0].punkte).toEqual(["Neu formuliert"]);
    expect(n.erfahrung[0].id).toBe(l.erfahrung[0].id);
  });
  it("persönliche Daten: leere Werte überschreiben nichts, Foto bleibt", () => {
    const l = { ...BEISPIEL_LEBENSLAUF, persoenlich: { ...BEISPIEL_LEBENSLAUF.persoenlich, fotoUrl: "data:x" } };
    const n = datenUebernehmen(l, { abschnitt: "persoenlich", persoenlich: { vorname: "", telefon: "0170 1" } });
    expect(n.persoenlich.vorname).toBe("Lena");
    expect(n.persoenlich.telefon).toBe("0170 1");
    expect(n.persoenlich.fotoUrl).toBe("data:x");
  });
  it("Kenntnisse und Hobbys ohne Doppelte", () => {
    const n = datenUebernehmen(BEISPIEL_LEBENSLAUF, { abschnitt: "hobbys", hobbys: ["laufen", "Kochen"] });
    expect(n.hobbys).toEqual(["Laufen", "Nähen", "Ehrenamt im Tierheim", "Kochen"]);
    const k = datenUebernehmen(BEISPIEL_LEBENSLAUF, { abschnitt: "kenntnisse", kenntnisse: [{ id: "q", name: "ms office", niveau: "Sehr gute Kenntnisse" }] });
    expect(k.kenntnisse).toHaveLength(4);
  });
  it("Feinschliff ersetzt den Abschnitt und lässt sich zurücknehmen", () => {
    const alt = abschnittDaten(BEISPIEL_LEBENSLAUF, "erfahrung");
    const kurz = abschnittErsetzen(BEISPIEL_LEBENSLAUF, { abschnitt: "erfahrung", stationen: [BEISPIEL_LEBENSLAUF.erfahrung[0]] });
    expect(kurz.erfahrung).toHaveLength(1);
    expect(abschnittErsetzen(kurz, alt).erfahrung).toHaveLength(2);
  });
});

describe("Schnell-Check", () => {
  it("Beispiel ist sauber", () => {
    expect(lokalerCheck(BEISPIEL_LEBENSLAUF)).toEqual([]);
    expect(geschaetzteSeiten(BEISPIEL_LEBENSLAUF)).toBeLessThanOrEqual(2);
  });
  it("findet fehlende Kontaktdaten, Lücken und falsche Daten", () => {
    const l = leererLebenslauf();
    l.persoenlich = { vorname: "Max", nachname: "Muster" };
    l.erfahrung = [
      { id: "1", titel: "Lager", organisation: "A", von: "01/2020", bis: "12/2020", punkte: [] },
      { id: "2", titel: "Fahrer", organisation: "B", von: "06/2021", bis: "2023", punkte: [] },
    ];
    const arten = lokalerCheck(l).map((p) => p.art);
    expect(arten).toContain("fehlt");
    expect(arten).toContain("luecke");
    expect(arten).toContain("datum");
  });
});

describe("Lokaler Speicher", () => {
  it("speichert und lädt", () => {
    const a = new Ablage();
    const p = neuesProjekt("beides");
    p.lebenslauf.persoenlich.vorname = "Ali";
    expect(speichereProjekt(p, a)).toBe(true);
    expect(ladeProjekt(a)?.lebenslauf.persoenlich.vorname).toBe("Ali");
  });
  it("ergänzt fehlende Felder alter Stände und verwirft Unsinn", () => {
    expect(normalisiereProjekt({ id: "1", lebenslauf: { persoenlich: { vorname: "A" } } })?.lebenslauf.erfahrung).toEqual([]);
    expect(normalisiereProjekt("kaputt")).toBeNull();
    const a = new Ablage();
    a.setItem(SPEICHER_SCHLUESSEL, "{kein json");
    expect(ladeProjekt(a)).toBeNull();
  });
  it("Speicher voll: Text bleibt ohne Foto erhalten", () => {
    const a = new Ablage();
    const p = neuesProjekt("lebenslauf");
    p.lebenslauf.persoenlich.fotoUrl = "data:image/jpeg;base64," + "A".repeat(500);
    a.voll = true;
    a.setItem = function (k: string, v: string) { if (v.includes("base64")) throw new Error("voll"); this.daten.set(k, v); };
    expect(speichereProjekt(p, a)).toBe(false);
    expect(ladeProjekt(a)?.id).toBe(p.id);
  });
});
