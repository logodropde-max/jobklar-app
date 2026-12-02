import { NextResponse } from "next/server";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { aboKuendigen } from "@/lib/zahlung/lemonsqueezy";
import { istTestmodus } from "@/lib/testmodus";

/** Kündigt das laufende Monatsabo. Zugang bleibt bis Periodenende. */
export async function POST() {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich kurz an.", code: "nicht_angemeldet" }, { status: 401 });
  if (istTestmodus()) {
    // Testmodus: Kündigen setzt das Test-Abo zurück.
    const test = await import("@/lib/testmodus/server");
    if (await test.testAbo()) {
      await test.testAboZuruecksetzen();
      return NextResponse.json({ ok: true, zugangBis: null });
    }
  }
  const sb = supabaseAdmin();
  const { data: abo } = await sb
    .from("abos")
    .select("id, ls_subscription_id, zugang_bis")
    .eq("nutzer_id", nutzer.id)
    .eq("plan", "monatlich")
    .in("status", ["aktiv", "zahlung_offen"])
    .not("ls_subscription_id", "is", null)
    .maybeSingle();
  if (!abo) return NextResponse.json({ fehler: "Wir haben kein laufendes Monatsabo gefunden.", code: "kein_abo" }, { status: 404 });

  try {
    const { endetAm } = await aboKuendigen(abo.ls_subscription_id!);
    const zugangBis = endetAm ?? abo.zugang_bis;
    await sb
      .from("abos")
      .update({ status: "gekuendigt", zugang_bis: zugangBis, verlaengert_am: null, aktualisiert: new Date().toISOString() })
      .eq("id", abo.id);
    return NextResponse.json({ ok: true, zugangBis });
  } catch (e) {
    console.error("kuendigen", e);
    return NextResponse.json(
      { fehler: "Die Kündigung hat gerade nicht geklappt. Versuch es bitte gleich noch einmal oder schreib uns.", code: "intern" },
      { status: 502 },
    );
  }
}
