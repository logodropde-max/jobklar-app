import type { Lebenslauf, SchriftId, Station, VorlageId } from "@/lib/types";

/** Bereiche, die eine Vorlage in einer festen Reihenfolge zeigt. */
export type Bereich = "profil" | "erfahrung" | "ausbildung" | "kenntnisse" | "sprachen" | "hobbys";

export interface VorlageDef {
  id: VorlageId;
  name: string;
  beschreibung: string;
  /** einspaltig: alles untereinander. seitenleiste: Kontakt, Kenntnisse und Sprachen links. kopfband: farbiger Kopf. */
  aufbau: "einspaltig" | "seitenleiste" | "kopfband";
  foto: boolean;
  /** dichter Zeilenabstand für viel Inhalt */
  dicht: boolean;
  /** Reihenfolge im Hauptteil */
  haupt: Bereich[];
  /** Reihenfolge in der Seitenleiste (nur bei aufbau=seitenleiste) */
  seite: Bereich[];
  /** abweichende Überschriften */
  titel?: Partial<Record<Bereich, string>>;
  /** empfohlene Schrift */
  schrift: SchriftId;
}

export const STANDARD_TITEL: Record<Bereich, string> = {
  profil: "Profil",
  erfahrung: "Berufserfahrung",
  ausbildung: "Ausbildung",
  kenntnisse: "Kenntnisse",
  sprachen: "Sprachen",
  hobbys: "Interessen",
};

export const VORLAGEN: VorlageDef[] = [
  {
    id: "klassisch",
    name: "Klassisch",
    beschreibung: "Ruhig und bewährt. Passt für fast jede Stelle.",
    aufbau: "einspaltig",
    foto: true,
    dicht: false,
    haupt: ["profil", "erfahrung", "ausbildung", "kenntnisse", "sprachen", "hobbys"],
    seite: [],
    schrift: "ptserif",
  },
  {
    id: "modern",
    name: "Modern",
    beschreibung: "Klare Seitenleiste mit Foto und Kenntnissen.",
    aufbau: "seitenleiste",
    foto: true,
    dicht: false,
    haupt: ["profil", "erfahrung", "ausbildung"],
    seite: ["kenntnisse", "sprachen", "hobbys"],
    schrift: "lato",
  },
  {
    id: "kompakt",
    name: "Kompakt",
    beschreibung: "Viel Inhalt auf wenig Platz. Gut bei langer Erfahrung.",
    aufbau: "einspaltig",
    foto: true,
    dicht: true,
    haupt: ["profil", "erfahrung", "ausbildung", "kenntnisse", "sprachen", "hobbys"],
    seite: [],
    schrift: "helvetica",
  },
  {
    id: "kreativ",
    name: "Kreativ",
    beschreibung: "Farbiger Kopf. Für Gestaltung, Handel und junge Teams.",
    aufbau: "kopfband",
    foto: true,
    dicht: false,
    haupt: ["profil", "erfahrung", "ausbildung", "kenntnisse", "sprachen", "hobbys"],
    seite: [],
    schrift: "lato",
  },
  {
    id: "azubi",
    name: "Azubi",
    beschreibung: "Schule, Praktika und Stärken stehen vorne.",
    aufbau: "einspaltig",
    foto: true,
    dicht: false,
    haupt: ["profil", "ausbildung", "erfahrung", "kenntnisse", "sprachen", "hobbys"],
    seite: [],
    titel: {
      ausbildung: "Schulbildung",
      erfahrung: "Praktika und Erfahrung",
      kenntnisse: "Kenntnisse und Stärken",
      profil: "Über mich",
    },
    schrift: "lato",
  },
  {
    id: "ohne-foto",
    name: "Ohne Foto",
    beschreibung: "Schlicht und ohne Bild. Üblich bei internationalen Firmen.",
    aufbau: "einspaltig",
    foto: false,
    dicht: false,
    haupt: ["profil", "erfahrung", "ausbildung", "kenntnisse", "sprachen", "hobbys"],
    seite: [],
    schrift: "lato",
  },
];

export function vorlage(id: VorlageId): VorlageDef {
  return VORLAGEN.find((v) => v.id === id) ?? VORLAGEN[1];
}

export function titelFuer(v: VorlageDef, b: Bereich): string {
  return v.titel?.[b] ?? STANDARD_TITEL[b];
}

export const SCHRIFTEN: { id: SchriftId; name: string; css: string }[] = [
  { id: "lato", name: "Lato (klar)", css: "var(--font-lato), 'Lato', sans-serif" },
  { id: "ptserif", name: "PT Serif (klassisch)", css: "'PT Serif Vorschau', 'PT Serif', Georgia, serif" },
  { id: "helvetica", name: "Helvetica (neutral)", css: "Helvetica, Arial, sans-serif" },
];

export const FARBEN = ["#1E5F55", "#1F3A5F", "#2F2F2F", "#7A3B2E", "#4B5D2A", "#5B4A7A", "#0F6E8C", "#8A6A1F"];

// ---------- Datum ----------

/** "MM/JJJJ" oder "heute" in eine vergleichbare Zahl umwandeln (JJJJMM). Unbekannt → 0. */
export function datumWert(d: string | undefined): number {
  if (!d) return 0;
  const s = d.trim().toLowerCase();
  if (s === "heute" || s === "bis heute" || s === "aktuell") return 999999;
  const m = s.match(/^(\d{1,2})\s*[./-]\s*(\d{4})$/);
  if (m) return Number(m[2]) * 100 + Number(m[1]);
  const j = s.match(/^(\d{4})$/);
  if (j) return Number(j[1]) * 100 + 1;
  return 0;
}

/** Neueste Station zuerst (nach Ende, dann nach Beginn). */
export function sortiereStationen(liste: Station[]): Station[] {
  return [...liste].sort((a, b) => datumWert(b.bis) - datumWert(a.bis) || datumWert(b.von) - datumWert(a.von));
}

export function zeitraum(s: Station): string {
  const bis = s.bis?.trim().toLowerCase() === "heute" ? "heute" : s.bis;
  if (!s.von && !bis) return "";
  if (!bis) return s.von;
  if (!s.von) return bis;
  return `${s.von} – ${bis}`;
}

export function vollerName(l: Lebenslauf): string {
  return [l.persoenlich.vorname, l.persoenlich.nachname].filter(Boolean).join(" ").trim();
}

export function kontaktZeilen(l: Lebenslauf): string[] {
  const p = l.persoenlich;
  const ort = [p.plz, p.ort].filter(Boolean).join(" ");
  return [p.strasse, ort, p.telefon, p.email, p.linkedin, p.website].filter((x): x is string => !!x && !!x.trim());
}

/** Hat der Bereich Inhalt? Leere Bereiche werden nicht gezeigt. */
export function hatInhalt(l: Lebenslauf, b: Bereich): boolean {
  switch (b) {
    case "profil":
      return !!l.persoenlich.kurzprofil?.trim();
    case "erfahrung":
      return l.erfahrung.length > 0;
    case "ausbildung":
      return l.ausbildung.length > 0;
    case "kenntnisse":
      return l.kenntnisse.length > 0;
    case "sprachen":
      return l.sprachen.length > 0;
    case "hobbys":
      return l.hobbys.filter((h) => h.trim()).length > 0;
  }
}

/** Gültige Hex-Farbe oder Ersatz. */
export function sichereFarbe(f: string | undefined, ersatz = "#1E5F55"): string {
  return f && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(f) ? f : ersatz;
}

/** Hex-Farbe mit Weiß mischen (0..1 Anteil Farbe). Für helle Flächen, auch im PDF. */
export function aufhellen(hex: string, anteil: number): string {
  const h = sichereFarbe(hex).replace("#", "");
  const voll = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = [0, 2, 4].map((i) => parseInt(voll.slice(i, i + 2), 16));
  const m = n.map((c) => Math.round(c * anteil + 255 * (1 - anteil)));
  return "#" + m.map((c) => c.toString(16).padStart(2, "0")).join("");
}
