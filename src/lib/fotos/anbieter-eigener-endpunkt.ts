import type { FotoAnbieter, FotoErzeugenOptionen, FotoJobStatus } from "./anbieter";
import { NEGATIV_PROMPT, fotoPrompt } from "./prompts";

/**
 * Eigener GPU-Server (bevorzugt in der EU, z. B. Scaleway, OVHcloud oder Hetzner GPU).
 * HTTP-Format: siehe docs/foto-endpunkt.md
 */
export class EigenerEndpunkt implements FotoAnbieter {
  name = "eigener_endpunkt";
  constructor(
    private url = process.env.FOTO_ENDPUNKT_URL ?? "",
    private token = process.env.FOTO_ENDPUNKT_TOKEN ?? "",
  ) {}

  private async anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
    if (!this.url) throw new Error("FOTO_ENDPUNKT_URL fehlt");
    const r = await fetch(`${this.url.replace(/\/$/, "")}${pfad}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.token}`, ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new Error(`Foto-Endpunkt ${pfad}: ${r.status}`);
    return r.json() as Promise<T>;
  }

  async erzeugen(o: FotoErzeugenOptionen) {
    const j = await this.anfrage<{ job_id: string }>("/erzeugen", {
      method: "POST",
      body: JSON.stringify({
        selfie_urls: o.selfieUrls,
        prompt: fotoPrompt(o),
        negativ_prompt: NEGATIV_PROMPT,
        anzahl: o.anzahl,
        breite: 896,
        hoehe: 1152,
        seed: o.seed ?? null,
        rueckmeldung_url: o.rueckmeldungUrl ?? null,
      }),
    });
    return { jobIds: [j.job_id] };
  }

  async status(jobId: string): Promise<FotoJobStatus> {
    const j = await this.anfrage<{ status: "wartet" | "laeuft" | "fertig" | "fehler"; bilder?: string[]; kosten_cent?: number; fehler?: string }>(
      `/status/${encodeURIComponent(jobId)}`,
    );
    if (j.status === "fehler") return { fertig: true, bildUrls: [], fehler: j.fehler ?? "Fehler beim GPU-Dienst", kostenCent: j.kosten_cent };
    return { fertig: j.status === "fertig", bildUrls: j.bilder, kostenCent: j.kosten_cent };
  }

  async aehnlichkeit(selfieUrl: string, bildUrl: string) {
    const j = await this.anfrage<{ aehnlichkeit: number }>("/aehnlichkeit", {
      method: "POST",
      body: JSON.stringify({ referenz_url: selfieUrl, bild_url: bildUrl }),
    });
    return Math.max(0, Math.min(1, Number(j.aehnlichkeit) || 0));
  }
}
