import type { FotoAnbieter } from "./anbieter";
import { EigenerEndpunkt } from "./anbieter-eigener-endpunkt";
import { ReplicateAnbieter } from "./anbieter-replicate";

export type AnbieterName = "eigener_endpunkt" | "replicate";

/** Wählt den GPU-Dienst über FOTO_ANBIETER. Standard: eigener Endpunkt (EU). */
export function fotoAnbieter(name: string | undefined = process.env.FOTO_ANBIETER): FotoAnbieter {
  switch ((name ?? "").trim()) {
    case "replicate":
      return new ReplicateAnbieter();
    case "eigener_endpunkt":
    case "":
      return new EigenerEndpunkt();
    default:
      throw new Error(`Unbekannter FOTO_ANBIETER: ${name}`);
  }
}

export function mindestAehnlichkeit(): number {
  const w = Number(process.env.FOTO_MIN_AEHNLICHKEIT ?? 0.6);
  return Number.isFinite(w) && w > 0 && w < 1 ? w : 0.6;
}

export function kostenCentProBild(): number {
  const w = Number(process.env.FOTO_KOSTEN_CENT_PRO_BILD ?? 2);
  return Number.isFinite(w) && w >= 0 ? w : 2;
}

/** Wie oft fehlende Bilder höchstens nacherzeugt werden. */
export const MAX_VERSUCHE = 3;
