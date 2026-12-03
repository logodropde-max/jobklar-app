/** Texte: Startseite und Einstieg (Du-Ansprache, einfache Sprache, kurze Sätze). */
export const startseite = {
  menue: {
    navLabel: "Hauptmenü",
    logoLabel: "{name}, zur Startseite",
    menue: "Menü",
    zu: "Schließen",
    oeffnen: "Menü öffnen",
    schliessen: "Menü schließen",
    punkte: {
      soGehts: "So geht's",
      vorlagen: "Vorlagen",
      preise: "Preise",
    },
    knopf: "Lebenslauf erstellen",
  },
  hero: {
    // Zwei Zeilen, jede bleibt zusammen.
    titel: ["Deine Bewerbung.", "In 10 Minuten fertig."],
    unterzeile: "Erzähl einfach, was du gemacht hast. Die KI macht daraus Lebenslauf und Anschreiben.",
    knopf: "Lebenslauf erstellen",
    // Auswahl direkt im Hero: ein Klick, und man probiert es sofort aus.
    frage: "Was möchtest du erstellen?",
    wahl: {
      beides: { titel: "Lebenslauf + Anschreiben", text: "Die ganze Bewerbung" },
      lebenslauf: { titel: "Lebenslauf", text: "Nur der Lebenslauf" },
      anschreiben: { titel: "Anschreiben", text: "Nur das Anschreiben" },
    },
    klein: "Kostenlos ausprobieren, ohne Konto",
    fakten: ["In 10 Minuten fertig", "Anschreiben nach DIN 5008", "Daten in der EU"],
  },
  fakten: {
    titel: "Auf einen Blick",
    liste: [
      { kopf: "Schnell fertig", wert: "10 Min.", text: "bis zum fertigen Lebenslauf" },
      { kopf: "Deutsches Format", wert: "DIN 5008", text: "Anschreiben im deutschen Standard" },
      { kopf: "Datenschutz", wert: "EU", text: "Server und Daten in der EU" },
    ],
  },
  beispiel: {
    titel: "So sieht das Ergebnis aus",
    text: "Ein Lebenslauf aus der Vorlage „Modern“. Sechs Vorlagen im deutschen Format stehen dir zur Wahl.",
  },
  schritte: {
    kicker: "So geht's",
    titel: "In drei Schritten fertig",
    // Je Schritt ein kurzer Satz und ein Zusatz (Spracheingabe, Abschluss-Check, Anschreiben).
    liste: [
      { titel: "Erzählen", text: "Schreib locker, was du gemacht hast. Die KI fragt nach, wenn etwas fehlt.", zusatz: "Geht auch per Spracheingabe" },
      { titel: "Vorlage wählen", text: "Such dir eine von sechs Vorlagen aus. Du siehst sofort, wie es aussieht.", zusatz: "Der Abschluss-Check findet Lücken" },
      { titel: "Herunterladen", text: "Lad deinen Lebenslauf als sauberes PDF herunter. Fertig.", zusatz: "Auf Wunsch mit Anschreiben" },
    ],
  },
  funktionen: {
    kicker: "Funktionen",
    titel: "Alles drin für deine Bewerbung",
    text: "Vom ersten Satz bis zum fertigen PDF. Ohne Vorkenntnisse.",
    liste: [
      { titel: "Erzähl-Chat mit Rückfragen", text: "Du erzählst locker, was du gemacht hast. Fehlt etwas Wichtiges, fragt die KI kurz nach." },
      { titel: "Spracheingabe", text: "Keine Lust zu tippen? Sprich einfach drauflos, wenn dein Browser das unterstützt." },
      { titel: "Abschluss-Check", text: "Zum Schluss ein Blick auf Lücken, Tippfehler und unklare Stellen. Mit konkreten Vorschlägen." },
      { titel: "Anschreiben in drei Tönen", text: "Sachlich, motiviert oder kurz. Immer im Aufbau nach DIN 5008." },
      { titel: "Sechs Vorlagen mit Live-Vorschau", text: "Du siehst sofort, wie dein Lebenslauf aussieht. Wechseln geht mit einem Klick." },
      { titel: "Bewerbungsfotos aus Selfies", text: "Aus ein paar Selfies werden natürliche Bewerbungsfotos. Du bleibst erkennbar." },
    ],
  },
  rad: {
    kicker: "Vorlagen",
    titel: "Sechs Vorlagen. Eine passt zu dir.",
    text: "Dreh am Rad und sieh dir jede Vorlage mit einem Beispiel an. Wechseln kannst du später jederzeit.",
    radLabel: "Vorlage auswählen",
    hinweis: "Ziehen, klicken oder Pfeiltasten nutzen.",
    zurueck: "Vorherige Vorlage",
    weiter: "Nächste Vorlage",
    zaehler: "{nr} von {anzahl}",
    ansage: "Vorlage {name}, {nr} von {anzahl}",
    vorschauLabel: "Beispiel-Lebenslauf in der Vorlage {name}",
  },
  /** Abschnitt „Vorlagen“: einfaches Raster. Ein Klick startet mit dieser Vorlage. */
  vorlagen: {
    kicker: "Vorlagen",
    titel: "Such dir eine Vorlage aus",
    text: "Ein Klick, und du startest mit dieser Vorlage. Wechseln kannst du später jederzeit.",
    waehlen: "Mit dieser Vorlage starten",
    label: "Vorlage {name}: {beschreibung} Mit dieser Vorlage starten.",
  },
  vorteile: {
    titel: "Warum das einfacher ist",
    liste: [
      { titel: "Nichts erfunden", text: "Keine Floskeln, nichts aufgeblasen. Deine Erfahrung, klar formuliert." },
      { titel: "Deutsches Format", text: "Lebenslauf im üblichen Aufbau, Anschreiben nach DIN 5008." },
      { titel: "Passt zur Stelle", text: "Füg die Stellenanzeige ein. Passende Begriffe kommen rein, wenn sie zu dir passen." },
      { titel: "Bewerbungsfotos", text: "Aus ein paar Selfies werden natürliche Bewerbungsfotos. Du bleibst erkennbar." },
    ],
  },
  /** Eine einzige Preiskarte. Fragen zu Abo und Kündigung stehen in den häufigen Fragen. */
  preise: {
    titel: "Ein Preis. Ohne Haken.",
    text: "Erstellen und Vorschau sind kostenlos. Du zahlst erst, wenn du dein PDF herunterlädst.",
    karte: {
      name: "Alles drin",
      preis: "{{preisMonat}}",
      einheit: "pro Monat, monatlich kündbar",
      punkte: ["Lebenslauf und Anschreiben als PDF", "Alle 6 Vorlagen, Farben und Schriften", "KI-Hilfe und Abschluss-Check", "1 Set Bewerbungsfotos pro Monat"],
      knopf: "Lebenslauf erstellen",
      klein: "Kostenlos starten, ohne Konto",
      alternative: "Oder {{preis3Monate}} einmalig für 3 Monate.",
      details: "Alle Preise ansehen",
    },
  },
  faq: {
    titel: "Häufige Fragen",
    liste: [
      {
        frage: "Was kostet das?",
        antwort:
          "Erstellen und Vorschau sind kostenlos. Den PDF-Download gibt es im Abo: {{preisMonat}} im Monat, monatlich kündbar. Oder {{preis3Monate}} einmalig für drei Monate, ohne Verlängerung.",
      },
      {
        frage: "Wie kündige ich?",
        antwort:
          "In deinem Konto auf „Abo kündigen“ tippen und bestätigen. Das sind zwei Klicks. Bis zum Ende des bezahlten Zeitraums kannst du weiter herunterladen.",
      },
      {
        frage: "Brauche ich ein Konto?",
        antwort: "Zum Ausprobieren nicht. Ein Konto brauchst du erst zum Speichern oder Herunterladen. Die Anmeldung geht per E-Mail-Link oder mit Google.",
      },
      { frage: "Erfindet die KI etwas dazu?", antwort: "Nein. Sie formuliert nur, was du erzählst. Fehlt etwas Wichtiges, fragt sie nach." },
      {
        frage: "Wo liegen meine Daten?",
        antwort: "Auf Servern in der EU. Wir setzen keine Werbe-Cookies. Du kannst alle Daten jederzeit mit einem Klick löschen.",
      },
      {
        frage: "Wie funktionieren die Bewerbungsfotos?",
        antwort:
          "Du lädst 5 bis 10 Selfies hoch und wählst Stil, Kleidung und Hintergrund. Nach ein paar Minuten bekommst du natürliche Fotos. Deine Selfies löschen wir nach spätestens 7 Tagen. Wir nutzen sie nie zum Training.",
      },
      {
        frage: "Was passiert, wenn mein Abo endet?",
        antwort: "Deine Daten bleiben erhalten. Nur der Download ist gesperrt, bis du wieder ein Abo hast.",
      },
    ],
  },
  schluss: {
    titel: "Bereit für deine Bewerbung?",
    text: "Fang einfach an. Es dauert nur ein paar Minuten.",
  },
  einstieg: {
    titel: "Was brauchst du?",
    text: "Tippe auf eine Karte. Dann geht es direkt los.",
    ziele: {
      lebenslauf: { titel: "Lebenslauf", text: "Nur den Lebenslauf" },
      anschreiben: { titel: "Anschreiben", text: "Nur das Anschreiben" },
      beides: { titel: "Beides", text: "Lebenslauf und Anschreiben" },
    },
    uploadLaeuft: "Wird gelesen …",
    uploadOk: "Fertig. Deine Angaben sind übernommen. Schau kurz drüber.",
    uploadUnlesbar: "Wir konnten die Datei leider nicht lesen. Kein Problem: Erzähl einfach, was du gemacht hast.",
    uploadZuGross: "Die Datei ist zu groß. Bitte nimm eine Datei bis {mb} MB.",
    uploadTyp: "Bitte lade eine PDF-Datei oder ein Foto (JPG oder PNG) hoch.",
    weitermachen: "Du hast schon angefangen.",
    weitermachenKnopf: "Weitermachen",
    neuHinweis: "Eine Karte startet neu und ersetzt deinen bisherigen Entwurf auf diesem Gerät.",
  },
} as const;
