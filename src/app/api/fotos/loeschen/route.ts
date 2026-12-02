import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { besitzerHolen } from "@/lib/fotos/besitzer";
import { istTestmodus } from "@/lib/testmodus";

const Anfrage = z.union([
  z.object({ fotoId: z.string().uuid() }),
  z.object({ alleSelfies: z.literal(true) }),
  z.object({ alleFotos: z.literal(true) }),
]);

/** Löscht ein Foto, alle Selfies oder alle Fotos sofort. */
export async function POST(req: Request) {
  const parsed = Anfrage.safeParse(await req.json().catch(() => null));
  const besitzer = await besitzerHolen(false);
  if (!parsed.success || !besitzer) return NextResponse.json({ fehler: "Nichts zum Löschen gefunden.", code: "ungueltig" }, { status: 400 });
  if (istTestmodus()) {
    const n = (await import("@/lib/testmodus/server")).testFotos.loeschen(besitzer.nutzerId ?? besitzer.anonSchluessel ?? "", parsed.data);
    return NextResponse.json({ ok: true, geloescht: n });
  }
  const sb = supabaseAdmin();
  const filter = besitzer.nutzerId ? `nutzer_id.eq.${besitzer.nutzerId}` : `anon_schluessel.eq.${besitzer.anonSchluessel}`;
  const { data: auftraege } = await sb.from("foto_auftraege").select("id").or(filter);
  const ids = (auftraege ?? []).map((a) => a.id);
  if (!ids.length) return NextResponse.json({ ok: true, geloescht: 0 });
  const d = parsed.data;

  if ("alleSelfies" in d) {
    const { data: s } = await sb.from("foto_selfies").select("id, pfad").in("auftrag_id", ids);
    const pfade = (s ?? []).map((x) => x.pfad).filter(Boolean);
    if (pfade.length) await sb.storage.from("selfies").remove(pfade);
    await sb.from("foto_selfies").delete().in("auftrag_id", ids);
    return NextResponse.json({ ok: true, geloescht: pfade.length });
  }

  let q = sb.from("foto_ergebnisse").select("id, pfad_hoch, pfad_quadrat").in("auftrag_id", ids);
  if ("fotoId" in d) q = q.eq("id", d.fotoId);
  const { data: fotos } = await q;
  const liste = fotos ?? [];
  if (liste.length) {
    await sb.storage.from("fotos").remove(liste.flatMap((f) => [f.pfad_hoch, f.pfad_quadrat]));
    await sb.from("foto_ergebnisse").delete().in("id", liste.map((f) => f.id));
  }
  return NextResponse.json({ ok: true, geloescht: liste.length });
}
