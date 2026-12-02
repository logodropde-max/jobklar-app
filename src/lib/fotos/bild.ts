import sharp from "sharp";

/** Hochformat im Bewerbungsformat 3:4 und quadratisch, beide in hoher Auflösung. */
export const MASSE = {
  hoch: { breite: 1200, hoehe: 1600 },
  quadrat: { breite: 1200, hoehe: 1200 },
} as const;

function escapeXml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

/** Dezentes Wasserzeichen über das ganze Bild (für das kostenlose Probebild). */
function wasserzeichenSvg(breite: number, hoehe: number, text: string) {
  const zeilen: string[] = [];
  for (let y = -hoehe; y < hoehe * 2; y += 260) {
    zeilen.push(
      `<text x="${-breite}" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="56" font-weight="700" fill="white" fill-opacity="0.32" stroke="black" stroke-opacity="0.12" stroke-width="1">${`${escapeXml(text)}   `.repeat(8)}</text>`,
    );
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${hoehe}"><g transform="rotate(-30 ${breite / 2} ${hoehe / 2})">${zeilen.join("")}</g></svg>`,
  );
}

async function zuschneiden(eingabe: Buffer, breite: number, hoehe: number, wasserzeichen?: string) {
  let bild = sharp(eingabe)
    .rotate()
    // Gesicht sitzt meist oben in der Mitte: Zuschnitt am Inhalt ausrichten
    .resize(breite, hoehe, { fit: "cover", position: sharp.strategy.attention, withoutEnlargement: false, kernel: "lanczos3" });
  if (wasserzeichen) {
    const flach = await bild.toBuffer();
    bild = sharp(flach).composite([{ input: wasserzeichenSvg(breite, hoehe, wasserzeichen), top: 0, left: 0 }]);
  }
  return bild.jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" }).withMetadata({ density: 300 }).toBuffer();
}

export async function bewerbungsformate(eingabe: Buffer, o: { wasserzeichen?: string } = {}) {
  const [hoch, quadrat] = await Promise.all([
    zuschneiden(eingabe, MASSE.hoch.breite, MASSE.hoch.hoehe, o.wasserzeichen),
    zuschneiden(eingabe, MASSE.quadrat.breite, MASSE.quadrat.hoehe, o.wasserzeichen),
  ]);
  return { hoch, quadrat };
}

/** Selfie für Speicherung und Prüfung vereinheitlichen: JPEG, gedreht nach EXIF, ohne Metadaten (GPS!). */
export async function selfieNormalisieren(eingabe: Buffer): Promise<Buffer> {
  return sharp(eingabe).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
}

export interface TechnischePruefung {
  ok: boolean;
  grund?: string;
  helligkeit: number;
  schaerfe: number;
}

/** Schnelle Prüfung ohne KI: zu dunkel, zu klein, unscharf. */
export async function technischPruefen(eingabe: Buffer): Promise<TechnischePruefung> {
  const meta = await sharp(eingabe).metadata();
  const grau = sharp(eingabe).rotate().resize(512, 512, { fit: "inside" }).greyscale();
  const { channels } = await grau.clone().stats();
  const helligkeit = channels[0].mean;
  // Kantenstärke als Maß für Schärfe (Laplace-Filter)
  const kanten = await grau
    .clone()
    .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], offset: 128 })
    .stats();
  const schaerfe = kanten.channels[0].stdev;

  const kurz = Math.min(meta.width ?? 0, meta.height ?? 0);
  if (kurz < 400) return { ok: false, grund: "Das Foto ist zu klein. Nimm bitte ein Foto mit mindestens 400 Pixeln Breite.", helligkeit, schaerfe };
  if (helligkeit < 45) return { ok: false, grund: "Das Foto ist zu dunkel. Stell dich bitte ins Tageslicht.", helligkeit, schaerfe };
  if (helligkeit > 235) return { ok: false, grund: "Das Foto ist überbelichtet. Geh bitte etwas aus dem direkten Licht.", helligkeit, schaerfe };
  if (schaerfe < 6) return { ok: false, grund: "Das Foto ist unscharf. Halte das Handy ruhig und tipp auf dein Gesicht zum Scharfstellen.", helligkeit, schaerfe };
  return { ok: true, helligkeit, schaerfe };
}
