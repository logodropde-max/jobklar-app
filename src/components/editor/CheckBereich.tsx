"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import type { CheckPunkt, KiCheckAntwort, KiFehler } from "@/lib/types";
import { texte } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
import { postJson } from "./api";
import { lokalerCheck } from "./check";
import { ohneFoto } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

export function CheckBereich({ ctx, zuAbschnitt }: { ctx: EditorKontext; zuAbschnitt: () => void }) {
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
        <p className="mt-1 text-leise">{tx.text}</p>
      </div>
      <Karte>
        <h3 className="mb-3 text-lg font-bold">{tx.schnell}</h3>
        <PunktListe punkte={lokal} zuAbschnitt={zuAbschnitt} leer={tx.allesGut} />
      </Karte>
      <Karte>
        <h3 className="mb-3 text-lg font-bold">{tx.ki}</h3>
        {ki && <PunktListe punkte={ki.punkte} zuAbschnitt={zuAbschnitt} leer={tx.allesGut} />}
        <div className={ki ? "mt-4 flex flex-wrap items-center gap-4" : "flex flex-wrap items-center gap-4"}>
          <Button variant={ki ? "outline" : "default"} onClick={() => void pruefen()} disabled={laeuft}>
            {laeuft ? tx.laeuft : tx.starten}
          </Button>
          {laeuft && <DenktNach saetze={texte().editor.denkt.saetze} />}
        </div>
        {fehler && <div className="mt-3"><Hinweis art={fehler.code === "limit" ? "warnung" : "fehler"}>{fehler.fehler}</Hinweis></div>}
      </Karte>
    </div>
  );
}

function PunktListe({ punkte, zuAbschnitt, leer }: { punkte: CheckPunkt[]; zuAbschnitt: () => void; leer: string }) {
  const tx = texte().editor.check;
  if (!punkte.length) {
    return (
      <Hinweis>
        <span className="flex items-start gap-2">
          <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
          {leer}
        </span>
      </Hinweis>
    );
  }
  return (
    <ul className="space-y-3">
      {punkte.map((p, i) => (
        <li key={i}>
          <Card className="p-4 shadow-none">
            <p className="font-bold">{p.text}</p>
            <p className="mt-1 text-[15px] text-leise">{p.vorschlag}</p>
            {p.abschnitt && (
              <Button variant="link" size="sm" onClick={zuAbschnitt} className="mt-1 px-0">
                {tx.zumAbschnitt}
              </Button>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
