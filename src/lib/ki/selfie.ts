import "server-only";
import { kiJson } from "./claude";
import { inhaltsBlock } from "./datei";
import { selfiePruefungAufgabe } from "@/ki/aufgaben";
import { selfiePruefungSchema } from "@/ki/schemas";
import type { SelfiePruefung } from "@/lib/types";

/** Prüft ein Selfie auf Eignung (Gesicht, Schärfe, Licht, Sonnenbrille, mehrere Personen). */
export async function selfiePruefen(
  bytes: Buffer,
): Promise<{ pruefung: SelfiePruefung; eingabeTokens: number; ausgabeTokens: number }> {
  const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
    system: selfiePruefungAufgabe(),
    inhalt: [await inhaltsBlock(bytes, "bild"), { type: "text", text: "Bitte prüfen." }],
    schema: selfiePruefungSchema,
    modell: "klein",
    maxTokens: 200,
  });
  return { pruefung: daten.ok ? { ok: true } : { ok: false, grund: daten.grund || "Das Foto ist leider nicht geeignet." }, eingabeTokens, ausgabeTokens };
}
