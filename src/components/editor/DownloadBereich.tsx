"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { KiFehler } from "@/lib/types";
import { texte } from "@/i18n";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { melde } from "@/components/ui/toaster";
import type { EditorKontext } from "./kontext";

export function DownloadBereich({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor.download;
  const [laeuft, setLaeuft] = useState<"lebenslauf" | "anschreiben" | null>(null);
  // „Anmelden“ und „kein Abo“ bleiben als Hinweis mit Knopf stehen. Erfolg und Fehler laufen über den Toaster.
  const [status, setStatus] = useState<"anmelden" | "abo" | null>(null);
  const { projekt } = ctx;

  async function laden(art: "lebenslauf" | "anschreiben") {
    const m = texte().editor.meldungen;
    setLaeuft(art);
    setStatus(null);
    const meldung = melde.laden(m.pdfLaeuft);
    try {
      const r = await fetch("/api/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ art, lebenslauf: projekt.lebenslauf, anschreiben: projekt.anschreiben }),
      });
      if (r.status === 401 || r.status === 402) {
        melde.weg(meldung);
        return setStatus(r.status === 401 ? "anmelden" : "abo");
      }
      if (!r.ok) {
        const f = (await r.json().catch(() => null)) as KiFehler | null;
        return melde.fehlgeschlagen(meldung, m.pdfFehler, f?.fehler ?? tx.fehler);
      }
      const blob = await r.blob();
      const name = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") ?? "")?.[1] ?? `${art}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      melde.fertig(meldung, m.pdfFertig, tx.fertig);
    } catch {
      melde.fehlgeschlagen(meldung, m.pdfFehler, tx.fehler);
    } finally {
      setLaeuft(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
        <p className="mt-1 text-leise">{tx.text}</p>
      </div>
      <Karte>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Knopf gross onClick={() => void laden("lebenslauf")} disabled={!!laeuft}>
            <Download aria-hidden />
            {laeuft === "lebenslauf" ? tx.laeuft : tx.lebenslauf}
          </Knopf>
          {projekt.anschreiben && projekt.anschreiben.absaetze.length > 0 && (
            <Knopf gross art="zweit" onClick={() => void laden("anschreiben")} disabled={!!laeuft}>
              <Download aria-hidden />
              {laeuft === "anschreiben" ? tx.laeuft : tx.anschreiben}
            </Knopf>
          )}
        </div>
        {status === "anmelden" && (
          <div className="mt-4 space-y-3">
            <Hinweis>{tx.anmelden}</Hinweis>
            <KnopfLink href="/login?weiter=/editor">{tx.anmeldenKnopf}</KnopfLink>
          </div>
        )}
        {status === "abo" && (
          <div className="mt-4 space-y-3">
            <Hinweis>{tx.keinAbo}</Hinweis>
            <KnopfLink href="/preise">{tx.keinAboKnopf}</KnopfLink>
          </div>
        )}
      </Karte>
    </div>
  );
}
