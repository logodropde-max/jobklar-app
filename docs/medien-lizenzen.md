# Medien und Lizenzen

Übersicht über fremde Medien im Projekt, ihre Herkunft und ihre Lizenz.

## Hero-Video (Übergangslösung)

Das Video zeigt einen Menschen, der mit Laptop in einer Landschaft sitzt. Es stammt aus der 21st.dev-Vorlage „Prisma Hero“ (Rohvorlage `docs/design-vorlagen/02-hero.txt`) und ist nur eine Übergangslösung: Es wird durch ein eigenes Video (Higgsfield) ersetzt.

| Angabe | Wert |
| --- | --- |
| Herkunft | Hintergrundvideo der 21st.dev-Vorlage „Prisma Hero“ |
| Quelldatei | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260405_170732_8a9ccda6-5cff-4628-b164-059c500a2b41.mp4 (1924×1076, 24 Bilder/s, 10,0 s) |
| Urheber | Ersteller der Vorlage (nicht namentlich bekannt) |
| Lizenz | **Nicht geklärt.** Zur Vorlage liegt keine ausdrückliche Lizenz für das Video vor. |
| Abrufdatum | 03.12.2026 |

**Vor dem echten Start ersetzen:** Solange die Lizenz nicht geklärt ist, sollte das Video nur in der Demo-Fassung laufen. Zum Ersetzen die drei Dateien in `public/hero/` mit gleichem Namen austauschen, am Code ändert sich nichts.

Bearbeitung: Schleife von 8,5 Sekunden (Ende mit einer Sekunde Überblendung in den Anfang verbunden), ohne Ton, leicht entrauscht, auf 1920×1080 gebracht.

Erzeugte Dateien in `public/hero/`:

| Datei | Format | Größe |
| --- | --- | --- |
| `hero-1080.mp4` | H.264, 1920×1080 (PC) | 1,7 MB |
| `hero-720.mp4` | H.264, 1280×720 (Handy) | 0,5 MB |
| `hero-poster.webp` | Standbild (erstes Bild der Schleife), 1920×1080 | 94 KB |

Eine webm-Fassung gibt es nicht mehr, damit beim Austausch nur drei Dateien nötig sind.

Das frühere Hero-Video (Mixkit, „Hands of a girl working on a computer“) ist entfernt.

## Schrift

Lato, SIL Open Font License 1.1. Die Schriftdateien liegen in `public/fonts/`, der Lizenztext in `public/fonts/OFL-Lato.txt`.
