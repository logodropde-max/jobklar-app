import { lookup } from "node:dns/promises";
import { z } from "zod";
import { de } from "@/i18n/de";
import { htmlZuText, istPrivateIp, urlPruefen } from "@/lib/ki/stellenanzeige";
import { MAX_ZEICHEN } from "@/lib/ki/begrenzung";

import { istTestmodus } from "@/lib/testmodus";
import { testStellenanzeige } from "@/lib/testmodus/ki";

export const runtime = "nodejs";
export const maxDuration = 20;

const MAX_BYTES = 2 * 1024 * 1024;
const ZEITLIMIT_MS = 10_000;
const fehler = (text: string, status = 400) => Response.json({ fehler: text, code: "ungueltig" }, { status });

async function hostSicher(url: URL): Promise<boolean> {
  try {
    const adressen = await lookup(url.hostname, { all: true });
    return adressen.length > 0 && adressen.every((a) => !istPrivateIp(a.address));
  } catch {
    return false;
  }
}

/** Stellenanzeige per Link holen. Eingabe { url }, Ausgabe { text }. */
export async function POST(req: Request) {
  if (istTestmodus()) return testStellenanzeige();
  const eingabe = z.object({ url: z.string().max(2000) }).safeParse(await req.json().catch(() => null));
  if (!eingabe.success) return fehler(de.ki.stellenanzeige.ungueltigeUrl);
  let url = urlPruefen(eingabe.data.url);
  if (!url) return fehler(de.ki.stellenanzeige.ungueltigeUrl);

  try {
    // Weiterleitungen selbst verfolgen und jedes Ziel prüfen.
    let antwort: Response | null = null;
    for (let i = 0; i < 4; i++) {
      if (!(await hostSicher(url))) return fehler(de.ki.stellenanzeige.fehler);
      antwort = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(ZEITLIMIT_MS),
        headers: { "user-agent": "Mozilla/5.0 (compatible; Bewerbungshelfer/1.0)", accept: "text/html,text/plain" },
      });
      const ziel = antwort.headers.get("location");
      if (antwort.status >= 300 && antwort.status < 400 && ziel) {
        const naechste = urlPruefen(new URL(ziel, url).toString());
        if (!naechste) return fehler(de.ki.stellenanzeige.fehler);
        url = naechste;
        continue;
      }
      break;
    }
    if (!antwort || !antwort.ok || !antwort.body) return fehler(de.ki.stellenanzeige.fehler, 502);
    const typ = antwort.headers.get("content-type") ?? "";
    if (!/text\/html|text\/plain|application\/xhtml/.test(typ)) return fehler(de.ki.stellenanzeige.fehler, 502);

    const reader = antwort.body.getReader();
    const teile: Uint8Array[] = [];
    let groesse = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      groesse += value.length;
      if (groesse > MAX_BYTES) {
        await reader.cancel();
        break;
      }
      teile.push(value);
    }
    const html = new TextDecoder("utf-8").decode(Buffer.concat(teile));
    const text = htmlZuText(html).slice(0, MAX_ZEICHEN.stellenanzeige);
    if (text.length < 200) return fehler(de.ki.stellenanzeige.zuWenig, 422);
    return Response.json({ text });
  } catch {
    return fehler(de.ki.stellenanzeige.fehler, 502);
  }
}
