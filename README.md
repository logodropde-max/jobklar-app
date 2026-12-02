# [PRODUKTNAME] – KI-Bewerbungs-Builder (Version 1)

Ein Online-Tool, mit dem Menschen in Deutschland in wenigen Minuten Lebenslauf und Anschreiben erstellen.
Der Nutzer erzählt locker, die KI fragt nach und macht daraus eine professionelle Bewerbung nach DIN 5008.
Dazu: 6 Vorlagen, Live-Vorschau, ATS-taugliches PDF, faires Abo und Bewerbungsfotos aus Selfies.

Mobile first, nur Deutsch (alle Texte liegen trotzdem in der Sprachdatei `src/i18n/`).

## Testmodus

Ohne `.env` und ohne Konten lässt sich die ganze App durchklicken, es entstehen keine Kosten:

```bash
npm install
npm run dev
```

Dann <http://localhost:3000> öffnen. Oben steht ein gelbes Band „Testmodus“. Die KI antwortet mit Beispielen, das Login meldet dich
als „Test Nutzer“ an, der Kaufknopf schaltet ein Test-Abo frei (Kündigen setzt es zurück), der PDF-Download funktioniert wie echt,
Fotos liefern Beispielbilder, E-Mails landen nur in der Konsole. Daten liegen nur im Browser.

Der Testmodus ist automatisch an, wenn `npm run dev` läuft und kein `ANTHROPIC_API_KEY` gesetzt ist. Mit `NEXT_PUBLIC_TESTMODUS=1`
in `.env.local` lässt er sich auch mit Schlüsseln einschalten. In Produktion (`VERCEL_ENV=production` oder `NODE_ENV=production`)
ist er nie aktiv. Einzige Ausnahme ist eine Demo-Fassung zum Herumzeigen: Nur dort `NEXT_PUBLIC_DEMO_TESTMODUS=1` setzen,
nie im echten Live-Projekt. Zentrale Abfrage: `istTestmodus()` in `src/lib/testmodus.ts`.

---

## Entscheidungen

| Thema | Entscheidung | Grund |
|---|---|---|
| Grundlage | **Neu gebaut mit Next.js 15 (App Router, TypeScript)** statt Reactive Resume | Reactive Resume braucht einen eigenen Server mit Postgres, einem Headless-Chrome (Browserless) für den PDF-Export und S3-Speicher. Das passt nicht zu Vercel + Supabase. Ideen (Datenmodell mit Abschnitten, Vorlagen-System, Live-Vorschau) sind übernommen, **kein Code**. Deshalb ist kein MIT-Lizenzhinweis von Reactive Resume nötig. |
| PDF | `@react-pdf/renderer` auf dem Server | Echter Text (durchsuchbar, ATS-tauglich), sauberer Seitenumbruch, läuft ohne Chrome auf Vercel. |
| Schriften | Lato und PT Serif (SIL Open Font License), Helvetica (PDF-Standardschrift) | Kommerziell nutzbar. Lizenztexte in `public/fonts/`. |
| Icons | `lucide-react` (ISC-Lizenz), Google-Logo als Inline-SVG | Kommerziell nutzbar. |
| Oberfläche | Bausteine nach shadcn (`src/components/ui/`), Vorlagen von 21st.dev angepasst, Bewegung mit `motion` und `gsap` | Lizenzhinweise stehen im Dateikopf der Komponenten, Medien in `docs/medien-lizenzen.md`. |
| Hosting | Vercel, Region Frankfurt (`fra1`) | |
| Datenbank, Login, Dateien | Supabase, Region EU | Persönliche Daten nur in der EU. |
| KI | Anthropic Claude, Modell per Umgebungsvariable | Standard: aktuelles Sonnet-Modell, kleines Modell für einfache Prüfungen. |
| Zahlung | Lemon Squeezy als Merchant of Record | Lemon Squeezy kümmert sich um Umsatzsteuer und Rechnungen. |
| Bewerbungsfotos | Eigener GPU-Server in der EU (austauschbar), Modell PhotoMaker v1 + SDXL, Gesichtsvergleich dlib | Siehe „Bildmodell und Lizenzen“. |
| Cookies | Nur technisch notwendige | Kein Cookie-Banner nötig. |

---

## Platzhalter

Alle Platzhalter stehen in **einer Datei**: `src/config/produkt.ts`.

`[PRODUKTNAME]`, `[DOMAIN]`, `[SLOGAN]`, `[PREIS_MONAT]`, `[PREIS_3MONATE]`, `[PREIS_FOTOSET]`, `[SUPPORT_EMAIL]`, `[FIRMENNAME_ADRESSE]`

Seite, E-Mails, PDFs und der KI-System-Prompt lesen die Werte von dort. Zum Ersetzen nur den Text in Anführungszeichen ändern,
z. B. `name: "Jobklar"`. Die Hauptfarbe ist gesetzt (`#15803D`, Grün). Solange der Name ein Platzhalter ist, zeigen der große
Schriftzug im Hero und die Unterschrift im Fuß technisch „Jobklar“ (`produktnameAnzeige()`), überall sonst bleibt der Platzhalter sichtbar.
Echte Kundenstimmen trägst du in `STIMMEN` ein. Solange die Liste leer ist, zeigt die Startseite keinen Stimmen-Abschnitt.
Beispielbilder für den Foto-Vergleich und den Testmodus gehören nach `public/beispiele/fotos/` (`business-vorher.webp`,
`business-nachher.webp`, `freundlich-…`, `hell-…`). Solange sie fehlen, erscheint „Beispielbild folgt“.

Weitere Platzhalter stehen in den Rechtstexten (`src/i18n/de/recht.ts`), z. B. `[UST_ID]`, `[GPU-DIENST …]`.

Die Preise auf der Seite sind nur Anzeige. Die echten Preise legst du in Lemon Squeezy an (siehe unten). Beides muss übereinstimmen.

---

## Einrichtung Schritt für Schritt

### 0. Lokal starten

```bash
npm install
cp .env.example .env.local   # Werte eintragen, .env* kommt nie ins Repository
npm run dev                  # http://localhost:3000
```

Ohne Schlüssel läuft die Seite schon (Startseite, Editor, Vorschau). KI, Login, Zahlung und Fotos brauchen die Dienste unten.

### 1. Supabase (Datenbank, Login, Dateien)

1. Auf supabase.com ein Projekt anlegen, **Region: Central EU (Frankfurt)**.
2. *SQL Editor* → Inhalt von `supabase/migrations/0001_grundlage.sql` einfügen → *Run*. Danach `0002_fotos_abrechnung.sql`.
   (Oder mit der Supabase-CLI: `supabase link` und `supabase db push`.)
3. *Project Settings → API*: `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`, `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (geheim, nur auf dem Server).
4. *Authentication → URL Configuration*: Site URL = deine Adresse, Redirect URLs: `https://<deine-domain>/auth/callback`
   und `http://localhost:3000/auth/callback` (für Vorschau-Adressen zusätzlich `https://*-<team>.vercel.app/auth/callback`).
5. *Authentication → Providers*: **Email** an (Magic Link). **Google** an: in der Google Cloud Console einen OAuth-Client
   (Web) anlegen, als Redirect die Callback-URL von Supabase eintragen, Client-ID und Secret in Supabase einfügen.
6. Optional: *Authentication → Email Templates* auf Deutsch übersetzen und eigenen SMTP (z. B. Resend) eintragen.

Die Buckets `uploads`, `selfies` und `fotos` legt die Migration privat an. Dateien gibt es nur über kurzlebige, signierte Links.

### 2. Anthropic (KI)

1. Auf console.anthropic.com einen API-Schlüssel anlegen → `ANTHROPIC_API_KEY`.
2. `CLAUDE_MODELL` (Standard: aktuelles Sonnet) und `CLAUDE_MODELL_KLEIN` (für Selfie-Prüfung und Foto-Hinweis) setzen.
3. Im Anthropic-Konto ein monatliches Ausgabenlimit setzen.

### 3. Lemon Squeezy (Zahlung)

1. Store anlegen, Store-ID → `LEMONSQUEEZY_STORE_ID`. *Settings → API* → Schlüssel → `LEMONSQUEEZY_API_KEY`.
2. Drei Produkte anlegen und je die **Varianten-ID** eintragen:
   - **Monatlich**: Abo, monatlich, Preis `[PREIS_MONAT]`, **keine Testphase** → `LEMONSQUEEZY_VARIANT_MONATLICH`
   - **3 Monate**: Einmalzahlung (kein Abo) `[PREIS_3MONATE]` → `LEMONSQUEEZY_VARIANT_3MONATE`
   - **Fotoset**: Einmalzahlung `[PREIS_FOTOSET]` → `LEMONSQUEEZY_VARIANT_FOTOSET`
3. *Settings → Webhooks*: URL `https://<deine-domain>/api/zahlung/webhook`, ein langes Geheimnis wählen → `LEMONSQUEEZY_WEBHOOK_SECRET`.
   Ereignisse: `order_created`, `order_refunded`, `subscription_created`, `subscription_updated`, `subscription_cancelled`,
   `subscription_resumed`, `subscription_expired`, `subscription_paused`, `subscription_unpaused`,
   `subscription_payment_success`, `subscription_payment_failed`, `subscription_payment_recovered`.
4. Die Erinnerung 3 Tage vor Verlängerung verschickt die App selbst (Cron). Doppelte Erinnerungen von Lemon Squeezy abschalten.

Ablauf: Checkout über `/api/zahlung/checkout` mit der Nutzer-ID als `custom_data` → Webhook speichert Abo-Status in `abos`.
Kündigung im Konto in zwei Klicks (`/api/zahlung/kuendigen`), das Abo läuft bis zum Ende der bezahlten Zeit.
Ist der Zugang abgelaufen, bleiben alle Daten erhalten, nur der Download ist gesperrt.

### 4. Resend (E-Mails)

1. Auf resend.com Domain hinzufügen (Region EU wählen), DNS-Einträge setzen.
2. `RESEND_API_KEY` und `EMAIL_ABSENDER` (z. B. `[PRODUKTNAME] <hallo@[DOMAIN]>`) eintragen.

### 5. GPU-Dienst für Bewerbungsfotos

Siehe `docs/foto-endpunkt.md`. Kurz: GPU-Server in der EU mit kleiner API (`/erzeugen`, `/status`, `/aehnlichkeit`),
dann `FOTO_ANBIETER=eigener_endpunkt`, `FOTO_ENDPUNKT_URL`, `FOTO_ENDPUNKT_TOKEN`. Ausweichlösung: `FOTO_ANBIETER=replicate`.
`FOTO_KOSTEN_CENT_PRO_BILD` für die Kostenübersicht, wenn der Dienst keine Kosten meldet.

### 6. Vercel (Deployment)

1. Repository bei Vercel importieren (Framework: Next.js, keine weiteren Einstellungen nötig).
2. *Settings → Environment Variables*: alle Werte aus `.env.example` eintragen (Production und Preview).
   `NEXT_PUBLIC_APP_URL` = öffentliche Adresse. `CRON_SECRET` = langes Zufallsgeheimnis. `ADMIN_EMAILS` = deine E-Mail.
3. Deploy. Jeder Push auf einen Zweig erzeugt eine Vorschau-Adresse.
4. Der tägliche Cron (`vercel.json`, 03:15 UTC) ruft `/api/cron/aufraeumen` mit `Authorization: Bearer <CRON_SECRET>` auf.
5. Eigene Domain unter *Settings → Domains* verbinden und in Supabase und Lemon Squeezy die URLs anpassen.

---

## Bildmodell und Lizenzen

- **PhotoMaker v1** (TencentARC): Code und Gewichte Apache-2.0, kommerziell nutzbar.
- **Stable Diffusion XL Base 1.0** (Stability AI): CreativeML Open RAIL++-M, kommerziell nutzbar mit Nutzungsbeschränkungen.
- **Gesichtsvergleich: dlib / face_recognition**: MIT bzw. Boost Software License, Modelle gemeinfrei.
- Bewusst **nicht** verwendet: InsightFace-Modelle (nur nicht-kommerziell; betrifft InstantID, PhotoMaker v2, PuLID) und FLUX.1-dev (nicht-kommerzielle Lizenz).

Pro Durchgang 8 Bilder. Jedes Bild wird mit einem Selfie verglichen; zu unähnliche werden verworfen und neu erzeugt (höchstens 3 Runden).
Ergebnis in 3:4 (1200 × 1600) und quadratisch (1200 × 1200), JPEG mit 300 dpi. Der Prompt verlangt natürliche Haut,
echte Gesichtszüge und Proportionen; der Negativ-Prompt schließt Weichzeichner und Gesichtsveränderungen aus.

Kontingent: ohne Abo 1 Probebild mit Wasserzeichen, im Abo 1 Set pro Monat, weitere Sets als Zusatzkauf.
Schlägt ein Durchgang fehl, wird nichts verbraucht. Kosten pro Set stehen unter `/admin`.

---

## Kostenschutz

- Jeder KI-Aufruf läuft über die Begrenzung pro Tag (anonym nach gehashter IP, sonst nach Konto; mit Abo höher):
  `KI_LIMIT_ANONYM`, `KI_LIMIT_KONTO`, `KI_LIMIT_ABO`.
- Not-Aus: `KI_AUS=1` schaltet alle KI-Aufrufe ab.
- Selfie-Prüfungen höchstens 40 pro Person und Tag, Fotos nur mit Kontingent.
- Eingaben werden in der Länge begrenzt. Ausgabenlimits zusätzlich bei Anthropic und beim GPU-Dienst setzen.

## Datenschutz und Fristen

- Alle persönlichen Daten in der EU (Supabase Frankfurt, Vercel `fra1`).
- Uploads ohne Login: nach **30 Tagen** gelöscht. Selfies und Zwischendaten: nach **7 Tagen** gelöscht. Probebilder ohne Konto: nach 7 Tagen.
- Fertige Fotos bleiben im Konto, bis der Nutzer sie löscht. Fotos werden nie zum Training genutzt.
- Selfies nur nach ausdrücklicher Einwilligung (Häkchen, nicht vorausgewählt). Abgelehnte Selfies werden nicht gespeichert.
- Im Konto: alle Daten als JSON herunterladen, alles mit einem Klick löschen (kündigt auch ein laufendes Abo).
- Rechtstexte unter `/impressum`, `/datenschutz`, `/agb`, `/widerruf` sind **Platzhalter und müssen rechtlich geprüft werden**.

---

## Tests

```bash
npm test          # alle Tests (vitest)
npm run typecheck # TypeScript
npm run lint
```

## Ordnerstruktur

```
src/
  config/produkt.ts        alle Platzhalter und Grenzen
  i18n/                    Sprachdatei (de/ je Bereich)
  ki/                      System-Prompt (KI-Gehirn, versioniert), Beispiele, Aufgaben, Schemas
  lib/
    ki/                    Claude-Aufruf, Begrenzung, Datei-Auslesen
    zahlung/               Lemon Squeezy (Checkout, Webhook, Kündigung)
    fotos/                 GPU-Anbieter (austauschbar), Prompts, Bildzuschnitt, Kontingent
    email/                 E-Mails (Resend)
    supabase/              Datenbank-Zugriff
    abo.ts, types.ts       Abo-Status, Datenmodell
  vorlagen/                6 Lebenslauf-Vorlagen (Vorschau und PDF)
  components/              Oberfläche (editor, fotos, konto, zahlung, recht, ui)
  app/                     Seiten und API-Routen
supabase/migrations/       Datenbank
docs/                      Foto-Endpunkt
tests/                     Tests
```

## Offene Punkte vor dem Start

- [ ] Name festlegen und Platzhalter in `src/config/produkt.ts` ersetzen (Favorit: Jobklar).
- [ ] Domain prüfen und sichern, Marke im DPMA-Register prüfen.
- [ ] Gewerbe anmelden (nötig für Lemon Squeezy).
- [ ] Rechtstexte erstellen und prüfen lassen (Impressum, Datenschutz, AGB, Widerruf), GPU-Dienst als Auftragsverarbeiter eintragen.
- [ ] Verträge zur Auftragsverarbeitung mit Supabase, Vercel, Anthropic, Resend und dem GPU-Dienst.
- [ ] GPU-Server für Fotos einrichten (siehe `docs/foto-endpunkt.md`).
- [ ] Testphase mit 10 Personen.
