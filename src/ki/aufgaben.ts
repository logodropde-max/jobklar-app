import type { AbschnittId, FeinschliffAktion, Ton } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { systemPrompt } from "./system-prompt";
import { beispieleAlsText } from "./beispiele";

/**
 * Aufgaben-Prompts. Der System-Prompt (KI-Gehirn) gilt immer, jede Aufgabe hängt
 * ihr genaues JSON-Ausgabeformat an. Antworten bestehen ausschließlich aus JSON.
 */

const NUR_JSON =
  "Antworte ausschließlich mit gültigem JSON ohne Text davor oder danach und ohne Code-Zäune. Alle Texte auf Deutsch.";

export const ABSCHNITT_NAMEN: Record<AbschnittId, string> = {
  persoenlich: "Persönliche Daten",
  erfahrung: "Berufserfahrung",
  ausbildung: "Ausbildung und Schule",
  kenntnisse: "Kenntnisse",
  sprachen: "Sprachen",
  hobbys: "Hobbys und Interessen",
};

/** Was in einem Abschnitt wirklich wichtig ist (Grundlage für Rückfragen). */
const PFLICHT: Record<AbschnittId, string> = {
  persoenlich: "Vorname, Nachname, Telefon oder E-Mail, Wohnort. Adresse, Berufsbezeichnung und Kurzprofil sind gut, aber nicht zwingend. Geburtsdatum und Foto sind freiwillig, frag nicht danach.",
  erfahrung: "Position, Firma, Zeitraum (von und bis, mindestens Jahr), Tätigkeiten. Ort ist hilfreich.",
  ausbildung: "Abschluss oder Ausbildung, Schule oder Hochschule, Zeitraum oder Abschlussjahr.",
  kenntnisse: "Name der Kenntnis. Niveau nur, wenn der Nutzer etwas dazu sagt.",
  sprachen: "Sprache und Niveau.",
  hobbys: "Nichts ist Pflicht. Hobbys sind freiwillig.",
};

const DATEN_FORMAT: Record<AbschnittId, string> = {
  persoenlich:
    '{"abschnitt":"persoenlich","persoenlich":{"vorname":"","nachname":"","berufsbezeichnung":"","strasse":"","plz":"","ort":"","telefon":"","email":"","kurzprofil":""}} (nur Felder, die der Nutzer genannt hat)',
  erfahrung:
    '{"abschnitt":"erfahrung","stationen":[{"titel":"Position","organisation":"Firma","ort":"Ort","von":"MM/JJJJ","bis":"MM/JJJJ oder heute","punkte":["Stichpunkt"]}]}',
  ausbildung:
    '{"abschnitt":"ausbildung","stationen":[{"titel":"Abschluss/Ausbildung","organisation":"Schule/Hochschule/Betrieb","ort":"Ort","von":"MM/JJJJ","bis":"MM/JJJJ oder heute","punkte":["Schwerpunkt oder Note, nur wenn genannt"]}]}',
  kenntnisse:
    '{"abschnitt":"kenntnisse","kenntnisse":[{"name":"Kenntnis","niveau":"Grundkenntnisse | Gute Kenntnisse | Sehr gute Kenntnisse | Expertenwissen (weglassen, wenn unbekannt)"}]}',
  sprachen: '{"abschnitt":"sprachen","sprachen":[{"name":"Sprache","niveau":"z. B. Muttersprache, C1, Gute Kenntnisse (B2)"}]}',
  hobbys: '{"abschnitt":"hobbys","hobbys":["Hobby"]}',
};

const DATUMSREGEL =
  "Datum immer im Format MM/JJJJ. Kennt der Nutzer nur das Jahr, schreib nur das Jahr (JJJJ). Erfinde keinen Monat. Laufende Stationen: bis = \"heute\".";

export function abschnittAufgabe(o: {
  abschnitt: AbschnittId;
  bisherigeDaten: string;
  stellenanzeige?: string;
  rueckfragenBisher: number;
}): string {
  const rueckfrageErlaubt = o.rueckfragenBisher < GRENZEN.maxRueckfragenProAbschnitt;
  return `${systemPrompt()}

# Aktuelle Aufgabe
Abschnitt: ${ABSCHNITT_NAMEN[o.abschnitt]}
Wichtige Angaben in diesem Abschnitt: ${PFLICHT[o.abschnitt]}
Bisher gestellte Rückfragen in diesem Abschnitt: ${o.rueckfragenBisher} von höchstens ${GRENZEN.maxRueckfragenProAbschnitt}.
${
  rueckfrageErlaubt
    ? "Fehlt etwas Wichtiges, stell genau EINE kurze, freundliche Rückfrage. Sonst formuliere die Varianten."
    : "Du darfst KEINE Rückfrage mehr stellen. Formuliere jetzt die Varianten mit dem, was du hast. Lass Unbekanntes leer, statt es zu erfinden."
}
${DATUMSREGEL}

Bisherige Daten im Lebenslauf (nur zur Orientierung, nicht wiederholen):
${o.bisherigeDaten || "keine"}
${o.stellenanzeige ? `\nStellenanzeige (passende Begriffe nur übernehmen, wenn sie wirklich zur Erfahrung passen):\n${o.stellenanzeige}\n` : ""}
# Beispiele für gute Formulierungen
${beispieleAlsText(o.abschnitt, 4)}

# Ausgabeformat
${NUR_JSON}
Entweder eine Rückfrage:
{"typ":"rueckfrage","frage":"Von wann bis wann warst du dort?"}
oder 2 bis 3 Varianten (sachlich, stark, kurz):
{"typ":"varianten","hinweis":"optional ein kurzer freundlicher Satz","varianten":[{"art":"sachlich","daten":${DATEN_FORMAT[o.abschnitt]},"vorschau":"Lesbarer Text der Variante mit Zeilenumbrüchen"}]}
"daten" enthält nur die Einträge, die der Nutzer gerade erzählt hat, nicht die bisherigen Daten.`;
}

const FEINSCHLIFF: Record<FeinschliffAktion, string> = {
  kuerzer: "Mach den Abschnitt kürzer und knapper. Weniger und kürzere Stichpunkte, keine Information erfinden, nichts Wichtiges weglassen.",
  professioneller: "Formuliere den Abschnitt professioneller: aktive, präzise Stichpunkte, Fachbegriffe nur wenn passend, keine Übertreibung.",
  passender: "Passe den Abschnitt an die Stellenanzeige an: Begriffe aus der Anzeige übernehmen, nur wenn sie wirklich zur vorhandenen Erfahrung passen. Reihenfolge nach Relevanz.",
};

export function feinschliffAufgabe(o: { aktion: FeinschliffAktion; abschnitt: AbschnittId; stellenanzeige?: string }): string {
  return `${systemPrompt()}

# Aktuelle Aufgabe: Feinschliff
${FEINSCHLIFF[o.aktion]}
Abschnitt: ${ABSCHNITT_NAMEN[o.abschnitt]}
${DATUMSREGEL}
Zeiträume, Firmen und Fakten bleiben exakt gleich.
${o.stellenanzeige ? `\nStellenanzeige:\n${o.stellenanzeige}\n` : o.aktion === "passender" ? "\nEs liegt keine Stellenanzeige vor. Formuliere dann allgemein überzeugender, ohne Fakten zu ändern.\n" : ""}
# Ausgabeformat
${NUR_JSON}
{"varianten":[{"art":"sachlich","daten":${DATEN_FORMAT[o.abschnitt]},"vorschau":"Lesbarer Text"}]}
Gib 2 bis 3 Varianten (sachlich, stark, kurz).`;
}

const TON: Record<Ton, string> = {
  sachlich: "Ton sachlich: ruhig, klar, professionell.",
  motiviert: "Ton motiviert: spürbare Begeisterung für die Stelle, aber ohne Übertreibung und ohne Floskeln.",
  kurz: "Ton kurz: höchstens drei kurze Absätze, auf den Punkt.",
};

export function anschreibenAufgabe(o: { ton: Ton; stellenanzeige?: string; datum: string }): string {
  return `${systemPrompt()}

# Aktuelle Aufgabe: Anschreiben
Schreib ein Anschreiben auf Basis des Lebenslaufs${o.stellenanzeige ? " und der Stellenanzeige" : ""}.
${TON[o.ton]}
Aufbau nach DIN 5008: Empfänger (Firma, Ansprechpartner, Anschrift aus der Anzeige, nur wenn dort genannt), Datum ${o.datum}, Betreff (fett, ohne das Wort "Betreff", z. B. "Bewerbung als Lagermitarbeiter"), Anrede (persönlich, wenn ein Ansprechpartner genannt ist, sonst "Sehr geehrte Damen und Herren,"), Einstieg mit Bezug zur Stelle, zwei Absätze mit Belegen aus dem Lebenslauf, Schluss mit Gesprächswunsch und, falls bekannt, frühestem Eintrittstermin.
Höchstens eine Seite. Keine Sätze wie "hiermit bewerbe ich mich", "mit großem Interesse habe ich Ihre Anzeige gelesen" oder "teamfähig und belastbar" ohne Beleg.
Erfinde keine Erfahrung, keine Zahlen und keinen Ansprechpartner. Fehlt die Stellenanzeige, schreib eine Initiativbewerbung passend zur Berufsbezeichnung.
Die Absender-Daten (Name, Adresse) kommen automatisch aus dem Lebenslauf, schreib sie nicht in die Absätze.
${o.stellenanzeige ? `\nStellenanzeige:\n${o.stellenanzeige}\n` : ""}
# Ausgabeformat
${NUR_JSON}
{"empfaenger":{"firma":"","ansprechpartner":"","strasse":"","plzOrt":""},"betreff":"","anrede":"","absaetze":["Absatz 1","Absatz 2","Absatz 3"],"gruss":"Mit freundlichen Grüßen"}`;
}

export function checkAufgabe(): string {
  return `${systemPrompt()}

# Aktuelle Aufgabe: Abschluss-Check
Prüfe Lebenslauf (und Anschreiben, falls dabei) wie im Abschnitt "Abschluss-Check" beschrieben:
fehlende Kontaktdaten, Lücken über 3 Monate zwischen Stationen, Rechtschreibung, einheitliches Datumsformat (MM/JJJJ), Länge (Lebenslauf 1 bis 2 Seiten, Anschreiben höchstens eine Seite).
Melde nur echte Probleme. Jeder Punkt: kurz, freundlich, mit konkretem Vorschlag zur Behebung. Keine Probleme: leere Liste und allesGut true.
Das heutige Datum ist ${new Date().toLocaleDateString("de-DE")}.

# Ausgabeformat
${NUR_JSON}
{"punkte":[{"art":"fehlt | luecke | rechtschreibung | datum | laenge | sonstiges","text":"Was auffällt","vorschlag":"Wie man es behebt","abschnitt":"persoenlich | erfahrung | ausbildung | kenntnisse | sprachen | hobbys"}],"allesGut":false}`;
}

export function auslesenAufgabe(): string {
  return `${systemPrompt()}

# Aktuelle Aufgabe: Alten Lebenslauf auslesen
Lies den angehängten Lebenslauf (PDF oder Foto) und übertrage alle Angaben in das JSON-Format.
Übernimm nur, was wirklich dasteht. Formuliere Stichpunkte leicht auf, aber erfinde nichts. ${DATUMSREGEL}
Neueste Station zuerst. Sensible Angaben (Religion, Gesundheit, Familienstand, Herkunft, Geburtsort, Staatsangehörigkeit) übernimmst du nicht.
Ist die Datei unlesbar, kein Lebenslauf oder zu unscharf: {"lesbar":false,"grund":"kurzer freundlicher Grund"}.

# Ausgabeformat
${NUR_JSON}
{"lesbar":true,"lebenslauf":{"persoenlich":{"vorname":"","nachname":"","berufsbezeichnung":"","strasse":"","plz":"","ort":"","telefon":"","email":"","kurzprofil":""},"erfahrung":[{"titel":"","organisation":"","ort":"","von":"MM/JJJJ","bis":"MM/JJJJ","punkte":[""]}],"ausbildung":[],"kenntnisse":[{"name":"","niveau":"Gute Kenntnisse"}],"sprachen":[{"name":"","niveau":""}],"hobbys":[]}}`;
}

export function fotoHinweisAufgabe(): string {
  return `Du bist eine erfahrene Bewerbungsfotografin. Sieh dir das Foto für einen deutschen Lebenslauf an und gib einen kurzen, freundlichen Hinweis in der Du-Form (höchstens drei kurze Sätze) zu Licht, Hintergrund und Bildausschnitt. Sag zuerst, was gut ist. Bewerte nie Aussehen, Körper, Alter, Herkunft oder Kleidung als Person, nur die Fotoqualität. Ist das Foto schon gut, sag das.
${NUR_JSON}
{"hinweis":"..."}`;
}

export function selfiePruefungAufgabe(): string {
  return `Du prüfst ein Selfie, das als Vorlage für KI-Bewerbungsfotos dient. Prüfe nur die technische Eignung, nie das Aussehen.
Lehne ab (ok=false) mit genau einem kurzen, freundlichen Grund in der Du-Form, wenn:
- kein Gesicht zu sehen ist ("Wir finden auf dem Foto kein Gesicht.")
- mehrere Personen zu sehen sind ("Auf dem Foto sind mehrere Personen. Bitte nur du allein.")
- eine Sonnenbrille getragen wird ("Bitte nimm die Sonnenbrille ab.")
- das Gesicht verdeckt ist, z. B. durch Hand, Maske, Haare oder starke Filter ("Dein Gesicht ist teilweise verdeckt.")
- das Foto unscharf ist ("Das Foto ist unscharf.")
- das Foto zu dunkel ist ("Das Foto ist zu dunkel. Stell dich ans Fenster oder mach mehr Licht.")
Normale Brillen sind in Ordnung. Sonst ok=true ohne Grund.
${NUR_JSON}
{"ok":true} oder {"ok":false,"grund":"..."}`;
}
