import { kiJson } from "@/lib/ki/claude";
import { kiBegrenzen, kiTokensBuchen } from "@/lib/ki/begrenzung";
import { fehlerAntwort, fehlerAus } from "@/lib/ki/antwort";
import { dateiLesen, inhaltsBlock } from "@/lib/ki/datei";
import { auslesenAufgabe } from "@/ki/aufgaben";
import { auslesenAntwortSchema } from "@/ki/schemas";
import { de } from "@/i18n/de";
import type { KiAuslesenAntwort } from "@/lib/types";

import { istTestmodus } from "@/lib/testmodus";
import { testAuslesen } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Alten Lebenslauf (PDF oder Foto) auslesen und Felder vorausfüllen. Formularfeld: "datei". */
export async function POST(req: Request) {
  if (istTestmodus()) return testAuslesen();
  const datei = await dateiLesen(req, ["pdf", "bild"]);
  if (!datei.ok) return fehlerAntwort("ungueltig", datei.fehler);

  const begrenzung = await kiBegrenzen(req);
  if (!begrenzung.ok) return begrenzung.antwort;

  try {
    const block = await inhaltsBlock(datei.bytes, datei.art);
    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: auslesenAufgabe(),
      inhalt: [block, { type: "text", text: "Hier ist mein bisheriger Lebenslauf. Bitte auslesen." }],
      schema: auslesenAntwortSchema,
      maxTokens: 4000,
    });
    await kiTokensBuchen(begrenzung.schluessel, eingabeTokens, ausgabeTokens);
    const antwort: KiAuslesenAntwort = daten.lesbar
      ? {
          lesbar: true,
          lebenslauf: {
            ...daten.lebenslauf,
            persoenlich: daten.lebenslauf?.persoenlich
              ? { vorname: "", nachname: "", ...daten.lebenslauf.persoenlich }
              : undefined,
          },
        }
      : { lesbar: false, grund: daten.grund || de.ki.datei.unlesbar };
    return Response.json(antwort);
  } catch (e) {
    // Unlesbare Dateien (z. B. kaputtes PDF) führen zu manueller Eingabe statt Fehler.
    const r = fehlerAus(e);
    if (r.status === 400 || r.status === 500) {
      return Response.json({ lesbar: false, grund: de.ki.datei.unlesbar } satisfies KiAuslesenAntwort);
    }
    return r;
  }
}
