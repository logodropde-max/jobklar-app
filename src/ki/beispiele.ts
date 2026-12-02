import type { AbschnittId } from "@/lib/types";

/**
 * Beispiel-Einträge für die Bewerbungs-KI (Few-Shot).
 * Jede Variante nutzt nur, was in der Eingabe steht. Nichts ist erfunden.
 * Kopfzeile: Position | Firma/Schule, Ort | MM/JJJJ bis MM/JJJJ. Darunter Stichpunkte.
 */
export interface Beispiel {
  id: string;
  abschnitt: AbschnittId;
  zielgruppe: string;
  eingabe: string;
  varianten: { art: "sachlich" | "stark" | "kurz"; text: string }[];
}

export const BEISPIELE: Beispiel[] = [
  {
    id: "kasse-einzelhandel",
    abschnitt: "erfahrung",
    zielgruppe: "Einzelhandel",
    eingabe: "hab bei rewe an der kasse gearbeitet von 2019 bis 2022 in bochum, auch regale eingeräumt und manchmal neue leute eingearbeitet",
    varianten: [
      { art: "sachlich", text: "Kassiererin | REWE, Bochum | 2019 bis 2022\n- Kassieren und Abrechnen der Kasse\n- Einräumen und Auffüllen der Regale\n- Einarbeitung neuer Mitarbeitender" },
      { art: "stark", text: "Kassiererin | REWE, Bochum | 2019 bis 2022\n- Zuverlässige Abwicklung des Kassenbetriebs\n- Warenverräumung und Pflege der Regale\n- Einarbeitung neuer Kolleginnen und Kollegen in die Abläufe" },
      { art: "kurz", text: "Kassiererin | REWE, Bochum | 2019 bis 2022\n- Kasse, Warenverräumung, Einarbeitung neuer Mitarbeitender" },
    ],
  },
  {
    id: "pflege-altenheim",
    abschnitt: "erfahrung",
    zielgruppe: "Pflege",
    eingabe: "pflegehelferin im altenheim st. marien köln seit 03/2021. waschen, essen anreichen, dokumentation am pc, mit angehörigen reden",
    varianten: [
      { art: "sachlich", text: "Pflegehelferin | Altenheim St. Marien, Köln | 03/2021 bis heute\n- Unterstützung bei der Körperpflege\n- Anreichen von Mahlzeiten\n- Pflegedokumentation am PC\n- Gespräche mit Angehörigen" },
      { art: "stark", text: "Pflegehelferin | Altenheim St. Marien, Köln | 03/2021 bis heute\n- Einfühlsame Unterstützung der Bewohner bei der Körperpflege\n- Begleitung bei den Mahlzeiten\n- Sorgfältige Pflegedokumentation am PC\n- Ansprechpartnerin für Angehörige" },
      { art: "kurz", text: "Pflegehelferin | Altenheim St. Marien, Köln | 03/2021 bis heute\n- Grundpflege, Essensbegleitung, Dokumentation, Angehörigengespräche" },
    ],
  },
  {
    id: "lager-staplerschein",
    abschnitt: "erfahrung",
    zielgruppe: "Lager und Logistik",
    eingabe: "lagerarbeiter bei dhl in hamburg 2018-2023, staplerfahren (hab schein), ware annehmen, scanner, kommissionieren",
    varianten: [
      { art: "sachlich", text: "Lagermitarbeiter | DHL, Hamburg | 2018 bis 2023\n- Warenannahme und Erfassung per Handscanner\n- Kommissionierung von Sendungen\n- Bedienung von Gabelstaplern (Staplerschein vorhanden)" },
      { art: "stark", text: "Lagermitarbeiter | DHL, Hamburg | 2018 bis 2023\n- Prüfung und Erfassung eingehender Ware per Handscanner\n- Genaue Kommissionierung nach Auftrag\n- Sicherer Umgang mit Gabelstaplern (Staplerschein)" },
      { art: "kurz", text: "Lagermitarbeiter | DHL, Hamburg | 2018 bis 2023\n- Wareneingang, Scannen, Kommissionierung, Staplerfahren" },
    ],
  },
  {
    id: "gastro-service",
    abschnitt: "erfahrung",
    zielgruppe: "Gastronomie",
    eingabe: "kellnerin im cafe linde münchen, 2 jahre (2021 bis 2023), bestellungen aufnehmen, kasse, wochenende oft allein im service",
    varianten: [
      { art: "sachlich", text: "Servicekraft | Café Linde, München | 2021 bis 2023\n- Aufnahme von Bestellungen und Service am Gast\n- Abrechnung an der Kasse\n- Eigenständige Betreuung des Service an Wochenenden" },
      { art: "stark", text: "Servicekraft | Café Linde, München | 2021 bis 2023\n- Freundlicher und schneller Service am Gast\n- Sichere Kassenabrechnung\n- Alleinige Verantwortung für den Service an Wochenenden" },
      { art: "kurz", text: "Servicekraft | Café Linde, München | 2021 bis 2023\n- Bestellungen, Kasse, Wochenend-Service in Eigenverantwortung" },
    ],
  },
  {
    id: "handwerk-elektriker",
    abschnitt: "erfahrung",
    zielgruppe: "Handwerk",
    eingabe: "elektroniker bei elektro schmitt gmbh in kassel seit 2016, häuser neu verkabeln, zählerschränke, kundendienst, hab nen azubi betreut",
    varianten: [
      { art: "sachlich", text: "Elektroniker | Elektro Schmitt GmbH, Kassel | 2016 bis heute\n- Elektroinstallation in Neubauten\n- Aufbau und Anschluss von Zählerschränken\n- Kundendienst vor Ort\n- Betreuung eines Auszubildenden" },
      { art: "stark", text: "Elektroniker | Elektro Schmitt GmbH, Kassel | 2016 bis heute\n- Komplette Elektroinstallation in Neubauten\n- Fachgerechter Aufbau von Zählerschränken\n- Lösung von Kundenanliegen im Kundendienst\n- Anleitung und Betreuung eines Auszubildenden" },
      { art: "kurz", text: "Elektroniker | Elektro Schmitt GmbH, Kassel | 2016 bis heute\n- Installation, Zählerschränke, Kundendienst, Azubi-Betreuung" },
    ],
  },
  {
    id: "buero-assistenz",
    abschnitt: "erfahrung",
    zielgruppe: "Büro und Verwaltung",
    eingabe: "bürokauffrau bei steuerbüro meier, leipzig, 05/2017-12/2022. telefon, termine machen, post, rechnungen in datev erfassen",
    varianten: [
      { art: "sachlich", text: "Kauffrau für Büromanagement | Steuerbüro Meier, Leipzig | 05/2017 bis 12/2022\n- Telefonzentrale und Terminvergabe\n- Bearbeitung der Ein- und Ausgangspost\n- Erfassung von Rechnungen in DATEV" },
      { art: "stark", text: "Kauffrau für Büromanagement | Steuerbüro Meier, Leipzig | 05/2017 bis 12/2022\n- Erste Ansprechpartnerin am Telefon und Organisation der Termine\n- Zuverlässige Postbearbeitung\n- Genaue Erfassung von Rechnungen in DATEV" },
      { art: "kurz", text: "Kauffrau für Büromanagement | Steuerbüro Meier, Leipzig | 05/2017 bis 12/2022\n- Telefon, Termine, Post, Rechnungserfassung in DATEV" },
    ],
  },
  {
    id: "it-support",
    abschnitt: "erfahrung",
    zielgruppe: "IT",
    eingabe: "IT support bei der stadtverwaltung dortmund seit 2020. tickets bearbeiten, laptops einrichten, user mit passwort probleme, ca 30 tickets am tag",
    varianten: [
      { art: "sachlich", text: "Mitarbeiter IT-Support | Stadtverwaltung Dortmund | 2020 bis heute\n- Bearbeitung von rund 30 Support-Tickets pro Tag\n- Einrichtung von Laptops\n- Hilfe bei Passwort- und Anmeldeproblemen" },
      { art: "stark", text: "Mitarbeiter IT-Support | Stadtverwaltung Dortmund | 2020 bis heute\n- Lösung von rund 30 Support-Anfragen täglich\n- Einrichtung und Übergabe von Laptops\n- Schnelle Hilfe für Mitarbeitende bei Zugangsproblemen" },
      { art: "kurz", text: "Mitarbeiter IT-Support | Stadtverwaltung Dortmund | 2020 bis heute\n- Ca. 30 Tickets täglich, Laptop-Einrichtung, Zugangsprobleme" },
    ],
  },
  {
    id: "erzieher-kita",
    abschnitt: "erfahrung",
    zielgruppe: "Erziehung und Sozialpädagogik",
    eingabe: "erzieher in der kita sonnenschein hamburg seit 08/2019, gruppe mit 20 kindern 3-6 jahre, elterngespräche, portfolio, sprachförderung",
    varianten: [
      { art: "sachlich", text: "Erzieher | Kita Sonnenschein, Hamburg | 08/2019 bis heute\n- Betreuung einer Gruppe mit 20 Kindern von 3 bis 6 Jahren\n- Führen von Elterngesprächen\n- Erstellung von Portfolios\n- Sprachförderung" },
      { art: "stark", text: "Erzieher | Kita Sonnenschein, Hamburg | 08/2019 bis heute\n- Pädagogische Begleitung einer Gruppe mit 20 Kindern (3 bis 6 Jahre)\n- Vertrauensvolle Elterngespräche\n- Dokumentation der Entwicklung in Portfolios\n- Gezielte Sprachförderung im Alltag" },
      { art: "kurz", text: "Erzieher | Kita Sonnenschein, Hamburg | 08/2019 bis heute\n- Gruppe mit 20 Kindern, Elterngespräche, Portfolios, Sprachförderung" },
    ],
  },
  {
    id: "fahrer-kurier",
    abschnitt: "erfahrung",
    zielgruppe: "Fahrer",
    eingabe: "paketfahrer bei hermes subunternehmer in nürnberg 2020-2022 führerschein b, ca 150 pakete am tag, route selber geplant",
    varianten: [
      { art: "sachlich", text: "Paketzusteller | Subunternehmen für Hermes, Nürnberg | 2020 bis 2022\n- Zustellung von rund 150 Paketen pro Tag\n- Eigenständige Planung der Tour\n- Führerschein Klasse B" },
      { art: "stark", text: "Paketzusteller | Subunternehmen für Hermes, Nürnberg | 2020 bis 2022\n- Zuverlässige Zustellung von täglich rund 150 Paketen\n- Selbstständige und effiziente Tourenplanung" },
      { art: "kurz", text: "Paketzusteller | Subunternehmen für Hermes, Nürnberg | 2020 bis 2022\n- Ca. 150 Pakete täglich, eigene Tourenplanung" },
    ],
  },
  {
    id: "reinigung",
    abschnitt: "erfahrung",
    zielgruppe: "Reinigung",
    eingabe: "reinigungskraft in einer arztpraxis in bremen seit 2018 abends, desinfizieren, alleine mit schlüssel",
    varianten: [
      { art: "sachlich", text: "Reinigungskraft | Arztpraxis, Bremen | 2018 bis heute\n- Reinigung und Desinfektion der Praxisräume\n- Eigenständiges Arbeiten in den Abendstunden mit Schlüsselverantwortung" },
      { art: "stark", text: "Reinigungskraft | Arztpraxis, Bremen | 2018 bis heute\n- Gründliche Reinigung und Desinfektion der Praxisräume\n- Vertrauensposition mit eigenem Schlüssel und selbstständiger Arbeit" },
      { art: "kurz", text: "Reinigungskraft | Arztpraxis, Bremen | 2018 bis heute\n- Reinigung, Desinfektion, selbstständig mit Schlüssel" },
    ],
  },
  {
    id: "verkauf-mode",
    abschnitt: "erfahrung",
    zielgruppe: "Verkauf",
    eingabe: "verkäuferin bei h&m frankfurt 2020-2023 kunden beraten, umkleide, deko gemacht, war oft die mit den besten zusatzverkäufen",
    varianten: [
      { art: "sachlich", text: "Verkäuferin | H&M, Frankfurt am Main | 2020 bis 2023\n- Beratung von Kundinnen und Kunden\n- Betreuung des Umkleidebereichs\n- Warenpräsentation und Dekoration" },
      { art: "stark", text: "Verkäuferin | H&M, Frankfurt am Main | 2020 bis 2023\n- Persönliche Kundenberatung mit häufig den besten Zusatzverkäufen im Team\n- Betreuung des Umkleidebereichs\n- Ansprechende Warenpräsentation" },
      { art: "kurz", text: "Verkäuferin | H&M, Frankfurt am Main | 2020 bis 2023\n- Kundenberatung, Zusatzverkäufe, Warenpräsentation" },
    ],
  },
  {
    id: "ingenieur",
    abschnitt: "erfahrung",
    zielgruppe: "Ingenieurwesen",
    eingabe: "konstrukteur maschinenbau bei krones in neutraubling 2015 bis 2024, cad mit solidworks, abstimmung mit fertigung, projekte bis 200k budget verantwortet",
    varianten: [
      { art: "sachlich", text: "Konstrukteur Maschinenbau | Krones AG, Neutraubling | 2015 bis 2024\n- Konstruktion mit SolidWorks\n- Abstimmung mit der Fertigung\n- Budgetverantwortung für Projekte bis 200.000 €" },
      { art: "stark", text: "Konstrukteur Maschinenbau | Krones AG, Neutraubling | 2015 bis 2024\n- Konstruktion von Baugruppen in SolidWorks\n- Enge Abstimmung mit der Fertigung für reibungslose Umsetzung\n- Verantwortung für Projektbudgets bis 200.000 €" },
      { art: "kurz", text: "Konstrukteur Maschinenbau | Krones AG, Neutraubling | 2015 bis 2024\n- SolidWorks, Abstimmung Fertigung, Budgets bis 200.000 €" },
    ],
  },
  {
    id: "student-nebenjob",
    abschnitt: "erfahrung",
    zielgruppe: "Studierende",
    eingabe: "werkstudent im marketing bei einem startup (flinkly) in berlin, 20h die woche, instagram posts, newsletter, seit okt 2023",
    varianten: [
      { art: "sachlich", text: "Werkstudent Marketing | Flinkly, Berlin | 10/2023 bis heute\n- Erstellung von Instagram-Beiträgen\n- Gestaltung von Newslettern\n- 20 Stunden pro Woche" },
      { art: "stark", text: "Werkstudent Marketing | Flinkly, Berlin | 10/2023 bis heute\n- Planung und Erstellung von Instagram-Beiträgen\n- Umsetzung des Newsletters\n- Mitarbeit im Marketing eines Start-ups (20 Std./Woche)" },
      { art: "kurz", text: "Werkstudent Marketing | Flinkly, Berlin | 10/2023 bis heute\n- Instagram, Newsletter (20 Std./Woche)" },
    ],
  },
  {
    id: "quereinsteiger-gastro-zu-buero",
    abschnitt: "erfahrung",
    zielgruppe: "Quereinsteiger",
    eingabe: "war 8 jahre schichtleiter bei mcdonalds in essen (2015-2023), dienstpläne, team von 12, bestellungen beim lieferanten, will jetzt ins büro",
    varianten: [
      { art: "sachlich", text: "Schichtleiter | McDonald's, Essen | 2015 bis 2023\n- Führung eines Teams mit 12 Mitarbeitenden\n- Erstellung von Dienstplänen\n- Bestellungen bei Lieferanten" },
      { art: "stark", text: "Schichtleiter | McDonald's, Essen | 2015 bis 2023\n- Führung und Einsatzplanung eines 12-köpfigen Teams\n- Organisation der Dienstpläne\n- Warenbestellung und Abstimmung mit Lieferanten\n(Übertragbar ins Büro: Planung, Organisation, Verantwortung)" },
      { art: "kurz", text: "Schichtleiter | McDonald's, Essen | 2015 bis 2023\n- Teamführung (12), Dienstpläne, Warenbestellung" },
    ],
  },
  {
    id: "luecke-familienzeit",
    abschnitt: "erfahrung",
    zielgruppe: "Lücke",
    eingabe: "von 2020 bis 2023 war ich zuhause mit meinen kindern, ja schreib familienzeit",
    varianten: [
      { art: "sachlich", text: "Familienzeit | 2020 bis 2023" },
      { art: "stark", text: "Familienzeit | 2020 bis 2023\n- Betreuung und Erziehung der eigenen Kinder" },
      { art: "kurz", text: "Familienzeit | 2020 bis 2023" },
    ],
  },
  {
    id: "jobwechsel-zeitarbeit",
    abschnitt: "erfahrung",
    zielgruppe: "Viele Jobwechsel",
    eingabe: "2021-2023 über zeitarbeit (randstad) bei verschiedenen firmen produktionshelfer gewesen, maschinen bestücken, qualitätskontrolle",
    varianten: [
      { art: "sachlich", text: "Produktionshelfer | Randstad (Zeitarbeit), Einsätze in verschiedenen Unternehmen | 2021 bis 2023\n- Bestückung von Maschinen\n- Qualitätskontrolle" },
      { art: "stark", text: "Produktionshelfer | Randstad (Zeitarbeit) | 2021 bis 2023\n- Schnelle Einarbeitung in wechselnden Betrieben\n- Bestückung von Produktionsmaschinen\n- Qualitätskontrolle der Teile" },
      { art: "kurz", text: "Produktionshelfer | Randstad (Zeitarbeit) | 2021 bis 2023\n- Maschinenbestückung, Qualitätskontrolle" },
    ],
  },
  {
    id: "schueler-praktikum",
    abschnitt: "erfahrung",
    zielgruppe: "Schüler",
    eingabe: "schulpraktikum 2 wochen in der autowerkstatt kfz becker in dresden letztes jahr (märz 2024), reifen gewechselt und zugeschaut",
    varianten: [
      { art: "sachlich", text: "Schulpraktikum | Kfz Becker, Dresden | 03/2024 (2 Wochen)\n- Mithilfe beim Reifenwechsel\n- Einblick in den Werkstattalltag" },
      { art: "stark", text: "Schulpraktikum | Kfz Becker, Dresden | 03/2024 (2 Wochen)\n- Praktische Mitarbeit beim Reifenwechsel\n- Kennenlernen der Arbeitsabläufe in einer Kfz-Werkstatt" },
      { art: "kurz", text: "Schulpraktikum | Kfz Becker, Dresden | 03/2024\n- Reifenwechsel, Werkstattalltag" },
    ],
  },
  {
    id: "ehrenamt-fussball",
    abschnitt: "erfahrung",
    zielgruppe: "Ehrenamt",
    eingabe: "ich trainiere seit 2022 ehrenamtlich die e-jugend beim sv blau-weiß in mainz, 2x die woche",
    varianten: [
      { art: "sachlich", text: "Ehrenamtlicher Jugendtrainer | SV Blau-Weiß, Mainz | 2022 bis heute\n- Training der E-Jugend zweimal pro Woche" },
      { art: "stark", text: "Ehrenamtlicher Jugendtrainer | SV Blau-Weiß, Mainz | 2022 bis heute\n- Planung und Leitung des Trainings der E-Jugend, zweimal wöchentlich" },
      { art: "kurz", text: "Jugendtrainer (ehrenamtlich) | SV Blau-Weiß, Mainz | 2022 bis heute" },
    ],
  },
  {
    id: "azubi-ausbildung",
    abschnitt: "ausbildung",
    zielgruppe: "Azubi",
    eingabe: "mach grad ausbildung zum kaufmann im einzelhandel bei edeka in stuttgart, angefangen 08/2023, berufsschule gut",
    varianten: [
      { art: "sachlich", text: "Ausbildung zum Kaufmann im Einzelhandel | EDEKA, Stuttgart | 08/2023 bis heute\n- Berufsschule mit guten Leistungen" },
      { art: "stark", text: "Ausbildung zum Kaufmann im Einzelhandel | EDEKA, Stuttgart | 08/2023 bis heute\n- Gute Leistungen in der Berufsschule" },
      { art: "kurz", text: "Ausbildung Kaufmann im Einzelhandel | EDEKA, Stuttgart | 08/2023 bis heute" },
    ],
  },
  {
    id: "schule-realschule",
    abschnitt: "ausbildung",
    zielgruppe: "Schüler",
    eingabe: "realschule am park in hannover, abschluss sommer 2025 erwartet, lieblingsfächer mathe und informatik",
    varianten: [
      { art: "sachlich", text: "Realschulabschluss (voraussichtlich Sommer 2025) | Realschule am Park, Hannover\n- Lieblingsfächer: Mathematik, Informatik" },
      { art: "stark", text: "Realschulabschluss (voraussichtlich Sommer 2025) | Realschule am Park, Hannover\n- Besonderes Interesse an Mathematik und Informatik" },
      { art: "kurz", text: "Realschule am Park, Hannover | Abschluss voraussichtlich Sommer 2025" },
    ],
  },
  {
    id: "auslaendischer-abschluss",
    abschnitt: "ausbildung",
    zielgruppe: "Ausländischer Abschluss",
    eingabe: "bachelor betriebswirtschaft an der uni istanbul 2012-2016. anerkennung hab ich nicht",
    varianten: [
      { art: "sachlich", text: "Bachelor Betriebswirtschaftslehre | Universität Istanbul, Türkei | 2012 bis 2016\n- Hochschulabschluss in Betriebswirtschaftslehre" },
      { art: "stark", text: "Bachelor Betriebswirtschaftslehre | Universität Istanbul, Türkei | 2012 bis 2016\n- Vierjähriges Hochschulstudium, vergleichbar mit einem deutschen Bachelor in BWL" },
      { art: "kurz", text: "Bachelor BWL | Universität Istanbul, Türkei | 2012 bis 2016" },
    ],
  },
  {
    id: "studium-sozialpaedagogik",
    abschnitt: "ausbildung",
    zielgruppe: "Erziehung und Sozialpädagogik",
    eingabe: "fachschule sozialpädagogik pinneberg, staatl. anerkannter erzieher, 2021 bis 2024",
    varianten: [
      { art: "sachlich", text: "Ausbildung zum staatlich anerkannten Erzieher | Fachschule für Sozialpädagogik, Pinneberg | 2021 bis 2024" },
      { art: "stark", text: "Staatlich anerkannter Erzieher | Fachschule für Sozialpädagogik, Pinneberg | 2021 bis 2024" },
      { art: "kurz", text: "Staatl. anerkannter Erzieher | Fachschule Sozialpädagogik, Pinneberg | 2021 bis 2024" },
    ],
  },
  {
    id: "kenntnisse-buero",
    abschnitt: "kenntnisse",
    zielgruppe: "Büro",
    eingabe: "word excel gut, sap bisschen, 10 finger schreiben, führerschein b",
    varianten: [
      { art: "sachlich", text: "- Microsoft Word: Gute Kenntnisse\n- Microsoft Excel: Gute Kenntnisse\n- SAP: Grundkenntnisse\n- Zehnfingersystem\n- Führerschein Klasse B" },
      { art: "stark", text: "- MS Office (Word, Excel): Gute Kenntnisse\n- SAP: Grundkenntnisse\n- Sicheres Schreiben im Zehnfingersystem\n- Führerschein Klasse B" },
      { art: "kurz", text: "- Word, Excel (gut), SAP (Grundkenntnisse), Zehnfingersystem, Führerschein B" },
    ],
  },
  {
    id: "sprachen",
    abschnitt: "sprachen",
    zielgruppe: "Sprachen",
    eingabe: "türkisch muttersprache, deutsch fließend hab c1 zertifikat, englisch so schulenglisch",
    varianten: [
      { art: "sachlich", text: "- Türkisch: Muttersprache\n- Deutsch: Verhandlungssicher (C1, Zertifikat)\n- Englisch: Grundkenntnisse (Schulenglisch)" },
      { art: "stark", text: "- Türkisch: Muttersprache\n- Deutsch: Fließend in Wort und Schrift (C1-Zertifikat)\n- Englisch: Schulkenntnisse" },
      { art: "kurz", text: "Türkisch (Muttersprache), Deutsch (C1), Englisch (Schulkenntnisse)" },
    ],
  },
  {
    id: "persoenlich-kurzprofil",
    abschnitt: "persoenlich",
    zielgruppe: "Persönliche Daten",
    eingabe: "ich bin anna schulz, wohne in der gartenstr 5, 24103 kiel, 0171 2345678, anna.schulz@mail.de. bin gelernte zahnmedizinische fachangestellte mit 6 jahren erfahrung",
    varianten: [
      { art: "sachlich", text: "Anna Schulz | Zahnmedizinische Fachangestellte\nGartenstraße 5, 24103 Kiel | 0171 2345678 | anna.schulz@mail.de\nKurzprofil: Gelernte Zahnmedizinische Fachangestellte mit 6 Jahren Berufserfahrung." },
      { art: "stark", text: "Anna Schulz | Zahnmedizinische Fachangestellte\nGartenstraße 5, 24103 Kiel | 0171 2345678 | anna.schulz@mail.de\nKurzprofil: Zahnmedizinische Fachangestellte mit 6 Jahren Praxiserfahrung." },
      { art: "kurz", text: "Anna Schulz | ZFA mit 6 Jahren Berufserfahrung\nGartenstraße 5, 24103 Kiel | 0171 2345678 | anna.schulz@mail.de" },
    ],
  },
  {
    id: "hobbys",
    abschnitt: "hobbys",
    zielgruppe: "Hobbys",
    eingabe: "zocken, fitnessstudio 3x die woche, kochen für freunde",
    varianten: [
      { art: "sachlich", text: "- Fitness (dreimal pro Woche)\n- Kochen\n- Videospiele" },
      { art: "stark", text: "- Regelmäßiges Training im Fitnessstudio (dreimal wöchentlich)\n- Kochen für Freunde\n- Videospiele" },
      { art: "kurz", text: "Fitness, Kochen, Videospiele" },
    ],
  },
];

/** Bis zu `max` Beispiele für einen Abschnitt, zur Not mit Erfahrungs-Beispielen aufgefüllt. */
export function beispieleFuer(abschnitt: AbschnittId, max = 4): Beispiel[] {
  const passend = BEISPIELE.filter((b) => b.abschnitt === abschnitt);
  const rest = BEISPIELE.filter((b) => b.abschnitt !== abschnitt && b.abschnitt === "erfahrung");
  return [...passend, ...rest].slice(0, max);
}

/** Beispiele als Text-Block für den Prompt. */
export function beispieleAlsText(abschnitt: AbschnittId, max = 4): string {
  return beispieleFuer(abschnitt, max)
    .map(
      (b) =>
        `Eingabe: "${b.eingabe}"\n` +
        b.varianten.map((v) => `[${v.art}]\n${v.text}`).join("\n"),
    )
    .join("\n\n---\n\n");
}
