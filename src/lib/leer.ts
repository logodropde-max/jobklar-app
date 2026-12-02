import type { Anschreiben, Lebenslauf, Projekt, Ziel } from "./types";
import { hauptfarbeCss } from "@/config/produkt";

export const neueId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);

export function leererLebenslauf(): Lebenslauf {
  return {
    id: neueId(),
    titel: "Meine Bewerbung",
    persoenlich: { vorname: "", nachname: "" },
    erfahrung: [],
    ausbildung: [],
    kenntnisse: [],
    sprachen: [],
    hobbys: [],
    design: { vorlage: "modern", farbe: hauptfarbeCss(), schrift: "lato" },
    aktualisiert: new Date().toISOString(),
  };
}

export function heuteDe(): string {
  return new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function leeresAnschreiben(lebenslaufId?: string): Anschreiben {
  return {
    id: neueId(),
    lebenslaufId,
    empfaenger: { firma: "" },
    betreff: "",
    datum: heuteDe(),
    anrede: "Sehr geehrte Damen und Herren,",
    absaetze: [],
    gruss: "Mit freundlichen Grüßen",
    ton: "sachlich",
    aktualisiert: new Date().toISOString(),
  };
}

export function neuesProjekt(ziel: Ziel = "beides"): Projekt {
  const lebenslauf = leererLebenslauf();
  return {
    id: neueId(),
    ziel,
    lebenslauf,
    anschreiben: ziel === "lebenslauf" ? undefined : leeresAnschreiben(lebenslauf.id),
    chat: {},
    aktualisiert: new Date().toISOString(),
  };
}
