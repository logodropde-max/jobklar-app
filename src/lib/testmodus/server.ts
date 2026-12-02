import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { GRENZEN } from "@/config/produkt";
import { TEST_COOKIES, TEST_NUTZER } from "@/lib/testmodus";
import type { AboInfo, AboPlan } from "@/lib/types";

/** Server-Teile des Testmodus: Test-Nutzer, Test-Abo (Cookies) und Foto-Aufträge (nur im Arbeitsspeicher). */

const COOKIE_OPT = { path: "/", sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 30 };

// ---------- Nutzer ----------
export async function testNutzer(): Promise<User | null> {
  const jar = await cookies();
  if (jar.get(TEST_COOKIES.login)?.value !== "1") return null;
  return {
    id: TEST_NUTZER.id,
    email: TEST_NUTZER.email,
    aud: "testmodus",
    created_at: "2026-12-01T10:00:00.000Z",
    app_metadata: {},
    user_metadata: { name: TEST_NUTZER.name },
  } as User;
}

// ---------- Abo ----------
export async function testAbo(): Promise<AboInfo | null> {
  const roh = (await cookies()).get(TEST_COOKIES.abo)?.value;
  if (!roh) return null;
  const [plan, bis] = decodeURIComponent(roh).split("|");
  if ((plan !== "monatlich" && plan !== "drei_monate") || !bis || !(new Date(bis) > new Date())) return null;
  // Im Testmodus lässt sich jedes Abo über „Kündigen“ zurücksetzen.
  return { plan: plan as AboPlan, status: "aktiv", zugangBis: bis, verlaengertAm: plan === "monatlich" ? bis : null, kuendbar: true };
}

export async function testKaufen(plan: "monatlich" | "drei_monate" | "fotoset"): Promise<void> {
  const jar = await cookies();
  if (plan === "fotoset") {
    const bisher = Number(jar.get(TEST_COOKIES.fotosets)?.value ?? 0) || 0;
    jar.set(TEST_COOKIES.fotosets, String(bisher + 1), COOKIE_OPT);
    return;
  }
  const tage = plan === "monatlich" ? 30 : 90;
  const bis = new Date(Date.now() + tage * 24 * 60 * 60 * 1000).toISOString();
  jar.set(TEST_COOKIES.abo, `${plan}|${bis}`, COOKIE_OPT);
}

export async function testAboZuruecksetzen(): Promise<void> {
  (await cookies()).delete(TEST_COOKIES.abo);
}

export async function testAllesLoeschen(): Promise<void> {
  const jar = await cookies();
  jar.delete(TEST_COOKIES.abo);
  jar.delete(TEST_COOKIES.fotosets);
  jar.delete(TEST_COOKIES.login);
}

// ---------- Fotos ----------
export interface TestFoto {
  id: string;
  hochUrl: string;
  quadratUrl: string;
  wasserzeichen: boolean;
}
interface TestAuftrag {
  id: string;
  besitzer: string;
  gueltig: number;
  status: "wartet" | "laeuft" | "fertig";
  start: number;
  ziel: number;
  fotos: TestFoto[];
}

const MS_PRO_BILD = 1200;
const g = globalThis as unknown as { __jkTestFotos?: Map<string, TestAuftrag> };
const auftraege = (g.__jkTestFotos ??= new Map<string, TestAuftrag>());

const BILDER = ["business", "freundlich", "hell"] as const;
const STIL_BILD: Record<string, (typeof BILDER)[number]> = { business: "business", modern: "hell", kreativ: "freundlich" };

/** Beispielbild aus public/beispiele/fotos/ oder der graue Platzhalter, solange die Datei fehlt. */
function bildUrl(name: string): string {
  const datei = `${name}-nachher.webp`;
  return existsSync(path.join(process.cwd(), "public", "beispiele", "fotos", datei)) ? `/beispiele/fotos/${datei}` : "/beispiele/fotos/platzhalter.svg";
}

export const testFotos = {
  /** Selfies „hochladen“: Der Gesichtsvergleich und die KI-Prüfung werden übersprungen. */
  selfies(besitzer: string, auftragId: string | null, dateien: File[]) {
    let a = auftragId ? auftraege.get(auftragId) : undefined;
    if (!a || a.besitzer !== besitzer || a.status !== "wartet") {
      a = { id: randomUUID(), besitzer, gueltig: 0, status: "wartet", start: 0, ziel: 0, fotos: [] };
      auftraege.set(a.id, a);
    }
    if (a.gueltig + dateien.length > GRENZEN.selfiesMax) return { fehler: `Bitte höchstens ${GRENZEN.selfiesMax} Selfies hochladen.` } as const;
    const ergebnisse = dateien.map((d) => {
      if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(d.type)) return { name: d.name, ok: false, grund: "Dieses Format geht leider nicht. Nimm bitte JPG, PNG, HEIC oder WebP." };
      if (d.size > GRENZEN.maxUploadMb * 1024 * 1024) return { name: d.name, ok: false, grund: `Das Foto ist größer als ${GRENZEN.maxUploadMb} MB.` };
      return { name: d.name, ok: true, grund: undefined };
    });
    a.gueltig += ergebnisse.filter((e) => e.ok).length;
    return { auftragId: a.id, selfies: ergebnisse, gueltig: a.gueltig, genug: a.gueltig >= GRENZEN.selfiesMin };
  },

  erzeugen(besitzer: string, auftragId: string, stil: string, hatAbo: boolean) {
    const a = auftraege.get(auftragId);
    if (!a || a.besitzer !== besitzer) return { fehler: "sitzung" } as const;
    if (a.status !== "wartet") return { fehler: "laeuft" } as const;
    if (a.gueltig < GRENZEN.selfiesMin) return { fehler: "zuwenig" } as const;
    const ziel = hatAbo ? GRENZEN.fotosProDurchgang : 1;
    const start = Math.max(0, BILDER.indexOf(STIL_BILD[stil] ?? "business"));
    a.fotos = Array.from({ length: ziel }, (_, i) => {
      const url = bildUrl(BILDER[(start + i) % BILDER.length]);
      return { id: randomUUID(), hochUrl: url, quadratUrl: url, wasserzeichen: !hatAbo };
    });
    a.ziel = ziel;
    a.start = Date.now();
    a.status = "laeuft";
    return { ok: true, art: hatAbo ? "set" : "probe", ziel } as const;
  },

  status(besitzer: string, auftragId: string) {
    const a = auftraege.get(auftragId);
    if (!a || a.besitzer !== besitzer) return null;
    if (a.status === "wartet") return { status: "wartet" as const, fertig: 0, ziel: a.ziel, fotos: [] as TestFoto[] };
    const fertig = Math.min(a.fotos.length, Math.floor((Date.now() - a.start) / MS_PRO_BILD));
    if (fertig >= a.fotos.length) a.status = "fertig";
    return { status: a.status, fertig, ziel: a.ziel, fotos: a.fotos.slice(0, fertig) };
  },

  liste(besitzer: string): TestFoto[] {
    return [...auftraege.values()]
      .filter((a) => a.besitzer === besitzer && a.status !== "wartet")
      .flatMap((a) => a.fotos.slice(0, Math.min(a.fotos.length, Math.floor((Date.now() - a.start) / MS_PRO_BILD))))
      .reverse();
  },

  loeschen(besitzer: string, was: { fotoId: string } | { alleSelfies: true } | { alleFotos: true }): number {
    let n = 0;
    for (const a of [...auftraege.values()].filter((x) => x.besitzer === besitzer)) {
      if ("alleSelfies" in was) {
        n += a.gueltig;
        a.gueltig = 0;
        if (a.status === "wartet") auftraege.delete(a.id);
      } else if ("alleFotos" in was) {
        n += a.fotos.length;
        a.fotos = [];
      } else {
        const vorher = a.fotos.length;
        a.fotos = a.fotos.filter((f) => f.id !== was.fotoId);
        n += vorher - a.fotos.length;
      }
    }
    return n;
  },

  allesVon(besitzer: string) {
    for (const a of [...auftraege.values()]) if (a.besitzer === besitzer) auftraege.delete(a.id);
  },
};
