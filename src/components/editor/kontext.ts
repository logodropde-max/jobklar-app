import type { Projekt } from "@/lib/types";

export interface EditorKontext {
  projekt: Projekt;
  aendern: (f: (p: Projekt) => Projekt) => void;
  /** Neuester Stand, auch direkt nach `aendern` und nach einem `await`. */
  aktuell: () => Projekt;
  /** Lässt diese Stellen in der Vorschau kurz grün aufleuchten. */
  aufleuchten: (felder: string[]) => void;
  /** Springt zu „Prüfen“ und öffnet das Feld (z. B. "persoenlich", "erfahrung:<id>"). */
  zumFeld: (feld: string) => void;
  nutzer: { id: string; email?: string } | null;
  hatAbo: boolean;
}
