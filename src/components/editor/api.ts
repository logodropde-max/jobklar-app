"use client";
import type { KiFehler } from "@/lib/types";

export type ApiErgebnis<T> = { ok: true; daten: T } | { ok: false; status: number; fehler: KiFehler };

const NETZFEHLER: KiFehler = { code: "intern", fehler: "Keine Verbindung. Prüf kurz dein Internet. Deine Eingaben bleiben erhalten." };
const ZEIT: KiFehler = { code: "zeitueberschreitung", fehler: "Das dauert gerade länger als sonst. Versuch es bitte noch einmal. Deine Eingaben bleiben erhalten." };

async function einmal<T>(url: string, init: RequestInit, zeitMs: number): Promise<ApiErgebnis<T>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), zeitMs);
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal });
    const text = await r.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* kein JSON */
    }
    if (!r.ok) {
      const f = json && typeof json === "object" && "fehler" in json ? (json as KiFehler) : { code: "intern" as const, fehler: "Da ist etwas schiefgelaufen. Versuch es bitte gleich noch einmal." };
      return { ok: false, status: r.status, fehler: f };
    }
    return { ok: true, daten: json as T };
  } catch (e) {
    return { ok: false, status: 0, fehler: (e as Error).name === "AbortError" ? ZEIT : NETZFEHLER };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Anfrage mit Zeitlimit und einem automatischen neuen Versuch bei Netz- oder Serverfehlern.
 * Begrenzung (429), fehlende Anmeldung (401) und fehlendes Abo (402) werden nicht wiederholt.
 */
export async function anfrage<T>(url: string, init: RequestInit = {}, { zeitMs = 60000, versuche = 2 } = {}): Promise<ApiErgebnis<T>> {
  let letztes: ApiErgebnis<T> = { ok: false, status: 0, fehler: NETZFEHLER };
  for (let i = 0; i < versuche; i++) {
    letztes = await einmal<T>(url, init, zeitMs);
    if (letztes.ok) return letztes;
    if (letztes.status !== 0 && letztes.status < 500) return letztes;
    if (i < versuche - 1) await new Promise((r) => setTimeout(r, 1200 * (i + 1)));
  }
  return letztes;
}

export function postJson<T>(url: string, body: unknown, opt?: { zeitMs?: number; versuche?: number }) {
  return anfrage<T>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, opt);
}

export function postDatei<T>(url: string, datei: File, felder: Record<string, string> = {}, opt?: { zeitMs?: number; versuche?: number }) {
  const fd = new FormData();
  fd.append("datei", datei);
  for (const [k, v] of Object.entries(felder)) fd.append(k, v);
  return anfrage<T>(url, { method: "POST", body: fd }, opt);
}
