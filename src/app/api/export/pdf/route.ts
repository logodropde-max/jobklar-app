import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { aboInfo, hatZugang } from "@/lib/abo";
import type { Anschreiben, KiFehler, Lebenslauf } from "@/lib/types";
import { anschreibenPdf, dateiname, lebenslaufPdf } from "@/vorlagen/pdf/erzeugen";

export const runtime = "nodejs";
export const maxDuration = 30;

const Anfrage = z.object({
  art: z.enum(["lebenslauf", "anschreiben"]),
  lebenslauf: z.object({ persoenlich: z.object({}).passthrough(), design: z.object({}).passthrough() }).passthrough(),
  anschreiben: z.object({ absaetze: z.array(z.string()) }).passthrough().optional(),
});

function fehler(status: number, f: KiFehler) {
  return NextResponse.json(f, { status });
}

/** Foto nur als Data-URL (Bild) oder https-URL zulassen. */
function sicheresFoto(url: unknown): string | undefined {
  if (typeof url !== "string") return undefined;
  if (/^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(url) && url.length < 4_000_000) return url;
  if (/^https:\/\//i.test(url)) return url;
  return undefined;
}

/** PDF-Download. Nur mit Konto und gültigem Abo. Ist das Abo abgelaufen, bleiben die Daten, nur der Download ist gesperrt. */
export async function POST(req: NextRequest) {
  const nutzer = await aktuellerNutzer().catch(() => null);
  if (!nutzer) {
    return fehler(401, { code: "nicht_angemeldet", fehler: "Bitte melde dich zum Herunterladen an. Deine Daten bleiben erhalten." });
  }
  const abo = await aboInfo(nutzer.id);
  if (!hatZugang(abo)) {
    return fehler(402, { code: "kein_abo", fehler: "Der Download ist im Abo enthalten. Deine Bewerbung bleibt gespeichert." });
  }

  let roh: unknown;
  try {
    roh = await req.json();
  } catch {
    return fehler(400, { code: "ungueltig", fehler: "Die Daten konnten nicht gelesen werden. Lade die Seite neu und versuch es noch einmal." });
  }
  const p = Anfrage.safeParse(roh);
  if (!p.success) {
    return fehler(400, { code: "ungueltig", fehler: "Die Daten sind unvollständig. Lade die Seite neu und versuch es noch einmal." });
  }

  const lebenslauf = p.data.lebenslauf as unknown as Lebenslauf;
  lebenslauf.erfahrung ??= [];
  lebenslauf.ausbildung ??= [];
  lebenslauf.kenntnisse ??= [];
  lebenslauf.sprachen ??= [];
  lebenslauf.hobbys ??= [];
  lebenslauf.persoenlich.fotoUrl = sicheresFoto(lebenslauf.persoenlich.fotoUrl);

  // Schriften über die eigene Adresse laden (funktioniert auf Vercel ohne Dateizugriff).
  const schriftBasis = `${req.nextUrl.origin}/fonts`;

  try {
    let pdf: Buffer;
    let name: string;
    if (p.data.art === "anschreiben") {
      if (!p.data.anschreiben) {
        return fehler(400, { code: "ungueltig", fehler: "Es gibt noch kein Anschreiben. Erstell es zuerst im Bereich „Anschreiben“." });
      }
      pdf = await anschreibenPdf(p.data.anschreiben as unknown as Anschreiben, lebenslauf, schriftBasis);
      name = dateiname("Anschreiben", lebenslauf);
    } else {
      pdf = await lebenslaufPdf(lebenslauf, schriftBasis);
      name = dateiname("Lebenslauf", lebenslauf);
    }
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("PDF-Export fehlgeschlagen", e);
    return fehler(500, { code: "intern", fehler: "Das PDF konnte nicht erstellt werden. Versuch es bitte gleich noch einmal." });
  }
}
