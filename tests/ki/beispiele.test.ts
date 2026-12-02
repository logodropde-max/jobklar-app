import { describe, expect, it } from "vitest";
import { BEISPIELE, beispieleFuer } from "@/ki/beispiele";
import { ABSCHNITTE } from "@/lib/types";

describe("Beispiele", () => {
  it("20 bis 30 Beispiele mit eindeutigen IDs", () => {
    expect(BEISPIELE.length).toBeGreaterThanOrEqual(20);
    expect(BEISPIELE.length).toBeLessThanOrEqual(30);
    expect(new Set(BEISPIELE.map((b) => b.id)).size).toBe(BEISPIELE.length);
  });
  it("jedes Beispiel hat 2 bis 3 Varianten mit Text", () => {
    for (const b of BEISPIELE) {
      expect(ABSCHNITTE).toContain(b.abschnitt);
      expect(b.eingabe.length).toBeGreaterThan(10);
      expect(b.varianten.length).toBeGreaterThanOrEqual(2);
      expect(b.varianten.length).toBeLessThanOrEqual(3);
      for (const v of b.varianten) expect(v.text.trim().length).toBeGreaterThan(3);
    }
  });
  it("keine Floskeln in den Beispielen", () => {
    const alles = BEISPIELE.flatMap((b) => b.varianten.map((v) => v.text.toLowerCase())).join("\n");
    expect(alles).not.toContain("teamfähig und belastbar");
    expect(alles).not.toContain("hiermit bewerbe ich mich");
  });
  it("Auswahl je Abschnitt höchstens vier", () => {
    for (const a of ABSCHNITTE) expect(beispieleFuer(a).length).toBeLessThanOrEqual(4);
    expect(beispieleFuer("sprachen")[0].abschnitt).toBe("sprachen");
  });
});
