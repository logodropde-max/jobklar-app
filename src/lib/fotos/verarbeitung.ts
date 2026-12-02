import "server-only";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PRODUKT } from "@/config/produkt";
import type { FotoHintergrund, FotoKleidung, FotoStil } from "@/lib/types";
import { fotoAnbieter, kostenCentProBild, mindestAehnlichkeit, MAX_VERSUCHE } from "./index";
import { bewerbungsformate } from "./bild";
import { emailSenden, fotosFertig } from "@/lib/email";

type Job = { id: string; verarbeitet: boolean };

export interface AuftragZeile {
  id: string;
  nutzer_id: string | null;
  anon_schluessel: string | null;
  art: "probe" | "set";
  stil: FotoStil;
  kleidung: FotoKleidung;
  hintergrund: FotoHintergrund;
  status: "wartet" | "laeuft" | "fertig" | "fehler";
  anbieter: string;
  anbieter_job_ids: Job[];
  versuche: number;
  kosten_cent: number;
  ziel_anzahl: number;
  erstellt: string;
}

const ZEITLIMIT_MIN = 45;

export function ordnerFuer(a: { nutzer_id: string | null; anon_schluessel: string | null }) {
  return a.nutzer_id ?? `anon/${a.anon_schluessel}`;
}

async function selfieUrls(auftragId: string): Promise<string[]> {
  const sb = supabaseAdmin();
  const { data } = await sb.from("foto_selfies").select("pfad").eq("auftrag_id", auftragId).eq("ok", true).order("erstellt");
  const pfade = (data ?? []).map((s) => s.pfad);
  if (!pfade.length) return [];
  const { data: signiert } = await sb.storage.from("selfies").createSignedUrls(pfade, 60 * 60);
  return (signiert ?? []).map((s) => s.signedUrl).filter(Boolean) as string[];
}

function rueckmeldungUrl(auftragId: string) {
  const basis = process.env.NEXT_PUBLIC_APP_URL;
  return basis?.startsWith("https://") ? `${basis}/api/fotos/webhook?auftrag=${auftragId}` : undefined;
}

/** Startet (weitere) Erzeugungs-Jobs beim GPU-Dienst. */
export async function jobsStarten(a: AuftragZeile, anzahl: number) {
  const urls = await selfieUrls(a.id);
  if (!urls.length) throw new Error("Keine gültigen Selfies mehr vorhanden");
  const anbieter = fotoAnbieter(a.anbieter);
  const { jobIds } = await anbieter.erzeugen({
    selfieUrls: urls,
    stil: a.stil,
    kleidung: a.kleidung,
    hintergrund: a.hintergrund,
    anzahl,
    seed: Math.floor(Math.random() * 2 ** 31),
    rueckmeldungUrl: rueckmeldungUrl(a.id),
  });
  const jobs: Job[] = [...a.anbieter_job_ids, ...jobIds.map((id) => ({ id, verarbeitet: false }))];
  await supabaseAdmin()
    .from("foto_auftraege")
    .update({ status: "laeuft", anbieter_job_ids: jobs, versuche: a.versuche + 1 })
    .eq("id", a.id);
  return jobs;
}

/** Bei Fehlschlag: gekauftes Zusatzset zurückgeben (Abo- und Probe-Kontingent zählen Fehlschläge ohnehin nicht). */
async function kontingentZurueck(a: AuftragZeile) {
  const sb = supabaseAdmin();
  const { data } = await sb.from("foto_auftraege").select("bezahlt_mit").eq("id", a.id).single();
  if (data?.bezahlt_mit !== "guthaben" || !a.nutzer_id) return;
  const { data: g } = await sb.from("foto_guthaben").select("zusatz_sets").eq("nutzer_id", a.nutzer_id).maybeSingle();
  await sb.from("foto_guthaben").upsert({ nutzer_id: a.nutzer_id, zusatz_sets: (g?.zusatz_sets ?? 0) + 1 });
}

export interface Fortschritt {
  status: AuftragZeile["status"];
  fertig: number;
  ziel: number;
  fehler?: string;
}

/**
 * Holt fertige Bilder ab, prüft die Gesichtsähnlichkeit, schneidet zu und speichert.
 * Zu unähnliche Bilder werden verworfen und neu erzeugt, bis das Ziel erreicht ist oder die Versuche aufgebraucht sind.
 */
export async function auftragFortsetzen(auftragId: string): Promise<Fortschritt> {
  const sb = supabaseAdmin();
  const { data } = await sb.from("foto_auftraege").select("*").eq("id", auftragId).single();
  let a = data as AuftragZeile;
  const zaehle = async () =>
    (await sb.from("foto_ergebnisse").select("id", { count: "exact", head: true }).eq("auftrag_id", auftragId)).count ?? 0;

  if (a.status === "fertig" || a.status === "fehler" || a.status === "wartet") {
    return { status: a.status, fertig: await zaehle(), ziel: a.ziel_anzahl };
  }

  const anbieter = fotoAnbieter(a.anbieter);
  const referenz = (await selfieUrls(a.id))[0];
  const schwelle = mindestAehnlichkeit();
  const wasserzeichen = a.art === "probe" ? `VORSCHAU ${PRODUKT.name}` : undefined;
  let kosten = a.kosten_cent;
  let fehlerText: string | undefined;

  for (const job of a.anbieter_job_ids.filter((j) => !j.verarbeitet)) {
    const st = await anbieter.status(job.id).catch((e) => ({ fertig: false, fehler: String(e) }) as const);
    if (!st.fertig) continue;
    // Job sofort als verarbeitet markieren, damit parallele Abfragen ihn nicht doppelt speichern
    job.verarbeitet = true;
    await sb.from("foto_auftraege").update({ anbieter_job_ids: a.anbieter_job_ids }).eq("id", a.id);

    const bilder = "bildUrls" in st ? (st.bildUrls ?? []) : [];
    kosten += "kostenCent" in st && st.kostenCent != null ? st.kostenCent : bilder.length * kostenCentProBild();
    if ("fehler" in st && st.fehler) fehlerText = st.fehler;

    for (const url of bilder) {
      if ((await zaehle()) >= a.ziel_anzahl) break;
      try {
        const aehnlich = referenz ? await anbieter.aehnlichkeit(referenz, url) : 0;
        if (aehnlich < schwelle) continue; // verwerfen, wird nacherzeugt
        const roh = Buffer.from(await (await fetch(url, { signal: AbortSignal.timeout(30_000) })).arrayBuffer());
        const { hoch, quadrat } = await bewerbungsformate(roh, { wasserzeichen });
        const basis = `${ordnerFuer(a)}/${a.id}/${randomUUID()}`;
        await sb.storage.from("fotos").upload(`${basis}-hoch.jpg`, hoch, { contentType: "image/jpeg" });
        await sb.storage.from("fotos").upload(`${basis}-quadrat.jpg`, quadrat, { contentType: "image/jpeg" });
        await sb.from("foto_ergebnisse").insert({
          auftrag_id: a.id,
          nutzer_id: a.nutzer_id,
          pfad_hoch: `${basis}-hoch.jpg`,
          pfad_quadrat: `${basis}-quadrat.jpg`,
          aehnlichkeit: aehnlich,
          wasserzeichen: !!wasserzeichen,
        });
      } catch (e) {
        console.error("foto verarbeiten", e);
      }
    }
  }
  await sb.from("foto_auftraege").update({ kosten_cent: kosten }).eq("id", a.id);

  const fertig = await zaehle();
  const offeneJobs = a.anbieter_job_ids.some((j) => !j.verarbeitet);
  const zuAlt = Date.now() - new Date(a.erstellt).getTime() > ZEITLIMIT_MIN * 60_000;

  if (!offeneJobs) {
    if (fertig < a.ziel_anzahl && a.versuche < MAX_VERSUCHE && !zuAlt) {
      try {
        await jobsStarten({ ...a, kosten_cent: kosten }, a.ziel_anzahl - fertig);
        return { status: "laeuft", fertig, ziel: a.ziel_anzahl };
      } catch (e) {
        fehlerText = String(e);
      }
    }
    const status = fertig > 0 ? "fertig" : "fehler";
    await sb
      .from("foto_auftraege")
      .update({ status, fertig: new Date().toISOString(), fehler: status === "fehler" ? (fehlerText ?? "Keine passenden Bilder") : null })
      .eq("id", a.id);
    a = { ...a, status };
    if (status === "fehler") await kontingentZurueck(a);
    if (status === "fertig" && a.nutzer_id && a.art === "set") {
      const { data: u } = await sb.auth.admin.getUserById(a.nutzer_id);
      if (u.user?.email) {
        const m = fotosFertig({ anzahl: fertig });
        await emailSenden(u.user.email, m.betreff, m.html).catch(() => false);
      }
    }
    return { status, fertig, ziel: a.ziel_anzahl, fehler: status === "fehler" ? "Leider hat es diesmal nicht geklappt. Dein Kontingent wurde nicht verbraucht. Versuch es mit anderen Selfies noch einmal." : undefined };
  }
  if (zuAlt) {
    await sb.from("foto_auftraege").update({ status: fertig > 0 ? "fertig" : "fehler", fehler: "Zeitüberschreitung" }).eq("id", a.id);
    if (fertig === 0) await kontingentZurueck(a);
    return { status: fertig > 0 ? "fertig" : "fehler", fertig, ziel: a.ziel_anzahl };
  }
  return { status: "laeuft", fertig, ziel: a.ziel_anzahl };
}
