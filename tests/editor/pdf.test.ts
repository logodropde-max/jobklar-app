import { describe, expect, it } from "vitest";
import path from "node:path";
import { lebenslaufPdf, anschreibenPdf, dateiname } from "@/vorlagen/pdf/erzeugen";
import { BEISPIEL_ANSCHREIBEN, BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { VORLAGEN } from "@/vorlagen/vorlagen";

const FONTS = path.resolve(__dirname, "../../public/fonts");

describe("PDF-Export", () => {
  for (const v of VORLAGEN) {
    for (const schrift of ["lato", "ptserif", "helvetica"] as const) {
      it(`Lebenslauf ${v.id} / ${schrift}`, async () => {
        const buf = await lebenslaufPdf({ ...BEISPIEL_LEBENSLAUF, design: { vorlage: v.id, farbe: "#1F3A5F", schrift } }, FONTS);
        expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
        expect(buf.length).toBeGreaterThan(3000);
        if (schrift === "lato") expect(buf.toString("latin1")).toContain("Lato");
      }, 20000);
    }
  }
  it("Anschreiben", async () => {
    const buf = await anschreibenPdf(BEISPIEL_ANSCHREIBEN, BEISPIEL_LEBENSLAUF, FONTS);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.toString("latin1")).toMatch(/\/Title/);
  }, 20000);
  it("Dateiname ohne Umlaute", () => {
    expect(dateiname("Lebenslauf", { ...BEISPIEL_LEBENSLAUF, persoenlich: { vorname: "Jürgen", nachname: "Groß" } })).toBe("Lebenslauf_Juergen_Gross.pdf");
  });
});
