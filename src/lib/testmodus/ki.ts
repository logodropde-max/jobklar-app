import { BEISPIELE } from "@/ki/beispiele";
import { BEISPIEL_ANSCHREIBEN, BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import {
  abschnittAnfrageSchema,
  abschnittAntwortSchema,
  anschreibenAnfrageSchema,
  anschreibenKiSchema,
  auslesenAntwortSchema,
  checkAntwortSchema,
  feinschliffAnfrageSchema,
  feinschliffAntwortSchema,
  fotoHinweisSchema,
} from "@/ki/schemas";
import { heuteDe, neueId } from "@/lib/leer";
import { testWarten } from "@/lib/testmodus";
import type { AbschnittDaten, AbschnittId, Anschreiben, CheckPunkt, KiAuslesenAntwort, KiCheckAntwort, Station, Ton, Variante } from "@/lib/types";

/**
 * Beispielantworten der KI für den Testmodus. Gleiches Format wie die echten Antworten
 * (geprüft mit denselben Zod-Schemas), gebaut aus src/ki/beispiele.ts und src/vorlagen/beispiel.ts.
 * Es wird kein KI-Dienst aufgerufen, es entstehen keine Kosten.
 */

const ARTEN = ["sachlich", "stark", "kurz"] as const;
const HINWEIS = "Testmodus: Das sind Beispiel-Formulierungen. Mit echter KI entstehen sie aus deinen Angaben.";

const RUECKFRAGEN: Record<AbschnittId, string> = {
  persoenlich: "Danke! Unter welcher Telefonnummer und welcher E-Mail-Adresse bist du erreichbar?",
  erfahrung: "Von wann bis wann warst du dort? Und was waren deine zwei oder drei wichtigsten Aufgaben?",
  ausbildung: "In welchem Jahr hast du abgeschlossen, und an welcher Schule oder in welchem Betrieb?",
  kenntnisse: "Wie gut kannst du das jeweils: Grundkenntnisse, gut oder sehr gut?",
  sprachen: "Wie gut sprichst du die Sprachen jeweils? Zum Beispiel Muttersprache, fließend oder Grundkenntnisse.",
  hobbys: "Machst du davon etwas regelmäßig, zum Beispiel im Verein oder ehrenamtlich?",
};

function ungueltig(): Response {
  return Response.json({ code: "ungueltig", fehler: "Da fehlt noch etwas. Prüf kurz deine Angaben und schick sie noch einmal." }, { status: 400 });
}

async function json(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/** Lesbare Vorschau eines strukturierten Vorschlags. */
export function vorschauText(d: AbschnittDaten): string {
  switch (d.abschnitt) {
    case "persoenlich": {
      const p = d.persoenlich;
      const kopf = [[p.vorname, p.nachname].filter(Boolean).join(" "), p.berufsbezeichnung].filter(Boolean).join(" | ");
      const kontakt = [[p.strasse, [p.plz, p.ort].filter(Boolean).join(" ")].filter(Boolean).join(", "), p.telefon, p.email].filter(Boolean).join(" | ");
      return [kopf, kontakt, p.kurzprofil ? `Kurzprofil: ${p.kurzprofil}` : ""].filter(Boolean).join("\n");
    }
    case "erfahrung":
    case "ausbildung":
      return d.stationen
        .map((s) => {
          const ort = [s.organisation, s.ort].filter(Boolean).join(", ");
          const zeit = [s.von, s.bis].filter(Boolean).join(" bis ");
          return [[s.titel, ort, zeit].filter(Boolean).join(" | "), ...s.punkte.map((p) => `- ${p}`)].join("\n");
        })
        .join("\n\n");
    case "kenntnisse":
      return d.kenntnisse.map((k) => `- ${k.name}${k.niveau ? `: ${k.niveau}` : ""}`).join("\n");
    case "sprachen":
      return d.sprachen.map((s) => `- ${s.name}${s.niveau ? `: ${s.niveau}` : ""}`).join("\n");
    case "hobbys":
      return d.hobbys.map((h) => `- ${h}`).join("\n");
  }
}

/** „Position | Firma, Ort | 2019 bis 2022“ plus Stichpunkte aus einem Few-Shot-Beispiel in eine Station umwandeln. */
export function stationAusText(text: string): Station {
  const [kopf, ...rest] = text.split("\n");
  const teile = kopf.split(" | ").map((t) => t.trim());
  const titel = teile[0] ?? "";
  const zeit = teile.length > 1 ? teile[teile.length - 1] : "";
  const mitte = teile.length > 2 ? teile.slice(1, -1).join(", ") : "";
  const komma = mitte.lastIndexOf(", ");
  const [von, bis] = zeit.includes(" bis ") ? zeit.split(" bis ") : [zeit, ""];
  return {
    id: neueId(),
    titel,
    organisation: komma > 0 ? mitte.slice(0, komma) : mitte,
    ort: komma > 0 ? mitte.slice(komma + 2) : undefined,
    von: von.trim(),
    bis: bis.trim(),
    punkte: rest.map((z) => z.replace(/^-\s*/, "").trim()).filter(Boolean),
  };
}

function beispielVarianten(abschnitt: AbschnittId): Variante[] {
  const b = BEISPIEL_LEBENSLAUF;
  const daten = (art: (typeof ARTEN)[number]): AbschnittDaten => {
    const kurz = art === "kurz";
    switch (abschnitt) {
      case "persoenlich": {
        const { kurzprofil, ...ohne } = b.persoenlich;
        return {
          abschnitt,
          persoenlich: kurz
            ? ohne
            : { ...ohne, kurzprofil: art === "stark" ? kurzprofil : "Kauffrau im Einzelhandel mit vier Jahren Erfahrung in Beratung und Verkauf." },
        };
      }
      case "erfahrung":
      case "ausbildung": {
        const id = abschnitt === "erfahrung" ? "kasse-einzelhandel" : "azubi-ausbildung";
        const text = BEISPIELE.find((x) => x.id === id)?.varianten.find((v) => v.art === art)?.text;
        return { abschnitt, stationen: text ? [stationAusText(text)] : (abschnitt === "erfahrung" ? b.erfahrung : b.ausbildung).slice(0, 1) };
      }
      case "kenntnisse":
        return {
          abschnitt,
          kenntnisse: (kurz ? b.kenntnisse.slice(0, 3) : b.kenntnisse).map((k) => ({ ...k, id: neueId(), niveau: kurz ? undefined : k.niveau })),
        };
      case "sprachen":
        return { abschnitt, sprachen: b.sprachen.map((s) => ({ ...s, id: neueId(), niveau: kurz ? s.niveau.replace(/\s*\(.*\)$/, "") : s.niveau })) };
      case "hobbys":
        return { abschnitt, hobbys: kurz ? b.hobbys.slice(0, 2) : art === "stark" ? ["Laufen (zweimal pro Woche)", "Nähen", "Ehrenamt im Tierheim"] : b.hobbys };
    }
  };
  return ARTEN.map((art) => {
    const d = daten(art);
    return { art, daten: d, vorschau: vorschauText(d) };
  });
}

/** /api/ki/abschnitt: erst eine Rückfrage, nach der nächsten Antwort drei Varianten. */
export async function testAbschnitt(req: Request): Promise<Response> {
  const e = abschnittAnfrageSchema.safeParse(await json(req));
  if (!e.success) return ungueltig();
  await testWarten();
  const antwort =
    e.data.rueckfragenBisher === 0
      ? { typ: "rueckfrage" as const, frage: RUECKFRAGEN[e.data.abschnitt] }
      : { typ: "varianten" as const, hinweis: HINWEIS, varianten: beispielVarianten(e.data.abschnitt) };
  return Response.json(abschnittAntwortSchema.parse(antwort));
}

function gekuerzt(d: AbschnittDaten): AbschnittDaten {
  switch (d.abschnitt) {
    case "persoenlich":
      return { ...d, persoenlich: { ...d.persoenlich, kurzprofil: d.persoenlich.kurzprofil?.split(/(?<=[.!?])\s+/)[0] } };
    case "erfahrung":
    case "ausbildung":
      return { ...d, stationen: d.stationen.map((s) => ({ ...s, punkte: s.punkte.slice(0, 2) })) };
    case "kenntnisse":
      return { ...d, kenntnisse: d.kenntnisse.slice(0, Math.max(3, Math.ceil(d.kenntnisse.length / 2))) };
    case "sprachen":
      return d;
    case "hobbys":
      return { ...d, hobbys: d.hobbys.slice(0, Math.max(2, Math.ceil(d.hobbys.length / 2))) };
  }
}

function geschaerft(d: AbschnittDaten): AbschnittDaten {
  const gross = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  if (d.abschnitt === "erfahrung" || d.abschnitt === "ausbildung") {
    return { ...d, stationen: d.stationen.map((s) => ({ ...s, punkte: s.punkte.map((p) => gross(p.trim().replace(/\.$/, ""))) })) };
  }
  if (d.abschnitt === "hobbys") return { ...d, hobbys: d.hobbys.map((h) => gross(h.trim())) };
  return d;
}

/** /api/ki/feinschliff: drei Varianten aus den eigenen Daten des Abschnitts. */
export async function testFeinschliff(req: Request): Promise<Response> {
  const e = feinschliffAnfrageSchema.safeParse(await json(req));
  if (!e.success) return ungueltig();
  await testWarten();
  const d = e.data.daten as AbschnittDaten;
  const liste: AbschnittDaten[] = [d, geschaerft(d), gekuerzt(d)];
  const varianten = ARTEN.map((art, i) => ({ art, daten: liste[i], vorschau: vorschauText(liste[i]) || "(noch leer)" }));
  return Response.json(feinschliffAntwortSchema.parse({ varianten }));
}

const ANSCHREIBEN_TON: Record<Ton, string[]> = {
  sachlich: BEISPIEL_ANSCHREIBEN.absaetze,
  motiviert: [
    "Ihre Anzeige für die Filialleitung hat mich sofort begeistert. Genau diese Aufgabe suche ich: ein Team führen, den Laden voranbringen und jeden Tag für zufriedene Kunden sorgen.",
    "Seit über zwei Jahren vertrete ich die Filialleitung im Modehaus Berger. Ich plane die Warenpräsentation, arbeite neue Auszubildende ein und behalte auch an vollen Tagen den Überblick. Das macht mir große Freude.",
    "Ich bin überzeugt, dass ich gut in Ihr Team passe, und freue mich sehr darauf, Sie persönlich kennenzulernen.",
  ],
  kurz: [
    "Ich bewerbe mich als Filialleiterin. Seit über zwei Jahren vertrete ich die Filialleitung im Modehaus Berger, plane die Warenpräsentation und arbeite neue Auszubildende ein.",
    "Über eine Einladung zum Gespräch freue ich mich.",
  ],
};

/** /api/ki/anschreiben: Beispiel-Anschreiben nach DIN 5008 im gewählten Ton. */
export async function testAnschreiben(req: Request): Promise<Response> {
  const e = anschreibenAnfrageSchema.safeParse(await json(req));
  if (!e.success) return ungueltig();
  await testWarten(900, 1500);
  const daten = anschreibenKiSchema.parse({
    empfaenger: BEISPIEL_ANSCHREIBEN.empfaenger,
    betreff: BEISPIEL_ANSCHREIBEN.betreff,
    anrede: BEISPIEL_ANSCHREIBEN.anrede,
    absaetze: ANSCHREIBEN_TON[e.data.ton],
    gruss: BEISPIEL_ANSCHREIBEN.gruss,
  });
  const anschreiben: Anschreiben = {
    id: neueId(),
    lebenslaufId: typeof e.data.lebenslauf.id === "string" ? e.data.lebenslauf.id : undefined,
    empfaenger: e.data.empfaenger?.firma ? e.data.empfaenger : daten.empfaenger,
    betreff: daten.betreff,
    datum: heuteDe(),
    anrede: e.data.empfaenger?.ansprechpartner ? `Guten Tag ${e.data.empfaenger.ansprechpartner},` : daten.anrede,
    absaetze: daten.absaetze,
    gruss: daten.gruss,
    ton: e.data.ton,
    aktualisiert: new Date().toISOString(),
  };
  return Response.json({ anschreiben });
}

/** /api/ki/check: ein paar nachvollziehbare Hinweise aus den vorhandenen Daten. */
export async function testCheck(req: Request): Promise<Response> {
  const roh = (await json(req)) as { lebenslauf?: Record<string, unknown> } | null;
  if (!roh || typeof roh.lebenslauf !== "object" || !roh.lebenslauf) return ungueltig();
  await testWarten();
  const l = roh.lebenslauf as { persoenlich?: Record<string, string>; erfahrung?: unknown[]; sprachen?: unknown[] };
  const punkte: CheckPunkt[] = [];
  if (!l.persoenlich?.telefon) punkte.push({ art: "fehlt", text: "Deine Telefonnummer fehlt.", vorschlag: "Trag sie bei den persönlichen Daten ein. Viele Firmen rufen lieber kurz an.", abschnitt: "persoenlich" });
  if (!l.persoenlich?.kurzprofil) punkte.push({ art: "fehlt", text: "Du hast noch kein Kurzprofil.", vorschlag: "Zwei Sätze reichen: Wer bist du, und was kannst du besonders gut?", abschnitt: "persoenlich" });
  if (!l.erfahrung?.length) punkte.push({ art: "fehlt", text: "Es steht noch keine Berufserfahrung drin.", vorschlag: "Auch Praktika, Nebenjobs oder Ehrenamt zählen.", abschnitt: "erfahrung" });
  if (!l.sprachen?.length) punkte.push({ art: "fehlt", text: "Sprachen fehlen noch.", vorschlag: "Nenn mindestens deine Muttersprache.", abschnitt: "sprachen" });
  punkte.push({ art: "laenge", text: "Testmodus: Beispiel-Hinweis zur Länge.", vorschlag: "Ein Lebenslauf sollte höchstens zwei Seiten lang sein. Kürze ältere Stationen auf zwei Stichpunkte." });
  const antwort: KiCheckAntwort = checkAntwortSchema.parse({ punkte, allesGut: false });
  return Response.json(antwort);
}

/** /api/ki/auslesen: füllt den Beispiel-Lebenslauf vor. */
export async function testAuslesen(): Promise<Response> {
  await testWarten(900, 1500);
  const { persoenlich, erfahrung, ausbildung, kenntnisse, sprachen, hobbys } = BEISPIEL_LEBENSLAUF;
  const daten = auslesenAntwortSchema.parse({ lesbar: true, lebenslauf: { persoenlich, erfahrung, ausbildung, kenntnisse, sprachen, hobbys } });
  const antwort: KiAuslesenAntwort = {
    lesbar: true,
    lebenslauf: { ...daten.lebenslauf, persoenlich: { vorname: "", nachname: "", ...daten.lebenslauf?.persoenlich } },
  };
  return Response.json(antwort);
}

/** /api/ki/foto-hinweis */
export async function testFotoHinweis(): Promise<Response> {
  await testWarten();
  return Response.json(
    fotoHinweisSchema.parse({ hinweis: "Testmodus: Beispiel-Hinweis. Achte auf Tageslicht von vorn, einen ruhigen Hintergrund und darauf, dass Kopf und Schultern ganz im Bild sind." }),
  );
}

const STELLENANZEIGE = `Filialleitung (m/w/d) in Vollzeit, Stadtkaufhaus Köln GmbH

Wir suchen zum nächstmöglichen Zeitpunkt eine Filialleitung für unser Haus in der Kölner Innenstadt.

Deine Aufgaben
- Führung und Einsatzplanung eines Teams mit 12 Mitarbeitenden
- Verantwortung für Warenpräsentation und Kundenservice
- Einarbeitung neuer Kolleginnen, Kollegen und Auszubildender
- Kassenabschluss und Bestellwesen

Das bringst du mit
- Abgeschlossene Ausbildung im Einzelhandel
- Erste Erfahrung in der Vertretung oder Leitung einer Filiale
- Freude am Umgang mit Kunden und ein ruhiger Kopf an vollen Tagen

Ansprechpartnerin: Frau Meier, Hohe Straße 40, 50667 Köln

(Testmodus: Beispiel-Anzeige, es wurde keine Seite abgerufen.)`;

/** /api/stellenanzeige */
export async function testStellenanzeige(): Promise<Response> {
  await testWarten();
  return Response.json({ text: STELLENANZEIGE });
}
