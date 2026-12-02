import { describe, expect, it } from "vitest";
import { testmodusAus } from "@/lib/testmodus";
import { stationAusText, testAbschnitt, testAnschreiben, testCheck, testFeinschliff, vorschauText } from "@/lib/testmodus/ki";
import { abschnittAntwortSchema, anschreibenKiSchema, checkAntwortSchema, feinschliffAntwortSchema } from "@/ki/schemas";
import { ABSCHNITTE } from "@/lib/types";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { PRODUKT, STIMMEN, hauptfarbeCss, istPlatzhalter, produktnameAnzeige } from "@/config/produkt";

const post = (body: unknown) => new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) });

describe("Testmodus: Schalter", () => {
  it("nie aktiv in Produktion", () => {
    expect(testmodusAus({ NODE_ENV: "production", NEXT_PUBLIC_TESTMODUS: "1" })).toBe(false);
    expect(testmodusAus({ NODE_ENV: "development", VERCEL_ENV: "production", NEXT_PUBLIC_TESTMODUS: "1" })).toBe(false);
    expect(testmodusAus({ NODE_ENV: "production" })).toBe(false);
  });
  it("Demo-Fassung: nur mit eigenem Schalter auch in Produktion", () => {
    expect(testmodusAus({ NODE_ENV: "production", VERCEL_ENV: "production", NEXT_PUBLIC_DEMO_TESTMODUS: "1" })).toBe(true);
    expect(testmodusAus({ NODE_ENV: "production", VERCEL_ENV: "production", NEXT_PUBLIC_DEMO_TESTMODUS: "0" })).toBe(false);
  });
  it("automatisch an mit npm run dev ohne KI-Schlüssel", () => {
    expect(testmodusAus({ NODE_ENV: "development" })).toBe(true);
    expect(testmodusAus({ NODE_ENV: "development", ANTHROPIC_API_KEY: "sk-test" })).toBe(false);
  });
  it("per Schalter an, auch mit KI-Schlüssel", () => {
    expect(testmodusAus({ NODE_ENV: "development", ANTHROPIC_API_KEY: "sk-test", NEXT_PUBLIC_TESTMODUS: "1" })).toBe(true);
    expect(testmodusAus({ NODE_ENV: "test" })).toBe(false);
  });
});

describe("Testmodus: Beispielantworten im echten Format", () => {
  it("Abschnitt: erst Rückfrage, dann drei Varianten für jeden Abschnitt", async () => {
    for (const abschnitt of ABSCHNITTE) {
      const basis = { abschnitt, verlauf: [{ rolle: "nutzer", text: "hallo" }], bisherigeDaten: {} };
      const frage = abschnittAntwortSchema.parse(await (await testAbschnitt(post({ ...basis, rueckfragenBisher: 0 }))).json());
      expect(frage.typ).toBe("rueckfrage");
      const antwort = abschnittAntwortSchema.parse(await (await testAbschnitt(post({ ...basis, rueckfragenBisher: 1 }))).json());
      expect(antwort.typ).toBe("varianten");
      if (antwort.typ === "varianten") {
        expect(antwort.varianten).toHaveLength(3);
        for (const v of antwort.varianten) {
          expect(v.daten.abschnitt).toBe(abschnitt);
          expect(v.vorschau.length).toBeGreaterThan(3);
        }
      }
    }
  }, 30_000);

  it("ungültige Eingabe wird abgelehnt", async () => {
    expect((await testAbschnitt(post({ abschnitt: "gibtsnicht" }))).status).toBe(400);
  });

  it("Feinschliff arbeitet mit den eigenen Daten", async () => {
    const daten = { abschnitt: "erfahrung", stationen: BEISPIEL_LEBENSLAUF.erfahrung };
    const r = feinschliffAntwortSchema.parse(await (await testFeinschliff(post({ aktion: "kuerzer", daten }))).json());
    expect(r.varianten).toHaveLength(3);
    const kurz = r.varianten[2].daten;
    expect(kurz.abschnitt === "erfahrung" && kurz.stationen[0].punkte.length).toBe(2);
  });

  it("Anschreiben in drei Tönen unterscheidet sich", async () => {
    const texte: string[] = [];
    for (const ton of ["sachlich", "motiviert", "kurz"] as const) {
      const j = (await (await testAnschreiben(post({ lebenslauf: { id: "x" }, ton }))).json()) as { anschreiben: Record<string, unknown> };
      expect(j.anschreiben.ton).toBe(ton);
      anschreibenKiSchema.parse(j.anschreiben);
      texte.push(JSON.stringify(j.anschreiben.absaetze));
    }
    expect(new Set(texte).size).toBe(3);
  }, 30_000);

  it("Check liefert Hinweise", async () => {
    const r = checkAntwortSchema.parse(await (await testCheck(post({ lebenslauf: { persoenlich: {} } }))).json());
    expect(r.punkte.length).toBeGreaterThan(1);
  });

  it("Beispieltext wird zur Station", () => {
    const s = stationAusText("Kassiererin | REWE, Bochum | 2019 bis 2022\n- Kasse\n- Regale");
    expect(s).toMatchObject({ titel: "Kassiererin", organisation: "REWE", ort: "Bochum", von: "2019", bis: "2022", punkte: ["Kasse", "Regale"] });
    expect(vorschauText({ abschnitt: "erfahrung", stationen: [s] })).toContain("Kassiererin | REWE, Bochum | 2019 bis 2022");
  });
});

describe("Konfiguration: Design", () => {
  it("Hauptfarbe ist das freigegebene Grün", () => {
    expect(hauptfarbeCss().toLowerCase()).toBe("#15803d");
  });
  it("Schriftzug zeigt Jobklar, solange der Name Platzhalter ist", () => {
    expect(produktnameAnzeige()).toBe(istPlatzhalter(PRODUKT.name) ? "Jobklar" : PRODUKT.name);
  });
  it("keine erfundenen Kundenstimmen", () => {
    expect(Array.isArray(STIMMEN)).toBe(true);
  });
});
