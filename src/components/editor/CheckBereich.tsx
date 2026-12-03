"use client";

import { useMemo, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import type { CheckPunkt, KiCheckAntwort, KiFehler } from "@/lib/types";
import { texte } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
import { postJson } from "./api";
import { lokalerCheck } from "./check";
import { ohneFoto } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

/** Abschluss-Check: gefundene Lücken und Fehler als klickbare Liste. Ein Klick springt zum passenden Feld. */
export function CheckBereich({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor.check;
  const lokal = useMemo(() => lokalerCheck(ctx.projekt.lebenslauf), [ctx.projekt.lebenslauf]);
  const [ki, setKi] = useState<KiCheckAntwort | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<KiFehler | null>(null);

  async function pruefen() {
    setLaeuft(true);
    setFehler(null);
    const r = await postJson<KiCheckAntwort>("/api/ki/check", {
      lebenslauf: ohneFoto(ctx.projekt.lebenslauf),
      anschreiben: ctx.projekt.anschreiben,
      stellenanzeige: ctx.projekt.stellenanzeige?.text || undefined,
    });
    setLaeuft(false);
    if (!r.ok) {
      melde.fehler(texte().editor.meldungen.kiFehler, r.fehler.fehler);
      return setFehler(r.fehler);
    }
    setKi({ punkte: Array.isArray(r.daten.punkte) ? r.daten.punkte : [], allesGut: !!r.daten.allesGut });
  }

  const punkte = [...lokal, ...(ki?.punkte ?? [])];

  return (
    <Karte>
      {punkte.length > 0 ? (
        <>
          <p className="mb-3 text-[15px] text-leise">{tx.text}</p>
          <ul className="divide-y divide-linie overflow-hidden rounded-md border border-linie">
            {punkte.map((p, i) => (
              <li key={i}>
                <Punkt punkt={p} onKlick={(feld) => ctx.zumFeld(feld)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Hinweis>
          <span className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
            {tx.allesGut}
          </span>
        </Hinweis>
      )}

      <div className="mt-5 border-t border-linie pt-4">
        <p className="mb-3 text-[15px] text-leise">{tx.ki}</p>
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="outline" onClick={() => void pruefen()} disabled={laeuft}>
            {laeuft ? tx.laeuft : ki ? tx.nochmal : tx.starten}
          </Button>
          {laeuft && <DenktNach saetze={texte().editor.denkt.saetze} />}
        </div>
        {fehler && (
          <div className="mt-3">
            <Hinweis art={fehler.code === "limit" ? "warnung" : "fehler"}>{fehler.fehler}</Hinweis>
          </div>
        )}
      </div>
    </Karte>
  );
}

function Punkt({ punkt, onKlick }: { punkt: CheckPunkt; onKlick: (feld: string) => void }) {
  const tx = texte().editor.check;
  const feld = punkt.feld ?? punkt.abschnitt;
  const inhalt = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{punkt.text}</span>
        <span className="mt-0.5 block text-[15px] text-leise">{punkt.vorschlag}</span>
      </span>
      {feld && (
        <span className="flex shrink-0 items-center gap-0.5 text-[15px] font-semibold text-haupt">
          <span className="hidden sm:inline">{tx.zumFeld}</span>
          <ChevronRight aria-hidden className="size-5" />
        </span>
      )}
    </>
  );
  if (!feld) return <div className="flex min-h-14 items-center gap-3 bg-flaeche px-4 py-3">{inhalt}</div>;
  return (
    <button type="button" onClick={() => onKlick(feld)} className="flex min-h-14 w-full items-center gap-3 bg-flaeche px-4 py-3 text-left transition-colors hover:bg-haupt-hell">
      {inhalt}
    </button>
  );
}
