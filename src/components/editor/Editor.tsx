"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Check, CloudOff, Maximize2 } from "lucide-react";
import type { VorlageId } from "@/lib/types";
import { texte, t } from "@/i18n";
import { leeresAnschreiben } from "@/lib/leer";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from "@/components/ui/stepper";
import { melde } from "@/components/ui/toaster";
import { VORLAGEN } from "@/vorlagen/vorlagen";
import { LebenslaufVorschau, type VorschauKlick } from "@/vorlagen/html/LebenslaufVorschau";
import { AnschreibenVorschau } from "@/vorlagen/html/AnschreibenVorschau";
import { useProjekt, type SpeicherStand } from "./useProjekt";
import { ErzaehlenBereich, type ErzaehlModus } from "./ErzaehlenBereich";
import { FELD_AUSSEHEN, PruefenBereich } from "./PruefenBereich";
import { AnschreibenBereich } from "./AnschreibenBereich";
import { DownloadBereich } from "./DownloadBereich";
import { AufleuchtRahmen, type AufleuchtSignal } from "./Aufleuchten";
import { abschnittAusgefuellt } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

type SchrittId = "erzaehlen" | "pruefen" | "anschreiben" | "fertig";
type VorschauArt = "lebenslauf" | "anschreiben";

/** Ein Weg von vorne nach hinten, ohne Unter-Reiter. */
const SCHRITTE: SchrittId[] = ["erzaehlen", "pruefen", "anschreiben", "fertig"];

/** Was sich der Browser je Bewerbung merkt (reine Anzeige, nicht Teil des Projekts): So geht es beim nächsten Besuch an derselben Stelle weiter. */
interface Ansicht {
  schritt?: SchrittId;
  modus?: ErzaehlModus;
  pruefenBesucht?: boolean;
  anschreibenUebersprungen?: boolean;
}
const ansichtSchluessel = (projektId: string) => `bewerbung.editor.ansicht.${projektId}`;

function ladeAnsicht(projektId: string): Ansicht {
  try {
    const a = JSON.parse(window.localStorage.getItem(ansichtSchluessel(projektId)) ?? "{}") as Ansicht;
    return a && typeof a === "object" ? { ...a, schritt: SCHRITTE.includes(a.schritt as SchrittId) ? a.schritt : undefined } : {};
  } catch {
    return {};
  }
}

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

export function Editor({ kontoId, fotoId, vorlage }: { kontoId?: string | null; fotoId?: string | null; vorlage?: string | null }) {
  const tx = texte().editor;
  const { projekt, aendern, aktuell, nutzer, hatAbo, stand } = useProjekt(kontoId);
  const [ansicht, setAnsicht] = useState<Ansicht | null>(null);
  const [vorschauArt, setVorschauArt] = useState<VorschauArt>("lebenslauf");
  const [gross, setGross] = useState(false);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [signal, setSignal] = useState<AufleuchtSignal>({ felder: [], nr: 0 });
  const [fokus, setFokus] = useState<{ feld: string; nr: number } | null>(null);
  const fotoUebernommen = useRef(false);
  const vorlageUebernommen = useRef(false);
  const bereit = !!projekt;
  const projektId = projekt?.id;

  // Ansicht je Bewerbung laden und bei jeder Änderung merken
  useEffect(() => {
    if (projektId) setAnsicht(ladeAnsicht(projektId));
  }, [projektId]);
  const merke = useCallback(
    (n: Partial<Ansicht>) => {
      if (!projektId) return;
      setAnsicht((a) => {
        const neu = { ...(a ?? {}), ...n };
        try {
          window.localStorage.setItem(ansichtSchluessel(projektId), JSON.stringify(neu));
        } catch {
          /* ohne Speicher gilt die Ansicht nur für diese Sitzung */
        }
        return neu;
      });
    },
    [projektId],
  );

  const aufleuchten = useCallback((felder: string[]) => {
    if (felder.length) setSignal((s) => ({ felder, nr: s.nr + 1 }));
  }, []);

  /** Klick in Vorschau oder Check: zu „Prüfen“ springen und genau dieses Feld öffnen. */
  const zumFeld = useCallback(
    (feld: string) => {
      setFokus((f) => ({ feld, nr: (f?.nr ?? 0) + 1 }));
      setGross(false);
      setHinweis(null);
      setVorschauArt("lebenslauf");
      merke({ schritt: "pruefen", pruefenBesucht: true });
    },
    [merke],
  );

  // Fertiges Bewerbungsfoto aus /fotos übernehmen
  useEffect(() => {
    if (!fotoId || !bereit || fotoUebernommen.current) return;
    fotoUebernommen.current = true;
    void fotoAlsDatenUrl(fotoId).then((url) => {
      if (!url) return;
      aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: url } } }));
      zumFeld(FELD_AUSSEHEN);
    });
  }, [fotoId, bereit, aendern, zumFeld]);

  // Vorlage aus dem Raster der Startseite (?vorlage=…): einmal setzen, danach im Schritt „Prüfen“ änderbar
  useEffect(() => {
    if (!vorlage || !bereit || vorlageUebernommen.current) return;
    vorlageUebernommen.current = true;
    const v = VORLAGEN.find((x) => x.id === (vorlage as VorlageId));
    if (v) aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, design: { ...p.lebenslauf.design, vorlage: v.id, schrift: v.schrift } } }));
    const url = new URL(window.location.href);
    url.searchParams.delete("vorlage");
    window.history.replaceState(null, "", url);
  }, [vorlage, bereit, aendern]);

  const klick: VorschauKlick = useMemo(
    () => ({ onFeld: zumFeld, label: (bereich) => t(tx.vorschau.bearbeiten, { bereich }), persoenlich: tx.vorschau.persoenlich }),
    [zumFeld, tx],
  );

  if (!projekt || !ansicht) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-leise" role="status">
        {texte().allgemein.laden}
      </div>
    );
  }

  const ctx: EditorKontext = { projekt, aendern, aktuell, aufleuchten, zumFeld, nutzer, hatAbo };
  const l = projekt.lebenslauf;
  const nurAnschreiben = projekt.ziel === "anschreiben";
  /** Nur Lebenslauf gewünscht und kein Anschreiben angelegt: Der Schritt wird übersprungen. */
  const anschreibenNichtNoetig = projekt.ziel === "lebenslauf" && !projekt.anschreiben;

  const aktiv: SchrittId = ansicht.schritt ?? (nurAnschreiben ? "anschreiben" : "erzaehlen");
  const aktivIndex = SCHRITTE.indexOf(aktiv);

  /** Was fehlt in einem Schritt noch? null = erledigt. Kommt aus den Daten. */
  const fehlt = (s: SchrittId): string | null => {
    switch (s) {
      case "erzaehlen":
        if (nurAnschreiben) return null; // der Lebenslauf ist dann freiwillig
        if (!abschnittAusgefuellt(l, "persoenlich")) return tx.fortschritt.fehlt.name;
        if (!abschnittAusgefuellt(l, "erfahrung") && !abschnittAusgefuellt(l, "ausbildung")) return tx.fortschritt.fehlt.station;
        return null;
      case "pruefen":
        return ansicht.pruefenBesucht || nurAnschreiben ? null : t(tx.fortschritt.gesperrt, { schritt: tx.schritte.pruefen });
      case "anschreiben":
        return (projekt.anschreiben?.absaetze.length ?? 0) > 0 || anschreibenNichtNoetig || ansicht.anschreibenUebersprungen ? null : tx.fortschritt.fehlt.anschreiben;
      case "fertig":
        return null;
    }
  };
  const erledigt = (s: SchrittId) => s !== "fertig" && fehlt(s) === null && !(s === "pruefen" && !ansicht.pruefenBesucht);
  /** Zurück geht immer. Vor geht, wenn alle Schritte davor erledigt sind. */
  const erstesHindernis = (i: number) => (i <= aktivIndex ? null : (SCHRITTE.slice(0, i).map(fehlt).find((f) => f !== null) ?? null));

  function geheZu(s: SchrittId) {
    setHinweis(null);
    setFokus(null);
    setGross(false);
    if (s === "anschreiben" && projekt?.anschreiben) setVorschauArt("anschreiben");
    else if (s !== "fertig") setVorschauArt("lebenslauf");
    merke({ schritt: s, ...(s === "pruefen" ? { pruefenBesucht: true } : {}) });
    window.scrollTo({ top: 0 });
  }

  const nachbar = (richtung: 1 | -1): SchrittId | null => {
    let i = aktivIndex + richtung;
    if (SCHRITTE[i] === "anschreiben" && anschreibenNichtNoetig) i += richtung;
    return SCHRITTE[i] ?? null;
  };
  const naechster = nachbar(1);
  const vorheriger = nachbar(-1);

  function weiter() {
    if (!naechster) return;
    // Fehlt in diesem oder einem früheren Schritt noch etwas? Dann freundlich sagen, was.
    const f = SCHRITTE.slice(0, aktivIndex + 1).map(fehlt).find((x) => x !== null);
    if (f) {
      setHinweis(f);
      return;
    }
    geheZu(naechster);
  }

  function ueberspringen() {
    merke({ anschreibenUebersprungen: true, schritt: "fertig" });
    setHinweis(null);
    setVorschauArt("lebenslauf");
    window.scrollTo({ top: 0 });
  }

  const zeigeAnschreiben = vorschauArt === "anschreiben" && !!projekt.anschreiben;
  const vorschau = (mitKlick: boolean) =>
    zeigeAnschreiben ? (
      <AnschreibenVorschau anschreiben={projekt.anschreiben!} lebenslauf={l} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} />
    ) : (
      <LebenslaufVorschau lebenslauf={l} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} klick={mitKlick ? klick : undefined} />
    );

  const artWahl = projekt.anschreiben ? (
    <div className="inline-flex rounded-full border border-linie bg-grund p-1" role="group" aria-label={tx.vorschau.artLabel}>
      {(["lebenslauf", "anschreiben"] as const).map((a) => (
        <button
          key={a}
          type="button"
          aria-pressed={vorschauArt === a}
          onClick={() => setVorschauArt(a)}
          className={cn("min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors", vorschauArt === a ? "bg-flaeche text-haupt-dunkel shadow-leise" : "text-leise hover:text-text")}
        >
          {tx.vorschau[a]}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-32 pt-3 lg:pb-16">
      {/* Schritt (am Handy) und Speicherstand */}
      <div className="mb-2 flex min-h-7 items-center justify-between gap-3">
        <p className="text-sm font-semibold text-leise sm:invisible">{t(tx.fortschritt.schritt, { nr: aktivIndex + 1, gesamt: SCHRITTE.length })}</p>
        <Speicherstand stand={stand} />
      </div>

      {/* Fortschritt */}
      <div className="mb-4 rounded-lg border border-linie bg-flaeche px-2 py-1.5 shadow-leise sm:px-4 sm:py-2.5">
        <Stepper value={aktivIndex + 1} onValueChange={(n) => n - 1 !== aktivIndex && geheZu(SCHRITTE[n - 1])} aria-label={tx.fortschritt.label}>
          <StepperNav>
            {SCHRITTE.map((s, i) => {
              const hindernis = erstesHindernis(i);
              const entfaellt = s === "anschreiben" && anschreibenNichtNoetig;
              return (
                // Am Handy bekommt der aktuelle Schritt den Platz für seinen Namen, die anderen teilen sich den Rest
                <StepperItem key={s} step={i + 1} completed={erledigt(s) && !entfaellt} locked={hindernis !== null} className={i === aktivIndex ? "max-sm:!flex-none" : undefined}>
                  <StepperTrigger lockedHint={hindernis ?? undefined} onLockedClick={() => melde.info(tx.fortschritt.gesperrtTitel, hindernis ?? undefined)}>
                    <StepperIndicator>{entfaellt ? "–" : i + 1}</StepperIndicator>
                    <StepperTitle>
                      {tx.schritte[s]}
                      {entfaellt && <span className="ml-1.5 font-normal text-leise">({tx.fortschritt.nichtNoetig})</span>}
                    </StepperTitle>
                    {erledigt(s) && !entfaellt && i !== aktivIndex && <span className="sr-only">({tx.fortschritt.erledigt})</span>}
                  </StepperTrigger>
                  {i < SCHRITTE.length - 1 && <StepperSeparator className="max-sm:mx-0.5 max-sm:min-w-2" />}
                </StepperItem>
              );
            })}
          </StepperNav>
        </Stepper>
      </div>

      {/* Am Handy: schmale Mini-Vorschau, die live mitläuft. Antippen öffnet die große Vorschau. */}
      <AufleuchtRahmen signal={signal} className="sticky top-[calc(var(--band)+4rem)] z-20 -mx-4 mb-5 border-b border-linie bg-grund/95 px-4 py-2 backdrop-blur lg:hidden">
        <div data-feld="alles" className="relative flex items-center gap-3 rounded-lg">
          <div aria-hidden className="pointer-events-none h-20 w-[57px] shrink-0 select-none overflow-hidden rounded border border-linie bg-white">
            {vorschau(false)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-tight">{tx.vorschau.mini}</p>
            <p className="text-sm text-leise">{tx.vorschau.miniHinweis}</p>
          </div>
          <Maximize2 aria-hidden className="mr-1 size-5 shrink-0 text-haupt" />
          <button type="button" onClick={() => setGross(true)} aria-label={tx.vorschau.miniOeffnen} className="absolute inset-0 rounded-lg" />
        </div>
      </AufleuchtRahmen>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-12">
        <section>
          {aktiv === "erzaehlen" && <ErzaehlenBereich ctx={ctx} modus={ansicht.modus ?? "ki"} onModus={(modus) => merke({ modus })} />}
          {aktiv === "pruefen" && <PruefenBereich ctx={ctx} fokus={fokus} />}
          {aktiv === "anschreiben" && (
            <AnschreibenBereich
              ctx={ctx}
              onUeberspringen={ueberspringen}
              beimAnlegen={() => {
                aendern((p) => ({ ...p, anschreiben: p.anschreiben ?? leeresAnschreiben(p.lebenslauf.id) }));
                setVorschauArt("anschreiben");
              }}
            />
          )}
          {aktiv === "fertig" && <DownloadBereich ctx={ctx} />}

          {/* Unten immer: groß „Weiter“, klein „Zurück“. Am Handy fest am unteren Rand. */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-linie bg-grund/95 px-4 py-3 backdrop-blur lg:static lg:mt-10 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5 lg:backdrop-blur-none">
            {hinweis && (
              <p role="status" className="mb-3 rounded-md border border-haupt/20 bg-haupt-hell px-4 py-2.5 text-[15px] text-haupt-dunkel">
                {hinweis}
              </p>
            )}
            <div className="flex items-center gap-2">
              {vorheriger && (
                <Button variant="ghost" size="sm" onClick={() => geheZu(vorheriger)}>
                  <ArrowLeft aria-hidden />
                  {tx.fortschritt.zurueck}
                </Button>
              )}
              {naechster && (
                <Button size="lg" onClick={weiter} className="ml-auto flex-1 lg:min-w-48 lg:flex-none">
                  {tx.fortschritt.weiter}
                  <ArrowRight aria-hidden />
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Am PC: Vorschau rechts, bleibt beim Scrollen stehen */}
        <aside className="hidden lg:block" aria-label={tx.vorschau.zeigen}>
          {/* Der schlanke Kopf ist 4rem hoch und klebt unter dem Testmodus-Band */}
          <div className="lg:sticky lg:top-[calc(var(--band)+5rem)]">
            {artWahl && <div className="mb-3">{artWahl}</div>}
            <AufleuchtRahmen
              signal={signal}
              mitScrollen
              className={cn(
                "overflow-y-auto rounded-lg border border-linie bg-flaeche shadow-leise",
                projekt.anschreiben ? "max-h-[calc(100dvh-var(--band)-10.5rem)]" : "max-h-[calc(100dvh-var(--band)-6.5rem)]",
              )}
            >
              {vorschau(true)}
            </AufleuchtRahmen>
          </div>
        </aside>
      </div>

      {/* Am Handy: große Vorschau als Vollbild mit „Schließen“. Zeigt alle Seiten, ein Tipp auf eine Stelle springt zum Feld. */}
      <DialogPrimitive.Root open={gross} onOpenChange={setGross}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-[80] flex flex-col bg-grund lg:hidden">
            <div className="flex items-center justify-between gap-3 border-b border-linie px-4 py-2">
              <DialogPrimitive.Title className="text-lg font-bold">{tx.vorschau.zeigen}</DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <Button variant="outline" size="sm">
                  {tx.vorschau.schliessen}
                </Button>
              </DialogPrimitive.Close>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {artWahl && <div className="mb-3">{artWahl}</div>}
              <AufleuchtRahmen signal={signal} className="overflow-hidden rounded-lg border border-linie bg-flaeche shadow-leise">
                {vorschau(true)}
              </AufleuchtRahmen>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

/** Ruhiger Speicherstand oben rechts: kleines Häkchen und „Gespeichert“. */
function Speicherstand({ stand }: { stand: SpeicherStand }) {
  const tx = texte().editor.speichern;
  const fehler = stand === "fehler";
  const text = stand === "laeuft" ? tx.laeuft : fehler ? tx.fehler : tx.gespeichert;
  const lang = fehler ? tx.fehlerLang : stand === "konto" ? tx.konto : tx.lokal;
  return (
    <p className={cn("ml-auto flex items-center gap-1.5 text-sm", fehler ? "text-warnung" : "text-leise")} aria-live="polite" title={lang}>
      {fehler ? <CloudOff aria-hidden className="size-4" /> : stand !== "laeuft" && <Check aria-hidden className="size-4 text-haupt" strokeWidth={3} />}
      {text}
      <span className="sr-only">. {lang}</span>
    </p>
  );
}
