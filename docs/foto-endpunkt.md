# Foto-Endpunkt (eigener GPU-Server)

Die Bewerbungsfotos werden nicht auf Vercel berechnet, sondern auf einem GPU-Server per HTTP.
Die App spricht ihn über `src/lib/fotos/anbieter-eigener-endpunkt.ts` an. Wer einen anderen Dienst nutzen will,
schreibt eine neue Klasse mit der Schnittstelle `FotoAnbieter` (`src/lib/fotos/anbieter.ts`) und trägt sie in
`src/lib/fotos/index.ts` ein.

## Empfehlung

- **Standort:** Rechenzentrum in der EU, z. B. Scaleway (Paris), OVHcloud (Frankreich) oder Hetzner (Deutschland, GPU-Server).
  Mit dem Anbieter einen Vertrag zur Auftragsverarbeitung abschließen.
- **Bildmodell:** PhotoMaker v1 (TencentARC, Code und Gewichte Apache-2.0) auf Stable Diffusion XL Base 1.0
  (CreativeML Open RAIL++-M, kommerzielle Nutzung erlaubt, Nutzungsbeschränkungen der Lizenz beachten).
  PhotoMaker v1 nutzt einen CLIP-Bildencoder für die Gesichtsmerkmale und kommt ohne InsightFace aus.
- **Gesichtsvergleich:** dlib mit `face_recognition` (Bibliothek MIT, dlib Boost Software License, vortrainierte Modelle von
  Davis King als Public Domain/CC0 veröffentlicht). Ausdrücklich **nicht** InsightFace-Modelle (antelopev2, buffalo_l):
  deren Gewichte sind nur für nicht-kommerzielle Forschung freigegeben. Deshalb scheiden auch InstantID und PhotoMaker v2
  in der Standardkonfiguration aus. FLUX.1-dev (z. B. für PuLID) ist ebenfalls nicht kommerziell lizenziert.
- Ausgaben und Selfies auf dem Server nach Abschluss des Jobs löschen (spätestens nach 24 Stunden).
  Die App löscht ihre Kopien nach 7 Tagen.

## HTTP-Format

Alle Anfragen mit `Authorization: Bearer <FOTO_ENDPUNKT_TOKEN>` und JSON.

### `POST /erzeugen`

```json
{
  "selfie_urls": ["https://…signierte-url-1", "…"],
  "prompt": "professional application photo of a person img, …",
  "negativ_prompt": "airbrushed skin, plastic skin, …",
  "anzahl": 8,
  "breite": 896,
  "hoehe": 1152,
  "seed": 123456,
  "rueckmeldung_url": "https://deine-app/api/fotos/webhook?auftrag=<id>"
}
```

Antwort: `{ "job_id": "abc123" }`

Die Selfie-URLs sind eine Stunde gültig. Der Server lädt sie sofort herunter.
`rueckmeldung_url` ist optional: Ist der Job fertig, ruft der Server sie per `POST` mit demselben Bearer-Token auf (Inhalt egal).
Ohne Rückmeldung fragt die App alle 5 Sekunden den Status ab, solange die Seite offen ist.

### `GET /status/<job_id>`

```json
{ "status": "wartet | laeuft | fertig | fehler", "bilder": ["https://…/1.png", "…"], "kosten_cent": 14, "fehler": null }
```

`bilder` sind abrufbare URLs (mindestens 1 Stunde gültig), Hochformat in voller Auflösung.
`kosten_cent` ist optional. Fehlt der Wert, rechnet die App mit `FOTO_KOSTEN_CENT_PRO_BILD`.

### `POST /aehnlichkeit`

```json
{ "referenz_url": "https://…selfie", "bild_url": "https://…ergebnis" }
```

Antwort: `{ "aehnlichkeit": 0.62 }`

Wert zwischen 0 und 1, berechnet als `1 - euklidischer Abstand` der 128-dimensionalen dlib-Gesichtsvektoren
(0 wenn kein oder mehr als ein Gesicht gefunden wird). dlib wertet Abstände unter 0,6 als gleiche Person.
`FOTO_MIN_AEHNLICHKEIT=0.6` entspricht damit einem Abstand von höchstens 0,4 und ist bewusst streng:
Der Nutzer soll im Vorstellungsgespräch wiedererkannt werden. Zu unähnliche Bilder verwirft die App und lässt sie neu erzeugen
(höchstens 3 Durchgänge).

## Ausweichlösung Replicate

`FOTO_ANBIETER=replicate` nutzt Replicate (Rechenzentren in den USA). Dafür `REPLICATE_API_TOKEN`,
`REPLICATE_MODELL_VERSION` (PhotoMaker-Version) und `REPLICATE_VERGLEICH_VERSION` (ein Modell, das zwei Bilder
`image1`/`image2` vergleicht und `{ "similarity": 0..1 }` liefert) setzen. Wegen der Übermittlung in die USA
muss die Datenschutzerklärung angepasst werden.
