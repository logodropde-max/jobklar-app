import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KI_GEHIRN, SYSTEM_PROMPT_VERSION, systemPrompt } from "@/ki/system-prompt";
import { abschnittAufgabe, anschreibenAufgabe, checkAufgabe, selfiePruefungAufgabe } from "@/ki/aufgaben";
import { PRODUKT } from "@/config/produkt";

describe("System-Prompt", () => {
  it("ist wörtlich das KI-Gehirn", () => {
    const datei = readFileSync("prompts/KI-Gehirn.md", "utf8").replace(/\r\n/g, "\n").trim();
    expect(KI_GEHIRN).toBe(datei);
    expect(SYSTEM_PROMPT_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it("enthält die festen Regeln", () => {
    const p = systemPrompt();
    for (const regel of ["Nichts erfinden", "Nicht übertreiben", "Lücken ehrlich", "Keine sensiblen Angaben", "Nie behaupten", "DIN 5008", "maximal drei"]) {
      expect(p).toContain(regel);
    }
  });
  it("setzt den Produktnamen aus der Konfiguration ein", () => {
    expect(systemPrompt()).toContain(`Bewerbungsassistent von ${PRODUKT.name}`);
  });
});

describe("Aufgaben", () => {
  it("erlaubt Rückfragen nur bis drei", () => {
    expect(abschnittAufgabe({ abschnitt: "erfahrung", bisherigeDaten: "", rueckfragenBisher: 1 })).toContain("genau EINE kurze");
    expect(abschnittAufgabe({ abschnitt: "erfahrung", bisherigeDaten: "", rueckfragenBisher: 3 })).toContain("KEINE Rückfrage mehr");
  });
  it("verlangt JSON und enthält Beispiele", () => {
    const p = abschnittAufgabe({ abschnitt: "sprachen", bisherigeDaten: "", rueckfragenBisher: 0 });
    expect(p).toContain("ausschließlich mit gültigem JSON");
    expect(p).toContain("Muttersprache");
  });
  it("Anschreiben nach DIN 5008 ohne Floskeln", () => {
    const p = anschreibenAufgabe({ ton: "kurz", datum: "02.12.2026" });
    expect(p).toContain("DIN 5008");
    expect(p).toContain("hiermit bewerbe ich mich");
    expect(p).toContain("02.12.2026");
  });
  it("Check und Selfie-Prüfung", () => {
    expect(checkAufgabe()).toContain("Lücken über 3 Monate");
    expect(selfiePruefungAufgabe()).toContain("Sonnenbrille");
  });
});
