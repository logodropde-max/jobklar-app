/** Texte: ki (Du-Ansprache, einfache Sprache, kurze Sätze). */
export const ki = {
  fehler: {
    limit: "Für heute hast du viele Anfragen gestellt. Morgen geht es weiter. Mit einem Konto oder Abo hast du mehr Anfragen pro Tag.",
    ki_aus: "Unsere KI macht gerade eine kurze Pause. Deine Eingaben sind gespeichert. Versuch es in ein paar Minuten noch einmal.",
    zeitueberschreitung: "Das hat zu lange gedauert. Versuch es bitte noch einmal. Deine Eingaben sind gespeichert.",
    ungueltig: "Da fehlt noch etwas oder die Eingabe ist zu lang. Prüf kurz deine Angaben und schick sie noch einmal.",
    intern: "Da ist etwas schiefgelaufen. Versuch es gleich noch einmal. Deine Eingaben bleiben erhalten.",
    nicht_angemeldet: "Melde dich bitte an, damit wir deine Daten sicher speichern können.",
    kein_abo: "Dafür brauchst du ein Abo. Die Vorschau bleibt kostenlos.",
  },
  datei: {
    zuGross: "Die Datei ist zu groß. Bitte nimm eine Datei bis {mb} MB.",
    falscherTyp: "Diese Datei können wir nicht lesen. Bitte nimm ein PDF oder ein Foto (JPG, PNG, WebP).",
    fehlt: "Es ist keine Datei angekommen. Wähl sie bitte noch einmal aus.",
    unlesbar: "Wir konnten die Datei leider nicht lesen. Gib deine Daten einfach selbst ein, das geht auch schnell.",
  },
  stellenanzeige: {
    fehler: "Die Seite konnten wir nicht öffnen. Kopier den Text der Anzeige einfach hier rein.",
    ungueltigeUrl: "Das sieht nicht nach einem Link aus. Kopier den Text der Anzeige einfach hier rein.",
    zuWenig: "Auf der Seite haben wir kaum Text gefunden. Kopier den Text der Anzeige einfach hier rein.",
  },
} as const;
