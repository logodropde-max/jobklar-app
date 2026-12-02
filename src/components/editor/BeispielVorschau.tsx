"use client";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { hauptfarbeCss } from "@/config/produkt";

/** Beispiel-Lebenslauf für die Startseite, in der Hauptfarbe des Produkts. */
export function BeispielVorschau() {
  return <LebenslaufVorschau lebenslauf={{ ...BEISPIEL_LEBENSLAUF, design: { ...BEISPIEL_LEBENSLAUF.design, farbe: hauptfarbeCss() } }} />;
}
