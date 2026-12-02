import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";
import { GRENZEN } from "@/config/produkt";
import { de } from "@/i18n/de";
import { t } from "@/i18n";

export type DateiArt = "pdf" | "bild";

/** Erkennt die Dateiart am Inhalt (nicht am Namen). */
export function dateiArtErkennen(b: Uint8Array): { art: DateiArt; mime: string } | null {
  const hex = (n: number) => Array.from(b.slice(0, n), (x) => x.toString(16).padStart(2, "0")).join("");
  if (hex(4) === "25504446") return { art: "pdf", mime: "application/pdf" };
  if (hex(3) === "ffd8ff") return { art: "bild", mime: "image/jpeg" };
  if (hex(8) === "89504e470d0a1a0a") return { art: "bild", mime: "image/png" };
  if (hex(4) === "52494646" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { art: "bild", mime: "image/webp" };
  return null;
}

/** Liest eine Datei aus einem Formular und prüft Größe und Typ. */
export async function dateiLesen(
  req: Request,
  erlaubt: DateiArt[],
  feld = "datei",
): Promise<{ ok: true; bytes: Buffer; art: DateiArt; mime: string } | { ok: false; fehler: string }> {
  const max = GRENZEN.maxUploadMb * 1024 * 1024;
  const laenge = Number(req.headers.get("content-length") ?? 0);
  if (laenge > max + 64 * 1024) return { ok: false, fehler: t(de.ki.datei.zuGross, { mb: GRENZEN.maxUploadMb }) };
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return { ok: false, fehler: de.ki.datei.fehlt };
  }
  const datei = form.get(feld);
  if (!(datei instanceof Blob) || datei.size === 0) return { ok: false, fehler: de.ki.datei.fehlt };
  if (datei.size > max) return { ok: false, fehler: t(de.ki.datei.zuGross, { mb: GRENZEN.maxUploadMb }) };
  const bytes = Buffer.from(await datei.arrayBuffer());
  const erkannt = dateiArtErkennen(bytes);
  if (!erkannt || !erlaubt.includes(erkannt.art)) return { ok: false, fehler: de.ki.datei.falscherTyp };
  return { ok: true, bytes, ...erkannt };
}

/** Baut den passenden Inhaltsblock für Claude. Bilder werden verkleinert (spart Kosten). */
export async function inhaltsBlock(bytes: Buffer, art: DateiArt): Promise<Anthropic.ContentBlockParam> {
  if (art === "pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data: bytes.toString("base64") } };
  }
  const klein = await sharp(bytes).rotate().resize(1568, 1568, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
  return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: klein.toString("base64") } };
}
