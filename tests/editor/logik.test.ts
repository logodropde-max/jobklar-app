import { describe, expect, it } from "vitest";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { leererLebenslauf, neuesProjekt } from "@/lib/leer";
import { datenUebernehmen, abschnittErsetzen, abschnittDaten } from "@/components/editor/uebernehmen";
import { lokalerCheck, geschaetzteSeiten } from "@/components/editor/check";
import { VERLAUF_MAX, geaenderteFelder, kiRueckgaengig, kiUebernehmen } from "@/components/editor/verlauf";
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

describe("KI-Änderungen: Schnappschuss, Austauschen, Rückgängig", () => {
  const station = (titel: string) => ({ abschnitt: "erfahrung" as const, stationen: [{ id: "", titel, organisation: "Bäckerei Kern", von: "01/2020", bis: "12/2021", punkte: ["Verkauf"] }] });

  it("übernimmt, merkt sich den Stand davor und meldet die geänderten Stellen", () => {
    const p = neuesProjekt("lebenslauf");
    const erg = kiUebernehmen(p, station("Verkäufer"))!;
    expect(erg.projekt.lebenslauf.erfahrung).toHaveLength(1);
    expect(erg.projekt.verlauf).toHaveLength(1);
    expect(erg.felder).toEqual([`erfahrung:${erg.projekt.lebenslauf.erfahrung[0].id}`]);
  });
  it("ohne verwertbare Daten passiert nichts", () => {
    const p = neuesProjekt("lebenslauf");
    expect(kiUebernehmen(p, { abschnitt: "erfahrung", stationen: [] })).toBeNull();
    expect(kiUebernehmen(p, { abschnitt: "persoenlich", persoenlich: { vorname: " " } })).toBeNull();
  });
  it("andere Variante tauscht die erste aus, statt sie zu verdoppeln", () => {
    const eins = kiUebernehmen(neuesProjekt("lebenslauf"), station("Verkäufer"))!;
    const zwei = kiUebernehmen(eins.projekt, station("Fachverkäufer im Lebensmittelhandwerk"), eins.schnappschuss)!;
    expect(zwei.projekt.lebenslauf.erfahrung.map((s) => s.titel)).toEqual(["Fachverkäufer im Lebensmittelhandwerk"]);
    expect(zwei.projekt.verlauf).toHaveLength(1);
  });
  it("Rückgängig nimmt nur die KI-Änderung zurück und lässt andere Abschnitte in Ruhe", () => {
    const erg = kiUebernehmen(neuesProjekt("lebenslauf"), station("Verkäufer"))!;
    const spaeter = { ...erg.projekt, lebenslauf: { ...erg.projekt.lebenslauf, hobbys: ["Laufen"], persoenlich: { vorname: "Ali", nachname: "Kaya", fotoUrl: "data:x" } } };
    const zurueck = kiRueckgaengig(spaeter, erg.schnappschuss.id)!;
    expect(zurueck.projekt.lebenslauf.erfahrung).toEqual([]);
    expect(zurueck.projekt.lebenslauf.hobbys).toEqual(["Laufen"]);
    expect(zurueck.projekt.lebenslauf.persoenlich.fotoUrl).toBe("data:x");
    expect(zurueck.projekt.verlauf).toEqual([]);
  });
  it("Rückgängig geht nicht mehr, wenn die Stelle danach von Hand geändert wurde", () => {
    const erg = kiUebernehmen(neuesProjekt("lebenslauf"), station("Verkäufer"))!;
    const l = erg.projekt.lebenslauf;
    const geaendert = { ...erg.projekt, lebenslauf: { ...l, erfahrung: [{ ...l.erfahrung[0], titel: "Verkäufer und Kassierer" }] } };
    expect(kiRueckgaengig(geaendert, erg.schnappschuss.id)).toBeNull();
  });
  it("Persönliche Daten: Rückgängig entfernt auch Felder, die die KI neu gesetzt hat", () => {
    const erg = kiUebernehmen(neuesProjekt("beides"), { abschnitt: "persoenlich", persoenlich: { vorname: "Ali", nachname: "Kaya", telefon: "0170 1" } })!;
    expect(erg.felder).toEqual(["persoenlich"]);
    const zurueck = kiRueckgaengig(erg.projekt, erg.schnappschuss.id)!;
    expect(zurueck.projekt.lebenslauf.persoenlich.telefon).toBeUndefined();
    expect(zurueck.projekt.lebenslauf.persoenlich.vorname).toBe("");
  });
  it("behält höchstens 20 Schnappschüsse und übersteht Speichern und Laden", () => {
    let p = neuesProjekt("lebenslauf");
    for (let i = 0; i < 25; i++) p = kiUebernehmen(p, { abschnitt: "hobbys", hobbys: [`Hobby ${i}`] })!.projekt;
    expect(p.verlauf).toHaveLength(VERLAUF_MAX);
    const a = new Ablage();
    speichereProjekt(p, a);
    expect(ladeProjekt(a)?.verlauf).toHaveLength(VERLAUF_MAX);
  });
  it("erkennt geänderte Stellen für das Aufleuchten", () => {
    const l = BEISPIEL_LEBENSLAUF;
    expect(geaenderteFelder(l, l)).toEqual([]);
    expect(geaenderteFelder(l, { ...l, persoenlich: { ...l.persoenlich, kurzprofil: "Neu" } })).toEqual(["profil"]);
    expect(geaenderteFelder(l, { ...l, sprachen: [] })).toEqual(["sprachen"]);
  });
});
