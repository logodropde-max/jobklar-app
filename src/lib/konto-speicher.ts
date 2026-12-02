"use client";
import { supabaseBrowser } from "./supabase/client";
import type { Projekt } from "./types";
import { normalisiereProjekt } from "./speicher";

/** Speichern im Konto (Tabelle dokumente, art = 'projekt'). Nur mit Login. */
export function supabaseVerfuegbar(): boolean {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export async function angemeldeterNutzer(): Promise<{ id: string; email?: string } | null> {
  if (!supabaseVerfuegbar()) return null;
  try {
    const { data } = await supabaseBrowser().auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null;
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function imKontoSpeichern(p: Projekt, nutzerId: string): Promise<boolean> {
  if (!UUID.test(p.id)) return false;
  const { error } = await supabaseBrowser()
    .from("dokumente")
    .upsert({
      id: p.id,
      nutzer_id: nutzerId,
      art: "projekt",
      titel: p.lebenslauf.titel || "Meine Bewerbung",
      inhalt: p,
      aktualisiert: new Date().toISOString(),
    });
  return !error;
}

export async function ausKontoLaden(id?: string): Promise<Projekt | null> {
  if (!supabaseVerfuegbar()) return null;
  const sb = supabaseBrowser();
  let q = sb.from("dokumente").select("inhalt").eq("art", "projekt");
  q = id ? q.eq("id", id) : q.order("aktualisiert", { ascending: false }).limit(1);
  const { data } = await q.maybeSingle();
  return data ? normalisiereProjekt(data.inhalt) : null;
}
