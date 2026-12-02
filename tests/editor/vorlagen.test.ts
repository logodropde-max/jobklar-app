import { describe, expect, it } from "vitest";
import { VORLAGEN, datumWert, sortiereStationen, vorlage, aufhellen, sichereFarbe } from "@/vorlagen/vorlagen";
import type { Station } from "@/lib/types";

describe("Vorlagen", () => {
  it("genau die sechs Vorlagen aus dem Auftrag", () => {
    expect(VORLAGEN.map((v) => v.id).sort()).toEqual(["azubi", "klassisch", "kompakt", "kreativ", "modern", "ohne-foto"]);
  });
  it("jede Vorlage zeigt alle Bereiche genau einmal", () => {
    for (const v of VORLAGEN) {
      const alle = [...v.haupt, ...v.seite];
      expect(new Set(alle).size).toBe(alle.length);
      expect(alle.sort()).toEqual(["ausbildung", "erfahrung", "hobbys", "kenntnisse", "profil", "sprachen"]);
    }
  });
  it("„Ohne Foto“ hat kein Foto, Azubi zeigt Schule zuerst", () => {
    expect(vorlage("ohne-foto").foto).toBe(false);
    expect(vorlage("azubi").haupt.indexOf("ausbildung")).toBeLessThan(vorlage("azubi").haupt.indexOf("erfahrung"));
  });
  it("neueste Station zuerst, heute ganz oben", () => {
    const s = (id: string, von: string, bis: string): Station => ({ id, titel: id, organisation: "", von, bis, punkte: [] });
    const sortiert = sortiereStationen([s("alt", "01/2015", "12/2016"), s("jetzt", "03/2020", "heute"), s("mitte", "01/2017", "02/2020")]);
    expect(sortiert.map((x) => x.id)).toEqual(["jetzt", "mitte", "alt"]);
    expect(datumWert("08/2022")).toBe(202208);
    expect(datumWert("quatsch")).toBe(0);
  });
  it("Farben sind immer gültig", () => {
    expect(sichereFarbe("rot")).toBe("#1E5F55");
    expect(aufhellen("#000000", 0.1)).toBe("#e6e6e6");
  });
});
