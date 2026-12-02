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
      fotos: "Bewerbungsfotos",
      preise: "Preise",
      fragen: "Fragen",
      anmelden: "Anmelden",
    },
  },
  hero: {
    kicker: "Lebenslauf und Anschreiben",
    // Die Überschrift ist der Slogan aus der Konfiguration.
    unterzeile: "Erzähl einfach, was du gemacht hast. Wir machen den Rest. Ohne starre Formulare und ohne Abo-Falle.",
    knopf: "Kostenlos starten",
    klein: "Ohne Konto loslegen. Ein Konto brauchst du erst beim Speichern.",
    beispielZeigen: "Beispiel ansehen",
    // Ergänzt den Schriftzug in der Hauptüberschrift (nur für Vorlesegeräte und Suchmaschinen).
    h1Zusatz: "Lebenslauf und Anschreiben in wenigen Minuten",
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
    titel: "In drei Schritten fertig",
    kicker: "So geht's",
    text: "Du brauchst kein Formular und keine Vorlage aus dem Netz. Du erzählst, wir bringen es in Form.",
    // Kurze Vorteile je Schritt, gleiche Reihenfolge wie die Liste darunter.
    vorteile: [
      ["Tippen oder einsprechen", "Rückfragen statt Formulare", "Nichts wird erfunden"],
      ["Zwei bis drei Varianten pro Abschnitt", "Alles bleibt änderbar", "Abschluss-Check findet Lücken"],
      ["Sechs Vorlagen im deutschen Format", "Live-Vorschau vor dem Download", "Anschreiben nach DIN 5008"],
    ],
    liste: [
      { titel: "Erzählen", text: "Schreib oder sprich locker, was du gemacht hast. Die KI fragt nach, wenn etwas fehlt." },
      { titel: "Auswählen", text: "Du bekommst zwei bis drei gute Formulierungen und nimmst die, die zu dir passt." },
      { titel: "Herunterladen", text: "Vorlage wählen, Vorschau ansehen, sauberes PDF herunterladen. Fertig." },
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
  vorteile: {
    titel: "Warum das einfacher ist",
    liste: [
      { titel: "Nichts erfunden", text: "Keine Floskeln, nichts aufgeblasen. Deine Erfahrung, klar formuliert." },
      { titel: "Deutsches Format", text: "Lebenslauf im üblichen Aufbau, Anschreiben nach DIN 5008." },
      { titel: "Passt zur Stelle", text: "Füg die Stellenanzeige ein. Passende Begriffe kommen rein, wenn sie zu dir passen." },
      { titel: "Bewerbungsfotos", text: "Aus ein paar Selfies werden natürliche Bewerbungsfotos. Du bleibst erkennbar." },
    ],
  },
  preise: {
    titel: "Klare Preise",
    text: "Erstellen und Vorschau sind kostenlos. Für den PDF-Download brauchst du ein Abo.",
    monat: {
      name: "Monatlich",
      preis: "{{preisMonat}}",
      einheit: "pro Monat",
      punkte: ["Monatlich kündbar", "Kündigung mit zwei Klicks", "Erinnerung 3 Tage vor jeder Verlängerung", "1 Fotoset pro Monat"],
    },
    drei: {
      name: "3 Monate",
      preis: "{{preis3Monate}}",
      einheit: "einmalig für 3 Monate",
      punkte: ["Keine automatische Verlängerung", "Nichts zu kündigen", "1 Fotoset pro Monat"],
    },
    hinweis: "Keine versteckte Testphase. Keine Abrechnung alle vier Wochen.",
    knopf: "Alle Details zu den Preisen",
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
    titel: "Was möchtest du erstellen?",
    ziele: {
      lebenslauf: { titel: "Lebenslauf", text: "Nur den Lebenslauf" },
      anschreiben: { titel: "Anschreiben", text: "Nur das Anschreiben" },
      beides: { titel: "Beides", text: "Lebenslauf und Anschreiben" },
    },
    stelleTitel: "Hast du eine Stellenanzeige?",
    stelleText: "Optional. Dann passen wir Formulierungen und Anschreiben an die Stelle an.",
    stelleLink: "Link",
    stelleTextTab: "Text einfügen",
    stelleLinkPlatzhalter: "https://…",
    stelleTextPlatzhalter: "Kopier hier den Text der Stellenanzeige hinein.",
    stelleLaden: "Anzeige laden",
    stelleGeladen: "Anzeige geladen. Du kannst den Text noch anpassen.",
    stelleFehler: "Die Seite ließ sich nicht lesen. Kopier den Text der Anzeige bitte einfach hinein.",
    uploadTitel: "Hast du schon einen Lebenslauf?",
    uploadText: "Optional. Lade ihn als PDF oder Foto hoch. Wir lesen ihn aus und füllen alles vor.",
    uploadKnopf: "Datei auswählen",
    uploadLaeuft: "Wird gelesen …",
    uploadOk: "Fertig. Deine Angaben sind übernommen. Im nächsten Schritt kannst du alles prüfen.",
    uploadUnlesbar: "Wir konnten die Datei leider nicht lesen. Kein Problem: Erzähl im nächsten Schritt einfach, was du gemacht hast.",
    uploadZuGross: "Die Datei ist zu groß. Bitte nimm eine Datei bis {mb} MB.",
    uploadTyp: "Bitte lade eine PDF-Datei oder ein Foto (JPG oder PNG) hoch.",
    weiter: "Los geht's",
    weitermachen: "Du hast schon angefangen.",
    weitermachenKnopf: "Weitermachen",
    neuHinweis: "Wenn du neu startest, ersetzt das deinen bisherigen Entwurf auf diesem Gerät.",
  },
} as const;
