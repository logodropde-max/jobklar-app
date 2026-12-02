import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Hält die Login-Sitzung frisch. */
export async function sitzungAktualisieren(request: NextRequest) {
  let antwort = NextResponse.next({ request });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return antwort;
  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (liste) => {
          liste.forEach(({ name, value }) => request.cookies.set(name, value));
          antwort = NextResponse.next({ request });
          liste.forEach(({ name, value, options }) => antwort.cookies.set(name, value, options));
        },
      },
    },
  );
  await sb.auth.getUser();
  return antwort;
}
