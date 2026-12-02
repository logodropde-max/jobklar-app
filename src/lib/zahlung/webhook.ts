import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aboZustand, artZuVariante, dreiMonateZugangBis } from "./lemonsqueezy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LsEreignis {
  meta: { event_name: string; custom_data?: { nutzer_id?: string; art?: string } };
  data: { type: string; id: string; attributes: any };
}

const jetzt = () => new Date().toISOString();

async function nutzerFuerAbo(sb: SupabaseClient, subscriptionId: string): Promise<string | null> {
  const { data } = await sb.from("abos").select("nutzer_id").eq("ls_subscription_id", subscriptionId).maybeSingle();
  return data?.nutzer_id ?? null;
}

async function rechnungSpeichern(
  sb: SupabaseClient,
  r: { nutzerId: string; lsId: string; beschreibung: string; betragCent: number; waehrung?: string; url?: string | null; datum?: string },
) {
  await sb.from("rechnungen").upsert(
    {
      nutzer_id: r.nutzerId,
      ls_id: r.lsId,
      beschreibung: r.beschreibung,
      betrag_cent: r.betragCent,
      waehrung: r.waehrung ?? "EUR",
      url: r.url ?? null,
      datum: r.datum ?? jetzt(),
    },
    { onConflict: "ls_id" },
  );
}

/** Verarbeitet ein Lemon-Squeezy-Ereignis. Ist idempotent gebaut (Upserts über Lemon-Squeezy-IDs). */
export async function ereignisVerarbeiten(sb: SupabaseClient, e: LsEreignis): Promise<string> {
  const name = e.meta.event_name;
  const a = e.data.attributes ?? {};
  let nutzerId = e.meta.custom_data?.nutzer_id ?? null;

  // --- Abos (Monatsplan) ---
  if (e.data.type === "subscriptions") {
    const subId = String(e.data.id);
    nutzerId = nutzerId ?? (await nutzerFuerAbo(sb, subId));
    if (!nutzerId) return "ohne_nutzer";
    const z = aboZustand(a);
    await sb.from("abos").upsert(
      {
        nutzer_id: nutzerId,
        plan: "monatlich",
        status: z.status,
        ls_subscription_id: subId,
        ls_customer_id: a.customer_id != null ? String(a.customer_id) : null,
        zugang_bis: z.zugangBis,
        verlaengert_am: z.verlaengertAm,
        kunden_portal_url: a.urls?.customer_portal ?? null,
        aktualisiert: jetzt(),
      },
      { onConflict: "ls_subscription_id" },
    );
    return `abo_${z.status}`;
  }

  // --- Zahlungen zum Monatsabo ---
  if (e.data.type === "subscription-invoices") {
    const subId = String(a.subscription_id);
    nutzerId = nutzerId ?? (await nutzerFuerAbo(sb, subId));
    if (!nutzerId) return "ohne_nutzer";
    if (name === "subscription_payment_failed") {
      await sb.from("abos").update({ status: "zahlung_offen", aktualisiert: jetzt() }).eq("ls_subscription_id", subId);
      return "zahlung_offen";
    }
    if (name === "subscription_payment_success" || name === "subscription_payment_recovered") {
      await rechnungSpeichern(sb, {
        nutzerId,
        lsId: `inv-${e.data.id}`,
        beschreibung: "Abo Monatlich",
        betragCent: Number(a.total ?? 0),
        waehrung: a.currency,
        url: a.urls?.invoice_url,
        datum: a.created_at,
      });
      return "rechnung";
    }
    return "ignoriert";
  }

  // --- Einmalkäufe: 3 Monate und Fotoset ---
  if (e.data.type === "orders") {
    if (!nutzerId) return "ohne_nutzer";
    const art = artZuVariante(a.first_order_item?.variant_id);
    const orderId = String(e.data.id);

    if (name === "order_refunded") {
      if (art === "drei_monate") {
        await sb.from("abos").update({ status: "abgelaufen", zugang_bis: jetzt(), aktualisiert: jetzt() }).eq("ls_order_id", orderId);
      } else if (art === "fotoset") {
        const { data: g } = await sb.from("foto_guthaben").select("zusatz_sets").eq("nutzer_id", nutzerId).maybeSingle();
        await sb.from("foto_guthaben").upsert({ nutzer_id: nutzerId, zusatz_sets: Math.max(0, (g?.zusatz_sets ?? 0) - 1) });
      }
      return "erstattet";
    }
    if (name !== "order_created" || a.status !== "paid") return "ignoriert";

    await rechnungSpeichern(sb, {
      nutzerId,
      lsId: `order-${orderId}`,
      beschreibung: art === "drei_monate" ? "3 Monate Zugang" : art === "fotoset" ? "Zusätzliches Fotoset" : "Abo Monatlich",
      betragCent: Number(a.total ?? 0),
      waehrung: a.currency,
      url: a.urls?.receipt,
      datum: a.created_at,
    });

    if (art === "drei_monate") {
      const { data: vorhanden } = await sb.from("abos").select("id").eq("ls_order_id", orderId).maybeSingle();
      if (vorhanden) return "schon_da";
      const { data: laufend } = await sb
        .from("abos")
        .select("zugang_bis")
        .eq("nutzer_id", nutzerId)
        .eq("plan", "drei_monate")
        .order("zugang_bis", { ascending: false })
        .limit(1)
        .maybeSingle();
      await sb.from("abos").insert({
        nutzer_id: nutzerId,
        plan: "drei_monate",
        status: "aktiv",
        ls_order_id: orderId,
        ls_customer_id: a.customer_id != null ? String(a.customer_id) : null,
        zugang_bis: dreiMonateZugangBis(new Date(), laufend?.zugang_bis),
        verlaengert_am: null,
        rechnungs_url: a.urls?.receipt ?? null,
      });
      return "drei_monate";
    }
    if (art === "fotoset") {
      const { data: g } = await sb.from("foto_guthaben").select("zusatz_sets").eq("nutzer_id", nutzerId).maybeSingle();
      await sb.from("foto_guthaben").upsert({ nutzer_id: nutzerId, zusatz_sets: (g?.zusatz_sets ?? 0) + 1 });
      return "fotoset";
    }
    return "rechnung";
  }
  return "ignoriert";
}
