import { de } from "./de";
import { mitProdukt } from "@/config/produkt";

export const SPRACHEN = { de } as const;
export type Sprache = keyof typeof SPRACHEN;
export const STANDARD_SPRACHE: Sprache = "de";

/** Liefert die Texte der aktiven Sprache (Version 1: nur Deutsch). */
export function texte(sprache: Sprache = STANDARD_SPRACHE) {
  return SPRACHEN[sprache];
}

/** Text mit Produkt-Platzhaltern ({{name}}, {{preisMonat}} …) und eigenen Werten ({wert}). */
export function t(text: string, werte: Record<string, string | number> = {}): string {
  let s = mitProdukt(text);
  for (const [k, v] of Object.entries(werte)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
