import { z } from "zod";
import { ABSCHNITTE } from "@/lib/types";
import type { AbschnittId } from "@/lib/types";

/** Prüf-Schemas für Ein- und Ausgaben der KI. IDs, die die KI weglässt, werden ergänzt. */

const id = () => Math.random().toString(36).slice(2, 10);
const text = (max = 2000) => z.string().max(max);

export const stationSchema = z
  .object({
    id: z.string().optional(),
    titel: text(200).default(""),
    organisation: text(200).default(""),
    ort: text(120).optional(),
    von: text(20).default(""),
    bis: text(20).default(""),
    punkte: z.array(text(400)).max(15).default([]),
  })
  .transform((s) => ({ ...s, id: s.id || id() }));

export const kenntnisSchema = z
  .object({
    id: z.string().optional(),
    name: text(120),
    niveau: z.enum(["Grundkenntnisse", "Gute Kenntnisse", "Sehr gute Kenntnisse", "Expertenwissen"]).optional().catch(undefined),
  })
  .transform((k) => ({ ...k, id: k.id || id() }));

export const spracheSchema = z
  .object({ id: z.string().optional(), name: text(80), niveau: text(80).default("") })
  .transform((s) => ({ ...s, id: s.id || id() }));

export const persoenlichSchema = z
  .object({
    vorname: text(80),
    nachname: text(80),
    berufsbezeichnung: text(120),
    strasse: text(120),
    plz: text(12),
    ort: text(80),
    telefon: text(40),
    email: text(120),
    geburtsdatum: text(20),
    linkedin: text(200),
    website: text(200),
    kurzprofil: text(800),
  })
  .partial();

export const abschnittDatenSchema = z.discriminatedUnion("abschnitt", [
  z.object({ abschnitt: z.literal("persoenlich"), persoenlich: persoenlichSchema }),
  z.object({ abschnitt: z.literal("erfahrung"), stationen: z.array(stationSchema).max(20) }),
  z.object({ abschnitt: z.literal("ausbildung"), stationen: z.array(stationSchema).max(20) }),
  z.object({ abschnitt: z.literal("kenntnisse"), kenntnisse: z.array(kenntnisSchema).max(40) }),
  z.object({ abschnitt: z.literal("sprachen"), sprachen: z.array(spracheSchema).max(20) }),
  z.object({ abschnitt: z.literal("hobbys"), hobbys: z.array(text(120)).max(15) }),
]);

export const varianteSchema = z.object({
  art: z.enum(["sachlich", "stark", "kurz"]),
  daten: abschnittDatenSchema,
  vorschau: text(3000),
});

export const abschnittAntwortSchema = z.discriminatedUnion("typ", [
  z.object({ typ: z.literal("rueckfrage"), frage: text(400) }),
  z.object({ typ: z.literal("varianten"), hinweis: text(400).optional(), varianten: z.array(varianteSchema).min(1).max(3) }),
]);

export const feinschliffAntwortSchema = z.object({ varianten: z.array(varianteSchema).min(1).max(3) });

export const anschreibenKiSchema = z.object({
  empfaenger: z
    .object({ firma: text(200).default(""), ansprechpartner: text(120).optional(), strasse: text(120).optional(), plzOrt: text(120).optional() })
    .default({ firma: "" }),
  betreff: text(200),
  anrede: text(200),
  absaetze: z.array(text(1500)).min(2).max(6),
  gruss: text(80).default("Mit freundlichen Grüßen"),
});

export const checkAntwortSchema = z.object({
  punkte: z
    .array(
      z.object({
        art: z.enum(["fehlt", "luecke", "rechtschreibung", "datum", "laenge", "sonstiges"]).catch("sonstiges"),
        text: text(400),
        vorschlag: text(400),
        abschnitt: z.enum(ABSCHNITTE as [AbschnittId, ...AbschnittId[]]).optional().catch(undefined),
      }),
    )
    .max(25),
  allesGut: z.boolean(),
});

export const auslesenAntwortSchema = z.object({
  lesbar: z.boolean(),
  grund: text(300).optional(),
  lebenslauf: z
    .object({
      persoenlich: persoenlichSchema.optional(),
      erfahrung: z.array(stationSchema).max(30).optional(),
      ausbildung: z.array(stationSchema).max(20).optional(),
      kenntnisse: z.array(kenntnisSchema).max(60).optional(),
      sprachen: z.array(spracheSchema).max(20).optional(),
      hobbys: z.array(text(120)).max(20).optional(),
    })
    .optional(),
});

export const fotoHinweisSchema = z.object({ hinweis: text(600) });
export const selfiePruefungSchema = z.object({ ok: z.boolean(), grund: text(200).optional() });

// ---------- Eingaben der Routen ----------
const verlaufSchema = z
  .array(z.object({ rolle: z.enum(["nutzer", "ki"]), text: text(4000) }))
  .min(1)
  .max(30);

export const abschnittAnfrageSchema = z.object({
  abschnitt: z.enum(ABSCHNITTE as [AbschnittId, ...AbschnittId[]]),
  verlauf: verlaufSchema,
  bisherigeDaten: z.record(z.string(), z.unknown()).default({}),
  stellenanzeige: text(12000).optional(),
  rueckfragenBisher: z.number().int().min(0).max(10).default(0),
});

export const feinschliffAnfrageSchema = z.object({
  aktion: z.enum(["kuerzer", "professioneller", "passender"]),
  daten: abschnittDatenSchema,
  stellenanzeige: text(12000).optional(),
});

export const anschreibenAnfrageSchema = z.object({
  lebenslauf: z.record(z.string(), z.unknown()),
  stellenanzeige: text(12000).optional(),
  empfaenger: z
    .object({ firma: text(200), ansprechpartner: text(120).optional(), strasse: text(120).optional(), plzOrt: text(120).optional() })
    .optional(),
  ton: z.enum(["sachlich", "motiviert", "kurz"]),
});

export const checkAnfrageSchema = z.object({ lebenslauf: z.record(z.string(), z.unknown()) });
