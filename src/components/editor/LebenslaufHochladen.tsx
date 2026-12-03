"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { KiAuslesenAntwort } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/Karte";
import { postDatei } from "./api";
import { ausgelesenUebernehmen } from "./uebernehmen";
import { geaenderteFelder } from "./verlauf";
import type { EditorKontext } from "./kontext";

/** Alten Lebenslauf (PDF oder Foto) auslesen lassen und die Felder damit füllen. Freiwillig, klein gehalten. */
export function LebenslaufHochladen({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor.hochladen;
  const u = texte().startseite.einstieg;
  const datei = useRef<HTMLInputElement>(null);
  const [stand, setStand] = useState<{ art: "laeuft" | "ok" | "warnung" | "fehler"; text?: string } | null>(null);

  async function hochladen(f: File | undefined) {
    if (!f) return;
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) return setStand({ art: "fehler", text: u.uploadTyp });
    if (f.size > GRENZEN.maxUploadMb * 1024 * 1024) return setStand({ art: "fehler", text: t(u.uploadZuGross, { mb: GRENZEN.maxUploadMb }) });
    setStand({ art: "laeuft" });
    const r = await postDatei<KiAuslesenAntwort>("/api/ki/auslesen", f, {}, { zeitMs: 90000 });
    if (r.ok && r.daten.lesbar && r.daten.lebenslauf) {
      const alt = ctx.aktuell().lebenslauf;
      const neu = ausgelesenUebernehmen(alt, r.daten.lebenslauf);
      ctx.aendern((p) => ({ ...p, lebenslauf: neu }));
      ctx.aufleuchten(geaenderteFelder(alt, neu));
      setStand({ art: "ok", text: u.uploadOk });
    } else if (r.ok) {
      setStand({ art: "warnung", text: [r.daten.grund, u.uploadUnlesbar].filter(Boolean).join(" ") });
    } else {
      setStand({ art: "fehler", text: r.fehler.code === "limit" ? r.fehler.fehler : u.uploadUnlesbar });
    }
  }

  return (
    <div>
      <input ref={datei} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void hochladen(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="outline" size="sm" onClick={() => datei.current?.click()} disabled={stand?.art === "laeuft"}>
          <Upload aria-hidden />
          {stand?.art === "laeuft" ? u.uploadLaeuft : tx.knopf}
        </Button>
        <p className="text-sm text-leise">{tx.hinweis}</p>
      </div>
      {stand?.text && (
        <div className="mt-3">
          <Hinweis art={stand.art === "ok" ? "info" : stand.art === "warnung" ? "warnung" : "fehler"}>{stand.text}</Hinweis>
        </div>
      )}
    </div>
  );
}
