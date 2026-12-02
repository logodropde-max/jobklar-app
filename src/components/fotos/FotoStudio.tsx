"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import type { FotoHintergrund, FotoKleidung, FotoStil } from "@/lib/types";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";

type SelfieErgebnis = { name: string; ok: boolean; grund?: string };
type Foto = { id: string; hochUrl: string; quadratUrl: string; wasserzeichen?: boolean };
type Phase = "upload" | "auswahl" | "laeuft" | "ergebnis";

const SPEICHER = "jk_foto_auftrag";

function Wahl<T extends string>({ titel, werte, namen, wert, setze }: { titel: string; werte: T[]; namen: Record<T, string>; wert: T | null; setze: (w: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{titel}</legend>
      <div className="flex flex-wrap gap-2">
        {werte.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={wert === w}
            onClick={() => setze(w)}
            className={`min-h-12 rounded-xl border px-4 font-semibold transition-colors ${wert === w ? "border-haupt bg-haupt-hell text-haupt-dunkel" : "border-linie bg-flaeche hover:border-haupt"}`}
          >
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
  const [meldung, setMeldung] = useState<string | null>(null);
  const [stil, setStil] = useState<FotoStil | null>(null);
  const [kleidung, setKleidung] = useState<FotoKleidung | null>(null);
  const [hintergrund, setHintergrund] = useState<FotoHintergrund | null>(null);
  const [fortschritt, setFortschritt] = useState({ fertig: 0, ziel: 0 });
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [format, setFormat] = useState<"hoch" | "quadrat">("hoch");
  const [probe, setProbe] = useState(false);
  const dateiRef = useRef<HTMLInputElement>(null);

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
      setFehler(j.fehler ?? tx.fehlerDienst);
      setPhase("auswahl");
      sessionStorage.removeItem(SPEICHER);
    }
    return j.status as string;
  }, [tx.fehlerDienst]);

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

  async function hochladen(liste: FileList | null) {
    if (!liste?.length) return;
    setFehler(null);
    setLaedt(true);
    const form = new FormData();
    form.set("einwilligung", einwilligung ? "true" : "false");
    if (auftragId) form.set("auftragId", auftragId);
    Array.from(liste).forEach((f) => form.append("selfies", f));
    try {
      const r = await fetch("/api/fotos/selfies", { method: "POST", body: form });
      const j = await r.json();
      if (!r.ok) throw new Error(j.fehler ?? tx.fehlerUpload);
      setAuftragId(j.auftragId);
      setSelfies((s) => [...s, ...j.selfies]);
      setGueltig(j.gueltig);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : tx.fehlerUpload);
    } finally {
      setLaedt(false);
      if (dateiRef.current) dateiRef.current.value = "";
    }
  }

  async function erzeugen() {
    if (!auftragId || !stil || !kleidung || !hintergrund) return setFehler(tx.fehlerAuswahl);
    setFehler(null);
    setLaedt(true);
    const r = await fetch("/api/fotos/erzeugen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auftragId, stil, kleidung, hintergrund }),
    }).catch(() => null);
    setLaedt(false);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) return setFehler(j?.fehler ?? tx.fehlerDienst);
    setFortschritt({ fertig: 0, ziel: j.ziel });
    sessionStorage.setItem(SPEICHER, auftragId);
    setPhase("laeuft");
  }

  async function loeschen(body: object, danach?: () => void) {
    const r = await fetch("/api/fotos/loeschen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (r?.ok) danach?.();
  }

  const fehlen = Math.max(0, GRENZEN.selfiesMin - gueltig);

  return (
    <div className="space-y-6">
      {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}
      {meldung && <Hinweis>{meldung}</Hinweis>}

      {phase === "upload" && (
        <>
          <Karte>
            <h2 className="text-xl font-bold">{tx.einwilligung.titel}</h2>
            <label className="mt-4 flex cursor-pointer gap-3">
              <input
                type="checkbox"
                checked={einwilligung}
                onChange={(e) => setEinwilligung(e.target.checked)}
                className="mt-1 h-6 w-6 shrink-0 accent-[var(--haupt)]"
              />
              <span>{tx.einwilligung.text}</span>
            </label>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-[15px] text-leise">
              {tx.einwilligung.punkte.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <Link href="/datenschutz#fotos" className="mt-3 inline-block text-[15px] font-semibold text-haupt">{tx.einwilligung.mehr}</Link>
          </Karte>

          <Karte>
            <h2 className="text-xl font-bold">{tx.upload.titel}</h2>
            <p className="mt-1 text-[15px] text-leise">{t(tx.upload.hinweis, { min: GRENZEN.selfiesMin, max: GRENZEN.selfiesMax, mb: GRENZEN.maxUploadMb })}</p>
            <input ref={dateiRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => hochladen(e.target.files)} />
            <Knopf gross className="mt-4 w-full sm:w-auto" disabled={!einwilligung || laedt} onClick={() => dateiRef.current?.click()}>
              {laedt ? tx.upload.pruefen : selfies.length ? tx.upload.mehr : tx.upload.waehlen}
            </Knopf>

            {selfies.length > 0 && (
              <div className="mt-5 space-y-3">
                <p className="font-semibold">{t(tx.upload.gueltig, { n: gueltig, min: GRENZEN.selfiesMin })}</p>
                {selfies.some((s) => !s.ok) && (
                  <ul className="space-y-2">
                    {selfies.filter((s) => !s.ok).map((s, i) => (
                      <li key={`${s.name}-${i}`} className="rounded-xl border border-warnung/30 bg-warnung/5 px-4 py-2 text-[15px]">
                        <span className="font-semibold">{tx.upload.abgelehnt}: {s.name}</span>
                        <br />
                        {s.grund}
                      </li>
                    ))}
                  </ul>
                )}
                {fehlen > 0 ? (
                  <Hinweis art="warnung">{t(tx.upload.zuWenig, { n: fehlen })}</Hinweis>
                ) : (
                  <>
                    <Hinweis>{tx.upload.genug}</Hinweis>
                    <Knopf gross onClick={() => setPhase("auswahl")}>{texte().allgemein.weiter}</Knopf>
                  </>
                )}
              </div>
            )}
          </Karte>
        </>
      )}

      {phase === "auswahl" && (
        <Karte>
          <h2 className="text-xl font-bold">{tx.auswahl.titel}</h2>
          <div className="mt-5 space-y-5">
            <Wahl titel={tx.auswahl.stil} werte={["business", "modern", "kreativ"] as FotoStil[]} namen={tx.auswahl.stile} wert={stil} setze={setStil} />
            <Wahl titel={tx.auswahl.kleidung} werte={["anzug", "hemd", "bluse", "blazer", "pullover"] as FotoKleidung[]} namen={tx.auswahl.kleider} wert={kleidung} setze={setKleidung} />
            <Wahl titel={tx.auswahl.hintergrund} werte={["hellgrau", "weiss", "buero"] as FotoHintergrund[]} namen={tx.auswahl.hintergruende} wert={hintergrund} setze={setHintergrund} />
          </div>
          <Knopf gross className="mt-6 w-full sm:w-auto" disabled={laedt || !stil || !kleidung || !hintergrund} onClick={erzeugen}>
            {tx.auswahl.starten}
          </Knopf>
          <p className="mt-2 text-[15px] text-leise">{tx.auswahl.probe} · {tx.auswahl.set}</p>
        </Karte>
      )}

      {phase === "laeuft" && (
        <Karte>
          <h2 className="text-xl font-bold">{tx.laeuft.titel}</h2>
          <p className="mt-2 text-leise">{tx.laeuft.text}</p>
          <div className="mt-5 h-3 overflow-hidden rounded-full bg-haupt-hell" role="progressbar" aria-valuemin={0} aria-valuemax={fortschritt.ziel || 1} aria-valuenow={fortschritt.fertig}>
            <div className="h-full rounded-full bg-haupt transition-all duration-700" style={{ width: `${fortschritt.ziel ? Math.max(6, (fortschritt.fertig / fortschritt.ziel) * 100) : 6}%` }} />
          </div>
          {fortschritt.ziel > 0 && <p className="mt-2 text-[15px] text-leise">{t(tx.laeuft.stand, fortschritt)}</p>}
        </Karte>
      )}

      {phase === "ergebnis" && (
        <Karte>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{tx.ergebnis.titel}</h2>
            <div className="flex rounded-xl border border-linie p-1">
              {(["hoch", "quadrat"] as const).map((f) => (
                <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)} className={`min-h-10 rounded-lg px-3 font-semibold ${format === f ? "bg-haupt-hell text-haupt-dunkel" : "text-leise"}`}>
                  {f === "hoch" ? tx.ergebnis.hoch : tx.ergebnis.quadrat}
                </button>
              ))}
            </div>
          </div>
          {probe && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Hinweis>{tx.ergebnis.probeHinweis}</Hinweis>
              <KnopfLink href="/preise" art="zweit">{tx.ergebnis.zumAbo}</KnopfLink>
            </div>
          )}
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {fotos.map((f) => (
              <li key={f.id} className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={format === "hoch" ? f.hochUrl : f.quadratUrl} alt="" className={`w-full rounded-xl border border-linie object-cover ${format === "hoch" ? "aspect-[3/4]" : "aspect-square"}`} />
                <div className="flex flex-col gap-1">
                  {!f.wasserzeichen && <KnopfLink href={`/editor?foto=${f.id}`} className="w-full">{tx.ergebnis.verwenden}</KnopfLink>}
                  <div className="flex gap-1">
                    {!f.wasserzeichen && (
                      <a href={format === "hoch" ? f.hochUrl : f.quadratUrl} download className="flex-1 rounded-lg py-2 text-center text-[15px] font-semibold text-haupt hover:bg-haupt-hell">
                        {tx.ergebnis.herunterladen}
                      </a>
                    )}
                    <button type="button" onClick={() => loeschen({ fotoId: f.id }, () => setFotos((l) => l.filter((x) => x.id !== f.id)))} className="flex-1 rounded-lg py-2 text-[15px] font-semibold text-fehler hover:bg-fehler/5">
                      {tx.ergebnis.loeschen}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Knopf art="zweit" className="mt-6" onClick={() => {
            setPhase("upload");
            setAuftragId(null);
            setSelfies([]);
            setGueltig(0);
            setFotos([]);
          }}>
            {tx.ergebnis.nochmal}
          </Knopf>
        </Karte>
      )}

      <div>
        <Knopf art="leise" onClick={() => loeschen({ alleSelfies: true }, () => setMeldung(tx.loeschen.selfiesOk))}>{tx.loeschen.selfies}</Knopf>
      </div>
    </div>
  );
}
