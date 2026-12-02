import { Font } from "@react-pdf/renderer";
import type { SchriftId } from "@/lib/types";

/**
 * Schriften für das PDF. Lato und PT Serif stehen unter der SIL Open Font License 1.1
 * (kommerzielle Nutzung erlaubt, Lizenzen in public/fonts). Helvetica ist im PDF eingebaut.
 */
let registriertFuer: string | null = null;

/** basis: Ordner (z. B. /pfad/public/fonts) oder URL (z. B. https://domain/fonts) */
export function registriereSchriften(basis: string) {
  if (registriertFuer === basis) return;
  const b = basis.replace(/\/$/, "");
  Font.register({
    family: "Lato",
    fonts: [
      { src: `${b}/Lato-Regular.ttf` },
      { src: `${b}/Lato-Bold.ttf`, fontWeight: 700 },
      { src: `${b}/Lato-Italic.ttf`, fontStyle: "italic" },
    ],
  });
  Font.register({
    family: "PT Serif",
    fonts: [
      { src: `${b}/PT_Serif-Web-Regular.ttf` },
      { src: `${b}/PT_Serif-Web-Bold.ttf`, fontWeight: 700 },
      { src: `${b}/PT_Serif-Web-Italic.ttf`, fontStyle: "italic" },
    ],
  });
  // Keine automatische Silbentrennung: Wörter bleiben ganz, das liest sich besser und hilft ATS-Systemen.
  Font.registerHyphenationCallback((wort) => [wort]);
  registriertFuer = basis;
}

export function pdfSchrift(id: SchriftId): string {
  return id === "ptserif" ? "PT Serif" : id === "helvetica" ? "Helvetica" : "Lato";
}

/** Fettschnitt: Helvetica hat einen eigenen Namen. */
export function pdfFett(id: SchriftId): { fontFamily: string; fontWeight?: number } {
  return id === "helvetica" ? { fontFamily: "Helvetica-Bold" } : { fontFamily: pdfSchrift(id), fontWeight: 700 };
}
