import type { FotoAnbieter, FotoErzeugenOptionen, FotoJobStatus } from "./anbieter";
import { NEGATIV_PROMPT, fotoPrompt } from "./prompts";

const API = "https://api.replicate.com/v1";

/**
 * Ausweichlösung über Replicate (Rechenzentren in den USA, daher nur mit Standardvertragsklauseln
 * und Hinweis in der Datenschutzerklärung). Modell: PhotoMaker v1 (REPLICATE_MODELL_VERSION).
 * Gesichtsvergleich: eigenes Vergleichsmodell (REPLICATE_VERGLEICH_VERSION), Ausgabe { similarity } oder Zahl.
 */
export class ReplicateAnbieter implements FotoAnbieter {
  name = "replicate";
  private token = process.env.REPLICATE_API_TOKEN ?? "";

  private async anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
    if (!this.token) throw new Error("REPLICATE_API_TOKEN fehlt");
    const r = await fetch(`${API}${pfad}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.token}`, ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new Error(`Replicate ${pfad}: ${r.status}`);
    return r.json() as Promise<T>;
  }

  async erzeugen(o: FotoErzeugenOptionen) {
    const version = process.env.REPLICATE_MODELL_VERSION;
    if (!version) throw new Error("REPLICATE_MODELL_VERSION fehlt");
    // PhotoMaker liefert höchstens 4 Bilder je Durchgang und nimmt bis zu 4 Referenzbilder
    const bilder = o.selfieUrls.slice(0, 4);
    const jobIds: string[] = [];
    for (let rest = o.anzahl; rest > 0; rest -= 4) {
      const p = await this.anfrage<{ id: string }>("/predictions", {
        method: "POST",
        body: JSON.stringify({
          version,
          input: {
            input_image: bilder[0],
            ...(bilder[1] ? { input_image2: bilder[1] } : {}),
            ...(bilder[2] ? { input_image3: bilder[2] } : {}),
            ...(bilder[3] ? { input_image4: bilder[3] } : {}),
            prompt: fotoPrompt(o),
            negative_prompt: NEGATIV_PROMPT,
            style_name: "Photographic (Default)",
            style_strength_ratio: 20,
            num_outputs: Math.min(4, rest),
            num_steps: 40,
            guidance_scale: 5,
            ...(o.seed != null ? { seed: o.seed } : {}),
          },
          ...(o.rueckmeldungUrl ? { webhook: o.rueckmeldungUrl, webhook_events_filter: ["completed"] } : {}),
        }),
      });
      jobIds.push(p.id);
    }
    return { jobIds };
  }

  async status(jobId: string): Promise<FotoJobStatus> {
    const p = await this.anfrage<{ status: string; output?: string[] | string; error?: string }>(`/predictions/${encodeURIComponent(jobId)}`);
    if (p.status === "failed" || p.status === "canceled") return { fertig: true, bildUrls: [], fehler: p.error ?? p.status };
    if (p.status !== "succeeded") return { fertig: false };
    const urls = Array.isArray(p.output) ? p.output : p.output ? [p.output] : [];
    return { fertig: true, bildUrls: urls };
  }

  async aehnlichkeit(selfieUrl: string, bildUrl: string) {
    const version = process.env.REPLICATE_VERGLEICH_VERSION;
    if (!version) throw new Error("REPLICATE_VERGLEICH_VERSION fehlt (Gesichtsvergleich ist Pflicht)");
    let p = await this.anfrage<{ id: string; status: string; output?: unknown }>("/predictions", {
      method: "POST",
      headers: { Prefer: "wait=30" },
      body: JSON.stringify({ version, input: { image1: selfieUrl, image2: bildUrl } }),
    });
    for (let i = 0; i < 10 && p.status !== "succeeded" && p.status !== "failed"; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      p = await this.anfrage(`/predictions/${p.id}`);
    }
    const out = p.output as { similarity?: number } | number | undefined;
    const wert = typeof out === "number" ? out : Number(out?.similarity ?? 0);
    return Math.max(0, Math.min(1, wert || 0));
  }
}
