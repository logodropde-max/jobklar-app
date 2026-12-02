import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import type { KiFehler } from "@/lib/types";
import { jsonAusText } from "./json";
import { de } from "@/i18n/de";

export class KiFehlerError extends Error {
  code: KiFehler["code"];
  constructor(code: KiFehler["code"], nachricht?: string) {
    super(nachricht ?? de.ki.fehler[code]);
    this.code = code;
  }
}

const ZEITLIMIT_MS = 45_000;
const VERSUCHE = 3; // erster Versuch + 2 automatische neue Versuche

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new KiFehlerError("ki_aus");
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: ZEITLIMIT_MS, maxRetries: 0 });
  return client;
}

export function modellId(modell: "gross" | "klein" = "gross"): string {
  return modell === "klein"
    ? process.env.CLAUDE_MODELL_KLEIN || "claude-haiku-5-5"
    : process.env.CLAUDE_MODELL || "claude-sonnet-5-5";
}

const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

function istWiederholbar(e: unknown): boolean {
  if (e instanceof Anthropic.APIConnectionTimeoutError || e instanceof Anthropic.APIConnectionError) return true;
  if (e instanceof Anthropic.APIError) return e.status === 429 || e.status === 529 || (e.status ?? 0) >= 500;
  return e instanceof SyntaxError || (e instanceof Error && /JSON/.test(e.message));
}

/**
 * Ruft Claude auf und liefert geprüftes JSON.
 * Automatischer neuer Versuch bei Zeitüberschreitung, Überlast oder kaputtem JSON.
 */
export async function kiJson<T>(o: {
  system: string;
  inhalt: Anthropic.MessageParam["content"];
  verlauf?: Anthropic.MessageParam[];
  modell?: "gross" | "klein";
  maxTokens?: number;
  schema?: z.ZodType<T>;
}): Promise<{ daten: T; eingabeTokens: number; ausgabeTokens: number }> {
  if (process.env.KI_AUS === "1") throw new KiFehlerError("ki_aus");
  const messages: Anthropic.MessageParam[] = [...(o.verlauf ?? []), { role: "user", content: o.inhalt }];
  let eingabeTokens = 0;
  let ausgabeTokens = 0;
  let letzterFehler: unknown;

  for (let versuch = 0; versuch < VERSUCHE; versuch++) {
    if (versuch > 0) await warte(800 * 2 ** (versuch - 1));
    try {
      const antwort = await anthropic().messages.create({
        model: modellId(o.modell),
        max_tokens: o.maxTokens ?? 2000,
        system: o.system,
        messages,
      });
      eingabeTokens += antwort.usage.input_tokens;
      ausgabeTokens += antwort.usage.output_tokens;
      const text = antwort.content
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("")
        .trim();
      const roh = jsonAusText(text);
      if (o.schema) {
        const geprueft = o.schema.safeParse(roh);
        if (!geprueft.success) throw new SyntaxError("JSON passt nicht zum Schema");
        return { daten: geprueft.data, eingabeTokens, ausgabeTokens };
      }
      return { daten: roh as T, eingabeTokens, ausgabeTokens };
    } catch (e) {
      letzterFehler = e;
      if (e instanceof KiFehlerError) throw e;
      if (!istWiederholbar(e)) break;
    }
  }
  if (letzterFehler instanceof Anthropic.APIConnectionTimeoutError) throw new KiFehlerError("zeitueberschreitung");
  console.error("KI-Fehler", letzterFehler);
  throw new KiFehlerError("intern");
}
