"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { texte } from "@/i18n";
import { leeresAnschreiben } from "@/lib/leer";
import { Knopf } from "@/components/ui/Knopf";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { AnschreibenVorschau } from "@/vorlagen/html/AnschreibenVorschau";
import { useProjekt } from "./useProjekt";
import { ErzaehlenBereich } from "./ErzaehlenBereich";
import { BearbeitenBereich } from "./BearbeitenBereich";
import { DesignBereich } from "./DesignBereich";
import { AnschreibenBereich } from "./AnschreibenBereich";
import { CheckBereich } from "./CheckBereich";
import { DownloadBereich } from "./DownloadBereich";
import type { EditorKontext } from "./kontext";

type BereichId = "erzaehlen" | "bearbeiten" | "design" | "anschreiben" | "check" | "download";
const BEREICHE: BereichId[] = ["erzaehlen", "bearbeiten", "design", "anschreiben", "check", "download"];

/** Holt ein fertiges Bewerbungsfoto und liefert es als Data-URL (signierte URLs laufen ab). */
async function fotoAlsDatenUrl(fotoId: string): Promise<string | null> {
  try {
    const r = await fetch("/api/fotos/liste");
    if (!r.ok) return null;
    const { fotos } = (await r.json()) as { fotos?: { id: string; hochUrl: string }[] };
    const f = fotos?.find((x) => x.id === fotoId);
    if (!f) return null;
    const blob = await (await fetch(f.hochUrl)).blob();
    return await new Promise<string>((ok) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result));
      fr.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function Editor({ kontoId, fotoId }: { kontoId?: string | null; fotoId?: string | null }) {
  const tx = texte().editor;
  const { projekt, aendern, nutzer, hatAbo, stand, jetztSpeichern } = useProjekt(kontoId);
  const [bereich, setBereich] = useState<BereichId | null>(null);
  const [vorschauArt, setVorschauArt] = useState<"lebenslauf" | "anschreiben">("lebenslauf");
  const [handyVorschau, setHandyVorschau] = useState(false);
  const fotoUebernommen = useRef(false);
  const bereit = !!projekt;

  useEffect(() => {
    if (!fotoId || !bereit || fotoUebernommen.current) return;
    fotoUebernommen.current = true;
    void fotoAlsDatenUrl(fotoId).then((url) => {
      if (!url) return;
      aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: url } } }));
      setBereich("design");
    });
  }, [fotoId, bereit, aendern]);

  if (!projekt) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-leise">{texte().allgemein.laden}</div>;
  }

  const aktiv: BereichId = bereich ?? (projekt.ziel === "anschreiben" ? "anschreiben" : "erzaehlen");
  const ctx: EditorKontext = { projekt, aendern, nutzer, hatAbo };

  const zeigeAnschreiben = vorschauArt === "anschreiben" && !!projekt.anschreiben;
  const vorschau = zeigeAnschreiben ? (
    <AnschreibenVorschau anschreiben={projekt.anschreiben!} lebenslauf={projekt.lebenslauf} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} />
  ) : (
    <LebenslaufVorschau lebenslauf={projekt.lebenslauf} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} />
  );

  const standText = stand === "laeuft" ? tx.speichern.laeuft : stand === "konto" ? tx.speichern.konto : stand === "fehler" ? tx.speichern.fehler : tx.speichern.lokal;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 lg:pb-12">
      {/* Kopfzeile mit Speicherstand */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-leise" aria-live="polite">{standText}</p>
        {nutzer ? (
          <Knopf art="leise" className="!min-h-10 !px-3 text-sm" onClick={() => void jetztSpeichern()}>
            {tx.speichern.knopf}
          </Knopf>
        ) : (
          <Link href="/login?weiter=/editor" className="rounded-lg px-3 py-2 text-sm font-semibold text-haupt hover:bg-haupt-hell">
            {tx.speichern.anmelden}
          </Link>
        )}
      </div>

      {/* Bereiche */}
      <nav className="-mx-4 mb-5 overflow-x-auto px-4" aria-label="Bereiche">
        <div className="flex w-max gap-2">
          {BEREICHE.map((b) => (
            <button
              key={b}
              onClick={() => {
                setBereich(b);
                setHandyVorschau(false);
                if (b === "anschreiben") setVorschauArt("anschreiben");
                else if (b !== "download" && b !== "check") setVorschauArt("lebenslauf");
              }}
              aria-current={aktiv === b ? "page" : undefined}
              className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${
                aktiv === b ? "border-haupt bg-haupt text-white" : "border-linie bg-flaeche text-text hover:border-haupt"
              }`}
            >
              {tx.bereiche[b]}
            </button>
          ))}
        </div>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={handyVorschau ? "hidden lg:block" : ""}>
          {aktiv === "erzaehlen" && <ErzaehlenBereich ctx={ctx} onBearbeiten={() => setBereich("bearbeiten")} />}
          {aktiv === "bearbeiten" && <BearbeitenBereich ctx={ctx} />}
          {aktiv === "design" && <DesignBereich ctx={ctx} />}
          {aktiv === "anschreiben" && (
            <AnschreibenBereich
              ctx={ctx}
              beimAnlegen={() => aendern((p) => ({ ...p, anschreiben: p.anschreiben ?? leeresAnschreiben(p.lebenslauf.id) }))}
            />
          )}
          {aktiv === "check" && <CheckBereich ctx={ctx} zuAbschnitt={() => setBereich("bearbeiten")} />}
          {aktiv === "download" && <DownloadBereich ctx={ctx} />}
        </section>

        <aside className={`${handyVorschau ? "" : "hidden"} lg:block`}>
          <div className="lg:sticky lg:top-20">
            {projekt.anschreiben && (
              <div className="mb-3 inline-flex rounded-xl border border-linie bg-flaeche p-1" role="tablist">
                {(["lebenslauf", "anschreiben"] as const).map((a) => (
                  <button
                    key={a}
                    role="tab"
                    aria-selected={vorschauArt === a}
                    onClick={() => setVorschauArt(a)}
                    className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${vorschauArt === a ? "bg-haupt-hell text-haupt-dunkel" : "text-leise"}`}
                  >
                    {tx.vorschau[a]}
                  </button>
                ))}
              </div>
            )}
            <div className="max-h-none lg:max-h-[calc(100dvh-9rem)] lg:overflow-y-auto lg:rounded-xl">{vorschau}</div>
          </div>
        </aside>
      </div>

      {/* Umschalter am Handy */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-linie bg-grund/95 p-3 backdrop-blur lg:hidden">
        <Knopf className="w-full" art={handyVorschau ? "zweit" : "haupt"} onClick={() => setHandyVorschau((v) => !v)}>
          {handyVorschau ? tx.vorschau.ausblenden : tx.vorschau.zeigen}
        </Knopf>
      </div>
    </div>
  );
}
