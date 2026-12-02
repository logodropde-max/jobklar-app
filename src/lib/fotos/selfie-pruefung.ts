import "server-only";
import type { SelfiePruefung } from "@/lib/types";
import { selfiePruefen as kiSelfiePruefen } from "@/lib/ki/selfie";
import { kiTokensBuchen } from "@/lib/ki/begrenzung";
import { technischPruefen } from "./bild";

/**
 * Prüft ein Selfie: erst technisch (Licht, Schärfe, Größe), dann mit dem kleinen Claude-Modell
 * (Sonnenbrille, mehrere Personen, Gesicht verdeckt). Bild muss bereits normalisiert sein (JPEG).
 */
export async function selfiePruefen(jpeg: Buffer, kostenSchluessel: string): Promise<SelfiePruefung> {
  const technisch = await technischPruefen(jpeg);
  if (!technisch.ok) return { ok: false, grund: technisch.grund };
  if (process.env.KI_AUS === "1" || !process.env.ANTHROPIC_API_KEY) return { ok: true };
  try {
    const { pruefung, eingabeTokens, ausgabeTokens } = await kiSelfiePruefen(jpeg);
    await kiTokensBuchen(kostenSchluessel, eingabeTokens, ausgabeTokens);
    return pruefung;
  } catch (e) {
    // KI nicht erreichbar: technische Prüfung reicht, der Gesichtsvergleich fängt den Rest ab
    console.error("selfie-pruefung", e);
    return { ok: true };
  }
}
