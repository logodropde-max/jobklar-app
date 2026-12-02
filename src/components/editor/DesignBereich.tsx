"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Cropper, { type Area } from "react-easy-crop";
import type { Design, SchriftId } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Knopf } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { FARBEN, SCHRIFTEN, VORLAGEN, sichereFarbe } from "@/vorlagen/vorlagen";
import { anfrage, postDatei } from "./api";
import type { EditorKontext } from "./kontext";

interface FertigesFoto {
  id: string;
  hochUrl: string;
  quadratUrl: string;
}

export function DesignBereich({ ctx }: { ctx: EditorKontext }) {
  const tx = texte().editor.design;
  const { projekt, aendern } = ctx;
  const d = projekt.lebenslauf.design;
  const v = VORLAGEN.find((x) => x.id === d.vorlage);
  const setD = (n: Partial<Design>) => aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, design: { ...p.lebenslauf.design, ...n } } }));
  const setFoto = (url: string | undefined) => aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: url } } }));

  return (
    <div className="space-y-6">
      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.vorlage}</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {VORLAGEN.map((x) => (
            <button
              key={x.id}
              onClick={() => setD({ vorlage: x.id, schrift: x.schrift })}
              aria-pressed={d.vorlage === x.id}
              className={`rounded-xl border p-3 text-left transition-colors ${d.vorlage === x.id ? "border-haupt bg-haupt-hell" : "border-linie hover:border-haupt"}`}
            >
              <VorlageSkizze aufbau={x.aufbau} foto={x.foto} farbe={sichereFarbe(d.farbe)} />
              <p className="mt-2 font-semibold">{x.name}</p>
              <p className="text-sm leading-snug text-leise">{x.beschreibung}</p>
            </button>
          ))}
        </div>
      </Karte>

      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.farbe}</h3>
        <div className="flex flex-wrap items-center gap-3">
          {FARBEN.map((f) => (
            <button
              key={f}
              onClick={() => setD({ farbe: f })}
              aria-label={f}
              aria-pressed={d.farbe.toLowerCase() === f.toLowerCase()}
              className={`h-11 w-11 rounded-full border-2 ${d.farbe.toLowerCase() === f.toLowerCase() ? "border-text" : "border-white shadow"}`}
              style={{ background: f }}
            />
          ))}
          <label className="flex min-h-11 items-center gap-2 rounded-full border border-linie px-3 text-sm font-semibold">
            <input type="color" value={sichereFarbe(d.farbe)} onChange={(e) => setD({ farbe: e.target.value })} className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent" />
            {tx.eigeneFarbe}
          </label>
        </div>
        <h3 className="mb-3 mt-6 text-lg font-bold">{tx.schrift}</h3>
        <div className="flex flex-wrap gap-2">
          {SCHRIFTEN.map((s) => (
            <button
              key={s.id}
              onClick={() => setD({ schrift: s.id as SchriftId })}
              aria-pressed={d.schrift === s.id}
              className={`min-h-11 rounded-xl border px-4 ${d.schrift === s.id ? "border-haupt bg-haupt-hell" : "border-linie hover:border-haupt"}`}
              style={{ fontFamily: s.css }}
            >
              {s.name}
            </button>
          ))}
        </div>
      </Karte>

      <Karte>
        <h3 className="mb-4 text-lg font-bold">{tx.foto}</h3>
        {v && !v.foto && <div className="mb-4"><Hinweis>{tx.fotoOhneVorlage}</Hinweis></div>}
        <FotoHochladen fotoUrl={projekt.lebenslauf.persoenlich.fotoUrl} setFoto={setFoto} />
        <FertigeFotos setFoto={setFoto} />
      </Karte>
    </div>
  );
}

function VorlageSkizze({ aufbau, foto, farbe }: { aufbau: "einspaltig" | "seitenleiste" | "kopfband"; foto: boolean; farbe: string }) {
  const linie = (b: string) => <div className="h-1.5 rounded bg-neutral-200" style={{ width: b }} />;
  return (
    <div aria-hidden className="flex aspect-[210/297] w-full overflow-hidden rounded-md border border-linie bg-white">
      {aufbau === "seitenleiste" && (
        <div className="flex w-[32%] flex-col items-center gap-1.5 p-2" style={{ background: `${farbe}1a` }}>
          {foto && <div className="h-6 w-6 rounded-full bg-neutral-300" />}
          {linie("80%")}
          {linie("60%")}
          {linie("70%")}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-1.5">
        {aufbau === "kopfband" ? (
          <div className="flex items-center gap-1.5 p-2" style={{ background: farbe }}>
            {foto && <div className="h-5 w-5 rounded-full bg-white/60" />}
            <div className="h-2 w-1/2 rounded bg-white/80" />
          </div>
        ) : (
          <div className="flex items-start justify-between p-2 pb-0">
            <div className="h-2 w-1/2 rounded" style={{ background: farbe }} />
            {foto && aufbau === "einspaltig" && <div className="h-7 w-5 rounded-sm bg-neutral-300" />}
          </div>
        )}
        <div className="flex flex-col gap-1.5 px-2">
          {linie("90%")}
          {linie("75%")}
          {linie("85%")}
          {linie("60%")}
          {linie("80%")}
        </div>
      </div>
    </div>
  );
}

/** Bild aus Ausschnitt erzeugen: 600 × 800 JPEG als Data-URL (klein genug für lokalen Speicher und PDF). */
async function zuschneiden(bild: string, flaeche: Area): Promise<string> {
  const img = await new Promise<HTMLImageElement>((ok, nein) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = nein;
    i.src = bild;
  });
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 800;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.drawImage(img, flaeche.x, flaeche.y, flaeche.width, flaeche.height, 0, 0, 600, 800);
  return canvas.toDataURL("image/jpeg", 0.88);
}

function FotoHochladen({ fotoUrl, setFoto }: { fotoUrl?: string; setFoto: (u: string | undefined) => void }) {
  const tx = texte().editor.design;
  const eingabe = useRef<HTMLInputElement>(null);
  const [roh, setRoh] = useState<string | null>(null);
  const [datei, setDatei] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [flaeche, setFlaeche] = useState<Area | null>(null);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [hinweisLaeuft, setHinweisLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  const fertig = useCallback((_: Area, px: Area) => setFlaeche(px), []);

  function gewaehlt(f: File | undefined) {
    setFehler(null);
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setFehler(tx.fotoTyp);
    if (f.size > GRENZEN.maxUploadMb * 1024 * 1024) return setFehler(t(texte().startseite.einstieg.uploadZuGross, { mb: GRENZEN.maxUploadMb }));
    setDatei(f);
    setHinweis(null);
    setZoom(1);
    setCrop({ x: 0, y: 0 });
    const r = new FileReader();
    r.onload = () => setRoh(String(r.result));
    r.readAsDataURL(f);
  }

  async function uebernehmen() {
    if (!roh || !flaeche) return;
    setFoto(await zuschneiden(roh, flaeche));
    setRoh(null);
    // Kurzer KI-Hinweis zu Licht, Hintergrund und Ausschnitt (freiwillig, blockiert nichts)
    if (datei) {
      setHinweisLaeuft(true);
      const r = await postDatei<{ hinweis?: string }>("/api/ki/foto-hinweis", datei, {}, { zeitMs: 30000, versuche: 1 });
      setHinweisLaeuft(false);
      if (r.ok && r.daten.hinweis) setHinweis(r.daten.hinweis);
    }
  }

  return (
    <div>
      <input ref={eingabe} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => gewaehlt(e.target.files?.[0])} />
      {roh ? (
        <div>
          <p className="mb-2 font-semibold">{tx.fotoZuschneiden}</p>
          <div className="relative h-80 w-full overflow-hidden rounded-xl bg-neutral-900">
            <Cropper image={roh} crop={crop} zoom={zoom} aspect={3 / 4} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={fertig} />
          </div>
          <label className="mt-3 flex items-center gap-3 text-sm font-semibold text-leise">
            {tx.fotoZoom}
            <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[var(--haupt)]" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Knopf onClick={() => void uebernehmen()}>{tx.fotoUebernehmen}</Knopf>
            <Knopf art="zweit" onClick={() => setRoh(null)}>{texte().allgemein.abbrechen}</Knopf>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          {fotoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fotoUrl} alt="" className="h-28 rounded-lg object-cover" style={{ width: 84 }} />
          )}
          <div className="flex flex-wrap gap-2">
            <Knopf art="zweit" onClick={() => eingabe.current?.click()}>{fotoUrl ? tx.fotoAendern : tx.fotoHochladen}</Knopf>
            {fotoUrl && (
              <Knopf art="leise" onClick={() => setFoto(undefined)}>
                {tx.fotoEntfernen}
              </Knopf>
            )}
          </div>
        </div>
      )}
      {fehler && <div className="mt-3"><Hinweis art="fehler">{fehler}</Hinweis></div>}
      {hinweisLaeuft && <p className="mt-3 text-sm text-leise">{tx.fotoHinweisLaeuft}</p>}
      {hinweis && (
        <div className="mt-3">
          <Hinweis>
            <strong className="block">{tx.fotoHinweisTitel}</strong>
            {hinweis}
          </Hinweis>
        </div>
      )}
    </div>
  );
}

function FertigeFotos({ setFoto }: { setFoto: (u: string) => void }) {
  const tx = texte().editor.design;
  const [fotos, setFotos] = useState<FertigesFoto[] | null>(null);

  useEffect(() => {
    let aktiv = true;
    anfrage<{ fotos?: FertigesFoto[] }>("/api/fotos/liste", {}, { zeitMs: 15000, versuche: 1 }).then((r) => {
      if (aktiv) setFotos(r.ok && Array.isArray(r.daten?.fotos) ? r.daten.fotos : []);
    });
    return () => {
      aktiv = false;
    };
  }, []);

  /** Signierte URLs laufen ab: Foto als Data-URL übernehmen, damit es im Lebenslauf bleibt. */
  async function nehmen(url: string) {
    try {
      const blob = await (await fetch(url)).blob();
      const daten = await new Promise<string>((ok) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.readAsDataURL(blob);
      });
      setFoto(daten);
    } catch {
      setFoto(url);
    }
  }

  return (
    <div className="mt-6 border-t border-linie pt-5">
      <p className="mb-3 font-semibold">{tx.bewerbungsfotos}</p>
      {fotos && fotos.length > 0 ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {fotos.map((f) => (
            <button key={f.id} onClick={() => void nehmen(f.hochUrl)} className="group overflow-hidden rounded-lg border border-linie hover:border-haupt" aria-label={tx.fotoWaehlen}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.hochUrl} alt="" className="aspect-[3/4] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[15px] text-leise">
          {tx.bewerbungsfotosLeer}{" "}
          <Link href="/fotos" className="font-semibold text-haupt underline underline-offset-2">
            {tx.bewerbungsfotosLink}
          </Link>
        </p>
      )}
    </div>
  );
}
