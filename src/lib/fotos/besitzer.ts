import "server-only";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { aktuellerNutzer } from "@/lib/supabase/server";

const COOKIE = "jk_foto";

export interface Besitzer {
  nutzerId: string | null;
  anonSchluessel: string | null;
  email: string | null;
  /** Ordner im Speicher */
  ordner: string;
}

/** Angemeldeter Nutzer oder anonymer Schlüssel (technisch notwendiges Cookie für das Probebild). */
export async function besitzerHolen(anlegen = false): Promise<Besitzer | null> {
  const nutzer = await aktuellerNutzer().catch(() => null);
  if (nutzer) return { nutzerId: nutzer.id, anonSchluessel: null, email: nutzer.email ?? null, ordner: nutzer.id };
  const jar = await cookies();
  let schluessel = jar.get(COOKIE)?.value ?? null;
  if (schluessel && !/^[0-9a-f-]{36}$/.test(schluessel)) schluessel = null;
  if (!schluessel && anlegen) {
    schluessel = randomUUID();
    jar.set(COOKIE, schluessel, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/" });
  }
  return schluessel ? { nutzerId: null, anonSchluessel: schluessel, email: null, ordner: `anon/${schluessel}` } : null;
}

/** Gehört der Auftrag diesem Besitzer? */
export function istEigentuemer(b: Besitzer, a: { nutzer_id: string | null; anon_schluessel: string | null }) {
  return (!!b.nutzerId && a.nutzer_id === b.nutzerId) || (!!b.anonSchluessel && a.anon_schluessel === b.anonSchluessel);
}
