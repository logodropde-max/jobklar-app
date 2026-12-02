"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Undo2, X } from "lucide-react";
import type { AbschnittDaten, AbschnittId, FeinschliffAktion, Kenntnis, KiFehler, KiFeinschliffAnfrage, Lebenslauf, PersoenlicheDaten, Sprache, Station } from "@/lib/types";
import { neueId } from "@/lib/leer";
import { texte } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
import { Auswahl, Feld, Textfeld } from "./Feld";
import { postJson } from "./api";
import { abschnittDaten, abschnittErsetzen } from "./uebernehmen";
import type { EditorKontext } from "./kontext";

const NIVEAUS: NonNullable<Kenntnis["niveau"]>[] = ["Grundkenntnisse", "Gute Kenntnisse", "Sehr gute Kenntnisse", "Expertenwissen"];

/** Antwort des Feinschliffs: entweder direkt Daten oder Varianten (die erste wird genommen). */
type FeinschliffAntwort = { daten?: AbschnittDaten; varianten?: { daten: AbschnittDaten }[] };

export function BearbeitenBereich({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor;
  const f = tx.bearbeiten.felder;
  const { projekt, aendern } = ctx;
  const l = projekt.lebenslauf;

  const setL = (fn: (l: Lebenslauf) => Lebenslauf) => aendern((p) => ({ ...p, lebenslauf: { ...fn(p.lebenslauf), aktualisiert: new Date().toISOString() } }));
  const setP = (k: keyof PersoenlicheDaten, v: string) => setL((x) => ({ ...x, persoenlich: { ...x.persoenlich, [k]: v } }));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{tx.bearbeiten.titel}</h2>

      <Karte>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{tx.abschnitte.persoenlich}</h3>
          <Feinschliff ctx={ctx} abschnitt="persoenlich" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={f.vorname} value={l.persoenlich.vorname} onChange={(e) => setP("vorname", e.target.value)} autoComplete="given-name" />
          <Feld label={f.nachname} value={l.persoenlich.nachname} onChange={(e) => setP("nachname", e.target.value)} autoComplete="family-name" />
          <Feld label={f.berufsbezeichnung} value={l.persoenlich.berufsbezeichnung ?? ""} onChange={(e) => setP("berufsbezeichnung", e.target.value)} className="sm:col-span-2" />
          <Feld label={f.strasse} value={l.persoenlich.strasse ?? ""} onChange={(e) => setP("strasse", e.target.value)} autoComplete="street-address" className="sm:col-span-2" />
          <Feld label={f.plz} value={l.persoenlich.plz ?? ""} onChange={(e) => setP("plz", e.target.value)} autoComplete="postal-code" inputMode="numeric" />
          <Feld label={f.ort} value={l.persoenlich.ort ?? ""} onChange={(e) => setP("ort", e.target.value)} autoComplete="address-level2" />
          <Feld label={f.telefon} value={l.persoenlich.telefon ?? ""} onChange={(e) => setP("telefon", e.target.value)} type="tel" autoComplete="tel" />
          <Feld label={f.email} value={l.persoenlich.email ?? ""} onChange={(e) => setP("email", e.target.value)} type="email" autoComplete="email" />
          <Feld label={f.geburtsdatum} value={l.persoenlich.geburtsdatum ?? ""} onChange={(e) => setP("geburtsdatum", e.target.value)} placeholder="TT.MM.JJJJ" />
          <Feld label={f.linkedin} value={l.persoenlich.linkedin ?? ""} onChange={(e) => setP("linkedin", e.target.value)} />
          <Textfeld label={f.kurzprofil} value={l.persoenlich.kurzprofil ?? ""} onChange={(e) => setP("kurzprofil", e.target.value)} rows={4} className="sm:col-span-2" />
        </div>
      </Karte>

      <StationenKarte
        ctx={ctx}
        abschnitt="erfahrung"
        liste={l.erfahrung}
        setzen={(liste) => setL((x) => ({ ...x, erfahrung: liste }))}
      />
      <StationenKarte
        ctx={ctx}
        abschnitt="ausbildung"
        liste={l.ausbildung}
        setzen={(liste) => setL((x) => ({ ...x, ausbildung: liste }))}
      />

      <Karte>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{tx.abschnitte.kenntnisse}</h3>
          <Feinschliff ctx={ctx} abschnitt="kenntnisse" />
        </div>
        <Liste
          eintraege={l.kenntnisse}
          setzen={(k) => setL((x) => ({ ...x, kenntnisse: k }))}
          neu={(): Kenntnis => ({ id: neueId(), name: "" })}
          zeile={(k, aend) => (
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Feld label={f.kenntnis} value={k.name} onChange={(e) => aend({ ...k, name: e.target.value })} />
              <Auswahl label={f.niveau} value={k.niveau ?? ""} onChange={(e) => aend({ ...k, niveau: (e.target.value || undefined) as Kenntnis["niveau"] })}>
                <option value="">{tx.bearbeiten.niveauOhne}</option>
                {NIVEAUS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </Auswahl>
            </div>
          )}
        />
      </Karte>

      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.abschnitte.sprachen}</h3>
        <Liste
          eintraege={l.sprachen}
          setzen={(s) => setL((x) => ({ ...x, sprachen: s }))}
          neu={(): Sprache => ({ id: neueId(), name: "", niveau: "" })}
          zeile={(s, aend) => (
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Feld label={f.sprache} value={s.name} onChange={(e) => aend({ ...s, name: e.target.value })} />
              <Feld label={f.sprachniveau} value={s.niveau} onChange={(e) => aend({ ...s, niveau: e.target.value })} />
            </div>
          )}
        />
      </Karte>

      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.abschnitte.hobbys}</h3>
        <HobbyFeld label={f.hobbys} wert={l.hobbys} setzen={(h) => setL((x) => ({ ...x, hobbys: h }))} />
      </Karte>

      <Karte>
        <h3 className="mb-3 text-lg font-bold">{tx.bearbeiten.stelleTitel}</h3>
        <Textfeld
          label={tx.bearbeiten.stellePlatzhalter}
          rows={5}
          value={projekt.stellenanzeige?.text ?? ""}
          onChange={(e) =>
            aendern((p) => ({ ...p, stellenanzeige: e.target.value.trim() ? { quelle: p.stellenanzeige?.quelle ?? "text", url: p.stellenanzeige?.url, text: e.target.value } : undefined }))
          }
        />
      </Karte>
    </div>
  );
}

function HobbyFeld({ label, wert, setzen }: { label: string; wert: string[]; setzen: (h: string[]) => void }) {
  // Eigener Text-Zustand, damit Kommas beim Tippen nicht verschwinden
  const [text, setText] = useState(wert.join(", "));
  return (
    <Feld
      label={label}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        setzen(e.target.value.split(",").map((h) => h.trim()).filter(Boolean));
      }}
    />
  );
}

function Liste<T extends { id: string }>({
  eintraege,
  setzen,
  neu,
  zeile,
}: {
  eintraege: T[];
  setzen: (l: T[]) => void;
  neu: () => T;
  zeile: (e: T, aendern: (e: T) => void) => ReactNode;
}) {
  const tx = texte().editor.bearbeiten;
  return (
    <div className="space-y-4">
      {eintraege.map((e, i) => (
        <div key={e.id} className="flex items-end gap-2">
          {zeile(e, (n) => setzen(eintraege.map((x, j) => (j === i ? n : x))))}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setzen(eintraege.filter((_, j) => j !== i))}
            className="shrink-0 text-leise hover:bg-fehler/5 hover:text-fehler"
            aria-label={tx.loeschen}
            title={tx.loeschen}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => setzen([...eintraege, neu()])}>
        <Plus aria-hidden />
        {tx.hinzufuegen}
      </Button>
    </div>
  );
}

function StationenKarte({ ctx, abschnitt, liste, setzen }: { ctx: EditorKontext; abschnitt: "erfahrung" | "ausbildung"; liste: Station[]; setzen: (l: Station[]) => void }) {
  const tx = texte().editor;
  const f = tx.bearbeiten.felder;
  const aend = (i: number, s: Station) => setzen(liste.map((x, j) => (j === i ? s : x)));
  const schieben = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= liste.length) return;
    const n = [...liste];
    [n[i], n[j]] = [n[j], n[i]];
    setzen(n);
  };
  return (
    <Karte>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{tx.abschnitte[abschnitt]}</h3>
        <Feinschliff ctx={ctx} abschnitt={abschnitt} />
      </div>
      <div className="space-y-5">
        {liste.map((s, i) => (
          <Card key={s.id} className="p-4 shadow-none">
            <div className="grid gap-3 sm:grid-cols-2">
              <Feld label={f.titel} value={s.titel} onChange={(e) => aend(i, { ...s, titel: e.target.value })} className="sm:col-span-2" />
              <Feld label={f.organisation} value={s.organisation} onChange={(e) => aend(i, { ...s, organisation: e.target.value })} />
              <Feld label={f.stationOrt} value={s.ort ?? ""} onChange={(e) => aend(i, { ...s, ort: e.target.value })} />
              <Feld label={f.von} value={s.von} placeholder="08/2022" onChange={(e) => aend(i, { ...s, von: e.target.value })} inputMode="numeric" />
              <Feld label={f.bis} value={s.bis} placeholder="heute" onChange={(e) => aend(i, { ...s, bis: e.target.value })} />
              <Textfeld
                label={f.punkte}
                rows={Math.max(3, s.punkte.length + 1)}
                value={s.punkte.join("\n")}
                onChange={(e) => aend(i, { ...s, punkte: e.target.value.split("\n") })}
                className="sm:col-span-2"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              <Button variant="ghost" size="sm" onClick={() => schieben(i, -1)} disabled={i === 0}>
                <ArrowUp aria-hidden />
                {tx.bearbeiten.hoch}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => schieben(i, 1)} disabled={i === liste.length - 1}>
                <ArrowDown aria-hidden />
                {tx.bearbeiten.runter}
              </Button>
              <Button variant="ghost" size="sm" className="text-fehler hover:bg-fehler/5" onClick={() => setzen(liste.filter((_, j) => j !== i))}>
                <Trash2 aria-hidden />
                {tx.bearbeiten.loeschen}
              </Button>
            </div>
          </Card>
        ))}
        <Button variant="outline" onClick={() => setzen([...liste, { id: neueId(), titel: "", organisation: "", von: "", bis: "", punkte: [] }])}>
          <Plus aria-hidden />
          {tx.bearbeiten.stationNeu}
        </Button>
      </div>
    </Karte>
  );
}

/** Knöpfe „Kürzer“, „Professioneller“, „Passender zur Stelle“ mit Rückgängig. */
function Feinschliff({ ctx, abschnitt }: { ctx: EditorKontext; abschnitt: AbschnittId }) {
  const tx = texte().editor.bearbeiten.feinschliff;
  const [laeuft, setLaeuft] = useState<FeinschliffAktion | null>(null);
  const [fehler, setFehler] = useState<KiFehler | null>(null);
  const [vorher, setVorher] = useState<AbschnittDaten | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const stelle = ctx.projekt.stellenanzeige?.text?.trim();
  const leer = (() => {
    const d = abschnittDaten(ctx.projekt.lebenslauf, abschnitt);
    if (d.abschnitt === "persoenlich") return !d.persoenlich.kurzprofil?.trim() && !d.persoenlich.berufsbezeichnung?.trim();
    if (d.abschnitt === "erfahrung" || d.abschnitt === "ausbildung") return d.stationen.length === 0;
    if (d.abschnitt === "kenntnisse") return d.kenntnisse.length === 0;
    return false;
  })();

  async function los(aktion: FeinschliffAktion) {
    if (aktion === "passender" && !stelle) {
      setInfo(tx.keineStelle);
      return;
    }
    setInfo(null);
    setFehler(null);
    setLaeuft(aktion);
    const alt = abschnittDaten(ctx.projekt.lebenslauf, abschnitt);
    const body: KiFeinschliffAnfrage = { aktion, daten: alt, stellenanzeige: stelle || undefined };
    const r = await postJson<FeinschliffAntwort>("/api/ki/feinschliff", body);
    setLaeuft(null);
    if (!r.ok) {
      setFehler(r.fehler);
      melde.fehler(texte().editor.meldungen.kiFehler, r.fehler.fehler);
      return;
    }
    const neu = r.daten.daten ?? r.daten.varianten?.[0]?.daten;
    if (!neu || neu.abschnitt !== abschnitt) {
      setFehler({ code: "ungueltig", fehler: texte().allgemein.fehlerAllgemein });
      return;
    }
    setVorher(alt);
    ctx.aendern((p) => ({ ...p, lebenslauf: abschnittErsetzen(p.lebenslauf, neu) }));
    setInfo(tx.fertig);
  }

  if (leer) return null;
  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-2">
        {(["kuerzer", "professioneller", "passender"] as const).map((a) => (
          <Button key={a} variant="outline" size="sm" onClick={() => void los(a)} disabled={!!laeuft} className="bg-grund">
            {laeuft === a ? tx.laeuft : tx[a]}
          </Button>
        ))}
        {vorher && !laeuft && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              ctx.aendern((p) => ({ ...p, lebenslauf: abschnittErsetzen(p.lebenslauf, vorher) }));
              setVorher(null);
              setInfo(null);
            }}
          >
            <Undo2 aria-hidden />
            {tx.rueckgaengig}
          </Button>
        )}
      </div>
      {laeuft && (
        <div className="mt-3">
          <DenktNach saetze={texte().editor.denkt.saetze} />
        </div>
      )}
      {info && !laeuft && <p className="mt-2 text-sm text-leise">{info}</p>}
      {fehler && (
        <div className="mt-2">
          <Hinweis art="fehler">{fehler.fehler}</Hinweis>
        </div>
      )}
    </div>
  );
}
