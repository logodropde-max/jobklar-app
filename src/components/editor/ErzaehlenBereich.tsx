"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { ABSCHNITTE, type AbschnittId, type ChatNachricht, type KiAbschnittAnfrage, type KiAbschnittAntwort, type KiFehler, type Variante } from "@/lib/types";
import { GRENZEN, produktnameAnzeige } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble";
import { ChatEingabe } from "@/components/ui/chat-eingabe";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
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

  // Mikrofon nicht freigegeben: Meldung über den Toaster. Andere Fehler stehen als Hinweis unter der Eingabe.
  const mikroGesperrt = sprache.fehler === "not-allowed" || sprache.fehler === "service-not-allowed";
  useEffect(() => {
    if (!mikroGesperrt) return;
    const c = texte().editor.chat;
    melde.fehler(c.mikroGesperrtTitel, c.mikroGesperrtText);
  }, [mikroGesperrt]);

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
      melde.fehler(tx.meldungen.kiFehler, r.fehler.fehler);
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
      <nav aria-label={tx.fortschritt.abschnitteLabel} className="-mx-4 mb-6 overflow-x-auto px-4">
        <div className="flex w-max gap-1.5 py-1">
          {ABSCHNITTE.map((a) => {
            const fertig = abschnittAusgefuellt(l, a);
            return (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setAbschnitt(a);
                  setFehler(null);
                }}
                aria-current={a === abschnitt ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold transition-colors",
                  a === abschnitt ? "border-haupt/30 bg-haupt-hell text-haupt-dunkel" : "border-transparent text-leise hover:bg-flaeche hover:text-text",
                )}
              >
                {fertig && <Check aria-hidden className="size-4 text-haupt" strokeWidth={3} />}
                {tx.abschnitte[a]}
                {fertig && <span className="sr-only">({tx.fortschritt.erledigt})</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Verlauf */}
      <div className="flex flex-col gap-5" aria-live="polite">
        <KiZeile>{tx.einstiegsfrage[abschnitt]}</KiZeile>
        {verlauf.map((m, i) =>
          m.varianten?.length ? (
            <div key={i} className="space-y-3">
              <KiZeile>{m.text}</KiZeile>
              <div className="grid gap-3 sm:pl-10">
                {m.varianten.map((v, nr) => {
                  const gewaehlt = uebernommen[`${abschnitt}-${i}`] === nr;
                  return (
                    <div
                      key={nr}
                      className={cn("rounded-lg border bg-flaeche p-4 shadow-leise transition-colors sm:p-5", gewaehlt ? "border-haupt ring-4 ring-haupt/15" : "border-linie")}
                    >
                      <p className="mb-2 text-sm font-bold text-haupt-dunkel">{tx.chat.varianteArten[v.art] ?? v.art}</p>
                      <p className="whitespace-pre-line text-[16px] leading-relaxed">{v.vorschau}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => uebernehmen(i, v, nr)} disabled={gewaehlt}>
                          {gewaehlt && <Check aria-hidden strokeWidth={3} />}
                          {gewaehlt ? tx.chat.gewaehlt : tx.chat.uebernehmen}
                        </Button>
                        {onBearbeiten && (
                          <Button size="sm" variant="outline" onClick={() => uebernehmen(i, v, nr, true)}>
                            {tx.chat.uebernehmenBearbeiten}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {uebernommen[`${abschnitt}-${i}`] !== undefined && i === verlauf.length - 1 && (
                <div className="flex flex-wrap items-center gap-3 sm:pl-10">
                  <p className="text-[15px] text-leise">{naechster ? tx.chat.uebernommen : tx.chat.fertigAlle}</p>
                  {naechster && (
                    <Button size="sm" variant="outline" onClick={() => setAbschnitt(naechster)}>
                      {t(tx.chat.naechsterAbschnitt, { abschnitt: tx.abschnitte[naechster] })}
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : m.rolle === "ki" ? (
            <KiZeile key={i}>{m.text}</KiZeile>
          ) : (
            <div key={i} className="flex flex-col items-end">
              <Bubble align="end" className="max-w-[88%]">
                <BubbleContent>
                  <span className="sr-only">{tx.chat.vonDir} </span>
                  {m.text}
                </BubbleContent>
              </Bubble>
            </div>
          ),
        )}
        {laeuft && (
          <KiZeile ohneAnsage>
            <DenktNach saetze={tx.denkt.saetze} />
          </KiZeile>
        )}
        {fehler && !laeuft && (
          <div className="space-y-2 sm:pl-10">
            <Hinweis art={fehler.code === "limit" ? "warnung" : "fehler"}>
              {fehler.fehler} {fehler.code !== "limit" && tx.chat.fehlerHinweis}
            </Hinweis>
            {fehler.code !== "limit" && fehler.code !== "ki_aus" && (
              <Button size="sm" variant="outline" onClick={() => void anfragen(abschnitt, verlauf)}>
                {tx.chat.nochmal}
              </Button>
            )}
          </div>
        )}
        <div ref={ende} />
      </div>

      {/* Eingabe */}
      <ChatEingabe
        className="mt-6"
        wert={eingabe}
        onWertChange={setEingabe}
        onSenden={senden}
        sendenGesperrt={laeuft}
        texte={{
          label: tx.chat.eingabeLabel,
          platzhalter: tx.chat.eingabePlatzhalter,
          zuhoeren: tx.chat.zuhoeren,
          senden: tx.chat.senden,
          sprechen: tx.chat.sprechen,
          sprechenStopp: tx.chat.sprechenStopp,
          tastenHinweis: tx.chat.tastenHinweis,
        }}
        mikrofon={
          sprache.verfuegbar
            ? {
                hoertZu: sprache.hoertZu,
                onStart: () => {
                  vorSprache.current = eingabe.trim();
                  sprache.start();
                },
                onStopp: sprache.stopp,
              }
            : null
        }
        aktionen={
          (abschnitt === "hobbys" || abschnitt === "sprachen") && naechster ? (
            <Button size="sm" variant="ghost" onClick={() => setAbschnitt(naechster)}>
              {tx.chat.ueberspringen}
            </Button>
          ) : null
        }
      />
      {sprache.fehler && !mikroGesperrt && <p className="mt-2 text-sm text-fehler">{tx.chat.sprechenFehler}</p>}
    </div>
  );
}

/** Nachricht der KI: links, mit kleinem Logo-Kreis. */
function KiZeile({ children, ohneAnsage = false }: { children: ReactNode; ohneAnsage?: boolean }) {
  const tx = texte().editor.chat;
  return (
    <div className="flex items-end gap-2">
      <Avatar size="sm" aria-hidden>
        <AvatarFallback className="bg-haupt text-white">{produktnameAnzeige().charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>
            {!ohneAnsage && <span className="sr-only">{tx.vonKi} </span>}
            {children}
          </BubbleContent>
        </Bubble>
      </BubbleGroup>
    </div>
  );
}
