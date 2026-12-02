import { kiJson } from "@/lib/ki/claude";
import { kiJsonRoute, kompakt } from "@/lib/ki/route";
import { feinschliffAufgabe } from "@/ki/aufgaben";
import { feinschliffAnfrageSchema, feinschliffAntwortSchema } from "@/ki/schemas";
import type { Variante } from "@/lib/types";

import { istTestmodus } from "@/lib/testmodus";
import { testFeinschliff } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Buttons „Kürzer“, „Professioneller“, „Passender zur Stellenanzeige“. */
export async function POST(req: Request) {
  if (istTestmodus()) return testFeinschliff(req);
  return kiJsonRoute(req, feinschliffAnfrageSchema, async (e) => {
    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: feinschliffAufgabe({ aktion: e.aktion, abschnitt: e.daten.abschnitt, stellenanzeige: e.stellenanzeige }),
      inhalt: `Aktueller Abschnitt:\n${kompakt(e.daten, 12000)}`,
      schema: feinschliffAntwortSchema,
      maxTokens: 2500,
    });
    const varianten = (daten.varianten as Variante[]).filter((v) => v.daten.abschnitt === e.daten.abschnitt);
    return { antwort: { varianten }, eingabeTokens, ausgabeTokens };
  });
}
