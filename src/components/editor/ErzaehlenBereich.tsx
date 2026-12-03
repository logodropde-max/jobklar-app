"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, MessageCircle, PencilLine, Undo2 } from "lucide-react";
import { ABSCHNITTE, type AbschnittId, type ChatNachricht, type KiAbschnittAnfrage, type KiAbschnittAntwort, type KiFehler } from "@/lib/types";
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
import { abschnittAusgefuellt, ohneFoto } from "./uebernehmen";
import { kiRueckgaengig, kiUebernehmen } from "./verlauf";
import { BearbeitenBereich } from "./BearbeitenBereich";
import { LebenslaufHochladen } from "./LebenslaufHochladen";
import type { EditorKontext } from "./kontext";

export type ErzaehlModus = "ki" | "selbst";

/**
 * Schritt „Erzählen“: oben der Umschalter „Mit KI erzählen“ / „Selbst ausfüllen“.
 * Beide Wege schreiben in dasselbe Projekt. Der Chat bleibt beim Wechsel erhalten (er wird nur ausgeblendet).
 */
export function ErzaehlenBereich({ ctx, modus, onModus }: { ctx: EditorKontext; modus: ErzaehlModus; onModus: (m: ErzaehlModus) => void }) {
  const tx = texte().editor;
  const wege = [
    { id: "ki", text: tx.modus.ki, symbol: MessageCircle },
    { id: "selbst", text: tx.modus.selbst, symbol: PencilLine },
  ] as const;
  return (
    <div>
      <div role="group" aria-label={tx.modus.label} className="mb-6 grid grid-cols-2 rounded-full border border-linie bg-grund p-1 sm:inline-grid">
        {wege.map(({ id, text, symbol: Symbol }) => (
          <button
            key={id}
            type="button"
            aria-pressed={modus === id}
            onClick={() => onModus(id)}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors sm:px-5",
              modus === id ? "bg-flaeche text-haupt-dunkel shadow-leise" : "text-leise hover:text-text",
            )}
          >
            <Symbol aria-hidden className="size-4" />
            {text}
          </button>
        ))}
      </div>

      <div hidden={modus !== "ki"}>
        <KiChat ctx={ctx} />
      </div>
      {modus === "selbst" && (
        <div className="space-y-4">
          <p className="text-[15px] text-leise">{tx.modus.selbstHinweis}</p>
          <LebenslaufHochladen ctx={ctx} />
          <BearbeitenBereich ctx={ctx} alleOffen />
        </div>
      )}
    </div>
  );
}

/**
 * Erzähl-Chat. Schlägt die KI Varianten vor, steht die erste sofort im Lebenslauf und leuchtet in der Vorschau auf.
 * Die anderen lassen sich mit „Diese nehmen“ austauschen, „Rückgängig“ nimmt die Änderung zurück.
 * `nurAbschnitt`: Chat nur zu einem Thema (z. B. „Über dich“ im Schritt Anschreiben).
 */
export function KiChat({ ctx, nurAbschnitt }: { ctx: EditorKontext; nurAbschnitt?: AbschnittId }) {
  const tx = texte().editor;
  const { projekt, aendern } = ctx;
  const l = projekt.lebenslauf;
  const [abschnitt, setAbschnitt] = useState<AbschnittId>(() => nurAbschnitt ?? ABSCHNITTE.find((a) => !abschnittAusgefuellt(l, a)) ?? "persoenlich");
  const [eingabe, setEingabe] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<KiFehler | null>(null);
  const ende = useRef<HTMLDivElement>(null);
  const vorSprache = useRef("");

  const sprache = useSpracheingabe((text) => setEingabe((vorSprache.current ? vorSprache.current + " " : "") + text));
  const verlauf: ChatNachricht[] = projekt.chat[abschnitt] ?? [];

  useEffect(() => {
    if (ende.current?.offsetParent) ende.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [verlauf.length, laeuft]);

  // Mikrofon nicht freigegeben: Meldung über den Toaster. Andere Fehler stehen als Hinweis unter der Eingabe.
  const mikroGesperrt = sprache.fehler === "not-allowed" || sprache.fehler === "service-not-allowed";
  useEffect(() => {
    if (!mikroGesperrt) return;
    const c = texte().editor.chat;
    melde.fehler(c.mikroGesperrtTitel, c.mikroGesperrtText);
  }, [mikroGesperrt]);

  const naechster = nurAbschnitt ? undefined : ABSCHNITTE[ABSCHNITTE.indexOf(abschnitt) + 1];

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
      bisherigeDaten: ohneFoto(ctx.aktuell().lebenslauf),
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
      return;
    }
    // Die erste Variante, die etwas ändert, kommt sofort in den Lebenslauf. Vorher entsteht ein Schnappschuss.
    const varianten = d.varianten.slice(0, 3);
    const stand = ctx.aktuell();
    let nr = -1;
    let erg: ReturnType<typeof kiUebernehmen> = null;
    for (let i = 0; i < varianten.length && !erg; i++) {
      erg = kiUebernehmen(stand, varianten[i].daten);
      if (erg) nr = i;
    }
    if (!erg) {
      // Nichts Verwertbares: nichts übernehmen, kein Aufleuchten, kein Rückgängig
      chatSetzen(a, (alt) => [...alt, { rolle: "ki", text: tx.chat.nichtsVerwertbar, zeit }]);
      return;
    }
    const neu = erg;
    const nachricht: ChatNachricht = {
      rolle: "ki",
      text: [tx.chat.eingetragen, d.hinweis].filter(Boolean).join(" "),
      varianten,
      gewaehlt: nr,
      schnappschussId: neu.schnappschuss.id,
      zeit,
    };
    aendern((p) => ({ ...p, lebenslauf: neu.projekt.lebenslauf, verlauf: neu.projekt.verlauf, chat: { ...p.chat, [a]: [...(p.chat[a] ?? []), nachricht] } }));
    ctx.aufleuchten(neu.felder);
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

  const nachrichtAendern = (p: typeof projekt, i: number, n: Partial<ChatNachricht>) => ({
    ...p.chat,
    [abschnitt]: (p.chat[abschnitt] ?? []).map((m, j) => (j === i ? { ...m, ...n } : m)),
  });

  /** Andere Variante nehmen: tauscht die bisherige sauber aus, solange die Stelle nicht von Hand geändert wurde. */
  function nehmen(i: number, nr: number) {
    const stand = ctx.aktuell();
    const m = (stand.chat[abschnitt] ?? [])[i];
    const v = m?.varianten?.[nr];
    if (!v) return;
    const bisher = (stand.verlauf ?? []).find((s) => s.id === m.schnappschussId);
    const erg = kiUebernehmen(stand, v.daten, bisher);
    if (!erg) {
      melde.info(tx.chat.nichtsNeues);
      return;
    }
    aendern((p) => ({ ...p, lebenslauf: erg.projekt.lebenslauf, verlauf: erg.projekt.verlauf, chat: nachrichtAendern(p, i, { gewaehlt: nr, schnappschussId: erg.schnappschuss.id }) }));
    ctx.aufleuchten(erg.felder);
  }

  /** KI-Änderung zurücknehmen. Geht nur, solange die Stelle danach nicht von Hand geändert wurde. */
  function rueckgaengig(i: number) {
    const stand = ctx.aktuell();
    const id = (stand.chat[abschnitt] ?? [])[i]?.schnappschussId;
    const erg = id ? kiRueckgaengig(stand, id) : null;
    if (!erg) {
      melde.info(tx.chat.rueckgaengigNichtMoeglich, tx.chat.rueckgaengigNichtMoeglichText);
      return;
    }
    aendern((p) => ({ ...p, lebenslauf: erg.projekt.lebenslauf, verlauf: erg.projekt.verlauf, chat: nachrichtAendern(p, i, { gewaehlt: undefined, schnappschussId: undefined }) }));
    ctx.aufleuchten(erg.felder);
  }

  return (
    <div>
      {/* Themen */}
      {!nurAbschnitt && (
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
      )}

      {/* Verlauf */}
      <div className="flex flex-col gap-5" aria-live="polite">
        <KiZeile>{tx.einstiegsfrage[abschnitt]}</KiZeile>
        {verlauf.map((m, i) =>
          m.varianten?.length ? (
            <div key={i} className="space-y-3">
              <KiZeile>{m.text}</KiZeile>
              <div className="space-y-3 sm:pl-10">
                {m.gewaehlt !== undefined && m.varianten[m.gewaehlt] && (
                  <div className="rounded-lg border border-haupt bg-flaeche p-4 shadow-leise ring-4 ring-haupt/10 sm:p-5">
                    <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-haupt-dunkel">
                      <Check aria-hidden className="size-4" strokeWidth={3} />
                      {tx.chat.imLebenslauf}
                      <span className="font-normal text-leise">· {tx.chat.varianteArten[m.varianten[m.gewaehlt].art] ?? m.varianten[m.gewaehlt].art}</span>
                    </p>
                    <p className="whitespace-pre-line text-[16px] leading-relaxed">{m.varianten[m.gewaehlt].vorschau}</p>
                  </div>
                )}
                {m.varianten.length > (m.gewaehlt === undefined ? 0 : 1) && (
                  <div>
                    <p className="mb-2 text-[15px] text-leise">{tx.chat.andere}</p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {m.varianten.map((v, nr) =>
                        nr === m.gewaehlt ? null : (
                          <li key={nr} className="flex flex-col rounded-lg border border-linie bg-flaeche p-3.5">
                            <p className="mb-1 text-sm font-bold text-leise">{tx.chat.varianteArten[v.art] ?? v.art}</p>
                            <p className="line-clamp-4 flex-1 whitespace-pre-line text-[15px] leading-snug">{v.vorschau}</p>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-3 self-start"
                              onClick={() => nehmen(i, nr)}
                              aria-label={t(tx.chat.dieseNehmenLabel, { art: tx.chat.varianteArten[v.art] ?? v.art })}
                            >
                              {tx.chat.dieseNehmen}
                            </Button>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {m.schnappschussId && (projekt.verlauf ?? []).some((s) => s.id === m.schnappschussId) && (
                    <Button size="sm" variant="ghost" onClick={() => rueckgaengig(i)}>
                      <Undo2 aria-hidden />
                      {tx.chat.rueckgaengig}
                    </Button>
                  )}
                  {i === verlauf.length - 1 && m.gewaehlt !== undefined && naechster && (
                    <Button size="sm" variant="outline" onClick={() => setAbschnitt(naechster)}>
                      {t(tx.chat.naechsterAbschnitt, { abschnitt: tx.abschnitte[naechster] })}
                    </Button>
                  )}
                </div>
                {i === verlauf.length - 1 && m.gewaehlt !== undefined && !naechster && !nurAbschnitt && <p className="text-[15px] text-leise">{tx.chat.fertigAlle}</p>}
              </div>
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
