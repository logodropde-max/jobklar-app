import type { KiFehler } from "@/lib/types";
import { de } from "@/i18n/de";
import { KiFehlerError } from "./claude";

const STATUS: Record<KiFehler["code"], number> = {
  limit: 429,
  ki_aus: 503,
  zeitueberschreitung: 504,
  ungueltig: 400,
  intern: 500,
  nicht_angemeldet: 401,
  kein_abo: 402,
};

/** Einheitliche, freundliche Fehlerantwort. */
export function fehlerAntwort(code: KiFehler["code"], fehler?: string): Response {
  const body: KiFehler = { code, fehler: fehler ?? de.ki.fehler[code] };
  return Response.json(body, { status: STATUS[code] });
}

/** Wandelt beliebige Fehler in eine Fehlerantwort um. */
export function fehlerAus(e: unknown): Response {
  if (e instanceof KiFehlerError) return fehlerAntwort(e.code);
  console.error(e);
  return fehlerAntwort("intern");
}
