import { z } from "zod";
import { kiJson } from "@/lib/ki/claude";
import { kiJsonRoute, kompakt } from "@/lib/ki/route";
import { checkAufgabe } from "@/ki/aufgaben";
import { checkAntwortSchema } from "@/ki/schemas";
import type { KiCheckAntwort } from "@/lib/types";

import { istTestmodus } from "@/lib/testmodus";
import { testCheck } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

const eingabe = z.object({
  lebenslauf: z.record(z.string(), z.unknown()),
  anschreiben: z.record(z.string(), z.unknown()).optional(),
});

/** Abschluss-Check vor dem Download. Eingabe: { lebenslauf, anschreiben? }. */
export async function POST(req: Request) {
  if (istTestmodus()) return testCheck(req);
  return kiJsonRoute(req, eingabe, async (e) => {
    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: checkAufgabe(),
      inhalt: `Lebenslauf:\n${kompakt(e.lebenslauf, 15000)}${e.anschreiben ? `\n\nAnschreiben:\n${kompakt(e.anschreiben, 8000)}` : ""}`,
      schema: checkAntwortSchema,
      maxTokens: 2000,
      modell: "gross",
    });
    const antwort: KiCheckAntwort = { punkte: daten.punkte, allesGut: daten.punkte.length === 0 || daten.allesGut };
    return { antwort, eingabeTokens, ausgabeTokens };
  });
}
