import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { AUSLOESEWORT, NEGATIV_PROMPT, fotoPrompt, istGueltigeAuswahl } from "@/lib/fotos/prompts";
import { fotoAnbieter, mindestAehnlichkeit } from "@/lib/fotos";
import { abrechnungBestimmen, einwilligungErteilt, monatsbeginn } from "@/lib/fotos/kontingent";
import { MASSE, bewerbungsformate, technischPruefen } from "@/lib/fotos/bild";

describe("Foto-Prompts", () => {
  it("enthält Auslösewort, Kleidung und Hintergrund", () => {
    const p = fotoPrompt({ stil: "business", kleidung: "blazer", hintergrund: "buero" });
    expect(p).toContain(`person ${AUSLOESEWORT}`);
    expect(p).toContain("blazer");
    expect(p).toContain("blurred");
    expect(p).toMatch(/natural skin texture/);
  });
  it("Negativ-Prompt verhindert Weichzeichner und veränderte Gesichter", () => {
    for (const w of ["airbrushed skin", "beauty filter", "altered facial features", "exaggerated proportions"]) expect(NEGATIV_PROMPT).toContain(w);
  });
  it("prüft die Auswahl", () => {
    expect(istGueltigeAuswahl({ stil: "modern", kleidung: "hemd", hintergrund: "weiss" })).toBe(true);
    expect(istGueltigeAuswahl({ stil: "glamour", kleidung: "hemd", hintergrund: "weiss" })).toBe(false);
  });
});

describe("Anbieterwahl", () => {
  it("Standard ist der eigene (EU-)Endpunkt, Replicate ist wählbar", () => {
    expect(fotoAnbieter("").name).toBe("eigener_endpunkt");
    expect(fotoAnbieter("eigener_endpunkt").name).toBe("eigener_endpunkt");
    expect(fotoAnbieter("replicate").name).toBe("replicate");
    expect(() => fotoAnbieter("unbekannt")).toThrow();
  });
  it("Mindest-Ähnlichkeit hat einen sicheren Standard", () => {
    expect(mindestAehnlichkeit()).toBeGreaterThan(0);
    expect(mindestAehnlichkeit()).toBeLessThan(1);
  });
});

describe("Einwilligung und Kontingent", () => {
  it("Einwilligung nur bei ausdrücklichem true", () => {
    expect(einwilligungErteilt("true")).toBe(true);
    for (const w of [null, undefined, "", "false", "on", "1"]) expect(einwilligungErteilt(w as string | null)).toBe(false);
  });
  it("ohne Abo genau ein Probebild", () => {
    expect(abrechnungBestimmen({ hatAbo: false, aboSetsDiesenMonat: 0, zusatzSets: 0, probeSchonGenutzt: false })).toEqual({ art: "probe", bezahltMit: "probe", anzahl: 1 });
    expect(abrechnungBestimmen({ hatAbo: false, aboSetsDiesenMonat: 0, zusatzSets: 0, probeSchonGenutzt: true })).toEqual({ fehler: "probe_genutzt" });
  });
  it("mit Abo ein Set pro Monat, danach Zusatzkauf", () => {
    expect(abrechnungBestimmen({ hatAbo: true, aboSetsDiesenMonat: 0, zusatzSets: 0, probeSchonGenutzt: true })).toMatchObject({ art: "set", bezahltMit: "abo", anzahl: 8 });
    expect(abrechnungBestimmen({ hatAbo: true, aboSetsDiesenMonat: 1, zusatzSets: 2, probeSchonGenutzt: true })).toMatchObject({ bezahltMit: "guthaben" });
    expect(abrechnungBestimmen({ hatAbo: true, aboSetsDiesenMonat: 1, zusatzSets: 0, probeSchonGenutzt: true })).toEqual({ fehler: "kein_kontingent" });
  });
  it("Monatsbeginn", () => {
    expect(monatsbeginn(new Date("2026-12-17T12:00:00Z"))).toBe("2026-12-01T00:00:00.000Z");
  });
});

describe("Bildbearbeitung", () => {
  const testbild = () =>
    sharp({ create: { width: 896, height: 1152, channels: 3, background: { r: 180, g: 170, b: 160 } } })
      .composite([{ input: Buffer.from('<svg width="896" height="1152"><circle cx="448" cy="420" r="180" fill="#6a4b3a"/><rect x="200" y="700" width="496" height="452" fill="#223"/></svg>') }])
      .jpeg()
      .toBuffer();

  it("liefert Hochformat 3:4 und Quadrat in hoher Auflösung", async () => {
    const { hoch, quadrat } = await bewerbungsformate(await testbild());
    const mh = await sharp(hoch).metadata();
    const mq = await sharp(quadrat).metadata();
    expect([mh.width, mh.height]).toEqual([MASSE.hoch.breite, MASSE.hoch.hoehe]);
    expect([mq.width, mq.height]).toEqual([MASSE.quadrat.breite, MASSE.quadrat.hoehe]);
    expect(mh.format).toBe("jpeg");
  });
  it("Wasserzeichen verändert das Bild", async () => {
    const roh = await testbild();
    const ohne = await bewerbungsformate(roh);
    const mit = await bewerbungsformate(roh, { wasserzeichen: "VORSCHAU" });
    expect(Buffer.compare(ohne.hoch, mit.hoch)).not.toBe(0);
  });
  it("erkennt zu dunkle Fotos", async () => {
    const dunkel = await sharp({ create: { width: 800, height: 800, channels: 3, background: { r: 10, g: 10, b: 12 } } }).jpeg().toBuffer();
    const r = await technischPruefen(dunkel);
    expect(r.ok).toBe(false);
    expect(r.grund).toMatch(/dunkel/);
  });
  it("erkennt zu kleine Fotos", async () => {
    const klein = await sharp({ create: { width: 200, height: 200, channels: 3, background: { r: 150, g: 150, b: 150 } } }).jpeg().toBuffer();
    expect((await technischPruefen(klein)).grund).toMatch(/klein/);
  });
});
