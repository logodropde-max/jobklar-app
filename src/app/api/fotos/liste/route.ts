import { NextResponse } from "next/server";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { istTestmodus } from "@/lib/testmodus";

/** Fertige Bewerbungsfotos des Nutzers (für die Fotoauswahl im Editor). */
export async function GET() {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich kurz an.", code: "nicht_angemeldet" }, { status: 401 });
  if (istTestmodus()) return NextResponse.json({ fotos: (await import("@/lib/testmodus/server")).testFotos.liste(nutzer.id) });
  const sb = supabaseAdmin();
  const { data } = await sb
    .from("foto_ergebnisse")
    .select("id, pfad_hoch, pfad_quadrat, wasserzeichen, erstellt")
    .eq("nutzer_id", nutzer.id)
    .order("erstellt", { ascending: false })
    .limit(100);
  const fotos = await Promise.all(
    (data ?? []).map(async (f) => {
      const { data: s } = await sb.storage.from("fotos").createSignedUrls([f.pfad_hoch, f.pfad_quadrat], 60 * 60);
      return { id: f.id, hochUrl: s?.[0]?.signedUrl ?? "", quadratUrl: s?.[1]?.signedUrl ?? "", wasserzeichen: f.wasserzeichen };
    }),
  );
  return NextResponse.json({ fotos });
}
