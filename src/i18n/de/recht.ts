/**
 * Texte: recht. ENTWÜRFE, die rechtlich geprüft werden müssen (z. B. mit einem Generator oder Anwalt).
 * {{name}}, {{firma}}, {{supportEmail}}, {{domain}} kommen aus src/config/produkt.ts.
 */
export const recht = {
  pruefHinweis: "Platzhalter. Muss vor dem Start rechtlich geprüft und ergänzt werden.",
  stand: "Stand: [DATUM]",
  impressum: {
    titel: "Impressum",
    abschnitte: [
      { titel: "Angaben gemäß § 5 DDG", text: ["{{firma}}", "Vertreten durch: [VERTRETUNGSBERECHTIGTE PERSON]"] },
      { titel: "Kontakt", text: ["E-Mail: {{supportEmail}}", "Telefon: [TELEFON]"] },
      { titel: "Umsatzsteuer", text: ["Umsatzsteuer-ID: [UST_ID] (falls vorhanden)"] },
      { titel: "Verantwortlich für den Inhalt", text: ["[NAME UND ANSCHRIFT]"] },
      {
        titel: "Verbraucherstreitbeilegung",
        text: ["Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen. [PRÜFEN]"],
      },
    ],
  },
  datenschutz: {
    titel: "Datenschutzerklärung",
    abschnitte: [
      { titel: "Verantwortlicher", text: ["{{firma}}", "E-Mail: {{supportEmail}}"] },
      {
        titel: "Was wir speichern",
        text: [
          "Deine Angaben für Lebenslauf und Anschreiben, deine E-Mail-Adresse für das Konto, Abo-Status und Rechnungen. Alle Daten liegen auf Servern in der EU.",
          "Ohne Konto bleiben deine Eingaben nur in deinem Browser gespeichert.",
        ],
      },
      {
        titel: "Cookies",
        text: [
          "Wir nutzen nur technisch notwendige Cookies: für die Anmeldung und, ohne Konto, ein Cookie, damit dein kostenloses Probefoto dir zugeordnet werden kann. Keine Werbe- oder Analyse-Cookies. Deshalb gibt es kein Cookie-Banner.",
        ],
      },
      {
        titel: "Künstliche Intelligenz",
        text: [
          "Deine Texte, hochgeladenen Lebensläufe und Fotos (für den kurzen Foto-Hinweis und die Selfie-Prüfung) werden an Anthropic (Claude) übermittelt. Anthropic verarbeitet sie in unserem Auftrag und nutzt sie nicht zum Training. [PRÜFEN: Vertrag zur Auftragsverarbeitung, Drittlandübermittlung USA, Standardvertragsklauseln]",
        ],
      },
      {
        id: "spracheingabe",
        titel: "Spracheingabe",
        text: [
          "Du kannst im Editor sprechen statt tippen. Die Erkennung übernimmt dein Browser (zum Beispiel Chrome). Er schickt die Aufnahme dafür an seinen eigenen Anbieter, bei Chrome ist das Google. Das passiert nur, wenn du das Mikrofon selbst einschaltest. Wir bekommen nur den erkannten Text, keine Tonaufnahme. [PRÜFEN]",
        ],
      },
      {
        id: "video",
        titel: "Video auf der Startseite",
        text: [
          "Das Video auf der Startseite liegt auf unserem eigenen Server und wird von dort ausgeliefert. Dabei werden keine Daten an Dritte übertragen. Es gibt keine eingebetteten Videodienste.",
        ],
      },
      {
        id: "fotos",
        titel: "Bewerbungsfotos",
        text: [
          "Für Bewerbungsfotos verarbeiten wir deine Selfies nur mit deiner ausdrücklichen Einwilligung (Art. 9 Abs. 2 lit. a DSGVO), weil dabei biometrische Merkmale verglichen werden.",
          "Selfies und alle Zwischendaten löschen wir spätestens nach 7 Tagen automatisch. Fertige Fotos bleiben in deinem Konto, bis du sie löschst. Probebilder ohne Konto löschen wir nach 7 Tagen.",
          "Deine Fotos werden nie zum Training genutzt und nie an Dritte weitergegeben, außer an den GPU-Dienst, der die Bilder in unserem Auftrag berechnet.",
          "Du kannst deine Einwilligung jederzeit widerrufen und alles per Knopf löschen.",
        ],
      },
      {
        titel: "Auftragsverarbeiter",
        text: [
          "Supabase (Datenbank, Login, Dateispeicher; Region EU)",
          "Vercel (Hosting; Region Frankfurt)",
          "Anthropic (KI-Formulierungen und Foto-Prüfung)",
          "Lemon Squeezy (Zahlung; Lemon Squeezy ist Verkäufer, Merchant of Record, und eigenständig verantwortlich für die Zahlungsdaten)",
          "Resend (Versand von E-Mails)",
          "[GPU-DIENST FÜR FOTOS, NAME UND SITZ] (Berechnung der Bewerbungsfotos)",
        ],
      },
      {
        titel: "Speicherdauer",
        text: [
          "Hochgeladene Dateien ohne Login: 30 Tage. Selfies: höchstens 7 Tage. Kontodaten: bis du dein Konto löschst. Rechnungen: gesetzliche Aufbewahrungsfristen.",
        ],
      },
      {
        titel: "Deine Rechte",
        text: [
          "Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch. Im Konto kannst du alle Daten herunterladen und mit einem Klick löschen. Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren.",
        ],
      },
    ],
  },
  agb: {
    titel: "Allgemeine Geschäftsbedingungen",
    abschnitte: [
      { titel: "1. Geltung", text: ["Diese AGB gelten für die Nutzung von {{name}} unter {{domain}}. [PRÜFEN]"] },
      { titel: "2. Leistung", text: ["{{name}} hilft beim Erstellen von Lebenslauf, Anschreiben und Bewerbungsfotos. Wir versprechen keinen Erfolg einer Bewerbung."] },
      {
        titel: "3. Preise und Laufzeit",
        text: [
          "Monatlich: {{preisMonat}} pro Monat, monatlich kündbar, Verlängerung um jeweils einen Monat. Erinnerung 3 Tage vor jeder Verlängerung.",
          "3 Monate: {{preis3Monate}} einmalig, endet automatisch ohne Verlängerung.",
          "Zusätzliches Fotoset: {{preisFotoset}} einmalig.",
          "Verkäufer und Vertragspartner für die Zahlung ist Lemon Squeezy (Merchant of Record). [PRÜFEN]",
        ],
      },
      { titel: "4. Kündigung", text: ["Du kannst jederzeit im Konto mit zwei Klicks kündigen (Kündigungsbutton nach § 312k BGB). Der Zugang bleibt bis zum Ende der bezahlten Zeit."] },
      { titel: "5. Deine Inhalte", text: ["Deine Inhalte gehören dir. Du bist für die Richtigkeit deiner Angaben verantwortlich."] },
      { titel: "6. Haftung", text: ["[PRÜFEN]"] },
    ],
  },
  widerruf: {
    titel: "Widerrufsbelehrung",
    abschnitte: [
      { titel: "Widerrufsrecht", text: ["[WIDERRUFSBELEHRUNG FÜR DIGITALE INHALTE UND DIENSTLEISTUNGEN, abgestimmt mit Lemon Squeezy als Merchant of Record. PRÜFEN]"] },
      { titel: "Vorzeitiges Erlöschen", text: ["[Hinweis zum Erlöschen des Widerrufsrechts bei sofortiger Bereitstellung digitaler Inhalte nach ausdrücklicher Zustimmung. PRÜFEN]"] },
      { titel: "Muster-Widerrufsformular", text: ["[MUSTER-WIDERRUFSFORMULAR]"] },
    ],
  },
} as const;
