"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Cropper, { type Area } from "react-easy-crop";
import type { Design, SchriftId, VorlageId } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { Knopf } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Field, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { FARBEN, SCHRIFTEN, VORLAGEN, sichereFarbe } from "@/vorlagen/vorlagen";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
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
  // Die sechs kleinen Vorschauen folgen der Farbe leicht verzögert, damit der Farbwähler flüssig bleibt
  const vorschauFarbe = useDeferredValue(sichereFarbe(d.farbe));
  const setFoto = (url: string | undefined) => aendern((p) => ({ ...p, lebenslauf: { ...p.lebenslauf, persoenlich: { ...p.lebenslauf.persoenlich, fotoUrl: url } } }));

  return (
    <div className="space-y-6">
      <Karte>
        <h3 id="design-vorlage" className="text-lg font-bold">
          {tx.vorlage}
        </h3>
        <p className="mb-4 mt-1 text-[15px] text-leise">{tx.vorlageHinweis}</p>
        <RadioGroup
          value={d.vorlage}
          onValueChange={(id) => {
            const x = VORLAGEN.find((v) => v.id === id);
            if (x) setD({ vorlage: x.id, schrift: x.schrift });
          }}
          aria-labelledby="design-vorlage"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        >
          {VORLAGEN.map((x) => (
            <FieldLabel key={x.id} htmlFor={`vorlage-${x.id}`}>
              <Field className="gap-3 p-2.5 sm:p-3">
                <div className="relative">
                  <VorlageMini vorlage={x.id} schrift={x.schrift} farbe={vorschauFarbe} />
                  <span className="absolute right-1.5 top-1.5 grid place-items-center rounded-full bg-card p-0.5 shadow-leise">
                    <RadioGroupItem value={x.id} id={`vorlage-${x.id}`} style={{ outline: "none" }} />
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 px-1 pb-1">
                  <FieldTitle>{x.name}</FieldTitle>
                  <FieldDescription className="text-sm">{x.beschreibung}</FieldDescription>
                </div>
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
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
              type="button"
              className={cn(
                "size-11 rounded-full border-2 transition-transform hover:scale-105",
                d.farbe.toLowerCase() === f.toLowerCase() ? "border-text ring-2 ring-flaeche ring-inset" : "border-flaeche shadow-leise",
              )}
              style={{ background: f }}
            />
          ))}
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-linie bg-flaeche px-3 text-[15px] font-semibold transition-colors hover:border-haupt">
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
              type="button"
              className={cn(
                "min-h-11 rounded-full border px-5 transition-colors",
                d.schrift === s.id ? "border-haupt bg-haupt-hell text-haupt-dunkel" : "border-linie bg-flaeche hover:border-haupt",
              )}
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

/**
 * Kleine echte Vorschau einer Vorlage mit den Beispieldaten. Rein zur Ansicht:
 * für Screenreader ausgeblendet, nicht anklickbar. Memoisiert, damit die sechs Vorschauen
 * nur neu zeichnen, wenn sich Vorlage oder Farbe ändern.
 */
const VorlageMini = memo(function VorlageMini({ vorlage, schrift, farbe }: { vorlage: VorlageId; schrift: SchriftId; farbe: string }) {
  const lebenslauf = useMemo(() => ({ ...BEISPIEL_LEBENSLAUF, design: { vorlage, schrift, farbe } }), [vorlage, schrift, farbe]);
  return (
    <div aria-hidden className="pointer-events-none aspect-[210/297] w-full select-none overflow-hidden rounded-md border border-linie bg-white">
      <LebenslaufVorschau lebenslauf={lebenslauf} />
    </div>
  );
});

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
          <div className="relative h-80 w-full overflow-hidden rounded-lg bg-neutral-900">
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
            <button key={f.id} type="button" onClick={() => void nehmen(f.hochUrl)} className="group overflow-hidden rounded-lg border border-linie transition-colors hover:border-haupt" aria-label={tx.fotoWaehlen}>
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
