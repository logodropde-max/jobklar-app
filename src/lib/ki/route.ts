import "server-only";
import type { z } from "zod";
import { kiBegrenzen, kiTokensBuchen, MAX_ZEICHEN } from "./begrenzung";
import { fehlerAntwort, fehlerAus } from "./antwort";

/**
 * Gemeinsamer Ablauf aller JSON-KI-Routen:
 * Begrenzung prüfen, Eingabe mit zod prüfen, Aufgabe ausführen, Tokens buchen.
 */
export async function kiJsonRoute<E>(
  req: Request,
  schema: z.ZodType<E>,
  ausfuehren: (eingabe: E) => Promise<{ antwort: unknown; eingabeTokens: number; ausgabeTokens: number }>,
): Promise<Response> {
  const roh = await req.text();
  if (roh.length > MAX_ZEICHEN.gesamt) return fehlerAntwort("ungueltig");
  let json: unknown;
  try {
    json = JSON.parse(roh);
  } catch {
    return fehlerAntwort("ungueltig");
  }
  const geprueft = schema.safeParse(json);
  if (!geprueft.success) return fehlerAntwort("ungueltig");

  const begrenzung = await kiBegrenzen(req);
  if (!begrenzung.ok) return begrenzung.antwort;

  try {
    const { antwort, eingabeTokens, ausgabeTokens } = await ausfuehren(geprueft.data);
    await kiTokensBuchen(begrenzung.schluessel, eingabeTokens, ausgabeTokens);
    return Response.json(antwort);
  } catch (e) {
    return fehlerAus(e);
  }
}

/** Kompakte Textform von Daten für den Prompt (spart Tokens). */
export function kompakt(daten: unknown, max = 20000): string {
  const s = JSON.stringify(daten ?? {}, (k, v) => (k === "fotoUrl" || k === "id" ? undefined : v));
  return s.length > max ? s.slice(0, max) : s;
}
