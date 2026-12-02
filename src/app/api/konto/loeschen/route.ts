import { NextResponse } from "next/server";
import { aktuellerNutzer, supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { aboKuendigen } from "@/lib/zahlung/lemonsqueezy";
import { istTestKonto } from "@/lib/testmodus";

/** „Alle meine Daten löschen“: Abo kündigen, Dateien löschen, Konto löschen (Tabellen folgen per Cascade). */
export async function POST() {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich kurz an.", code: "nicht_angemeldet" }, { status: 401 });
  if (istTestKonto()) {
    // Testmodus ohne Supabase: Test-Abo, Test-Fotos und Test-Anmeldung entfernen. Der Browser leert seinen Speicher selbst.
    const test = await import("@/lib/testmodus/server");
    test.testFotos.allesVon(nutzer.id);
    await test.testAllesLoeschen();
    return NextResponse.json({ ok: true });
  }
  const sb = supabaseAdmin();
  const id = nutzer.id;

  // 1. Laufendes Monatsabo bei Lemon Squeezy kündigen
  const { data: abos } = await sb
    .from("abos")
    .select("ls_subscription_id")
    .eq("nutzer_id", id)
    .in("status", ["aktiv", "zahlung_offen"])
    .not("ls_subscription_id", "is", null);
  for (const a of abos ?? []) {
    try {
      await aboKuendigen(a.ls_subscription_id!);
    } catch (e) {
      console.error("loeschen: kuendigen", e);
      return NextResponse.json({ fehler: "Abo konnte nicht gekündigt werden.", code: "intern" }, { status: 502 });
    }
  }

  // 2. Dateien aus dem Speicher löschen
  const { data: auftraege } = await sb.from("foto_auftraege").select("id").eq("nutzer_id", id);
  const auftragIds = (auftraege ?? []).map((a) => a.id);
  const [uploads, selfies, fotos] = await Promise.all([
    sb.from("uploads").select("pfad").eq("nutzer_id", id),
    auftragIds.length ? sb.from("foto_selfies").select("pfad").in("auftrag_id", auftragIds) : Promise.resolve({ data: [] as { pfad: string }[] }),
    sb.from("foto_ergebnisse").select("pfad_hoch, pfad_quadrat").eq("nutzer_id", id),
  ]);
  const loesche = async (bucket: string, pfade: string[]) => {
    for (let i = 0; i < pfade.length; i += 100) await sb.storage.from(bucket).remove(pfade.slice(i, i + 100));
  };
  await loesche("uploads", (uploads.data ?? []).map((u) => u.pfad));
  await loesche("selfies", (selfies.data ?? []).map((s) => s.pfad));
  await loesche("fotos", (fotos.data ?? []).flatMap((f) => [f.pfad_hoch, f.pfad_quadrat]));

  // 3. Konto löschen (alle Tabellen hängen per on delete cascade daran)
  const { error } = await sb.auth.admin.deleteUser(id);
  if (error) {
    console.error("loeschen: nutzer", error);
    return NextResponse.json({ fehler: "Konto konnte nicht gelöscht werden.", code: "intern" }, { status: 500 });
  }
  await (await supabaseServer()).auth.signOut().catch(() => {});
  return NextResponse.json({ ok: true });
}
