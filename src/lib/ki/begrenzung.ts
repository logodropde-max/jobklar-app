import "server-only";
import { createHash } from "node:crypto";
import { GRENZEN } from "@/config/produkt";
import { aboInfo, hatZugang } from "@/lib/abo";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fehlerAntwort } from "./antwort";

/** Höchstlängen für Eingaben (Schutz vor Missbrauch und hohen Kosten). */
export const MAX_ZEICHEN = {
  nachricht: 4000,
  verlauf: 30,
  stellenanzeige: 12000,
  gesamt: 60000,
} as const;

/** Kürzt Text auf eine Höchstlänge. */
export function textBegrenzen(text: string | undefined | null, max: number): string {
  if (!text) return "";
  return text.length > max ? text.slice(0, max) : text;
}

const supabaseBereit = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// ---------- Begrenzung im Speicher (lokal ohne Supabase) ----------
const speicher = new Map<string, number>();

function tagBerlin(d = new Date()): string {
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
}

/** Zählt eine Anfrage. Liefert die neue Anzahl oder -1, wenn das Limit erreicht ist. */
export function speicherZaehlen(schluessel: string, limit: number, tag = tagBerlin()): number {
  const k = `${tag}:${schluessel}`;
  const neu = (speicher.get(k) ?? 0) + 1;
  if (neu > limit) return -1;
  speicher.set(k, neu);
  if (speicher.size > 50_000) {
    for (const key of speicher.keys()) if (!key.startsWith(tag)) speicher.delete(key);
  }
  return neu;
}

export function speicherLeeren() {
  speicher.clear();
}

// ---------- Schlüssel ----------
export function ipAus(req: Request): string {
  const h = req.headers;
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unbekannt").trim();
}

export function ipHash(ip: string): string {
  return "ip:" + createHash("sha256").update(`${process.env.HASH_SALZ ?? "jobklar"}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Prüft Not-Aus und Tageslimit. Anonym über gehashte IP, sonst über die Nutzer-ID.
 * Mit Abo gilt ein höheres Limit.
 */
export async function kiBegrenzen(
  req: Request,
): Promise<{ ok: true; schluessel: string; nutzerId: string | null } | { ok: false; antwort: Response }> {
  if (process.env.KI_AUS === "1") return { ok: false, antwort: fehlerAntwort("ki_aus") };

  let nutzerId: string | null = null;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      nutzerId = (await aktuellerNutzer())?.id ?? null;
    } catch {
      nutzerId = null;
    }
  }

  let limit: number = GRENZEN.kiAnfragenProTagAnonym;
  if (nutzerId) {
    limit = GRENZEN.kiAnfragenProTagKonto;
    try {
      if (hatZugang(await aboInfo(nutzerId))) limit = GRENZEN.kiAnfragenProTagAbo;
    } catch {
      // ohne Abo-Info gilt das Konto-Limit
    }
  }
  const schluessel = nutzerId ? `nutzer:${nutzerId}` : ipHash(ipAus(req));

  let anzahl: number;
  if (supabaseBereit()) {
    const { data, error } = await supabaseAdmin().rpc("ki_zaehlen", { p_schluessel: schluessel, p_limit: limit });
    anzahl = error ? speicherZaehlen(schluessel, limit) : Number(data);
  } else {
    anzahl = speicherZaehlen(schluessel, limit);
  }
  if (anzahl < 0) return { ok: false, antwort: fehlerAntwort("limit") };
  return { ok: true, schluessel, nutzerId };
}

/** Bucht verbrauchte Tokens (für die Kostenübersicht im Admin-Bereich). */
export async function kiTokensBuchen(schluessel: string, ein: number, aus: number): Promise<void> {
  if (!supabaseBereit()) return;
  try {
    const sb = supabaseAdmin();
    const tag = tagBerlin();
    const { data } = await sb
      .from("ki_nutzung")
      .select("eingabe_tokens, ausgabe_tokens")
      .eq("schluessel", schluessel)
      .eq("tag", tag)
      .maybeSingle();
    if (!data) return;
    await sb
      .from("ki_nutzung")
      .update({ eingabe_tokens: Number(data.eingabe_tokens) + ein, ausgabe_tokens: Number(data.ausgabe_tokens) + aus })
      .eq("schluessel", schluessel)
      .eq("tag", tag);
  } catch (e) {
    console.error("Tokens buchen fehlgeschlagen", e);
  }
}
