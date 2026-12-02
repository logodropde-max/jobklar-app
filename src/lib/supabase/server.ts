import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { istTestmodus, supabaseEingerichtet } from "@/lib/testmodus";

/** Supabase im Namen des angemeldeten Nutzers (RLS greift). */
export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (liste) => {
          try {
            liste.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // In Server Components nicht setzbar, Middleware erneuert die Sitzung.
          }
        },
      },
    },
  );
}

/** Angemeldeter Nutzer oder null. */
export async function aktuellerNutzer() {
  // Ohne Supabase-Schlüssel: im Testmodus der Test-Nutzer, sonst niemand.
  if (!supabaseEingerichtet()) return istTestmodus() ? (await import("@/lib/testmodus/server")).testNutzer() : null;
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}
