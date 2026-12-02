import type { FotoHintergrund, FotoKleidung, FotoStil } from "@/lib/types";

export const STILE: FotoStil[] = ["business", "modern", "kreativ"];
export const KLEIDUNG: FotoKleidung[] = ["anzug", "hemd", "bluse", "blazer", "pullover"];
export const HINTERGRUENDE: FotoHintergrund[] = ["hellgrau", "weiss", "buero"];

const STIL: Record<FotoStil, string> = {
  business: "classic corporate headshot, calm confident expression, soft studio key light with gentle fill",
  modern: "modern professional portrait, friendly natural smile, soft window light, slight three-quarter angle",
  kreativ: "creative professional portrait, relaxed genuine expression, warm natural light, subtle depth",
};

const KLEID: Record<FotoKleidung, string> = {
  anzug: "wearing a well-fitted dark business suit with a plain shirt",
  hemd: "wearing a plain, neatly ironed button-up shirt",
  bluse: "wearing a plain, elegant blouse",
  blazer: "wearing a tailored blazer over a plain top",
  pullover: "wearing a simple, smart fine-knit sweater",
};

const GRUND: Record<FotoHintergrund, string> = {
  hellgrau: "plain light grey seamless studio background",
  weiss: "plain clean white studio background",
  buero: "softly blurred bright modern office in the background, shallow depth of field",
};

/** PhotoMaker braucht das Auslösewort „img“ direkt hinter dem Personenwort. */
export const AUSLOESEWORT = "img";

/** Prompt für natürliche Bewerbungsfotos. Gesicht bleibt, wie es ist. */
export function fotoPrompt(o: { stil: FotoStil; kleidung: FotoKleidung; hintergrund: FotoHintergrund }): string {
  return [
    `professional application photo of a person ${AUSLOESEWORT}`,
    "head and shoulders, centered, looking at the camera",
    STIL[o.stil],
    KLEID[o.kleidung],
    GRUND[o.hintergrund],
    "natural skin texture with visible pores, true-to-life facial features and proportions, realistic photograph, 85mm lens, sharp focus on the eyes",
  ].join(", ");
}

/** Was auf keinen Fall passieren soll: keine Weichzeichner-Haut, keine veränderten Gesichtszüge. */
export const NEGATIV_PROMPT = [
  "airbrushed skin",
  "plastic skin",
  "beauty filter",
  "skin smoothing",
  "makeup change",
  "altered facial features",
  "different face",
  "slimmed face",
  "enlarged eyes",
  "changed nose",
  "exaggerated proportions",
  "cartoon",
  "painting",
  "illustration",
  "3d render",
  "cgi",
  "deformed",
  "extra fingers",
  "hands in frame",
  "sunglasses",
  "hat",
  "text",
  "watermark",
  "multiple people",
  "busy background",
].join(", ");

export function istGueltigeAuswahl(o: { stil?: unknown; kleidung?: unknown; hintergrund?: unknown }): boolean {
  return (
    STILE.includes(o.stil as FotoStil) &&
    KLEIDUNG.includes(o.kleidung as FotoKleidung) &&
    HINTERGRUENDE.includes(o.hintergrund as FotoHintergrund)
  );
}
