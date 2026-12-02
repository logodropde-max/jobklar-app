import { NextResponse } from "next/server";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { aboInfo } from "@/lib/abo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Abo-Status des angemeldeten Nutzers (Editor: Wasserzeichen und Download). */
export async function GET() {
  const nutzer = await aktuellerNutzer().catch(() => null);
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich an.", code: "nicht_angemeldet" }, { status: 401 });
  return NextResponse.json(await aboInfo(nutzer.id));
}
