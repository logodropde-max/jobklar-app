"use client";

import { useState } from "react";
import type { KiFehler } from "@/lib/types";
import { texte } from "@/i18n";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import type { EditorKontext } from "./kontext";

export function DownloadBereich({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor.download;
  const [laeuft, setLaeuft] = useState<"lebenslauf" | "anschreiben" | null>(null);
  const [status, setStatus] = useState<{ art: "anmelden" | "abo" | "fehler" | "fertig"; text?: string } | null>(null);
  const { projekt } = ctx;

  async function laden(art: "lebenslauf" | "anschreiben") {
    setLaeuft(art);
    setStatus(null);
    try {
      const r = await fetch("/api/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ art, lebenslauf: projekt.lebenslauf, anschreiben: projekt.anschreiben }),
      });
      if (r.status === 401) return setStatus({ art: "anmelden" });
      if (r.status === 402) return setStatus({ art: "abo" });
      if (!r.ok) {
        const f = (await r.json().catch(() => null)) as KiFehler | null;
        return setStatus({ art: "fehler", text: f?.fehler });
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
      setStatus({ art: "fertig" });
    } catch {
      setStatus({ art: "fehler" });
    } finally {
      setLaeuft(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{tx.titel}</h2>
        <p className="mt-1 text-leise">{tx.text}</p>
      </div>
      <Karte>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Knopf gross onClick={() => void laden("lebenslauf")} disabled={!!laeuft}>
            {laeuft === "lebenslauf" ? tx.laeuft : tx.lebenslauf}
          </Knopf>
          {projekt.anschreiben && projekt.anschreiben.absaetze.length > 0 && (
            <Knopf gross art="zweit" onClick={() => void laden("anschreiben")} disabled={!!laeuft}>
              {laeuft === "anschreiben" ? tx.laeuft : tx.anschreiben}
            </Knopf>
          )}
        </div>
        {status?.art === "anmelden" && (
          <div className="mt-4 space-y-3">
            <Hinweis>{tx.anmelden}</Hinweis>
            <KnopfLink href="/login?weiter=/editor">{tx.anmeldenKnopf}</KnopfLink>
          </div>
        )}
        {status?.art === "abo" && (
          <div className="mt-4 space-y-3">
            <Hinweis>{tx.keinAbo}</Hinweis>
            <KnopfLink href="/preise">{tx.keinAboKnopf}</KnopfLink>
          </div>
        )}
        {status?.art === "fehler" && <div className="mt-4"><Hinweis art="fehler">{status.text ?? tx.fehler}</Hinweis></div>}
        {status?.art === "fertig" && <div className="mt-4"><Hinweis>✓ {tx.fertig}</Hinweis></div>}
      </Karte>
    </div>
  );
}
