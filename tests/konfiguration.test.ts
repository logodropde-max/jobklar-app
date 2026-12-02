import { describe, expect, it } from "vitest";
import { PRODUKT, istPlatzhalter, hauptfarbeCss, mitProdukt } from "@/config/produkt";

describe("Konfiguration", () => {
  it("alle Platzhalter stehen zentral", () => {
    expect(Object.keys(PRODUKT).length).toBeGreaterThanOrEqual(9);
  });
  it("Hauptfarbe ist immer gültiges CSS", () => {
    expect(hauptfarbeCss()).toMatch(/^#[0-9a-f]{3,6}$/i);
  });
  it("Platzhalter werden erkannt und ersetzt", () => {
    expect(istPlatzhalter("[PRODUKTNAME]")).toBe(true);
    expect(mitProdukt("Hallo {{name}}")).toBe(`Hallo ${PRODUKT.name}`);
  });
});
