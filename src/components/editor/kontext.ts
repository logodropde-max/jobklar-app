import type { Projekt } from "@/lib/types";

export interface EditorKontext {
  projekt: Projekt;
  aendern: (f: (p: Projekt) => Projekt) => void;
  nutzer: { id: string; email?: string } | null;
  hatAbo: boolean;
}
