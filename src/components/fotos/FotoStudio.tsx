"use client";
/**
 * Foto-Studio: Einwilligung, Selfie-Upload, Stilwahl, Fortschritt und Ergebnis.
 * Upload-Feld nach Vorlage: 21st.dev „File Upload Card“, angepasst
 * (nur Bilder, Vorschaubilder, Zähler, Einwilligung davor, deutsche Texte, eigene Farben, ohne Animationsbibliothek).
 * Prüfung und Verarbeitung laufen unverändert über /api/fotos/*.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, Check, CircleAlert, Download, ImageOff, Loader2, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { FotoHintergrund, FotoKleidung, FotoStil } from "@/lib/types";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Leer } from "@/components/ui/leer";
import { melde } from "@/components/ui/toaster";
import { TextMitLinks } from "@/components/konto/TextMitLinks";

type SelfieErgebnis = { name: string; ok: boolean; grund?: string };
type Foto = { id: string; hochUrl: string; quadratUrl: string; wasserzeichen?: boolean };
type Phase = "upload" | "auswahl" | "laeuft" | "ergebnis";
/** Vorschau eines gewählten Selfies (nur im Browser, die Adresse wird wieder freigegeben). */
type Vorschau = { id: string; name: string; url: string; status: "prueft" | "ok" | "abgelehnt"; grund?: string; ohneBild?: boolean };

const SPEICHER = "jk_foto_auftrag";
const BILDTYPEN = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const ERLAUBT = BILDTYPEN.split(",");
const ENDUNG = /\.(jpe?g|png|webp|hei[cf])$/i;

/** Manche Browser liefern für HEIC keinen Typ, dann zählt die Endung. */
const istBild = (f: File) => (f.type ? ERLAUBT.includes(f.type) : ENDUNG.test(f.name));

function Wahl<T extends string>({ titel, werte, namen, wert, setze }: { titel: string; werte: T[]; namen: Record<T, string>; wert: T | null; setze: (w: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2.5 font-bold">{titel}</legend>
      <div className="flex flex-wrap gap-2">
        {werte.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={wert === w}
            onClick={() => setze(w)}
            className={cn(
              "inline-flex min-h-12 items-center gap-2 rounded-full border px-5 font-semibold transition-colors",
              wert === w ? "border-haupt bg-haupt-hell text-haupt-dunkel" : "border-linie bg-flaeche hover:border-haupt",
            )}
          >
            {wert === w && <Check aria-hidden className="size-4" strokeWidth={3} />}
            {namen[w]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function FotoStudio() {
  const tx = texte().fotos;
  const [phase, setPhase] = useState<Phase>("upload");
  const [einwilligung, setEinwilligung] = useState(false);
  const [auftragId, setAuftragId] = useState<string | null>(null);
  const [selfies, setSelfies] = useState<SelfieErgebnis[]>([]);
  const [gueltig, setGueltig] = useState(0);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [stil, setStil] = useState<FotoStil | null>(null);
  const [kleidung, setKleidung] = useState<FotoKleidung | null>(null);
  const [hintergrund, setHintergrund] = useState<FotoHintergrund | null>(null);
  const [fortschritt, setFortschritt] = useState({ fertig: 0, ziel: 0 });
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [format, setFormat] = useState<"hoch" | "quadrat">("hoch");
  const [probe, setProbe] = useState(false);
  const [vorschau, setVorschau] = useState<Vorschau[]>([]);
  const [zieht, setZieht] = useState(false);
  const dateiRef = useRef<HTMLInputElement>(null);
  const kameraRef = useRef<HTMLInputElement>(null);
  const hakenRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLButtonElement>(null);
  const adressen = useRef(new Set<string>());
  const zaehler = useRef(0);
  const fokusAufUpload = useRef(false);

  /** Wichtige Fehler: als Meldung und zusätzlich an Ort und Stelle. */
  const fehlerZeigen = useCallback(
    (text: string) => {
      setFehler(text);
      melde.fehler(tx.fehlerTitel, text);
    },
    [tx.fehlerTitel],
  );

  const vorschauLeeren = useCallback(() => {
    adressen.current.forEach((u) => URL.revokeObjectURL(u));
    adressen.current.clear();
    setVorschau([]);
  }, []);

  // Vorschau-Adressen beim Verlassen der Seite freigeben
  useEffect(() => {
    const menge = adressen.current;
    return () => {
      menge.forEach((u) => URL.revokeObjectURL(u));
      menge.clear();
    };
  }, []);

  const statusAbfragen = useCallback(async (id: string) => {
    const r = await fetch(`/api/fotos/status?auftrag=${id}`).catch(() => null);
    if (!r?.ok) return "fehler" as const;
    const j = await r.json();
    setFortschritt({ fertig: j.fertig, ziel: j.ziel });
    setFotos(j.fotos ?? []);
    setProbe((j.fotos ?? []).some((f: Foto) => f.wasserzeichen));
    if (j.status === "fertig") {
      setPhase("ergebnis");
      sessionStorage.removeItem(SPEICHER);
    } else if (j.status === "fehler") {
      fehlerZeigen(j.fehler ?? tx.fehlerDienst);
      setPhase("auswahl");
      sessionStorage.removeItem(SPEICHER);
    }
    return j.status as string;
  }, [tx.fehlerDienst, fehlerZeigen]);

  // Laufenden Auftrag nach Neuladen fortsetzen
  useEffect(() => {
    const id = sessionStorage.getItem(SPEICHER);
    if (id) {
      setAuftragId(id);
      setPhase("laeuft");
    }
  }, []);

  useEffect(() => {
    if (phase !== "laeuft" || !auftragId) return;
    let aktiv = true;
    const runde = async () => {
      if (!aktiv) return;
      const s = await statusAbfragen(auftragId);
      if (aktiv && (s === "laeuft" || s === "fehler")) setTimeout(runde, 5000);
    };
    runde();
    return () => {
      aktiv = false;
    };
  }, [phase, auftragId, statusAbfragen]);

  // Nach „Selfies hochladen“ aus dem leeren Zustand: zum Upload-Feld springen
  useEffect(() => {
    if (phase !== "upload" || !fokusAufUpload.current) return;
    fokusAufUpload.current = false;
    (einwilligung ? zoneRef.current : hakenRef.current)?.focus();
  }, [phase, einwilligung]);

  async function hochladen(auswahl: FileList | File[] | null) {
    const alle = Array.from(auswahl ?? []);
    if (dateiRef.current) dateiRef.current.value = "";
    if (kameraRef.current) kameraRef.current.value = "";
    if (!alle.length) return;
    if (!einwilligung) return melde.info(tx.einwilligung.fehltTitel, tx.einwilligung.fehlt);

    // Schon im Browser aussortieren: nur Bilder, höchstens 10 MB pro Bild
    const dateien: File[] = [];
    for (const f of alle) {
      if (!istBild(f)) melde.fehler(tx.upload.falschesFormatTitel, t(tx.upload.falschesFormat, { name: f.name }));
      else if (f.size > GRENZEN.maxUploadMb * 1024 * 1024) melde.fehler(tx.upload.zuGrossTitel, t(tx.upload.zuGross, { name: f.name, mb: GRENZEN.maxUploadMb }));
      else dateien.push(f);
    }
    if (!dateien.length) return;

    const neu: Vorschau[] = dateien.map((f) => {
      const url = URL.createObjectURL(f);
      adressen.current.add(url);
      return { id: `v${++zaehler.current}`, name: f.name, url, status: "prueft" };
    });
    const ids = neu.map((v) => v.id);
    setVorschau((v) => [...v, ...neu]);

    setFehler(null);
    setLaedt(true);
    const form = new FormData();
    form.set("einwilligung", einwilligung ? "true" : "false");
    if (auftragId) form.set("auftragId", auftragId);
    dateien.forEach((f) => form.append("selfies", f));
    try {
      const r = await fetch("/api/fotos/selfies", { method: "POST", body: form });
      const j = await r.json();
      if (!r.ok) throw new Error(j.fehler ?? tx.fehlerUpload);
      setAuftragId(j.auftragId);
      setSelfies((s) => [...s, ...j.selfies]);
      setGueltig(j.gueltig);
      // Die Antwort hat dieselbe Reihenfolge wie die gesendeten Dateien
      const ergebnisse = (j.selfies ?? []) as SelfieErgebnis[];
      setVorschau((v) =>
        v.map((x) => {
          const e = ergebnisse[ids.indexOf(x.id)];
          return e ? { ...x, status: e.ok ? "ok" : "abgelehnt", grund: e.grund } : x;
        }),
      );
    } catch (e) {
      neu.forEach((v) => {
        URL.revokeObjectURL(v.url);
        adressen.current.delete(v.url);
      });
      setVorschau((v) => v.filter((x) => !ids.includes(x.id)));
      fehlerZeigen(e instanceof Error && e.message && !(e instanceof TypeError || e instanceof SyntaxError) ? e.message : tx.fehlerUpload);
    } finally {
      setLaedt(false);
    }
  }

  async function erzeugen() {
    if (!auftragId || !stil || !kleidung || !hintergrund) return fehlerZeigen(tx.fehlerAuswahl);
    setFehler(null);
    setLaedt(true);
    const r = await fetch("/api/fotos/erzeugen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auftragId, stil, kleidung, hintergrund }),
    }).catch(() => null);
    setLaedt(false);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) return fehlerZeigen(j?.fehler ?? tx.fehlerDienst);
    setFortschritt({ fertig: 0, ziel: j.ziel });
    setFotos([]);
    sessionStorage.setItem(SPEICHER, auftragId);
    setPhase("laeuft");
  }

  async function loeschen(body: object, danach?: () => void) {
    const r = await fetch("/api/fotos/loeschen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (r?.ok) danach?.();
    else melde.fehler(tx.loeschen.fehler, texte().allgemein.fehlerNetz);
  }

  function neuStarten() {
    setPhase("upload");
    setAuftragId(null);
    setSelfies([]);
    setGueltig(0);
    setFotos([]);
    setFehler(null);
    vorschauLeeren();
  }

  const fehlen = Math.max(0, GRENZEN.selfiesMin - gueltig);
  const gesperrt = !einwilligung || laedt;
  const abgelehnt = vorschau.filter((v) => v.status === "abgelehnt");
  const bild = (f: Foto) => (format === "hoch" ? f.hochUrl : f.quadratUrl);

  return (
    <div className="space-y-6">
      {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}

      {phase === "upload" && (
        <Karte id="hochladen" className="scroll-mt-[calc(var(--band)+5.5rem)]">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 className="text-xl font-bold tracking-tight">{tx.upload.titel}</h2>
            <div className="w-full sm:w-56">
              <p className="flex items-center justify-between gap-3 text-[15px] font-semibold" aria-live="polite">
                <span>{t(tx.upload.zaehler, { n: gueltig, min: GRENZEN.selfiesMin })}</span>
                {fehlen === 0 && <Check aria-hidden className="size-5 text-haupt" strokeWidth={3} />}
              </p>
              <Progress className="mt-1.5" aria-label={tx.upload.zaehlerLabel} value={Math.min(100, (gueltig / GRENZEN.selfiesMin) * 100)} />
            </div>
          </div>

          {/* Pflicht: ausdrückliche Einwilligung (Art. 9 DSGVO), nicht vorausgewählt */}
          <div className={cn("mt-5 rounded-md border p-4 transition-colors sm:p-5", einwilligung ? "border-haupt/30 bg-haupt-hell/50" : "border-linie bg-grund")}>
            <p className="flex items-center gap-2 font-bold">
              <ShieldCheck aria-hidden className="size-5 text-haupt" strokeWidth={1.75} />
              {tx.einwilligung.titel}
            </p>
            <label className="mt-3 flex cursor-pointer gap-3">
              <input
                ref={hakenRef}
                type="checkbox"
                checked={einwilligung}
                onChange={(e) => setEinwilligung(e.target.checked)}
                className="mt-0.5 size-6 shrink-0 cursor-pointer accent-[var(--haupt)]"
              />
              <span className="text-[16px]">{tx.einwilligung.text}</span>
            </label>
            <p className="mt-3 pl-9 text-[15px] text-leise">
              <span className="font-semibold text-text">{t(tx.einwilligung.loeschHinweis, { tage: GRENZEN.selfiesLoeschenNachTagen })}</span>{" "}
              <TextMitLinks text={tx.einwilligung.mehrLinks} links={{ datenschutz: { href: "/datenschutz#fotos", text: tx.einwilligung.datenschutz } }} />
            </p>
            <details className="mt-2 pl-9 text-[15px] text-leise">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-md font-semibold text-haupt">{tx.einwilligung.details}</summary>
              <ul className="mt-1 list-disc space-y-1 pb-1 pl-5">
                {tx.einwilligung.punkte.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </details>
          </div>

          {/* Upload-Feld: erst nach dem Haken bedienbar */}
          <input ref={dateiRef} type="file" accept={BILDTYPEN} multiple hidden disabled={gesperrt} onChange={(e) => hochladen(e.target.files)} />
          <input ref={kameraRef} type="file" accept="image/*" capture="user" hidden disabled={gesperrt} onChange={(e) => hochladen(e.target.files)} />
          <div
            className="mt-4"
            onDragEnter={(e) => {
              e.preventDefault();
              if (!gesperrt) setZieht(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZieht(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setZieht(false);
              if (!laedt) hochladen(Array.from(e.dataTransfer.files));
            }}
          >
            <button
              ref={zoneRef}
              type="button"
              disabled={gesperrt}
              aria-describedby={einwilligung ? undefined : "selfie-hinweis"}
              onClick={() => dateiRef.current?.click()}
              className={cn(
                "flex w-full flex-col items-center justify-center rounded-md border-2 border-dashed px-4 py-9 text-center transition-colors sm:py-11",
                zieht ? "border-haupt bg-haupt-hell" : "border-linie bg-grund/60",
                gesperrt ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-haupt/60 hover:bg-haupt-hell/40",
              )}
            >
              <span aria-hidden className="grid size-12 place-items-center rounded-full bg-card text-haupt shadow-leise ring-1 ring-linie">
                {laedt ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" strokeWidth={1.75} />}
              </span>
              <span className="mt-4 font-bold">{laedt ? tx.upload.pruefen : zieht ? tx.upload.loslassen : tx.upload.ziehen}</span>
              <span className="mt-1 text-[15px] text-leise">{t(tx.upload.formate, { min: GRENZEN.selfiesMin, max: GRENZEN.selfiesMax, mb: GRENZEN.maxUploadMb })}</span>
              <span aria-hidden className={cn("mt-4 inline-flex min-h-11 items-center rounded-full border border-linie bg-card px-4 text-[15px] font-semibold", !gesperrt && "text-haupt")}>
                {selfies.length ? tx.upload.mehr : tx.upload.waehlen}
              </span>
            </button>
          </div>
          <Button type="button" variant="outline" className="mt-3 w-full sm:hidden" disabled={gesperrt} onClick={() => kameraRef.current?.click()}>
            <Camera aria-hidden />
            {tx.upload.aufnehmen}
          </Button>
          {!einwilligung && (
            <p id="selfie-hinweis" className="mt-3 flex items-start gap-2 text-[15px] text-leise">
              <CircleAlert aria-hidden className="mt-0.5 size-[18px] shrink-0 text-warnung" />
              {tx.einwilligung.fehlt}
            </p>
          )}

          {vorschau.length > 0 && (
            <div className="mt-6">
              <h3 className="sr-only">{tx.upload.vorschauTitel}</h3>
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
                {vorschau.map((v) => (
                  <li key={v.id} className="relative aspect-square overflow-hidden rounded-md bg-muted ring-1 ring-linie">
                    {v.ohneBild ? (
                      <span className="grid size-full place-items-center px-1 text-center text-leise" title={v.name}>
                        <ImageOff aria-hidden className="size-6" strokeWidth={1.75} />
                        <span className="sr-only">
                          {v.name}: {tx.upload.ohneVorschau}
                        </span>
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={v.url}
                        alt={t(tx.upload.vorschauAlt, { name: v.name })}
                        className={cn("size-full object-cover", v.status === "abgelehnt" && "opacity-40 grayscale")}
                        onError={() => setVorschau((l) => l.map((x) => (x.id === v.id ? { ...x, ohneBild: true } : x)))}
                      />
                    )}
                    <span
                      className={cn(
                        "absolute right-1.5 bottom-1.5 grid size-6 place-items-center rounded-full text-white shadow-sm",
                        v.status === "ok" ? "bg-haupt" : v.status === "abgelehnt" ? "bg-fehler" : "bg-black/55",
                      )}
                    >
                      {v.status === "ok" && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                      {v.status === "abgelehnt" && <CircleAlert aria-hidden className="size-3.5" strokeWidth={2.5} />}
                      {v.status === "prueft" && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
                      <span className="sr-only">
                        {v.status === "ok" ? tx.upload.statusOk : v.status === "abgelehnt" ? tx.upload.statusAbgelehnt : tx.upload.statusPrueft}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selfies.length > 0 && (
            <div className="mt-5 space-y-3">
              {abgelehnt.length > 0 && (
                <ul className="space-y-2">
                  {abgelehnt.map((s) => (
                    <li key={s.id} className="rounded-md border border-warnung/30 bg-warnung/5 px-4 py-2.5 text-[15px]">
                      <span className="font-semibold break-words">
                        {tx.upload.abgelehnt}: {s.name}
                      </span>
                      <br />
                      {s.grund}
                    </li>
                  ))}
                </ul>
              )}
              {fehlen > 0 ? (
                <Hinweis art="warnung">{t(tx.upload.zuWenig, { n: fehlen })}</Hinweis>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-haupt/20 bg-haupt-hell px-4 py-3">
                  <p role="status" className="text-[15px] font-semibold text-haupt-dunkel">{tx.upload.genug}</p>
                  <Knopf onClick={() => setPhase("auswahl")}>{texte().allgemein.weiter}</Knopf>
                </div>
              )}
            </div>
          )}
        </Karte>
      )}

      {phase === "auswahl" && (
        <Karte>
          <h2 className="text-xl font-bold tracking-tight">{tx.auswahl.titel}</h2>
          <div className="mt-5 space-y-6">
            <Wahl titel={tx.auswahl.stil} werte={["business", "modern", "kreativ"] as FotoStil[]} namen={tx.auswahl.stile} wert={stil} setze={setStil} />
            <Wahl titel={tx.auswahl.kleidung} werte={["anzug", "hemd", "bluse", "blazer", "pullover"] as FotoKleidung[]} namen={tx.auswahl.kleider} wert={kleidung} setze={setKleidung} />
            <Wahl titel={tx.auswahl.hintergrund} werte={["hellgrau", "weiss", "buero"] as FotoHintergrund[]} namen={tx.auswahl.hintergruende} wert={hintergrund} setze={setHintergrund} />
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Knopf gross className="w-full sm:w-auto" disabled={laedt || !stil || !kleidung || !hintergrund} onClick={erzeugen}>
              {laedt && <Loader2 aria-hidden className="animate-spin" />}
              {tx.auswahl.starten}
            </Knopf>
            <Button type="button" variant="ghost" onClick={() => setPhase("upload")} disabled={laedt}>
              <ArrowLeft aria-hidden />
              {tx.zurueckZumUpload}
            </Button>
          </div>
          <p className="mt-3 text-[15px] text-leise">{tx.auswahl.probe} · {tx.auswahl.set}</p>
        </Karte>
      )}

      {phase === "laeuft" && (
        <Karte>
          <h2 className="text-xl font-bold tracking-tight">{tx.laeuft.titel}</h2>
          <p className="mt-2 max-w-2xl text-leise">{tx.laeuft.text}</p>
          <Progress
            className="mt-6 h-3"
            aria-label={tx.laeuft.fortschrittLabel}
            value={fortschritt.ziel ? Math.max(6, (fortschritt.fertig / fortschritt.ziel) * 100) : 6}
          />
          <p className="mt-2 text-[15px] font-semibold text-leise" aria-live="polite">
            {fortschritt.ziel > 0 ? t(tx.laeuft.stand, fortschritt) : tx.laeuft.start}
          </p>
          {fortschritt.ziel > 0 && (
            <ul aria-hidden className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {Array.from({ length: fortschritt.ziel }, (_, i) => (
                <li key={i} className="aspect-[3/4] overflow-hidden rounded-sm bg-muted ring-1 ring-linie">
                  {fotos[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={fotos[i].hochUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="block size-full animate-pulse bg-linie/60" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Karte>
      )}

      {phase === "ergebnis" && (
        <Karte>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">{tx.ergebnis.titel}</h2>
            {fotos.length > 0 && (
              <div role="group" aria-label={tx.ergebnis.formatLabel} className="flex rounded-full border border-linie bg-grund p-1">
                {(["hoch", "quadrat"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={format === f}
                    onClick={() => setFormat(f)}
                    className={cn("min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors", format === f ? "bg-card text-haupt-dunkel shadow-leise" : "text-leise hover:text-text")}
                  >
                    {f === "hoch" ? tx.ergebnis.hoch : tx.ergebnis.quadrat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {fotos.length === 0 ? (
            <Leer
              className="mt-5"
              symbole={[Camera]}
              titel={tx.ergebnis.leerTitel}
              text={tx.ergebnis.leerText}
              aktion={{
                text: tx.ergebnis.leerKnopf,
                onClick: () => {
                  fokusAufUpload.current = true;
                  neuStarten();
                },
              }}
            />
          ) : (
            <>
              {probe && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-haupt/20 bg-haupt-hell px-4 py-3">
                  <p className="min-w-0 flex-1 basis-60 text-[15px] text-haupt-dunkel">{tx.ergebnis.probeHinweis}</p>
                  <KnopfLink href="/preise" art="zweit">{tx.ergebnis.zumAbo}</KnopfLink>
                </div>
              )}
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {fotos.map((f, i) => (
                  <li key={f.id} className="flex flex-col overflow-hidden rounded-lg border border-linie bg-card shadow-leise">
                    <div className={cn("relative bg-muted", format === "hoch" ? "aspect-[3/4]" : "aspect-square")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={bild(f)} alt={t(tx.ergebnis.fotoAlt, { n: i + 1 })} className="absolute inset-0 size-full object-cover" />
                      {f.wasserzeichen && (
                        <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">{tx.ergebnis.probe}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-2">
                      {!f.wasserzeichen && (
                        <Button asChild size="sm" className="w-full px-2 whitespace-normal text-center leading-tight">
                          <Link href={`/editor?foto=${f.id}`}>{tx.ergebnis.verwenden}</Link>
                        </Button>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-1">
                        {!f.wasserzeichen && (
                          <a
                            href={bild(f)}
                            download
                            className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[15px] font-semibold text-haupt hover:bg-haupt-hell"
                          >
                            <Download aria-hidden className="size-4 shrink-0" />
                            <span className="truncate">{tx.ergebnis.herunterladen}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            loeschen({ fotoId: f.id }, () => {
                              setFotos((l) => l.filter((x) => x.id !== f.id));
                              melde.erfolg(tx.ergebnis.geloescht);
                            })
                          }
                          className={cn(
                            "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-fehler hover:bg-fehler/5",
                            f.wasserzeichen ? "flex-1" : "size-11 shrink-0 px-0",
                          )}
                        >
                          <Trash2 aria-hidden className="size-4 shrink-0" />
                          <span className={f.wasserzeichen ? "" : "sr-only"}>{tx.ergebnis.loeschen}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <Knopf art="zweit" className="mt-6" onClick={neuStarten}>
                {tx.ergebnis.nochmal}
              </Knopf>
            </>
          )}
        </Karte>
      )}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-leise">
        <span>{tx.loeschen.hinweis}</span>
        <Knopf
          art="leise"
          className="-ml-3 min-h-11 px-3 text-[15px]"
          onClick={() =>
            loeschen({ alleSelfies: true }, () => {
              melde.erfolg(tx.loeschen.selfiesOk);
              // Vorschau und Zähler passen sonst nicht mehr zum gelöschten Stand
              if (phase === "upload" || phase === "auswahl") neuStarten();
            })
          }
        >
          {tx.loeschen.selfies}
        </Knopf>
      </div>
    </div>
  );
}
