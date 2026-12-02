"use client";
import { supabaseBrowser } from "./supabase/client";
import type { Projekt } from "./types";
import { ladeProjekt, loescheProjekt, normalisiereProjekt, speichereProjekt } from "./speicher";
import { TEST_COOKIES, TEST_NUTZER, istTestmodus } from "./testmodus";

/** Speichern im Konto (Tabelle dokumente, art = 'projekt'). Nur mit Login.
 *  Im Testmodus ohne Supabase liegt alles nur im Browser (localStorage), mit dem Test-Nutzer „Test Nutzer“. */
export function supabaseVerfuegbar(): boolean {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

/** Test-Nutzer statt Supabase (nur Testmodus ohne Supabase-Schlüssel). */
export function istTestKontoBrowser(): boolean {
  return istTestmodus() && !supabaseVerfuegbar();
}

export interface DokumentZeile {
  id: string;
  art: string;
  titel: string;
  aktualisiert: string;
}

// ---------- Testmodus: Ablage im Browser ----------
const TEST_DOKUMENTE = "jobklar.test.dokumente";
type TestAblage = Record<string, { titel: string; aktualisiert: string; inhalt: Projekt }>;

function testLesen(): TestAblage {
  try {
    return JSON.parse(window.localStorage.getItem(TEST_DOKUMENTE) ?? "{}") as TestAblage;
  } catch {
    return {};
  }
}
function testSchreiben(a: TestAblage): boolean {
  try {
    window.localStorage.setItem(TEST_DOKUMENTE, JSON.stringify(a));
    return true;
  } catch {
    return false;
  }
}
function cookieWert(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}

/** Testmodus: Test-Nutzer sofort anmelden (kein Passwort, keine E-Mail). */
export function testAnmelden(): void {
  document.cookie = `${TEST_COOKIES.login}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

/** Testmodus: alle Bewerbungen aus dem Browser, zum Beilegen beim Daten-Export. */
export function testBewerbungen(): unknown[] {
  return Object.entries(testLesen()).map(([id, d]) => ({ id, art: "projekt", titel: d.titel, aktualisiert: d.aktualisiert, inhalt: d.inhalt }));
}

// ---------- Nutzer ----------
export async function angemeldeterNutzer(): Promise<{ id: string; email?: string } | null> {
  if (!supabaseVerfuegbar()) {
    return istTestmodus() && cookieWert(TEST_COOKIES.login) === "1" ? { id: TEST_NUTZER.id, email: TEST_NUTZER.email } : null;
  }
  try {
    const { data } = await supabaseBrowser().auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null;
  } catch {
    return null;
  }
}

/** Abmelden. Im Testmodus ohne Supabase wird nur die Test-Anmeldung entfernt. */
export async function abmelden(): Promise<void> {
  if (!supabaseVerfuegbar()) {
    document.cookie = `${TEST_COOKIES.login}=; path=/; max-age=0; samesite=lax`;
    return;
  }
  await supabaseBrowser().auth.signOut().catch(() => {});
}

// ---------- Bewerbungen ----------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function imKontoSpeichern(p: Projekt, nutzerId: string): Promise<boolean> {
  if (!UUID.test(p.id)) return false;
  const titel = p.lebenslauf.titel || "Meine Bewerbung";
  if (istTestKontoBrowser()) {
    return testSchreiben({ ...testLesen(), [p.id]: { titel, aktualisiert: new Date().toISOString(), inhalt: p } });
  }
  const { error } = await supabaseBrowser()
    .from("dokumente")
    .upsert({
      id: p.id,
      nutzer_id: nutzerId,
      art: "projekt",
      titel,
      inhalt: p,
      aktualisiert: new Date().toISOString(),
    });
  return !error;
}

export async function ausKontoLaden(id?: string): Promise<Projekt | null> {
  if (istTestKontoBrowser()) {
    const a = testLesen();
    const eintrag = id ? a[id] : Object.values(a).sort((x, y) => y.aktualisiert.localeCompare(x.aktualisiert))[0];
    return eintrag ? normalisiereProjekt(eintrag.inhalt) : null;
  }
  if (!supabaseVerfuegbar()) return null;
  const sb = supabaseBrowser();
  let q = sb.from("dokumente").select("inhalt").eq("art", "projekt");
  q = id ? q.eq("id", id) : q.order("aktualisiert", { ascending: false }).limit(1);
  const { data } = await q.maybeSingle();
  return data ? normalisiereProjekt(data.inhalt) : null;
}

/** Alle gespeicherten Bewerbungen, neueste zuerst (für die Kontoseite). */
export async function dokumenteListe(): Promise<DokumentZeile[]> {
  if (istTestKontoBrowser()) {
    return Object.entries(testLesen())
      .map(([id, d]) => ({ id, art: "projekt", titel: d.titel, aktualisiert: d.aktualisiert }))
      .sort((x, y) => y.aktualisiert.localeCompare(x.aktualisiert));
  }
  if (!supabaseVerfuegbar()) return [];
  const { data } = await supabaseBrowser().from("dokumente").select("id, art, titel, aktualisiert").order("aktualisiert", { ascending: false });
  return (data ?? []) as DokumentZeile[];
}

/** Benennt eine Bewerbung um (Titel in der Liste und im Projekt selbst, damit das nächste Speichern ihn behält). */
export async function dokumentUmbenennen(id: string, titel: string): Promise<boolean> {
  const neu = titel.trim().slice(0, 120);
  if (!neu) return false;
  const lokal = ladeProjekt();
  if (lokal?.id === id) speichereProjekt({ ...lokal, lebenslauf: { ...lokal.lebenslauf, titel: neu } });
  const mitTitel = (inhalt: unknown): unknown => {
    const p = normalisiereProjekt(inhalt);
    return p ? { ...p, lebenslauf: { ...p.lebenslauf, titel: neu } } : inhalt;
  };
  if (istTestKontoBrowser()) {
    const a = testLesen();
    if (!a[id]) return false;
    return testSchreiben({ ...a, [id]: { ...a[id], titel: neu, inhalt: mitTitel(a[id].inhalt) as Projekt } });
  }
  if (!supabaseVerfuegbar()) return false;
  const sb = supabaseBrowser();
  const { data } = await sb.from("dokumente").select("art, inhalt").eq("id", id).maybeSingle();
  if (!data) return false;
  const { error } = await sb
    .from("dokumente")
    .update({ titel: neu, ...(data.art === "projekt" ? { inhalt: mitTitel(data.inhalt) } : {}) })
    .eq("id", id);
  return !error;
}

/** Löscht eine Bewerbung aus dem Konto (und den gleichnamigen Entwurf auf diesem Gerät). */
export async function dokumentLoeschen(id: string): Promise<boolean> {
  let ok: boolean;
  if (istTestKontoBrowser()) {
    const a = testLesen();
    delete a[id];
    ok = testSchreiben(a);
  } else {
    if (!supabaseVerfuegbar()) return false;
    const { error } = await supabaseBrowser().from("dokumente").delete().eq("id", id);
    ok = !error;
  }
  if (ok && ladeProjekt()?.id === id) loescheProjekt();
  return ok;
}
