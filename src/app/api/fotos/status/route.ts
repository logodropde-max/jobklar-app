import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { besitzerHolen, istEigentuemer } from "@/lib/fotos/besitzer";
import { auftragFortsetzen } from "@/lib/fotos/verarbeitung";
import { istTestmodus } from "@/lib/testmodus";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Fortschritt eines Fotoauftrags. Verarbeitet dabei fertige Jobs. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("auftrag");
  const besitzer = await besitzerHolen(false);
  if (!id || !besitzer) return NextResponse.json({ fehler: "Auftrag nicht gefunden.", code: "ungueltig" }, { status: 404 });
  if (istTestmodus()) {
    const r = (await import("@/lib/testmodus/server")).testFotos.status(besitzer.nutzerId ?? besitzer.anonSchluessel ?? "", id);
    return r ? NextResponse.json(r) : NextResponse.json({ fehler: "Auftrag nicht gefunden.", code: "ungueltig" }, { status: 404 });
  }
  const sb = supabaseAdmin();
  const { data: a } = await sb.from("foto_auftraege").select("id, nutzer_id, anon_schluessel").eq("id", id).maybeSingle();
  if (!a || !istEigentuemer(besitzer, a)) return NextResponse.json({ fehler: "Auftrag nicht gefunden.", code: "ungueltig" }, { status: 404 });

  const fortschritt = await auftragFortsetzen(id);
  const { data: bilder } = await sb.from("foto_ergebnisse").select("id, pfad_hoch, pfad_quadrat, wasserzeichen").eq("auftrag_id", id).order("erstellt");
  const fotos = await Promise.all(
    (bilder ?? []).map(async (b) => {
      const { data } = await sb.storage.from("fotos").createSignedUrls([b.pfad_hoch, b.pfad_quadrat], 60 * 60);
      return { id: b.id, hochUrl: data?.[0]?.signedUrl ?? "", quadratUrl: data?.[1]?.signedUrl ?? "", wasserzeichen: b.wasserzeichen };
    }),
  );
  return NextResponse.json({ ...fortschritt, fotos });
}
