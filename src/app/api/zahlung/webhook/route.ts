import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { signaturGueltig } from "@/lib/zahlung/lemonsqueezy";
import { ereignisVerarbeiten, type LsEreignis } from "@/lib/zahlung/webhook";

export const runtime = "nodejs";

/** Empfängt Lemon-Squeezy-Webhooks und speichert den Abo-Status in Supabase. */
export async function POST(req: Request) {
  const roh = await req.text();
  if (!signaturGueltig(roh, req.headers.get("x-signature"), process.env.LEMONSQUEEZY_WEBHOOK_SECRET)) {
    return NextResponse.json({ fehler: "Signatur ungültig" }, { status: 401 });
  }
  let ereignis: LsEreignis;
  try {
    ereignis = JSON.parse(roh);
  } catch {
    return NextResponse.json({ fehler: "Kein JSON" }, { status: 400 });
  }

  const sb = supabaseAdmin();
  // Doppelte Zustellung abfangen: gleicher Inhalt = gleiches Ereignis
  const id = `ls-${createHash("sha256").update(roh).digest("hex")}`;
  const { data: schon } = await sb.from("webhook_ereignisse").select("id").eq("id", id).maybeSingle();
  if (schon) return NextResponse.json({ ok: true, doppelt: true });

  try {
    const ergebnis = await ereignisVerarbeiten(sb, ereignis);
    await sb.from("webhook_ereignisse").insert({ id, quelle: "lemonsqueezy" });
    return NextResponse.json({ ok: true, ergebnis });
  } catch (e) {
    console.error("webhook", e);
    // 500 → Lemon Squeezy stellt erneut zu
    return NextResponse.json({ fehler: "Verarbeitung fehlgeschlagen" }, { status: 500 });
  }
}
