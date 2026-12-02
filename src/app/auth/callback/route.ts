import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

function sichererPfad(p: string | null) {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/konto";
}

/** Rückkehr nach Login (Google oder E-Mail-Link). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const weiter = sichererPfad(url.searchParams.get("weiter"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const typ = url.searchParams.get("type") as EmailOtpType | null;
  const sb = await supabaseServer();

  let ok = false;
  if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && typ) ok = !(await sb.auth.verifyOtp({ type: typ, token_hash: tokenHash })).error;

  return NextResponse.redirect(new URL(ok ? weiter : `/login?fehler=1&weiter=${encodeURIComponent(weiter)}`, url.origin));
}
