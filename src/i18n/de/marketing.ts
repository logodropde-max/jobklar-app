/** Texte: untere Abschnitte der Startseite (Foto-Vergleich, Stimmen, Fragen, Abschluss, Fuß).
 *  Du-Ansprache, einfache Sprache, kurze Sätze. Platzhalter wie {{preisMonat}} ersetzt t(). */
export const marketing = {
  fotoVergleich: {
    kicker: "Bewerbungsfotos",
    titel: "Aus deinen Selfies werden Bewerbungsfotos",
    text: "Lade {min} bis {max} Selfies hoch und wähle einen Stil. Nach ein paar Minuten bekommst du natürliche Fotos. Du bleibst erkennbar.",
    vorher: "Selfie",
    nachher: "Fertiges Foto",
    schieber: "Selfie und fertiges Foto vergleichen",
    schieberWert: "{vorher} % Selfie, {nachher} % fertiges Foto",
    bedienung: "Zieh den Regler oder nutze die Pfeiltasten.",
    bildFolgt: "Beispielbild folgt",
    altVorher: "Selfie vor der Bearbeitung, Beispiel für den Stil „{stil}“",
    altNachher: "Fertiges Bewerbungsfoto im Stil „{stil}“",
    stileTitel: "Drei Stile zur Auswahl",
    stile: {
      business: { titel: "Business", text: "Klassisch und seriös. Passt zu Büro, Bank und Verwaltung." },
      freundlich: { titel: "Freundlich", text: "Offen und nahbar. Passt zu Berufen mit viel Kontakt zu Menschen." },
      hell: { titel: "Hell und modern", text: "Heller Hintergrund, frischer Look. Passt zu jungen Teams." },
    },
    knopf: "Bewerbungsfotos ausprobieren",
  },
  stimmen: {
    titel: "Das sagen andere",
    text: "Echte Rückmeldungen von Menschen, die sich damit beworben haben.",
    laufband: "Kundenstimmen. Das Laufband hält an, solange du es berührst oder mit der Tastatur auswählst.",
  },
  fragen: {
    titel: "Häufige Fragen",
    text: "Kurze Antworten zu Preis, Abo, Kündigung, Konto und deinen Daten.",
    liste: [
      {
        frage: "Kann ich jederzeit kündigen?",
        antwort:
          "Ja. Im Konto auf „Abo kündigen“ tippen und bestätigen. Das sind zwei Klicks. Bis zum Ende des bezahlten Zeitraums kannst du weiter herunterladen. Der 3-Monats-Plan endet von selbst.",
      },
      {
        frage: "Verlängert sich das Abo von selbst?",
        antwort:
          "Der Monatsplan verlängert sich um einen Monat, bis du kündigst. Drei Tage vorher erinnern wir dich per E-Mail. Der 3-Monats-Plan endet von selbst.",
      },
      {
        frage: "Was passiert, wenn mein Abo endet?",
        antwort: "Deine Daten bleiben erhalten. Nur der Download ist gesperrt, bis du wieder ein Abo hast.",
      },
      {
        frage: "Brauche ich ein Konto?",
        antwort: "Zum Ausprobieren nicht. Ein Konto brauchst du erst zum Speichern oder Herunterladen. Die Anmeldung geht per E-Mail-Link oder mit Google.",
      },
      {
        frage: "Entspricht das Anschreiben DIN 5008?",
        antwort: "Ja. Das Anschreiben ist nach DIN 5008 aufgebaut. Der Lebenslauf hat den Aufbau, der in Deutschland üblich ist.",
      },
      {
        frage: "Wo liegen meine Daten?",
        antwort: "Auf Servern in der EU. Wir setzen keine Werbe-Cookies. Du kannst alle Daten jederzeit mit einem Klick löschen.",
      },
      {
        frage: "Was passiert mit meinen Selfies?",
        antwort: "Wir nutzen sie nur, um deine Bewerbungsfotos zu erstellen. Nach spätestens {tage} Tagen löschen wir sie. Wir nutzen sie nie zum Training.",
      },
      {
        frage: "Was kostet das?",
        antwort:
          "Erstellen und Vorschau sind kostenlos. Den PDF-Download gibt es im Abo: {{preisMonat}} im Monat, monatlich kündbar. Oder {{preis3Monate}} einmalig für drei Monate, ohne Verlängerung.",
      },
    ],
    knopf: "Weitere Fragen? Schreib uns",
  },
  abschluss: {
    titel: "Bereit für deine Bewerbung?",
    text: "Fang einfach an. Es dauert nur ein paar Minuten.",
    knopf: "Lebenslauf erstellen",
  },
  fuss: {
    titel: "Viel Erfolg mit deiner Bewerbung",
    text: "Wir drücken dir die Daumen.",
    unterschrift: "Unterschrift: {name}",
    stempel: "Unterschrieben am {datum}",
  },
} as const;
