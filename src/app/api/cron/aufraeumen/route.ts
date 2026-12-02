import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { GRENZEN } from "@/config/produkt";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailSenden, erinnerungVerlaengerung } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;

const TAG = 24 * 60 * 60 * 1000;

function berechtigt(req: Request) {
  const geheim = process.env.CRON_SECRET ?? "";
  const kopf = req.headers.get("authorization") ?? "";
  const a = Buffer.from(`Bearer ${geheim}`);
  const b = Buffer.from(kopf);
  return geheim.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Täglicher Lauf (vercel.json):
 * 1. Uploads ohne Login nach 30 Tagen löschen
 * 2. Selfies und Zwischendaten nach 7 Tagen löschen (auch Probebilder ohne Konto)
 * 3. Erinnerung 3 Tage vor jeder Verlängerung, genau einmal je Periode
 * 4. Abgelaufene Zugänge markieren
 */
export async function GET(req: Request) {
  if (!berechtigt(req)) return NextResponse.json({ fehler: "nicht erlaubt" }, { status: 401 });
  const sb = supabaseAdmin();
  const jetzt = Date.now();
  const bericht: Record<string, number> = {};
  const loesche = async (bucket: string, pfade: string[]) => {
    const gefiltert = pfade.filter(Boolean);
    for (let i = 0; i < gefiltert.length; i += 100) await sb.storage.from(bucket).remove(gefiltert.slice(i, i + 100));
    return gefiltert.length;
  };

  // 1. Uploads ohne Login
  const grenzeUploads = new Date(jetzt - GRENZEN.uploadLoeschenNachTagenOhneLogin * TAG).toISOString();
  const { data: uploads } = await sb.from("uploads").select("id, pfad").is("nutzer_id", null).lt("erstellt", grenzeUploads).limit(1000);
  bericht.uploads = await loesche("uploads", (uploads ?? []).map((u) => u.pfad));
  if (uploads?.length) await sb.from("uploads").delete().in("id", uploads.map((u) => u.id));

  // 2. Selfies und Zwischendaten
  const grenzeSelfies = new Date(jetzt - GRENZEN.selfiesLoeschenNachTagen * TAG).toISOString();
  const { data: selfies } = await sb.from("foto_selfies").select("id, pfad").lt("erstellt", grenzeSelfies).limit(2000);
  bericht.selfies = await loesche("selfies", (selfies ?? []).map((s) => s.pfad));
  if (selfies?.length) await sb.from("foto_selfies").delete().in("id", selfies.map((s) => s.id));
  // Auftrags-Zwischendaten (Job-IDs beim GPU-Dienst) leeren
  await sb.from("foto_auftraege").update({ anbieter_job_ids: [] }).lt("erstellt", grenzeSelfies).neq("anbieter_job_ids", "[]");
  // Probebilder und Aufträge ohne Konto komplett löschen
  const { data: anon } = await sb.from("foto_auftraege").select("id").is("nutzer_id", null).lt("erstellt", grenzeSelfies).limit(1000);
  if (anon?.length) {
    const ids = anon.map((a) => a.id);
    const { data: probe } = await sb.from("foto_ergebnisse").select("pfad_hoch, pfad_quadrat").in("auftrag_id", ids);
    bericht.probebilder = await loesche("fotos", (probe ?? []).flatMap((p) => [p.pfad_hoch, p.pfad_quadrat]));
    await sb.from("foto_auftraege").delete().in("id", ids);
  }

  // 3. Erinnerungen vor Verlängerung
  const bis = new Date(jetzt + GRENZEN.erinnerungTageVorVerlaengerung * TAG).toISOString();
  const { data: faellig } = await sb
    .from("abos")
    .select("id, nutzer_id, verlaengert_am, erinnerung_gesendet_fuer")
    .eq("plan", "monatlich")
    .eq("status", "aktiv")
    .gt("verlaengert_am", new Date(jetzt).toISOString())
    .lte("verlaengert_am", bis);
  bericht.erinnerungen = 0;
  for (const abo of faellig ?? []) {
    if (abo.erinnerung_gesendet_fuer && new Date(abo.erinnerung_gesendet_fuer).getTime() === new Date(abo.verlaengert_am).getTime()) continue;
    const { data: u } = await sb.auth.admin.getUserById(abo.nutzer_id);
    if (!u.user?.email) continue;
    const m = erinnerungVerlaengerung({ verlaengertAm: abo.verlaengert_am });
    if (await emailSenden(u.user.email, m.betreff, m.html)) {
      await sb.from("abos").update({ erinnerung_gesendet_fuer: abo.verlaengert_am }).eq("id", abo.id);
      bericht.erinnerungen++;
    }
  }

  // 4. Abgelaufene Zugänge (Monatsabo erst nach 3 Tagen Kulanz, falls ein Webhook fehlt)
  const { data: dreiMonate } = await sb
    .from("abos")
    .update({ status: "abgelaufen" })
    .in("status", ["aktiv", "gekuendigt"])
    .eq("plan", "drei_monate")
    .lt("zugang_bis", new Date(jetzt).toISOString())
    .select("id");
  const { data: monat } = await sb
    .from("abos")
    .update({ status: "abgelaufen" })
    .in("status", ["aktiv", "gekuendigt", "zahlung_offen"])
    .eq("plan", "monatlich")
    .lt("zugang_bis", new Date(jetzt - 3 * TAG).toISOString())
    .select("id");
  bericht.abgelaufen = (dreiMonate?.length ?? 0) + (monat?.length ?? 0);

  // Alte Webhook-Kennungen aufräumen (90 Tage)
  await sb.from("webhook_ereignisse").delete().lt("erhalten", new Date(jetzt - 90 * TAG).toISOString());

  return NextResponse.json({ ok: true, bericht });
}
