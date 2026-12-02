/**
 * Testmodus: die ganze App ohne Konten und ohne Kosten durchklicken.
 *
 * An mit NEXT_PUBLIC_TESTMODUS=1 in .env.local. Zusätzlich automatisch an, wenn `npm run dev`
 * läuft und kein ANTHROPIC_API_KEY gesetzt ist.
 * NIEMALS aktiv, wenn VERCEL_ENV=production oder NODE_ENV=production gilt
 * (also nie in `next build` / `next start` und nie auf dem Live-Server).
 *
 * Einzige Ausnahme: die Demo-Fassung zum Herumzeigen (z. B. am Handy). Dort ist
 * NEXT_PUBLIC_DEMO_TESTMODUS=1 gesetzt und der Testmodus läuft auch in Produktion.
 * Diesen Schalter NIE im echten Live-Projekt setzen: Dann gäbe es kostenlose Abos und keine echte KI.
 */
export interface TestmodusUmgebung {
  NODE_ENV?: string;
  VERCEL_ENV?: string;
  NEXT_PUBLIC_TESTMODUS?: string;
  NEXT_PUBLIC_DEMO_TESTMODUS?: string;
  ANTHROPIC_API_KEY?: string;
}

/** Reine Entscheidung aus Umgebungswerten (für Tests und next.config.ts). */
export function testmodusAus(env: TestmodusUmgebung): boolean {
  if (env.NEXT_PUBLIC_DEMO_TESTMODUS === "1") return true; // Demo-Fassung, bewusst auch in Produktion
  if (env.VERCEL_ENV === "production" || env.NODE_ENV === "production") return false;
  if (env.NEXT_PUBLIC_TESTMODUS === "1") return true;
  return env.NODE_ENV === "development" && !env.ANTHROPIC_API_KEY;
}

/** Zentrale Abfrage für Server und Browser. */
export function istTestmodus(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_TESTMODUS === "1") return true;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") return false;
  // Im Browser gibt es keinen ANTHROPIC_API_KEY: next.config.ts reicht die Entscheidung des Servers durch.
  if (typeof window !== "undefined") return process.env.NEXT_PUBLIC_TESTMODUS_AKTIV === "1";
  return testmodusAus(process.env);
}

/** Gibt es eine echte Supabase-Anbindung? Ohne sie gilt im Testmodus der Test-Nutzer. */
export function supabaseEingerichtet(): boolean {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

/** Test-Nutzer statt Supabase: nur im Testmodus und nur ohne Supabase-Schlüssel. */
export function istTestKonto(): boolean {
  return istTestmodus() && !supabaseEingerichtet();
}

export const TEST_NUTZER = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "test.nutzer@jobklar.test",
  name: "Test Nutzer",
} as const;

/** Cookies des Testmodus (nur technisch, nur lokal). */
export const TEST_COOKIES = {
  /** "1" = Test-Nutzer ist angemeldet */
  login: "jk_test_login",
  /** "<plan>|<ISO-Datum Zugang bis>" */
  abo: "jk_test_abo",
  /** Anzahl gekaufter Zusatz-Fotosets */
  fotosets: "jk_test_fotosets",
} as const;

/** Künstliche Wartezeit, damit Lade-Anzeigen sichtbar sind. */
export function testWarten(minMs = 600, maxMs = 1200): Promise<void> {
  if (process.env.NODE_ENV === "test") return Promise.resolve(); // automatische Tests warten nicht
  return new Promise((r) => setTimeout(r, minMs + Math.random() * (maxMs - minMs)));
}
