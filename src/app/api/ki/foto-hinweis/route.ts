import { kiJson } from "@/lib/ki/claude";
import { kiBegrenzen, kiTokensBuchen } from "@/lib/ki/begrenzung";
import { fehlerAntwort, fehlerAus } from "@/lib/ki/antwort";
import { dateiLesen, inhaltsBlock } from "@/lib/ki/datei";
import { fotoHinweisAufgabe } from "@/ki/aufgaben";
import { fotoHinweisSchema } from "@/ki/schemas";

import { istTestmodus } from "@/lib/testmodus";
import { testFotoHinweis } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Kurzer KI-Hinweis zu Licht, Hintergrund und Ausschnitt des Lebenslauf-Fotos. Formularfeld: "datei". */
export async function POST(req: Request) {
  if (istTestmodus()) return testFotoHinweis();
  const datei = await dateiLesen(req, ["bild"]);
  if (!datei.ok) return fehlerAntwort("ungueltig", datei.fehler);

  const begrenzung = await kiBegrenzen(req);
  if (!begrenzung.ok) return begrenzung.antwort;

  try {
    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: fotoHinweisAufgabe(),
      inhalt: [await inhaltsBlock(datei.bytes, "bild"), { type: "text", text: "Mein Foto für den Lebenslauf." }],
      schema: fotoHinweisSchema,
      modell: "klein",
      maxTokens: 400,
    });
    await kiTokensBuchen(begrenzung.schluessel, eingabeTokens, ausgabeTokens);
    return Response.json({ hinweis: daten.hinweis });
  } catch (e) {
    return fehlerAus(e);
  }
}
