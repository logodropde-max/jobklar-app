import { NextResponse } from "next/server";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { aboInfo } from "@/lib/abo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Abo-Status des angemeldeten Nutzers (Editor: Wasserzeichen und Download). */
export async function GET() {
  const nutzer = process.env.NEXT_PUBLIC_SUPABASE_URL ? await aktuellerNutzer().catch(() => null) : null;
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich an.", code: "nicht_angemeldet" }, { status: 401 });
  return NextResponse.json(await aboInfo(nutzer.id));
}
