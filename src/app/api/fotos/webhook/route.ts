import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { auftragFortsetzen } from "@/lib/fotos/verarbeitung";

export const runtime = "nodejs";
export const maxDuration = 60;

function tokenOk(req: Request) {
  const erwartet = process.env.FOTO_ENDPUNKT_TOKEN ?? "";
  const kopf = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(erwartet);
  const b = Buffer.from(kopf);
  return erwartet.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Optionale Rückmeldung des GPU-Dienstes, wenn ein Job fertig ist.
 * Eigener Endpunkt: Bearer FOTO_ENDPUNKT_TOKEN. Replicate: Auftrags-ID in der URL, wird gegen die Datenbank geprüft.
 * Die eigentliche Verarbeitung ist dieselbe wie bei der Status-Abfrage.
 */
export async function POST(req: Request) {
  const auftragId = new URL(req.url).searchParams.get("auftrag");
  if (!auftragId || !/^[0-9a-f-]{36}$/.test(auftragId)) return NextResponse.json({ ok: false }, { status: 400 });
  const { data: a } = await supabaseAdmin().from("foto_auftraege").select("id, anbieter, status").eq("id", auftragId).maybeSingle();
  if (!a) return NextResponse.json({ ok: false }, { status: 404 });
  if (a.anbieter === "eigener_endpunkt" && !tokenOk(req)) return NextResponse.json({ ok: false }, { status: 401 });
  if (a.status !== "laeuft") return NextResponse.json({ ok: true });
  const f = await auftragFortsetzen(auftragId);
  return NextResponse.json({ ok: true, status: f.status });
}
