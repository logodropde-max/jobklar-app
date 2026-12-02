import { NextResponse } from "next/server";
import { z } from "zod";
import { GRENZEN } from "@/config/produkt";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { aboInfo, hatZugang } from "@/lib/abo";
import { besitzerHolen, istEigentuemer } from "@/lib/fotos/besitzer";
import { abrechnungBestimmen, monatsbeginn } from "@/lib/fotos/kontingent";
import { HINTERGRUENDE, KLEIDUNG, STILE } from "@/lib/fotos/prompts";
import { jobsStarten, type AuftragZeile } from "@/lib/fotos/verarbeitung";
import { texte } from "@/i18n";
import { istTestmodus } from "@/lib/testmodus";

export const runtime = "nodejs";
export const maxDuration = 60;

const Anfrage = z.object({
  auftragId: z.string().uuid(),
  stil: z.enum(STILE as [string, ...string[]]),
  kleidung: z.enum(KLEIDUNG as [string, ...string[]]),
  hintergrund: z.enum(HINTERGRUENDE as [string, ...string[]]),
});

/** Startet die Erzeugung: Probebild ohne Abo, Set mit Abo oder Zusatzkauf. */
export async function POST(req: Request) {
  const tx = texte().fotos;
  const parsed = Anfrage.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ fehler: tx.fehlerAuswahl, code: "ungueltig" }, { status: 400 });
  const besitzer = await besitzerHolen(false);
  if (!besitzer) return NextResponse.json({ fehler: tx.fehlerSitzung, code: "nicht_angemeldet" }, { status: 401 });

  if (istTestmodus()) {
    // Testmodus: Beispielbilder statt GPU-Dienst. Mit Test-Abo ein ganzes Set, sonst ein Probebild.
    const { testFotos } = await import("@/lib/testmodus/server");
    const abo = besitzer.nutzerId ? hatZugang(await aboInfo(besitzer.nutzerId)) : false;
    const r = testFotos.erzeugen(besitzer.nutzerId ?? besitzer.anonSchluessel ?? "", parsed.data.auftragId, parsed.data.stil, abo);
    if ("fehler" in r) {
      if (r.fehler === "laeuft") return NextResponse.json({ fehler: tx.fehlerLaeuftSchon, code: "ungueltig" }, { status: 409 });
      if (r.fehler === "zuwenig") return NextResponse.json({ fehler: tx.fehlerZuWenig, code: "ungueltig" }, { status: 400 });
      return NextResponse.json({ fehler: tx.fehlerSitzung, code: "ungueltig" }, { status: 404 });
    }
    return NextResponse.json(r);
  }

  const sb = supabaseAdmin();
  const { data: auftrag } = await sb.from("foto_auftraege").select("*").eq("id", parsed.data.auftragId).maybeSingle();
  if (!auftrag || !istEigentuemer(besitzer, auftrag)) return NextResponse.json({ fehler: tx.fehlerSitzung, code: "ungueltig" }, { status: 404 });
  if (auftrag.status !== "wartet") return NextResponse.json({ fehler: tx.fehlerLaeuftSchon, code: "ungueltig" }, { status: 409 });

  const { count: gueltig } = await sb.from("foto_selfies").select("id", { count: "exact", head: true }).eq("auftrag_id", auftrag.id).eq("ok", true);
  if ((gueltig ?? 0) < GRENZEN.selfiesMin) return NextResponse.json({ fehler: tx.fehlerZuWenig, code: "ungueltig" }, { status: 400 });

  // Kontingent bestimmen
  const hatAbo = besitzer.nutzerId ? hatZugang(await aboInfo(besitzer.nutzerId)) : false;
  const besitzerFilter = besitzer.nutzerId ? `nutzer_id.eq.${besitzer.nutzerId}` : `anon_schluessel.eq.${besitzer.anonSchluessel}`;
  const [{ count: aboSets }, { count: proben }, { data: guthaben }] = await Promise.all([
    besitzer.nutzerId
      ? sb.from("foto_auftraege").select("id", { count: "exact", head: true }).eq("nutzer_id", besitzer.nutzerId).eq("bezahlt_mit", "abo").neq("status", "fehler").gte("erstellt", monatsbeginn())
      : Promise.resolve({ count: 0 }),
    sb.from("foto_auftraege").select("id", { count: "exact", head: true }).or(besitzerFilter).eq("bezahlt_mit", "probe").neq("status", "fehler"),
    besitzer.nutzerId
      ? sb.from("foto_guthaben").select("zusatz_sets").eq("nutzer_id", besitzer.nutzerId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const abrechnung = abrechnungBestimmen({
    hatAbo,
    aboSetsDiesenMonat: aboSets ?? 0,
    zusatzSets: guthaben?.zusatz_sets ?? 0,
    probeSchonGenutzt: (proben ?? 0) > 0,
  });
  if ("fehler" in abrechnung) {
    const text = abrechnung.fehler === "probe_genutzt" ? tx.fehlerProbeGenutzt : tx.fehlerKeinKontingent;
    return NextResponse.json({ fehler: text, code: "kein_abo" }, { status: 402 });
  }
  if (abrechnung.bezahltMit === "guthaben" && besitzer.nutzerId) {
    await sb.from("foto_guthaben").update({ zusatz_sets: (guthaben?.zusatz_sets ?? 1) - 1 }).eq("nutzer_id", besitzer.nutzerId);
  }

  const zeile = {
    ...auftrag,
    art: abrechnung.art,
    stil: parsed.data.stil,
    kleidung: parsed.data.kleidung,
    hintergrund: parsed.data.hintergrund,
    bezahlt_mit: abrechnung.bezahltMit,
    ziel_anzahl: abrechnung.anzahl,
    anbieter_job_ids: [],
    versuche: 0,
    erstellt: new Date().toISOString(),
  };
  await sb
    .from("foto_auftraege")
    .update({
      art: zeile.art,
      stil: zeile.stil,
      kleidung: zeile.kleidung,
      hintergrund: zeile.hintergrund,
      bezahlt_mit: zeile.bezahlt_mit,
      ziel_anzahl: zeile.ziel_anzahl,
      erstellt: zeile.erstellt,
    })
    .eq("id", auftrag.id);

  try {
    await jobsStarten(zeile as AuftragZeile, abrechnung.anzahl);
  } catch (e) {
    console.error("fotos erzeugen", e);
    await sb.from("foto_auftraege").update({ status: "fehler", fehler: String(e) }).eq("id", auftrag.id);
    if (abrechnung.bezahltMit === "guthaben" && besitzer.nutzerId) {
      await sb.from("foto_guthaben").update({ zusatz_sets: guthaben?.zusatz_sets ?? 1 }).eq("nutzer_id", besitzer.nutzerId);
    }
    return NextResponse.json({ fehler: tx.fehlerDienst, code: "intern" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, art: abrechnung.art, ziel: abrechnung.anzahl });
}
