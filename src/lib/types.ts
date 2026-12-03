/** Datenmodell für Lebenslauf, Anschreiben, Abo und Fotos. Gemeinsame Grundlage aller Teile. */

export type AbschnittId =
  | "persoenlich"
  | "erfahrung"
  | "ausbildung"
  | "kenntnisse"
  | "sprachen"
  | "hobbys";

export const ABSCHNITTE: AbschnittId[] = [
  "persoenlich",
  "erfahrung",
  "ausbildung",
  "kenntnisse",
  "sprachen",
  "hobbys",
];

export interface PersoenlicheDaten {
  vorname: string;
  nachname: string;
  berufsbezeichnung?: string;
  strasse?: string;
  plz?: string;
  ort?: string;
  telefon?: string;
  email?: string;
  geburtsdatum?: string; // freiwillig, in DE unüblich verpflichtend
  linkedin?: string;
  website?: string;
  kurzprofil?: string;
  fotoUrl?: string; // Data-URL (lokal) oder signierte URL
}

export interface Station {
  id: string;
  titel: string; // Position oder Abschluss
  organisation: string; // Firma oder Schule
  ort?: string;
  von: string; // MM/JJJJ
  bis: string; // MM/JJJJ oder "heute"
  punkte: string[]; // Stichpunkte
}

export interface Kenntnis {
  id: string;
  name: string;
  niveau?: "Grundkenntnisse" | "Gute Kenntnisse" | "Sehr gute Kenntnisse" | "Expertenwissen";
}

export interface Sprache {
  id: string;
  name: string;
  niveau: string; // z. B. "Muttersprache", "C1", "Gute Kenntnisse (B2)"
}

export type VorlageId = "klassisch" | "modern" | "kompakt" | "kreativ" | "azubi" | "ohne-foto";
export type SchriftId = "lato" | "ptserif" | "helvetica";

export interface Design {
  vorlage: VorlageId;
  farbe: string; // Hex
  schrift: SchriftId;
}

export interface Lebenslauf {
  id: string;
  titel: string; // interner Name, z. B. "Bewerbung Lidl"
  persoenlich: PersoenlicheDaten;
  erfahrung: Station[];
  ausbildung: Station[];
  kenntnisse: Kenntnis[];
  sprachen: Sprache[];
  hobbys: string[];
  design: Design;
  aktualisiert: string; // ISO
}

export type Ton = "sachlich" | "motiviert" | "kurz";

export interface Anschreiben {
  id: string;
  lebenslaufId?: string;
  empfaenger: { firma: string; ansprechpartner?: string; strasse?: string; plzOrt?: string };
  betreff: string;
  datum: string; // TT.MM.JJJJ
  anrede: string;
  absaetze: string[];
  gruss: string;
  ton: Ton;
  aktualisiert: string;
}

export interface Stellenanzeige {
  quelle: "link" | "text";
  url?: string;
  text: string;
}

export type Ziel = "lebenslauf" | "anschreiben" | "beides";

/** Zustand eines Bewerbungsprojekts im Editor (wird lokal zwischengespeichert). */
export interface Projekt {
  id: string;
  ziel: Ziel;
  stellenanzeige?: Stellenanzeige;
  lebenslauf: Lebenslauf;
  anschreiben?: Anschreiben;
  chat: Partial<Record<AbschnittId, ChatNachricht[]>>;
  /** Schnappschüsse vor KI-Änderungen, für „Rückgängig“ (höchstens die letzten 20). */
  verlauf?: Schnappschuss[];
  aktualisiert: string;
}

/** Stand eines Abschnitts vor und nach einer KI-Änderung. */
export interface Schnappschuss {
  id: string;
  zeit: string;
  abschnitt: AbschnittId;
  vorher: AbschnittDaten;
  nachher: AbschnittDaten;
}

export interface ChatNachricht {
  rolle: "nutzer" | "ki";
  text: string;
  varianten?: Variante[];
  /** Nummer der Variante, die gerade im Lebenslauf steht */
  gewaehlt?: number;
  /** Schnappschuss, mit dem sich diese KI-Änderung zurücknehmen lässt */
  schnappschussId?: string;
  zeit: string;
}

export interface Variante {
  art: "sachlich" | "stark" | "kurz";
  /** Strukturierter Vorschlag, der direkt in den Lebenslauf übernommen werden kann. */
  daten: AbschnittDaten;
  /** Lesbare Vorschau des Vorschlags */
  vorschau: string;
}

export type AbschnittDaten =
  | { abschnitt: "persoenlich"; persoenlich: Partial<PersoenlicheDaten> }
  | { abschnitt: "erfahrung"; stationen: Station[] }
  | { abschnitt: "ausbildung"; stationen: Station[] }
  | { abschnitt: "kenntnisse"; kenntnisse: Kenntnis[] }
  | { abschnitt: "sprachen"; sprachen: Sprache[] }
  | { abschnitt: "hobbys"; hobbys: string[] };

// ---------- API-Verträge (KI) ----------

export interface KiAbschnittAnfrage {
  abschnitt: AbschnittId;
  verlauf: { rolle: "nutzer" | "ki"; text: string }[];
  bisherigeDaten: Partial<Lebenslauf>;
  stellenanzeige?: string;
  rueckfragenBisher: number;
}

export type KiAbschnittAntwort =
  | { typ: "rueckfrage"; frage: string }
  | { typ: "varianten"; hinweis?: string; varianten: Variante[] };

export type FeinschliffAktion = "kuerzer" | "professioneller" | "passender";

export interface KiFeinschliffAnfrage {
  aktion: FeinschliffAktion;
  daten: AbschnittDaten;
  stellenanzeige?: string;
}

export interface KiAnschreibenAnfrage {
  lebenslauf: Lebenslauf;
  stellenanzeige?: string;
  empfaenger?: Anschreiben["empfaenger"];
  ton: Ton;
}

export interface CheckPunkt {
  art: "fehlt" | "luecke" | "rechtschreibung" | "datum" | "laenge" | "sonstiges";
  text: string;
  vorschlag: string;
  abschnitt?: AbschnittId;
  /** Genaues Feld im Editor, z. B. "erfahrung:<id>" (nur lokal, für den Sprung zum Feld) */
  feld?: string;
}

export interface KiCheckAntwort {
  punkte: CheckPunkt[];
  allesGut: boolean;
}

/** Ergebnis beim Auslesen eines alten Lebenslaufs. */
export interface KiAuslesenAntwort {
  lesbar: boolean;
  grund?: string;
  lebenslauf?: Partial<Lebenslauf>;
}

export interface KiFehler {
  fehler: string; // freundliche Meldung mit Lösung
  code: "limit" | "ki_aus" | "zeitueberschreitung" | "ungueltig" | "intern" | "nicht_angemeldet" | "kein_abo";
}

// ---------- Abo ----------

export type AboPlan = "monatlich" | "drei_monate";
export type AboStatus = "aktiv" | "gekuendigt" | "abgelaufen" | "zahlung_offen" | "keins";

export interface AboInfo {
  plan: AboPlan | null;
  status: AboStatus;
  /** bis wann der Download freigeschaltet ist */
  zugangBis: string | null;
  verlaengertAm: string | null; // nur Monatsplan
  kuendbar: boolean;
}

// ---------- Fotos ----------

export type FotoStil = "business" | "modern" | "kreativ";
export type FotoKleidung = "anzug" | "hemd" | "bluse" | "blazer" | "pullover";
export type FotoHintergrund = "hellgrau" | "weiss" | "buero";

export interface SelfiePruefung {
  ok: boolean;
  grund?: string; // z. B. "Sonnenbrille erkannt"
}

export type FotoAuftragStatus = "wartet" | "laeuft" | "fertig" | "fehler";
