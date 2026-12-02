import { kiJson } from "@/lib/ki/claude";
import { kiJsonRoute, kompakt } from "@/lib/ki/route";
import { anschreibenAufgabe } from "@/ki/aufgaben";
import { anschreibenAnfrageSchema, anschreibenKiSchema } from "@/ki/schemas";
import { heuteDe, neueId } from "@/lib/leer";
import type { Anschreiben } from "@/lib/types";

import { istTestmodus } from "@/lib/testmodus";
import { testAnschreiben } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Anschreiben nach DIN 5008 aus Lebenslauf und Stellenanzeige, Ton sachlich/motiviert/kurz. */
export async function POST(req: Request) {
  if (istTestmodus()) return testAnschreiben(req);
  return kiJsonRoute(req, anschreibenAnfrageSchema, async (e) => {
    const datum = heuteDe();
    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: anschreibenAufgabe({ ton: e.ton, stellenanzeige: e.stellenanzeige, datum }),
      inhalt: `Lebenslauf:\n${kompakt(e.lebenslauf, 15000)}${
        e.empfaenger ? `\n\nEmpfänger laut Nutzer (hat Vorrang):\n${JSON.stringify(e.empfaenger)}` : ""
      }`,
      schema: anschreibenKiSchema,
      maxTokens: 3000,
    });
    const anschreiben: Anschreiben = {
      id: neueId(),
      lebenslaufId: typeof e.lebenslauf.id === "string" ? e.lebenslauf.id : undefined,
      empfaenger: e.empfaenger?.firma ? e.empfaenger : daten.empfaenger,
      betreff: daten.betreff,
      datum,
      anrede: daten.anrede,
      absaetze: daten.absaetze,
      gruss: daten.gruss,
      ton: e.ton,
      aktualisiert: new Date().toISOString(),
    };
    return { antwort: { anschreiben }, eingabeTokens, ausgabeTokens };
  });
}
