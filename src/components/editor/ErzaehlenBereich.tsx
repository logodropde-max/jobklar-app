"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ABSCHNITTE, type AbschnittId, type ChatNachricht, type KiAbschnittAnfrage, type KiAbschnittAntwort, type KiFehler, type Variante } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Knopf } from "@/components/ui/Knopf";
import { Hinweis } from "@/components/ui/Karte";
import { useSpracheingabe } from "@/lib/spracheingabe";
import { postJson } from "./api";
import { abschnittAusgefuellt, datenUebernehmen, ohneFoto } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

export function ErzaehlenBereich({ ctx, onBearbeiten }: { ctx: EditorKontext; onBearbeiten?: () => void }) {
  const tx = texte().editor;
  const { projekt, aendern } = ctx;
  const l = projekt.lebenslauf;
  const [abschnitt, setAbschnitt] = useState<AbschnittId>(() => ABSCHNITTE.find((a) => !abschnittAusgefuellt(l, a)) ?? "persoenlich");
  const [eingabe, setEingabe] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<KiFehler | null>(null);
  const [uebernommen, setUebernommen] = useState<Record<string, number>>({});
  const ende = useRef<HTMLDivElement>(null);
  const vorSprache = useRef("");

  const sprache = useSpracheingabe((text) => setEingabe((vorSprache.current ? vorSprache.current + " " : "") + text));
  const verlauf: ChatNachricht[] = projekt.chat[abschnitt] ?? [];

  useEffect(() => {
    ende.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [verlauf.length, laeuft]);

  const naechster = ABSCHNITTE[ABSCHNITTE.indexOf(abschnitt) + 1];

  function chatSetzen(a: AbschnittId, f: (alt: ChatNachricht[]) => ChatNachricht[]) {
    aendern((p) => ({ ...p, chat: { ...p.chat, [a]: f(p.chat[a] ?? []) } }));
  }

  /** Rückfragen seit dem letzten Vorschlag zählen (höchstens drei je Abschnitt). */
  function rueckfragenBisher(liste: ChatNachricht[]): number {
    let n = 0;
    for (let i = liste.length - 1; i >= 0; i--) {
      const m = liste[i];
      if (m.rolle === "ki" && m.varianten?.length) break;
      if (m.rolle === "ki") n++;
    }
    return Math.min(n, GRENZEN.maxRueckfragenProAbschnitt);
  }

  async function anfragen(a: AbschnittId, liste: ChatNachricht[]) {
    setLaeuft(true);
    setFehler(null);
    const body: KiAbschnittAnfrage = {
      abschnitt: a,
      verlauf: [{ rolle: "ki", text: tx.einstiegsfrage[a] }, ...liste.map((m) => ({ rolle: m.rolle, text: m.text }))],
      bisherigeDaten: ohneFoto(projekt.lebenslauf),
      stellenanzeige: projekt.stellenanzeige?.text || undefined,
      rueckfragenBisher: rueckfragenBisher(liste),
    };
    const r = await postJson<KiAbschnittAntwort>("/api/ki/abschnitt", body);
    setLaeuft(false);
    if (!r.ok) {
      setFehler(r.fehler);
      return;
    }
    const d = r.daten;
    const zeit = new Date().toISOString();
    if (d.typ === "rueckfrage") {
      chatSetzen(a, (alt) => [...alt, { rolle: "ki", text: d.frage, zeit }]);
    } else {
      chatSetzen(a, (alt) => [...alt, { rolle: "ki", text: d.hinweis || tx.chat.variantenTitel, varianten: d.varianten.slice(0, 3), zeit }]);
    }
  }

  function senden() {
    const text = eingabe.trim();
    if (!text || laeuft) return;
    if (sprache.hoertZu) sprache.stopp();
    const neu: ChatNachricht = { rolle: "nutzer", text, zeit: new Date().toISOString() };
    const liste = [...verlauf, neu];
    chatSetzen(abschnitt, () => liste);
    setEingabe("");
    vorSprache.current = "";
    void anfragen(abschnitt, liste);
  }

  function uebernehmen(nachrichtIndex: number, v: Variante, nr: number, bearbeiten = false) {
    aendern((p) => ({ ...p, lebenslauf: datenUebernehmen(p.lebenslauf, v.daten) }));
    setUebernommen((u) => ({ ...u, [`${abschnitt}-${nachrichtIndex}`]: nr }));
    if (bearbeiten) onBearbeiten?.();
  }

  return (
    <div>
      {/* Abschnitte */}
      <div className="-mx-4 mb-5 overflow-x-auto px-4">
        <div className="flex w-max gap-2">
          {ABSCHNITTE.map((a) => {
            const fertig = abschnittAusgefuellt(l, a);
            return (
              <button
                key={a}
                onClick={() => {
                  setAbschnitt(a);
                  setFehler(null);
                }}
                aria-current={a === abschnitt ? "step" : undefined}
                className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${
                  a === abschnitt ? "bg-haupt-hell text-haupt-dunkel" : "text-leise hover:text-text"
                }`}
              >
                {fertig && <span aria-hidden className="mr-1 text-haupt">✓</span>}
                {tx.abschnitte[a]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Verlauf */}
      <div className="space-y-4" aria-live="polite">
        <Blase rolle="ki">{tx.einstiegsfrage[abschnitt]}</Blase>
        {verlauf.map((m, i) =>
          m.varianten?.length ? (
            <div key={i} className="space-y-3">
              <Blase rolle="ki">{m.text}</Blase>
              <div className="grid gap-3">
                {m.varianten.map((v, nr) => {
                  const gewaehlt = uebernommen[`${abschnitt}-${i}`] === nr;
                  return (
                    <div key={nr} className={`rounded-2xl border bg-flaeche p-4 ${gewaehlt ? "border-haupt ring-2 ring-haupt/20" : "border-linie"}`}>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-haupt">{tx.chat.varianteArten[v.art] ?? v.art}</p>
                      <p className="whitespace-pre-line text-[15px] leading-relaxed">{v.vorschau}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Knopf className="!min-h-11" onClick={() => uebernehmen(i, v, nr)} disabled={gewaehlt}>
                          {gewaehlt ? "✓ " : ""}
                          {tx.chat.uebernehmen}
                        </Knopf>
                        {onBearbeiten && (
                          <Knopf art="zweit" className="!min-h-11" onClick={() => uebernehmen(i, v, nr, true)}>
                            {tx.chat.uebernehmenBearbeiten}
                          </Knopf>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {uebernommen[`${abschnitt}-${i}`] !== undefined && i === verlauf.length - 1 && (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-[15px] text-leise">{naechster ? tx.chat.uebernommen : tx.chat.fertigAlle}</p>
                  {naechster && (
                    <Knopf art="zweit" onClick={() => setAbschnitt(naechster)}>
                      {t(tx.chat.naechsterAbschnitt, { abschnitt: tx.abschnitte[naechster] })}
                    </Knopf>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Blase key={i} rolle={m.rolle}>{m.text}</Blase>
          ),
        )}
        {laeuft && (
          <Blase rolle="ki">
            <span className="inline-flex items-center gap-2 text-leise">
              <span className="h-2 w-2 animate-pulse rounded-full bg-haupt" />
              {tx.chat.denkt}
            </span>
          </Blase>
        )}
        {fehler && !laeuft && (
          <div className="space-y-2">
            <Hinweis art={fehler.code === "limit" ? "warnung" : "fehler"}>
              {fehler.fehler} {fehler.code !== "limit" && tx.chat.fehlerHinweis}
            </Hinweis>
            {fehler.code !== "limit" && fehler.code !== "ki_aus" && (
              <Knopf art="zweit" onClick={() => void anfragen(abschnitt, verlauf)}>
                {tx.chat.nochmal}
              </Knopf>
            )}
          </div>
        )}
        <div ref={ende} />
      </div>

      {/* Eingabe */}
      <div className="mt-5 rounded-2xl border border-linie bg-flaeche p-3 focus-within:border-haupt">
        <textarea
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) senden();
          }}
          rows={4}
          placeholder={sprache.hoertZu ? tx.chat.zuhoeren : tx.chat.eingabePlatzhalter}
          className="w-full resize-y bg-transparent px-1 text-[16px] leading-relaxed focus:outline-none"
          aria-label={tx.chat.eingabePlatzhalter}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {sprache.verfuegbar && (
              <Knopf
                art={sprache.hoertZu ? "haupt" : "zweit"}
                className="!min-h-11"
                onClick={() => {
                  if (sprache.hoertZu) sprache.stopp();
                  else {
                    vorSprache.current = eingabe.trim();
                    sprache.start();
                  }
                }}
                aria-pressed={sprache.hoertZu}
              >
                <MikroIcon />
                {sprache.hoertZu ? tx.chat.sprechenStopp : tx.chat.sprechen}
              </Knopf>
            )}
            {(abschnitt === "hobbys" || abschnitt === "sprachen") && naechster && (
              <Knopf art="leise" className="!min-h-11" onClick={() => setAbschnitt(naechster)}>
                {tx.chat.ueberspringen}
              </Knopf>
            )}
          </div>
          <Knopf className="!min-h-11" onClick={senden} disabled={!eingabe.trim() || laeuft}>
            {tx.chat.senden}
          </Knopf>
        </div>
        {sprache.fehler && <p className="mt-2 text-sm text-fehler">{tx.chat.sprechenFehler}</p>}
      </div>
    </div>
  );
}

function Blase({ rolle, children }: { rolle: "nutzer" | "ki"; children: ReactNode }) {
  return (
    <div className={`flex ${rolle === "nutzer" ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-[15.5px] leading-relaxed ${
          rolle === "nutzer" ? "rounded-br-md bg-haupt text-white" : "rounded-bl-md border border-linie bg-flaeche"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function MikroIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
    </svg>
  );
}
