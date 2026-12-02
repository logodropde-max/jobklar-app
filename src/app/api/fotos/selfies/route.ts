import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { GRENZEN } from "@/config/produkt";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { besitzerHolen, istEigentuemer } from "@/lib/fotos/besitzer";
import { einwilligungErteilt } from "@/lib/fotos/kontingent";
import { selfieNormalisieren } from "@/lib/fotos/bild";
import { selfiePruefen } from "@/lib/fotos/selfie-pruefung";
import { fotoAnbieter } from "@/lib/fotos";
import { istTestmodus } from "@/lib/testmodus";

export const runtime = "nodejs";
export const maxDuration = 60;

const ERLAUBT = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_PRUEFUNGEN_PRO_TAG = 40;

/** Nimmt 5 bis 10 Selfies an, prüft jedes und speichert die brauchbaren privat. Einwilligung ist Pflicht. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ fehler: "Keine Fotos erhalten.", code: "ungueltig" }, { status: 400 });
  if (!einwilligungErteilt(form.get("einwilligung"))) {
    return NextResponse.json({ fehler: "Bitte bestätige zuerst die Einwilligung.", code: "ungueltig" }, { status: 400 });
  }
  const dateien = form.getAll("selfies").filter((f): f is File => f instanceof File && f.size > 0);
  const auftragIdAlt = typeof form.get("auftragId") === "string" ? String(form.get("auftragId")) : null;
  if (!dateien.length) return NextResponse.json({ fehler: "Keine Fotos erhalten.", code: "ungueltig" }, { status: 400 });

  const besitzer = await besitzerHolen(true);
  if (!besitzer) return NextResponse.json({ fehler: "Sitzung fehlt. Lade die Seite bitte neu.", code: "intern" }, { status: 400 });
  if (istTestmodus()) {
    // Testmodus: nichts wird gespeichert, KI-Prüfung und Gesichtsvergleich entfallen.
    const { testFotos } = await import("@/lib/testmodus/server");
    const { testWarten } = await import("@/lib/testmodus");
    await testWarten();
    const r = testFotos.selfies(besitzer.nutzerId ?? besitzer.anonSchluessel ?? "", auftragIdAlt, dateien);
    return "fehler" in r ? NextResponse.json({ fehler: r.fehler, code: "ungueltig" }, { status: 400 }) : NextResponse.json(r);
  }
  const sb = supabaseAdmin();

  // Bestehenden Auftrag ergänzen oder neuen anlegen
  let auftragId = auftragIdAlt;
  if (auftragId) {
    const { data: a } = await sb.from("foto_auftraege").select("id, nutzer_id, anon_schluessel, status").eq("id", auftragId).maybeSingle();
    if (!a || !istEigentuemer(besitzer, a) || a.status !== "wartet") auftragId = null;
  }
  const { count: vorhanden } = auftragId
    ? await sb.from("foto_selfies").select("id", { count: "exact", head: true }).eq("auftrag_id", auftragId).eq("ok", true)
    : { count: 0 };
  if ((vorhanden ?? 0) + dateien.length > GRENZEN.selfiesMax) {
    return NextResponse.json({ fehler: `Bitte höchstens ${GRENZEN.selfiesMax} Selfies hochladen.`, code: "ungueltig" }, { status: 400 });
  }

  // Kostenschutz: Prüfungen pro Tag und Person begrenzen
  const heute = new Date();
  heute.setUTCHours(0, 0, 0, 0);
  const besitzerFilter = besitzer.nutzerId ? `nutzer_id.eq.${besitzer.nutzerId}` : `anon_schluessel.eq.${besitzer.anonSchluessel}`;
  const { data: heutigeAuftraege } = await sb.from("foto_auftraege").select("id").or(besitzerFilter).gte("erstellt", heute.toISOString());
  const ids = (heutigeAuftraege ?? []).map((a) => a.id);
  const { count: geprueft } = ids.length
    ? await sb.from("foto_selfies").select("id", { count: "exact", head: true }).in("auftrag_id", ids)
    : { count: 0 };
  if ((geprueft ?? 0) + dateien.length > MAX_PRUEFUNGEN_PRO_TAG) {
    return NextResponse.json({ fehler: "Für heute hast du genug Fotos hochgeladen. Versuch es morgen wieder.", code: "limit" }, { status: 429 });
  }

  if (!auftragId) {
    const { data: neu, error } = await sb
      .from("foto_auftraege")
      .insert({
        nutzer_id: besitzer.nutzerId,
        anon_schluessel: besitzer.anonSchluessel,
        art: "probe",
        stil: "offen",
        kleidung: "offen",
        hintergrund: "offen",
        status: "wartet",
        anbieter: fotoAnbieter().name,
        einwilligung_zeit: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error || !neu) return NextResponse.json({ fehler: "Speichern hat nicht geklappt. Versuch es bitte noch einmal.", code: "intern" }, { status: 500 });
    auftragId = neu.id;
  }

  const kostenSchluessel = besitzer.nutzerId ? `nutzer:${besitzer.nutzerId}` : `foto:${besitzer.anonSchluessel}`;
  const ergebnisse = await Promise.all(
    dateien.map(async (datei) => {
      if (!ERLAUBT.includes(datei.type)) return { name: datei.name, ok: false, grund: "Dieses Format geht leider nicht. Nimm bitte JPG, PNG oder WebP." };
      if (datei.size > GRENZEN.maxUploadMb * 1024 * 1024) return { name: datei.name, ok: false, grund: `Das Foto ist größer als ${GRENZEN.maxUploadMb} MB.` };
      let jpeg: Buffer;
      try {
        jpeg = await selfieNormalisieren(Buffer.from(await datei.arrayBuffer()));
      } catch {
        return { name: datei.name, ok: false, grund: "Das Foto lässt sich nicht öffnen. Nimm bitte ein anderes." };
      }
      const pruefung = await selfiePruefen(jpeg, kostenSchluessel);
      const pfad = `${besitzer.ordner}/${auftragId}/${randomUUID()}.jpg`;
      if (pruefung.ok) {
        const { error } = await sb.storage.from("selfies").upload(pfad, jpeg, { contentType: "image/jpeg" });
        if (error) return { name: datei.name, ok: false, grund: "Hochladen hat nicht geklappt. Versuch es bitte noch einmal." };
      }
      // Abgelehnte Fotos werden nicht gespeichert, nur der Grund
      await sb.from("foto_selfies").insert({ auftrag_id: auftragId, pfad: pruefung.ok ? pfad : "", ok: pruefung.ok, grund: pruefung.grund ?? null });
      return { name: datei.name, ok: pruefung.ok, grund: pruefung.grund };
    }),
  );

  const { count: gueltig } = await sb.from("foto_selfies").select("id", { count: "exact", head: true }).eq("auftrag_id", auftragId).eq("ok", true);
  return NextResponse.json({
    auftragId,
    selfies: ergebnisse,
    gueltig: gueltig ?? 0,
    genug: (gueltig ?? 0) >= GRENZEN.selfiesMin,
  });
}
