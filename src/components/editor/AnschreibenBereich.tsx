"use client";

import { useState } from "react";
import type { Anschreiben, KiAnschreibenAnfrage, KiFehler, Ton } from "@/lib/types";
import { texte } from "@/i18n";
import { Knopf } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { Feld, Textfeld } from "./Feld";
import { postJson } from "./api";
import { ohneFoto } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

/** Antwort von /api/ki/anschreiben: entweder { anschreiben: {...} } oder direkt die Felder. */
type AnschreibenAntwort = Partial<Anschreiben> & { anschreiben?: Partial<Anschreiben> };

export function AnschreibenBereich({ ctx, beimAnlegen }: { ctx: EditorKontext; beimAnlegen: () => void }) {
  const tx = texte().editor.anschreiben;
  const { projekt, aendern } = ctx;
  const a = projekt.anschreiben;
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<KiFehler | null>(null);
  // Absätze als freier Text, damit Leerzeilen beim Tippen nicht springen
  const [text, setText] = useState(() => a?.absaetze.join("\n\n") ?? "");

  if (!a) {
    return (
      <Karte>
        <h2 className="mb-2 text-2xl font-bold">{tx.titel}</h2>
        <p className="mb-4 text-leise">{tx.leer}</p>
        <Knopf onClick={beimAnlegen}>{tx.anlegen}</Knopf>
      </Karte>
    );
  }

  const setA = (n: Partial<Anschreiben>) =>
    aendern((p) => (p.anschreiben ? { ...p, anschreiben: { ...p.anschreiben, ...n, aktualisiert: new Date().toISOString() } } : p));
  const setE = (k: keyof Anschreiben["empfaenger"], v: string) => setA({ empfaenger: { ...a.empfaenger, [k]: v } });

  async function erzeugen() {
    if (!a) return;
    setLaeuft(true);
    setFehler(null);
    const body: KiAnschreibenAnfrage = {
      lebenslauf: ohneFoto(projekt.lebenslauf),
      stellenanzeige: projekt.stellenanzeige?.text || undefined,
      empfaenger: a.empfaenger,
      ton: a.ton,
    };
    const r = await postJson<AnschreibenAntwort>("/api/ki/anschreiben", body, { zeitMs: 90000 });
    setLaeuft(false);
    if (!r.ok) return setFehler(r.fehler);
    const n = r.daten.anschreiben ?? r.daten;
    const absaetze = Array.isArray(n.absaetze) ? n.absaetze.filter((x) => typeof x === "string" && x.trim()) : [];
    if (!absaetze.length) return setFehler({ code: "ungueltig", fehler: texte().allgemein.fehlerAllgemein });
    setA({
      betreff: n.betreff || a.betreff,
      anrede: n.anrede || a.anrede,
      absaetze,
      gruss: n.gruss || a.gruss,
      empfaenger: { ...a.empfaenger, ...(n.empfaenger ?? {}) },
    });
    setText(absaetze.join("\n\n"));
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{tx.titel}</h2>
      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.empfaenger}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={tx.firma} value={a.empfaenger.firma} onChange={(e) => setE("firma", e.target.value)} className="sm:col-span-2" />
          <Feld label={tx.ansprechpartner} value={a.empfaenger.ansprechpartner ?? ""} onChange={(e) => setE("ansprechpartner", e.target.value)} className="sm:col-span-2" />
          <Feld label={tx.strasse} value={a.empfaenger.strasse ?? ""} onChange={(e) => setE("strasse", e.target.value)} />
          <Feld label={tx.plzOrt} value={a.empfaenger.plzOrt ?? ""} onChange={(e) => setE("plzOrt", e.target.value)} />
        </div>
        <h3 className="mb-3 mt-6 text-lg font-bold">{tx.ton}</h3>
        <div className="flex flex-wrap gap-2">
          {(["sachlich", "motiviert", "kurz"] as Ton[]).map((ton) => (
            <button
              key={ton}
              onClick={() => setA({ ton })}
              aria-pressed={a.ton === ton}
              className={`min-h-11 rounded-xl border px-4 font-semibold ${a.ton === ton ? "border-haupt bg-haupt-hell text-haupt-dunkel" : "border-linie hover:border-haupt"}`}
            >
              {tx.toene[ton]}
            </button>
          ))}
        </div>
        <div className="mt-6">
          <Knopf gross onClick={() => void erzeugen()} disabled={laeuft} className="w-full sm:w-auto">
            {laeuft ? tx.laeuft : a.absaetze.length ? tx.neuErzeugen : tx.erzeugen}
          </Knopf>
          {!projekt.lebenslauf.erfahrung.length && !projekt.lebenslauf.ausbildung.length && <p className="mt-3 text-sm text-leise">{tx.hinweisLebenslauf}</p>}
        </div>
        {fehler && (
          <div className="mt-4 space-y-2">
            <Hinweis art={fehler.code === "limit" ? "warnung" : "fehler"}>{fehler.fehler}</Hinweis>
            {fehler.code !== "limit" && fehler.code !== "ki_aus" && (
              <Knopf art="zweit" onClick={() => void erzeugen()}>{texte().editor.chat.nochmal}</Knopf>
            )}
          </div>
        )}
      </Karte>

      <Karte>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <Feld label={tx.betreff} value={a.betreff} onChange={(e) => setA({ betreff: e.target.value })} />
          <Feld label={tx.datum} value={a.datum} onChange={(e) => setA({ datum: e.target.value })} />
          <Feld label={tx.anrede} value={a.anrede} onChange={(e) => setA({ anrede: e.target.value })} className="sm:col-span-2" />
          <Textfeld
            label={tx.text}
            rows={14}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setA({ absaetze: e.target.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) });
            }}
            className="sm:col-span-2"
          />
          <Feld label={tx.gruss} value={a.gruss} onChange={(e) => setA({ gruss: e.target.value })} className="sm:col-span-2" />
        </div>
      </Karte>
    </div>
  );
}
