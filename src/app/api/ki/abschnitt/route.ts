import type Anthropic from "@anthropic-ai/sdk";
import { kiJson } from "@/lib/ki/claude";
import { kiJsonRoute, kompakt } from "@/lib/ki/route";
import { textBegrenzen, MAX_ZEICHEN } from "@/lib/ki/begrenzung";
import { abschnittAufgabe } from "@/ki/aufgaben";
import { abschnittAnfrageSchema, abschnittAntwortSchema } from "@/ki/schemas";
import { GRENZEN } from "@/config/produkt";
import type { KiAbschnittAntwort } from "@/lib/types";

import { istTestmodus } from "@/lib/testmodus";
import { testAbschnitt } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Chat pro Abschnitt: liefert eine Rückfrage oder 2 bis 3 Varianten. */
export async function POST(req: Request) {
  if (istTestmodus()) return testAbschnitt(req);
  return kiJsonRoute(req, abschnittAnfrageSchema, async (e) => {
    // Verlauf als Nachrichten, abwechselnd Nutzer und KI; muss mit dem Nutzer enden.
    const nachrichten: Anthropic.MessageParam[] = [];
    for (const n of e.verlauf.slice(-MAX_ZEICHEN.verlauf)) {
      const role = n.rolle === "nutzer" ? "user" : "assistant";
      const text = textBegrenzen(n.text, MAX_ZEICHEN.nachricht);
      const letzte = nachrichten[nachrichten.length - 1];
      if (letzte && letzte.role === role) letzte.content = `${letzte.content}\n${text}`;
      else nachrichten.push({ role, content: text });
    }
    if (nachrichten[0]?.role === "assistant") nachrichten.unshift({ role: "user", content: "(Start)" });
    const letzte = nachrichten.pop();
    if (!letzte || letzte.role !== "user") throw new Error("Verlauf endet nicht mit dem Nutzer");

    const { daten, eingabeTokens, ausgabeTokens } = await kiJson({
      system: abschnittAufgabe({
        abschnitt: e.abschnitt,
        bisherigeDaten: kompakt(e.bisherigeDaten, 8000),
        stellenanzeige: e.stellenanzeige ? textBegrenzen(e.stellenanzeige, MAX_ZEICHEN.stellenanzeige) : undefined,
        rueckfragenBisher: e.rueckfragenBisher,
      }),
      verlauf: nachrichten,
      inhalt: letzte.content,
      schema: abschnittAntwortSchema,
      maxTokens: 2500,
    });

    let antwort = daten as KiAbschnittAntwort;
    // Harte Grenze: nach drei Rückfragen keine weitere zulassen.
    if (antwort.typ === "rueckfrage" && e.rueckfragenBisher >= GRENZEN.maxRueckfragenProAbschnitt) {
      const zweiter = await kiJson({
        system: abschnittAufgabe({
          abschnitt: e.abschnitt,
          bisherigeDaten: kompakt(e.bisherigeDaten, 8000),
          stellenanzeige: e.stellenanzeige,
          rueckfragenBisher: GRENZEN.maxRueckfragenProAbschnitt,
        }),
        verlauf: nachrichten,
        inhalt: letzte.content,
        schema: abschnittAntwortSchema,
        maxTokens: 2500,
      });
      antwort = zweiter.daten as KiAbschnittAntwort;
      if (antwort.typ === "rueckfrage") antwort = { typ: "varianten", hinweis: antwort.frage, varianten: [] };
    }
    // Varianten gehören zum angefragten Abschnitt.
    if (antwort.typ === "varianten") {
      antwort = { ...antwort, varianten: antwort.varianten.filter((v) => v.daten.abschnitt === e.abschnitt) };
    }
    return { antwort, eingabeTokens, ausgabeTokens };
  });
}
