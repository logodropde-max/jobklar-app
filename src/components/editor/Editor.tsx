"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, PencilLine } from "lucide-react";
import type { Projekt } from "@/lib/types";
import { texte, t } from "@/i18n";
import { leeresAnschreiben } from "@/lib/leer";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from "@/components/ui/stepper";
import { melde } from "@/components/ui/toaster";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { AnschreibenVorschau } from "@/vorlagen/html/AnschreibenVorschau";
import { useProjekt } from "./useProjekt";
import { ErzaehlenBereich } from "./ErzaehlenBereich";
import { BearbeitenBereich } from "./BearbeitenBereich";
import { DesignBereich } from "./DesignBereich";
import { AnschreibenBereich } from "./AnschreibenBereich";
import { CheckBereich } from "./CheckBereich";
import { DownloadBereich } from "./DownloadBereich";
import { abschnittAusgefuellt } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

type BereichId = "erzaehlen" | "bearbeiten" | "design" | "anschreiben" | "check" | "download";
type SchrittId = "erzaehlen" | "feinschliff" | "anschreiben" | "fertig";

/** Vier Schritte im Fortschritt. Jeder fasst einen oder zwei der sechs Bereiche zusammen. */
const SCHRITTE: { id: SchrittId; bereiche: BereichId[] }[] = [
  { id: "erzaehlen", bereiche: ["erzaehlen"] },
  { id: "feinschliff", bereiche: ["bearbeiten", "design"] },
  { id: "anschreiben", bereiche: ["anschreiben"] },
  { id: "fertig", bereiche: ["check", "download"] },
];

const besuchtSchluessel = (projektId: string) => `bewerbung.editor.feinschliff.${projektId}`;

/**
 * Welche Schritte sind erledigt? Kommt aus den Daten:
 * Erzählen, wenn „Über dich“ und Erfahrung oder Ausbildung ausgefüllt sind. Feinschliff, sobald er einmal besucht wurde.
 * Anschreiben, wenn Absätze da sind oder nur ein Lebenslauf gewünscht ist. „Fertig“ ist der letzte Schritt und wird nie abgehakt.
 */
function erledigteSchritte(p: Projekt, feinschliffBesucht: boolean): Record<SchrittId, boolean> {
  const l = p.lebenslauf;
  return {
    erzaehlen: abschnittAusgefuellt(l, "persoenlich") && (abschnittAusgefuellt(l, "erfahrung") || abschnittAusgefuellt(l, "ausbildung")),
    feinschliff: feinschliffBesucht,
    anschreiben: (p.anschreiben?.absaetze.length ?? 0) > 0 || p.ziel === "lebenslauf",
    fertig: false,
  };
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

export function Editor({ kontoId, fotoId }: { kontoId?: string | null; fotoId?: string | null }) {
  const tx = texte().editor;
  const { projekt, aendern, nutzer, hatAbo, stand, jetztSpeichern } = useProjekt(kontoId);
  const [bereich, setBereich] = useState<BereichId | null>(null);
  const [vorschauArt, setVorschauArt] = useState<"lebenslauf" | "anschreiben">("lebenslauf");
  const [handyVorschau, setHandyVorschau] = useState(false);
  const [feinschliffBesucht, setFeinschliffBesucht] = useState(false);
  const [speichert, setSpeichert] = useState(false);
  const fotoUebernommen = useRef(false);
  const bereit = !!projekt;
  const projektId = projekt?.id;

  const aktiv: BereichId = bereich ?? (projekt?.ziel === "anschreiben" ? "anschreiben" : "erzaehlen");
  const aktivIndex = SCHRITTE.findIndex((s) => s.bereiche.includes(aktiv));
  const schritt = SCHRITTE[aktivIndex];

  useEffect(() => {
    if (!fotoId || !bereit || fotoUebernommen.current) return;
    fotoUebernommen.current = true;
    void fotoAlsDatenUrl(fotoId).then((url) => {
      if (!url) return;
      aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: url } } }));
      setBereich("design");
    });
  }, [fotoId, bereit, aendern]);

  // „Feinschliff besucht“ merkt sich der Browser je Bewerbung (reine Anzeige, nicht Teil des Projekts)
  useEffect(() => {
    if (!projektId) return;
    try {
      setFeinschliffBesucht(window.localStorage.getItem(besuchtSchluessel(projektId)) === "1");
    } catch {
      /* ohne Speicher gilt der Besuch nur für diese Sitzung */
    }
  }, [projektId]);
  useEffect(() => {
    if (!projektId || schritt.id !== "feinschliff") return;
    setFeinschliffBesucht(true);
    try {
      window.localStorage.setItem(besuchtSchluessel(projektId), "1");
    } catch {
      /* siehe oben */
    }
  }, [projektId, schritt.id]);

  if (!projekt) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-leise" role="status">
        {texte().allgemein.laden}
      </div>
    );
  }

  const ctx: EditorKontext = { projekt, aendern, nutzer, hatAbo };
  const erledigt = erledigteSchritte(projekt, feinschliffBesucht);

  /** Zurück geht immer. Vor geht, wenn der Schritt davor erledigt ist. Wer nur ein Anschreiben will, darf direkt dorthin. */
  const erreichbar = (i: number) =>
    i <= aktivIndex || erledigt[SCHRITTE[i - 1].id] || (SCHRITTE[i].id === "anschreiben" && projekt.ziel === "anschreiben");

  function geheZu(b: BereichId) {
    setBereich(b);
    setHandyVorschau(false);
    if (b === "anschreiben") setVorschauArt("anschreiben");
    else if (b !== "download" && b !== "check") setVorschauArt("lebenslauf");
  }
  function geheZuSchritt(i: number) {
    if (i === aktivIndex) return;
    geheZu(SCHRITTE[i].bereiche[0]);
    window.scrollTo({ top: 0 });
  }
  const gesperrtText = (i: number) => t(tx.fortschritt.gesperrt, { schritt: tx.schritte[SCHRITTE[i - 1].id] });

  async function speichern() {
    setSpeichert(true);
    const ok = await jetztSpeichern();
    setSpeichert(false);
    if (ok) melde.erfolg(tx.meldungen.gespeichert);
    else melde.fehler(tx.meldungen.speichernFehler, tx.speichern.fehler);
  }

  const zeigeAnschreiben = vorschauArt === "anschreiben" && !!projekt.anschreiben;
  const vorschau = zeigeAnschreiben ? (
    <AnschreibenVorschau anschreiben={projekt.anschreiben!} lebenslauf={projekt.lebenslauf} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} />
  ) : (
    <LebenslaufVorschau lebenslauf={projekt.lebenslauf} wasserzeichen={!hatAbo} wasserzeichenText={tx.vorschau.wasserzeichen} />
  );

  const standText = stand === "laeuft" ? tx.speichern.laeuft : stand === "konto" ? tx.speichern.konto : stand === "fehler" ? tx.speichern.fehler : tx.speichern.lokal;

  // Nächster Bereich in der Reihenfolge: erst der zweite Bereich im Schritt, dann der nächste Schritt
  const bereichIndex = schritt.bereiche.indexOf(aktiv);
  const naechsterImSchritt = schritt.bereiche[bereichIndex + 1];
  const naechsterSchritt = !naechsterImSchritt && aktivIndex < SCHRITTE.length - 1 ? aktivIndex + 1 : null;

  const reiterKlassen = (an: boolean) =>
    cn("min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors", an ? "bg-flaeche text-haupt-dunkel shadow-leise" : "text-leise hover:text-text");

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-5 lg:pb-16">
      {/* Fortschritt */}
      <div className="mb-4 rounded-lg border border-linie bg-flaeche px-2 py-1.5 shadow-leise sm:px-4 sm:py-2.5">
        <Stepper value={aktivIndex + 1} onValueChange={(n) => geheZuSchritt(n - 1)} aria-label={tx.fortschritt.label}>
          <StepperNav>
            {SCHRITTE.map((s, i) => {
              const frei = erreichbar(i);
              return (
                <StepperItem key={s.id} step={i + 1} completed={erledigt[s.id]} locked={!frei}>
                  <StepperTrigger
                    lockedHint={frei ? undefined : gesperrtText(i)}
                    onLockedClick={() => melde.info(tx.fortschritt.gesperrtTitel, gesperrtText(i))}
                  >
                    <StepperIndicator>{i + 1}</StepperIndicator>
                    <StepperTitle>{tx.schritte[s.id]}</StepperTitle>
                    {erledigt[s.id] && i !== aktivIndex && <span className="sr-only">({tx.fortschritt.erledigt})</span>}
                  </StepperTrigger>
                  {i < SCHRITTE.length - 1 && <StepperSeparator />}
                </StepperItem>
              );
            })}
          </StepperNav>
        </Stepper>
      </div>

      {/* Unter-Reiter des Schritts und Speicherstand */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {schritt.bereiche.length > 1 ? (
          <nav aria-label={tx.fortschritt.unterbereiche} className="inline-flex rounded-full border border-linie bg-grund p-1">
            {schritt.bereiche.map((b) => (
              <button key={b} type="button" onClick={() => geheZu(b)} aria-current={aktiv === b ? "page" : undefined} className={reiterKlassen(aktiv === b)}>
                {tx.bereiche[b]}
              </button>
            ))}
          </nav>
        ) : (
          <p className="text-[15px] font-semibold text-leise sm:hidden">{t(tx.fortschritt.schritt, { nr: aktivIndex + 1, gesamt: SCHRITTE.length })}</p>
        )}
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-2">
          <p className="text-sm text-leise" aria-live="polite">
            {standText}
          </p>
          {nutzer ? (
            <Button variant="ghost" size="sm" onClick={() => void speichern()} disabled={speichert}>
              {tx.speichern.knopf}
            </Button>
          ) : (
            <Link href="/login?weiter=/editor" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              {tx.speichern.anmelden}
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-12">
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

          {/* Weiter in der Reihenfolge */}
          {(naechsterImSchritt || naechsterSchritt !== null) && (
            <div className="mt-10 flex flex-wrap items-center justify-end gap-3 border-t border-linie pt-5">
              {naechsterImSchritt ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    geheZu(naechsterImSchritt);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  {t(tx.fortschritt.weiter, { schritt: tx.bereiche[naechsterImSchritt] })}
                  <ArrowRight aria-hidden />
                </Button>
              ) : naechsterSchritt !== null && erreichbar(naechsterSchritt) ? (
                <Button variant="outline" onClick={() => geheZuSchritt(naechsterSchritt)}>
                  {t(tx.fortschritt.weiter, { schritt: tx.schritte[SCHRITTE[naechsterSchritt].id] })}
                  <ArrowRight aria-hidden />
                </Button>
              ) : (
                naechsterSchritt !== null && <p className="text-sm text-leise">{gesperrtText(naechsterSchritt)}</p>
              )}
            </div>
          )}
        </section>

        <aside className={cn(handyVorschau ? "" : "hidden", "lg:block")} aria-label={tx.vorschau.zeigen}>
          {/* Der schlanke Kopf ist 4rem hoch und klebt unter dem Testmodus-Band */}
          <div className="lg:sticky lg:top-[calc(var(--band)+5rem)]">
            {projekt.anschreiben && (
              <div className="mb-3 inline-flex rounded-full border border-linie bg-grund p-1" role="tablist">
                {(["lebenslauf", "anschreiben"] as const).map((a) => (
                  <button key={a} type="button" role="tab" aria-selected={vorschauArt === a} onClick={() => setVorschauArt(a)} className={reiterKlassen(vorschauArt === a)}>
                    {tx.vorschau[a]}
                  </button>
                ))}
              </div>
            )}
            <div
              className={cn(
                "max-h-none overflow-hidden rounded-lg border border-linie bg-flaeche shadow-leise lg:overflow-y-auto",
                projekt.anschreiben ? "lg:max-h-[calc(100dvh-var(--band)-10.5rem)]" : "lg:max-h-[calc(100dvh-var(--band)-6.5rem)]",
              )}
            >
              {vorschau}
            </div>
          </div>
        </aside>
      </div>

      {/* Umschalter am Handy */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-linie bg-grund/95 p-3 backdrop-blur lg:hidden">
        <Button className="w-full" variant={handyVorschau ? "outline" : "default"} onClick={() => setHandyVorschau((v) => !v)}>
          {handyVorschau ? <PencilLine aria-hidden /> : <Eye aria-hidden />}
          {handyVorschau ? tx.vorschau.ausblenden : tx.vorschau.zeigen}
        </Button>
      </div>
    </div>
  );
}
