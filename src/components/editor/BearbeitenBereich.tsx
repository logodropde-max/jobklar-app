"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2, Undo2, X } from "lucide-react";
import type { AbschnittDaten, AbschnittId, FeinschliffAktion, Kenntnis, KiFehler, KiFeinschliffAnfrage, Lebenslauf, PersoenlicheDaten, Sprache, Station } from "@/lib/types";
import { neueId } from "@/lib/leer";
import { texte } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { DenktNach } from "@/components/ui/denkt-nach";
import { melde } from "@/components/ui/toaster";
import { Auswahl, Feld, Textfeld } from "./Feld";
import { postJson } from "./api";
import { abschnittDaten, abschnittErsetzen } from "./uebernehmen";
import { feldAbschnitt, geaenderteFelder } from "./verlauf";
import type { EditorKontext } from "./kontext";

const NIVEAUS: NonNullable<Kenntnis["niveau"]>[] = ["Grundkenntnisse", "Gute Kenntnisse", "Sehr gute Kenntnisse", "Expertenwissen"];

/** Antwort des Feinschliffs: entweder direkt Daten oder Varianten (die erste wird genommen). */
type FeinschliffAntwort = { daten?: AbschnittDaten; varianten?: { daten: AbschnittDaten }[] };

/** DOM-Id eines Felds, zu dem die Vorschau und der Check springen können. */
const feldId = (feld: string) => `feld-${feld}`;

/**
 * Alle Felder des Lebenslaufs in aufklappbaren Karten.
 * `alleOffen`: zum Ausfüllen (Schritt „Erzählen“). Sonst zeigen die Karten erst eine Kurzfassung (Schritt „Prüfen“).
 * `fokus`: öffnet das Feld, holt es in den Blick und setzt den Fokus hinein.
 */
export function BearbeitenBereich({ ctx, alleOffen = false, fokus }: { ctx: EditorKontext; alleOffen?: boolean; fokus?: { feld: string; nr: number } | null }) {
  const tx = texte().editor;
  const f = tx.bearbeiten.felder;
  const { projekt, aendern } = ctx;
  const l = projekt.lebenslauf;
  const [offen, setOffen] = useState<Partial<Record<AbschnittId | "stelle", boolean>>>(() =>
    alleOffen ? { persoenlich: true, erfahrung: true, ausbildung: true, kenntnisse: true, sprachen: true, hobbys: true } : {},
  );

  const setL = (fn: (l: Lebenslauf) => Lebenslauf) => aendern((p) => ({ ...p, lebenslauf: { ...fn(p.lebenslauf), aktualisiert: new Date().toISOString() } }));
  const setP = (k: keyof PersoenlicheDaten, v: string) => setL((x) => ({ ...x, persoenlich: { ...x.persoenlich, [k]: v } }));

  // Sprung aus Vorschau oder Check: Karte öffnen, Feld in den Blick holen, Fokus setzen
  useEffect(() => {
    if (!fokus) return;
    const abschnitt = feldAbschnitt(fokus.feld === "kontakt" ? "persoenlich" : fokus.feld);
    setOffen((o) => ({ ...o, [abschnitt]: true }));
    const wecker = window.setTimeout(() => {
      const el = document.getElementById(feldId(fokus.feld)) ?? document.getElementById(feldId(abschnitt));
      if (!el) return;
      const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "center", behavior: ruhig ? "auto" : "smooth" });
      const ziel = el.matches("input, textarea, select") ? el : (el.querySelector<HTMLElement>("input, textarea, select") ?? el.querySelector<HTMLElement>("button:not([aria-expanded])"));
      (ziel as HTMLElement | null)?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(wecker);
  }, [fokus]);

  const klappe = (id: AbschnittId | "stelle") => ({ id: feldId(id), offen: !!offen[id], onOffen: () => setOffen((o) => ({ ...o, [id]: !o[id] })) });
  const oder = (s: string) => s.trim() || tx.pruefen.leer;
  const p = l.persoenlich;

  return (
    <div className="space-y-4">
      <Klappe {...klappe("persoenlich")} titel={tx.abschnitte.persoenlich} kurz={oder([[p.vorname, p.nachname].filter(Boolean).join(" "), p.berufsbezeichnung, p.ort].filter(Boolean).join(" · "))}>
        <Feinschliff ctx={ctx} abschnitt="persoenlich" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={f.vorname} value={p.vorname} onChange={(e) => setP("vorname", e.target.value)} autoComplete="given-name" />
          <Feld label={f.nachname} value={p.nachname} onChange={(e) => setP("nachname", e.target.value)} autoComplete="family-name" />
          <Feld label={f.berufsbezeichnung} value={p.berufsbezeichnung ?? ""} onChange={(e) => setP("berufsbezeichnung", e.target.value)} className="sm:col-span-2" />
          <Feld id={feldId("kontakt")} label={f.strasse} value={p.strasse ?? ""} onChange={(e) => setP("strasse", e.target.value)} autoComplete="street-address" className="sm:col-span-2" />
          <Feld label={f.plz} value={p.plz ?? ""} onChange={(e) => setP("plz", e.target.value)} autoComplete="postal-code" inputMode="numeric" />
          <Feld label={f.ort} value={p.ort ?? ""} onChange={(e) => setP("ort", e.target.value)} autoComplete="address-level2" />
          <Feld label={f.telefon} value={p.telefon ?? ""} onChange={(e) => setP("telefon", e.target.value)} type="tel" autoComplete="tel" />
          <Feld label={f.email} value={p.email ?? ""} onChange={(e) => setP("email", e.target.value)} type="email" autoComplete="email" />
          <Feld label={f.geburtsdatum} value={p.geburtsdatum ?? ""} onChange={(e) => setP("geburtsdatum", e.target.value)} placeholder="TT.MM.JJJJ" />
          <Feld label={f.linkedin} value={p.linkedin ?? ""} onChange={(e) => setP("linkedin", e.target.value)} />
          <Textfeld id={feldId("profil")} label={f.kurzprofil} value={p.kurzprofil ?? ""} onChange={(e) => setP("kurzprofil", e.target.value)} rows={4} className="sm:col-span-2" />
        </div>
      </Klappe>

      <StationenKarte ctx={ctx} klappe={klappe("erfahrung")} kurz={oder(l.erfahrung.map((s) => s.titel).filter(Boolean).join(" · ")) } abschnitt="erfahrung" liste={l.erfahrung} setzen={(liste) => setL((x) => ({ ...x, erfahrung: liste }))} />
      <StationenKarte ctx={ctx} klappe={klappe("ausbildung")} kurz={oder(l.ausbildung.map((s) => s.titel).filter(Boolean).join(" · "))} abschnitt="ausbildung" liste={l.ausbildung} setzen={(liste) => setL((x) => ({ ...x, ausbildung: liste }))} />

      <Klappe {...klappe("kenntnisse")} titel={tx.abschnitte.kenntnisse} kurz={oder(l.kenntnisse.map((k) => k.name).filter(Boolean).join(", "))}>
        <Feinschliff ctx={ctx} abschnitt="kenntnisse" />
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
      </Klappe>

      <Klappe {...klappe("sprachen")} titel={tx.abschnitte.sprachen} kurz={oder(l.sprachen.map((s) => s.name).filter(Boolean).join(", "))}>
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
      </Klappe>

      <Klappe {...klappe("hobbys")} titel={tx.abschnitte.hobbys} kurz={oder(l.hobbys.join(", "))}>
        <HobbyFeld label={f.hobbys} wert={l.hobbys} setzen={(h) => setL((x) => ({ ...x, hobbys: h }))} />
      </Klappe>

      <Klappe {...klappe("stelle")} titel={tx.bearbeiten.stelleTitel} kurz={oder((projekt.stellenanzeige?.text ?? "").slice(0, 60))}>
        <Textfeld
          label={tx.bearbeiten.stellePlatzhalter}
          rows={5}
          value={projekt.stellenanzeige?.text ?? ""}
          onChange={(e) =>
            aendern((p) => ({ ...p, stellenanzeige: e.target.value.trim() ? { quelle: p.stellenanzeige?.quelle ?? "text", url: p.stellenanzeige?.url, text: e.target.value } : undefined }))
          }
        />
      </Klappe>
    </div>
  );
}

/** Karte mit Überschrift zum Auf- und Zuklappen. Zugeklappt zeigt sie eine Kurzfassung des Inhalts. */
function Klappe({ id, titel, kurz, offen, onOffen, children }: { id: string; titel: string; kurz: string; offen: boolean; onOffen: () => void; children: ReactNode }) {
  const inhaltId = useId();
  return (
    <Karte id={id} className="scroll-mt-40">
      <h3>
        <button type="button" aria-expanded={offen} aria-controls={inhaltId} onClick={onOffen} className="-my-1 flex min-h-11 w-full items-center justify-between gap-3 rounded-md text-left">
          <span className="min-w-0">
            <span className="block text-lg font-bold">{titel}</span>
            {!offen && <span className="block truncate text-[15px] font-normal text-leise">{kurz}</span>}
          </span>
          <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-leise transition-transform", offen && "rotate-180")} />
        </button>
      </h3>
      {offen && (
        <div id={inhaltId} className="mt-4 space-y-4">
          {children}
        </div>
      )}
    </Karte>
  );
}

function HobbyFeld({ label, wert, setzen }: { label: string; wert: string[]; setzen: (h: string[]) => void }) {
  // Eigener Text-Zustand, damit Kommas beim Tippen nicht verschwinden
  const teile = (s: string) => s.split(",").map((h) => h.trim()).filter(Boolean);
  const [text, setText] = useState(wert.join(", "));
  // Kam die Änderung von außen (KI, Rückgängig), gilt der neue Stand
  const anzeige = teile(text).join("|") === wert.join("|") ? text : wert.join(", ");
  return (
    <Feld
      label={label}
      value={anzeige}
      onChange={(e) => {
        setText(e.target.value);
        setzen(teile(e.target.value));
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

function StationenKarte({
  ctx,
  klappe,
  kurz,
  abschnitt,
  liste,
  setzen,
}: {
  ctx: EditorKontext;
  klappe: { id: string; offen: boolean; onOffen: () => void };
  kurz: string;
  abschnitt: "erfahrung" | "ausbildung";
  liste: Station[];
  setzen: (l: Station[]) => void;
}) {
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
    <Klappe {...klappe} titel={tx.abschnitte[abschnitt]} kurz={kurz}>
      <Feinschliff ctx={ctx} abschnitt={abschnitt} />
      <div className="space-y-5">
        {liste.map((s, i) => (
          <Card key={s.id} id={feldId(`${abschnitt}:${s.id}`)} className="scroll-mt-40 p-4 shadow-none">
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
    </Klappe>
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
    const stand = ctx.aktuell().lebenslauf;
    const ergebnis = abschnittErsetzen(stand, neu);
    ctx.aendern((p) => ({ ...p, lebenslauf: ergebnis }));
    ctx.aufleuchten(geaenderteFelder(stand, ergebnis));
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
