import type { Anschreiben, Lebenslauf } from "@/lib/types";

/** Beispieldaten für die Startseite und Tests. Erfundene Person, keine echten Daten. */
export const BEISPIEL_LEBENSLAUF: Lebenslauf = {
  id: "beispiel",
  titel: "Beispiel",
  persoenlich: {
    vorname: "Lena",
    nachname: "Hoffmann",
    berufsbezeichnung: "Kauffrau im Einzelhandel",
    strasse: "Lindenstraße 12",
    plz: "50667",
    ort: "Köln",
    telefon: "0151 23456789",
    email: "lena.hoffmann@beispiel.de",
    kurzprofil:
      "Kauffrau im Einzelhandel mit vier Jahren Erfahrung in Beratung und Verkauf. Ich behalte auch an vollen Tagen den Überblick und sorge dafür, dass Kunden gern wiederkommen.",
  },
  erfahrung: [
    {
      id: "e1",
      titel: "Verkäuferin und stellvertretende Filialleitung",
      organisation: "Modehaus Berger GmbH",
      ort: "Köln",
      von: "08/2022",
      bis: "heute",
      punkte: [
        "Beratung von täglich rund 60 Kundinnen und Kunden",
        "Vertretung der Filialleitung an zwei Tagen pro Woche",
        "Einarbeitung von drei neuen Auszubildenden",
        "Planung der Warenpräsentation nach Saison",
      ],
    },
    {
      id: "e2",
      titel: "Verkäuferin",
      organisation: "Drogeriemarkt Sonne",
      ort: "Bonn",
      von: "08/2020",
      bis: "07/2022",
      punkte: ["Kassieren und Abrechnung der Tageskasse", "Annahme und Kontrolle von Lieferungen", "Pflege der Regale und Aktionsflächen"],
    },
  ],
  ausbildung: [
    {
      id: "a1",
      titel: "Ausbildung zur Kauffrau im Einzelhandel",
      organisation: "Drogeriemarkt Sonne / Berufskolleg Bonn",
      ort: "Bonn",
      von: "08/2017",
      bis: "07/2020",
      punkte: ["Abschluss vor der IHK, Note 2,1"],
    },
    {
      id: "a2",
      titel: "Fachoberschulreife",
      organisation: "Gesamtschule Bonn-Beuel",
      ort: "Bonn",
      von: "08/2011",
      bis: "06/2017",
      punkte: [],
    },
  ],
  kenntnisse: [
    { id: "k1", name: "Kassensysteme (SAP Retail)", niveau: "Sehr gute Kenntnisse" },
    { id: "k2", name: "Warenwirtschaft", niveau: "Gute Kenntnisse" },
    { id: "k3", name: "MS Office", niveau: "Gute Kenntnisse" },
    { id: "k4", name: "Visual Merchandising", niveau: "Gute Kenntnisse" },
  ],
  sprachen: [
    { id: "s1", name: "Deutsch", niveau: "Muttersprache" },
    { id: "s2", name: "Englisch", niveau: "Gute Kenntnisse (B2)" },
  ],
  hobbys: ["Laufen", "Nähen", "Ehrenamt im Tierheim"],
  design: { vorlage: "modern", farbe: "#1E5F55", schrift: "lato" },
  aktualisiert: "2026-12-01T10:00:00.000Z",
};

export const BEISPIEL_ANSCHREIBEN: Anschreiben = {
  id: "beispiel-anschreiben",
  lebenslaufId: "beispiel",
  empfaenger: { firma: "Stadtkaufhaus Köln GmbH", ansprechpartner: "Frau Meier", strasse: "Hohe Straße 40", plzOrt: "50667 Köln" },
  betreff: "Bewerbung als Filialleiterin",
  datum: "01.12.2026",
  anrede: "Sehr geehrte Frau Meier,",
  absaetze: [
    "Ihre Anzeige für die Filialleitung hat mich sofort angesprochen. Seit über zwei Jahren vertrete ich die Filialleitung im Modehaus Berger und möchte diese Verantwortung jetzt ganz übernehmen.",
    "Im Modehaus Berger plane ich die Warenpräsentation, arbeite neue Auszubildende ein und halte an vollen Tagen den Laden am Laufen. Dabei habe ich gelernt, wie wichtig ein ruhiges, gut eingespieltes Team für zufriedene Kunden ist.",
    "Gern zeige ich Ihnen in einem persönlichen Gespräch, wie ich Ihr Team unterstützen kann. Ich freue mich auf Ihre Einladung.",
  ],
  gruss: "Mit freundlichen Grüßen",
  ton: "sachlich",
  aktualisiert: "2026-12-01T10:00:00.000Z",
};
