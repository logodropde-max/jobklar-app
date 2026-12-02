import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AboPlan, AboStatus } from "@/lib/types";

const API = "https://api.lemonsqueezy.com/v1";

export type KaufArt = AboPlan | "fotoset";

function kopf() {
  return {
    Accept: "application/vnd.api+json",
    "Content-Type": "application/vnd.api+json",
    Authorization: `Bearer ${process.env.LEMONSQUEEZY_API_KEY ?? ""}`,
  };
}

/** Lemon-Squeezy-Variante je Kaufart (aus den Umgebungsvariablen). */
export function varianteFuer(art: KaufArt): string | undefined {
  const v = {
    monatlich: process.env.LEMONSQUEEZY_VARIANT_MONATLICH,
    drei_monate: process.env.LEMONSQUEEZY_VARIANT_3MONATE,
    fotoset: process.env.LEMONSQUEEZY_VARIANT_FOTOSET,
  }[art];
  return v && v.trim() ? v.trim() : undefined;
}

/** Kaufart zu einer Varianten-ID (für Webhooks). */
export function artZuVariante(variantId: string | number | null | undefined): KaufArt | null {
  if (variantId == null) return null;
  const id = String(variantId);
  if (id === varianteFuer("monatlich")) return "monatlich";
  if (id === varianteFuer("drei_monate")) return "drei_monate";
  if (id === varianteFuer("fotoset")) return "fotoset";
  return null;
}

/** Legt einen Checkout an und liefert die Bezahl-URL. */
export async function checkoutErstellen(o: {
  art: KaufArt;
  nutzerId: string;
  email?: string | null;
  zurueckUrl: string;
}): Promise<string> {
  const variante = varianteFuer(o.art);
  const store = process.env.LEMONSQUEEZY_STORE_ID;
  if (!variante || !store || !process.env.LEMONSQUEEZY_API_KEY) {
    throw new Error("Lemon Squeezy ist noch nicht eingerichtet (Umgebungsvariablen fehlen).");
  }
  const antwort = await fetch(`${API}/checkouts`, {
    method: "POST",
    headers: kopf(),
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            ...(o.email ? { email: o.email } : {}),
            custom: { nutzer_id: o.nutzerId, art: o.art },
          },
          checkout_options: { embed: false },
          product_options: { redirect_url: o.zurueckUrl, enabled_variants: [Number(variante)] },
        },
        relationships: {
          store: { data: { type: "stores", id: String(store) } },
          variant: { data: { type: "variants", id: String(variante) } },
        },
      },
    }),
  });
  if (!antwort.ok) throw new Error(`Checkout fehlgeschlagen (${antwort.status})`);
  const json = await antwort.json();
  return json.data.attributes.url as string;
}

/** Kündigt ein Monatsabo. Es läuft bis zum Ende der bezahlten Periode weiter. */
export async function aboKuendigen(subscriptionId: string): Promise<{ endetAm: string | null }> {
  const antwort = await fetch(`${API}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: "DELETE",
    headers: kopf(),
  });
  if (!antwort.ok) throw new Error(`Kündigung fehlgeschlagen (${antwort.status})`);
  const json = await antwort.json().catch(() => null);
  return { endetAm: json?.data?.attributes?.ends_at ?? null };
}

/** Prüft die Webhook-Signatur (HMAC-SHA256 des rohen Inhalts, Header X-Signature). */
export function signaturGueltig(rohInhalt: string, signatur: string | null, geheimnis: string | undefined): boolean {
  if (!signatur || !geheimnis) return false;
  const erwartet = createHmac("sha256", geheimnis).update(rohInhalt).digest("hex");
  const a = Buffer.from(erwartet, "utf8");
  const b = Buffer.from(signatur.trim(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface SubscriptionAttribute {
  status: string; // on_trial | active | paused | past_due | unpaid | cancelled | expired
  renews_at?: string | null;
  ends_at?: string | null;
}

/** Übersetzt den Lemon-Squeezy-Status in unseren Abo-Zustand. */
export function aboZustand(a: SubscriptionAttribute): { status: AboStatus; zugangBis: string | null; verlaengertAm: string | null } {
  switch (a.status) {
    case "active":
    case "on_trial":
      return { status: "aktiv", zugangBis: a.renews_at ?? null, verlaengertAm: a.renews_at ?? null };
    case "past_due":
    case "unpaid":
      return { status: "zahlung_offen", zugangBis: a.renews_at ?? null, verlaengertAm: a.renews_at ?? null };
    case "cancelled":
      return { status: "gekuendigt", zugangBis: a.ends_at ?? a.renews_at ?? null, verlaengertAm: null };
    case "expired":
    case "paused":
    default:
      return { status: "abgelaufen", zugangBis: a.ends_at ?? null, verlaengertAm: null };
  }
}

/** Zugang für den 3-Monats-Plan: ab jetzt (oder ab Ende eines noch laufenden Zugangs) plus 3 Monate. */
export function dreiMonateZugangBis(start: Date, laufenderZugangBis?: string | null): string {
  const basis = laufenderZugangBis && new Date(laufenderZugangBis) > start ? new Date(laufenderZugangBis) : new Date(start);
  const tag = basis.getUTCDate();
  basis.setUTCMonth(basis.getUTCMonth() + 3);
  // 31.11. gibt es nicht: auf Monatsende zurücksetzen
  if (basis.getUTCDate() < tag) basis.setUTCDate(0);
  return basis.toISOString();
}
