/**
 * EINZIGE Stelle für alle Platzhalter.
 * Seite, E-Mails, PDFs und der KI-System-Prompt lesen die Werte von hier.
 *
 * Solange ein Wert noch in eckigen Klammern steht, ist er ein Platzhalter.
 * Zum Ersetzen nur den Text zwischen den Anführungszeichen ändern.
 */
export const PRODUKT = {
  /** Name des Produkts. Favorit: Jobklar (Domain und Marke noch nicht geprüft). */
  name: "[PRODUKTNAME]",
  /** Domain ohne https://, z. B. jobklar.de */
  domain: "[DOMAIN]",
  /** Slogan auf der Startseite. Vorschlag: „Deine Bewerbung in Minuten. Jederzeit kündbar.“ */
  slogan: "[SLOGAN]",
  /** Preis Plan „Monatlich“. Vorschlag: 6,99 € */
  preisMonat: "[PREIS_MONAT]",
  /** Preis Plan „3 Monate“ (einmalig, keine Verlängerung). Vorschlag: 14,99 € */
  preis3Monate: "[PREIS_3MONATE]",
  /** Preis für ein zusätzliches Fotoset. Vorschlag: 4,99 € */
  preisFotoset: "[PREIS_FOTOSET]",
  /** Hauptfarbe als Hex-Wert. Grün, von Emre freigegeben. */
  hauptfarbe: "#15803D",
  /** Support-Adresse für Nutzer */
  supportEmail: "[SUPPORT_EMAIL]",
  /** Firmenname und Anschrift (Impressum, Rechnungen, E-Mails) */
  firmennameAdresse: "[FIRMENNAME_ADRESSE]",
} as const;

/** Ersatzwerte, die nur technisch greifen, solange ein Platzhalter noch nicht ersetzt ist
 *  (z. B. braucht CSS eine echte Farbe). Sie ersetzen den Platzhalter nicht inhaltlich. */
export const TECHNISCHE_ERSATZWERTE = {
  hauptfarbe: "#15803D",
  /** Anzeige im Hero-Schriftzug und in der Unterschrift im Fuß, solange PRODUKT.name ein Platzhalter ist. */
  name: "Jobklar",
} as const;

/** Kundenstimmen für die Startseite. Nur echte Stimmen mit Erlaubnis eintragen.
 *  Solange die Liste leer ist, wird der Abschnitt nicht angezeigt. */
export interface Stimme {
  name: string;
  /** z. B. Beruf oder Ort */
  zusatz?: string;
  text: string;
}
export const STIMMEN: Stimme[] = [];

export function istPlatzhalter(wert: string): boolean {
  return /^\[[A-Z0-9_]+\]$/.test(wert.trim());
}

/** Hauptfarbe als gültige CSS-Farbe. */
export function hauptfarbeCss(): string {
  const f = PRODUKT.hauptfarbe;
  return istPlatzhalter(f) || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(f)
    ? TECHNISCHE_ERSATZWERTE.hauptfarbe
    : f;
}

/** Produktname für große Schriftzüge (Hero, Unterschrift im Fuß). Der Platzhalter selbst bleibt Platzhalter. */
export function produktnameAnzeige(): string {
  return istPlatzhalter(PRODUKT.name) ? TECHNISCHE_ERSATZWERTE.name : PRODUKT.name;
}

/** Ersetzt {{schluessel}} in Texten durch Produktwerte. */
export function mitProdukt(text: string): string {
  return text
    .replaceAll("[PRODUKTNAME]", PRODUKT.name)
    .replaceAll("{{name}}", PRODUKT.name)
    .replaceAll("{{domain}}", PRODUKT.domain)
    .replaceAll("{{slogan}}", PRODUKT.slogan)
    .replaceAll("{{preisMonat}}", PRODUKT.preisMonat)
    .replaceAll("{{preis3Monate}}", PRODUKT.preis3Monate)
    .replaceAll("{{preisFotoset}}", PRODUKT.preisFotoset)
    .replaceAll("{{supportEmail}}", PRODUKT.supportEmail)
    .replaceAll("{{firma}}", PRODUKT.firmennameAdresse);
}

/** Technische Grenzen und Fristen (keine Platzhalter, aber zentral). */
export const GRENZEN = {
  kiAnfragenProTagAnonym: Number(process.env.KI_LIMIT_ANONYM ?? 25),
  kiAnfragenProTagKonto: Number(process.env.KI_LIMIT_KONTO ?? 80),
  kiAnfragenProTagAbo: Number(process.env.KI_LIMIT_ABO ?? 250),
  maxRueckfragenProAbschnitt: 3,
  uploadLoeschenNachTagenOhneLogin: 30,
  selfiesLoeschenNachTagen: 7,
  erinnerungTageVorVerlaengerung: 3,
  selfiesMin: 5,
  selfiesMax: 10,
  fotosProDurchgang: 8,
  fotosetsProMonatImAbo: 1,
  maxUploadMb: 10,
} as const;
