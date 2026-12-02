import { NextResponse } from "next/server";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PRODUKT } from "@/config/produkt";
import { istTestKonto } from "@/lib/testmodus";
import { aboInfo } from "@/lib/abo";

/** Alle Daten des Nutzers als JSON-Datei (Art. 15 und 20 DSGVO). */
export async function GET() {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich kurz an.", code: "nicht_angemeldet" }, { status: 401 });
  if (istTestKonto()) {
    // Testmodus ohne Supabase: Bewerbungen liegen nur im Browser (die Kontoseite legt sie dem Export bei).
    const test = {
      exportiert: new Date().toISOString(),
      dienst: PRODUKT.name,
      hinweis: "Testmodus: keine echten Daten. Bewerbungen liegen nur in diesem Browser.",
      konto: { id: nutzer.id, email: nutzer.email, erstellt: nutzer.created_at },
      bewerbungen: [],
      abos: [await aboInfo(nutzer.id)],
      rechnungen: [],
    };
    return new NextResponse(JSON.stringify(test, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="meine-daten-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }
  const sb = supabaseAdmin();
  const id = nutzer.id;

  const [profil, dokumente, abos, rechnungen, auftraege, fotos, guthaben] = await Promise.all([
    sb.from("profile").select("*").eq("id", id).maybeSingle(),
    sb.from("dokumente").select("*").eq("nutzer_id", id),
    sb.from("abos").select("plan, status, zugang_bis, verlaengert_am, erstellt").eq("nutzer_id", id),
    sb.from("rechnungen").select("beschreibung, betrag_cent, waehrung, url, datum").eq("nutzer_id", id),
    sb.from("foto_auftraege").select("id, art, stil, kleidung, hintergrund, status, einwilligung_zeit, erstellt").eq("nutzer_id", id),
    sb.from("foto_ergebnisse").select("id, pfad_hoch, pfad_quadrat, erstellt").eq("nutzer_id", id),
    sb.from("foto_guthaben").select("zusatz_sets").eq("nutzer_id", id).maybeSingle(),
  ]);

  // Fotos als Links, die 7 Tage gültig sind
  const fotoLinks = await Promise.all(
    (fotos.data ?? []).map(async (f) => {
      const { data } = await sb.storage.from("fotos").createSignedUrls([f.pfad_hoch, f.pfad_quadrat], 60 * 60 * 24 * 7);
      return { id: f.id, erstellt: f.erstellt, hochformat: data?.[0]?.signedUrl ?? null, quadratisch: data?.[1]?.signedUrl ?? null };
    }),
  );

  const inhalt = {
    exportiert: new Date().toISOString(),
    dienst: PRODUKT.name,
    konto: { id, email: nutzer.email, erstellt: profil.data?.erstellt ?? nutzer.created_at },
    bewerbungen: dokumente.data ?? [],
    abos: abos.data ?? [],
    rechnungen: rechnungen.data ?? [],
    fotoauftraege: auftraege.data ?? [],
    fotos: fotoLinks,
    zusaetzlicheFotosets: guthaben.data?.zusatz_sets ?? 0,
  };

  return new NextResponse(JSON.stringify(inhalt, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="meine-daten-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
