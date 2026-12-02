import type { FotoHintergrund, FotoKleidung, FotoStil } from "@/lib/types";

/** Austauschbare Schnittstelle zum GPU-Dienst für Bewerbungsfotos. */
export interface FotoErzeugenOptionen {
  selfieUrls: string[]; // kurzlebige, signierte URLs
  stil: FotoStil;
  kleidung: FotoKleidung;
  hintergrund: FotoHintergrund;
  anzahl: number;
  seed?: number;
  /** Optional: Adresse, an die der Dienst meldet, wenn ein Job fertig ist */
  rueckmeldungUrl?: string;
}

export interface FotoJobStatus {
  fertig: boolean;
  bildUrls?: string[];
  fehler?: string;
  kostenCent?: number;
}

export interface FotoAnbieter {
  name: string;
  erzeugen(o: FotoErzeugenOptionen): Promise<{ jobIds: string[] }>;
  status(jobId: string): Promise<FotoJobStatus>;
  /** Gesichtsähnlichkeit 0..1 (1 = gleiche Person, sicher) */
  aehnlichkeit(selfieUrl: string, bildUrl: string): Promise<number>;
}
