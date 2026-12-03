"use client";

import { useState } from "react";
import { AlignLeft, Briefcase, Zap, type LucideIcon } from "lucide-react";
import type { Anschreiben, KiAnschreibenAnfrage, KiFehler, Ton } from "@/lib/types";
import { texte } from "@/i18n";
import { Knopf } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Field, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
import { Feld, Textfeld } from "./Feld";
import { postJson } from "./api";
import { abschnittAusgefuellt, ohneFoto } from "./uebernehmen";
import { KiChat } from "./ErzaehlenBereich";
import type { EditorKontext } from "./kontext";

/** Die drei Töne der Logik (Typ `Ton`), je mit Symbol. Namen und Beispielsätze kommen aus den Texten. */
const TOENE: { ton: Ton; symbol: LucideIcon }[] = [
  { ton: "sachlich", symbol: Briefcase },
  { ton: "motiviert", symbol: Zap },
  { ton: "kurz", symbol: AlignLeft },
];

/** Antwort von /api/ki/anschreiben: entweder { anschreiben: {...} } oder direkt die Felder. */
type AnschreibenAntwort = Partial<Anschreiben> & { anschreiben?: Partial<Anschreiben> };

export function AnschreibenBereich({ ctx, beimAnlegen, onUeberspringen }: { ctx: EditorKontext; beimAnlegen: () => void; onUeberspringen: () => void }) {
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
        <h2 className="mb-2 text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
        <p className="mb-5 text-leise">{tx.leer}</p>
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
    if (!r.ok) {
      melde.fehler(texte().editor.meldungen.kiFehler, r.fehler.fehler);
      return setFehler(r.fehler);
    }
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
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
        <p className="flex items-center gap-1 text-[15px] text-leise">
          {tx.ueberspringenHinweis}
          <button type="button" onClick={onUeberspringen} className="inline-flex min-h-11 items-center rounded-full px-2 text-base font-bold text-haupt underline underline-offset-4 hover:no-underline">
            {tx.ueberspringen}
          </button>
        </p>
      </div>

      {/* Nur Anschreiben gewünscht: Name und Adresse für den Briefkopf fragt die KI gleich hier ab */}
      {projekt.ziel === "anschreiben" && (!abschnittAusgefuellt(projekt.lebenslauf, "persoenlich") || (projekt.chat.persoenlich?.length ?? 0) > 0) && (
        <Karte>
          <h3 className="text-lg font-bold">{tx.zuDir}</h3>
          <p className="mb-4 mt-1 text-[15px] text-leise">{tx.zuDirText}</p>
          <KiChat ctx={ctx} nurAbschnitt="persoenlich" />
        </Karte>
      )}

      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.empfaenger}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={tx.firma} value={a.empfaenger.firma} onChange={(e) => setE("firma", e.target.value)} className="sm:col-span-2" />
          <Feld label={tx.ansprechpartner} value={a.empfaenger.ansprechpartner ?? ""} onChange={(e) => setE("ansprechpartner", e.target.value)} className="sm:col-span-2" />
          <Feld label={tx.strasse} value={a.empfaenger.strasse ?? ""} onChange={(e) => setE("strasse", e.target.value)} />
          <Feld label={tx.plzOrt} value={a.empfaenger.plzOrt ?? ""} onChange={(e) => setE("plzOrt", e.target.value)} />
        </div>
        <h3 id="anschreiben-ton" className="mb-3 mt-8 text-lg font-bold">
          {tx.ton}
        </h3>
        <RadioGroup value={a.ton} onValueChange={(ton) => setA({ ton: ton as Ton })} aria-labelledby="anschreiben-ton" className="grid gap-3 sm:grid-cols-3">
          {TOENE.map(({ ton, symbol: Symbol }) => (
            <FieldLabel key={ton} htmlFor={`ton-${ton}`}>
              <Field>
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background text-haupt">
                    <Symbol aria-hidden className="size-5" />
                  </span>
                  <RadioGroupItem value={ton} id={`ton-${ton}`} style={{ outline: "none" }} />
                </div>
                <div className="flex flex-col gap-1">
                  <FieldTitle>{tx.toene[ton]}</FieldTitle>
                  <FieldDescription>{tx.tonBeispiele[ton]}</FieldDescription>
                </div>
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
        <div className="mt-6">
          <Knopf gross onClick={() => void erzeugen()} disabled={laeuft} className="w-full sm:w-auto">
            {laeuft ? tx.laeuft : a.absaetze.length ? tx.neuErzeugen : tx.erzeugen}
          </Knopf>
          {laeuft && (
            <div className="mt-4">
              <DenktNach saetze={texte().editor.denkt.saetze} />
            </div>
          )}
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
        <h3 className="text-lg font-bold">{tx.inhalt}</h3>
        <p className="mb-4 mt-1 text-[15px] text-leise">{tx.selbst}</p>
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
