import { NextResponse } from "next/server";
import { z } from "zod";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { checkoutErstellen, varianteFuer } from "@/lib/zahlung/lemonsqueezy";
import { texte } from "@/i18n";
import { istTestmodus } from "@/lib/testmodus";

const Anfrage = z.object({ plan: z.enum(["monatlich", "drei_monate", "fotoset"]) });

export async function POST(req: Request) {
  const tx = texte().zahlung;
  const nutzer = await aktuellerNutzer();
  if (!nutzer) return NextResponse.json({ fehler: "Bitte melde dich kurz an.", code: "nicht_angemeldet" }, { status: 401 });

  const parsed = Anfrage.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ fehler: "Ungültige Auswahl.", code: "ungueltig" }, { status: 400 });
  if (istTestmodus()) {
    // Testmodus: Test-Abo direkt freischalten, ohne Lemon Squeezy.
    await (await import("@/lib/testmodus/server")).testKaufen(parsed.data.plan);
    return NextResponse.json({ url: "/konto?bezahlt=1" });
  }
  if (!varianteFuer(parsed.data.plan)) return NextResponse.json({ fehler: tx.fehlerNichtEingerichtet, code: "intern" }, { status: 503 });

  const basis = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  try {
    const url = await checkoutErstellen({
      art: parsed.data.plan,
      nutzerId: nutzer.id,
      email: nutzer.email,
      zurueckUrl: `${basis}/konto?bezahlt=1`,
    });
    return NextResponse.json({ url });
  } catch (e) {
    console.error("checkout", e);
    return NextResponse.json({ fehler: tx.fehlerCheckout, code: "intern" }, { status: 502 });
  }
}
