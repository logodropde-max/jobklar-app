"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FileText, Files, Mail, Upload, type LucideIcon } from "lucide-react";
import type { KiAuslesenAntwort, Lebenslauf, Projekt, Stellenanzeige, Ziel } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { neuesProjekt } from "@/lib/leer";
import { ladeProjekt, speichereProjekt } from "@/lib/speicher";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KnopfLink } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Field, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { postDatei, postJson } from "./api";
import { datenUebernehmen } from "./uebernehmen";

const ZIELE: { ziel: Ziel; symbol: LucideIcon }[] = [
  { ziel: "lebenslauf", symbol: FileText },
  { ziel: "anschreiben", symbol: Mail },
  { ziel: "beides", symbol: Files },
];

/** Ausgelesene Daten in einen leeren Lebenslauf übernehmen (ohne Design und ID zu verändern). */
export function ausgelesenUebernehmen(l: Lebenslauf, d: Partial<Lebenslauf>): Lebenslauf {
  let n = l;
  if (d.persoenlich) n = datenUebernehmen(n, { abschnitt: "persoenlich", persoenlich: d.persoenlich });
  if (d.erfahrung?.length) n = datenUebernehmen(n, { abschnitt: "erfahrung", stationen: d.erfahrung });
  if (d.ausbildung?.length) n = datenUebernehmen(n, { abschnitt: "ausbildung", stationen: d.ausbildung });
  if (d.kenntnisse?.length) n = datenUebernehmen(n, { abschnitt: "kenntnisse", kenntnisse: d.kenntnisse });
  if (d.sprachen?.length) n = datenUebernehmen(n, { abschnitt: "sprachen", sprachen: d.sprachen });
  if (d.hobbys?.length) n = datenUebernehmen(n, { abschnitt: "hobbys", hobbys: d.hobbys });
  return n;
}

export function Einstieg() {
  const tx = texte().startseite.einstieg;
  const router = useRouter();
  const [ziel, setZiel] = useState<Ziel>("beides");
  const [stelleArt, setStelleArt] = useState<"link" | "text">("text");
  const [url, setUrl] = useState("");
  const [stelle, setStelle] = useState("");
  const [stelleStatus, setStelleStatus] = useState<"laeuft" | "ok" | "fehler" | null>(null);
  const [upload, setUpload] = useState<{ status: "laeuft" | "ok" | "unlesbar" | "fehler"; text?: string } | null>(null);
  const [ausgelesen, setAusgelesen] = useState<Partial<Lebenslauf> | null>(null);
  const [vorhanden, setVorhanden] = useState<Projekt | null>(null);
  const datei = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const p = ladeProjekt();
    if (p && (p.lebenslauf.persoenlich.vorname || p.lebenslauf.erfahrung.length || p.anschreiben?.absaetze.length)) setVorhanden(p);
  }, []);

  async function anzeigeLaden() {
    if (!/^https?:\/\//i.test(url.trim())) return setStelleStatus("fehler");
    setStelleStatus("laeuft");
    const r = await postJson<{ text?: string }>("/api/stellenanzeige", { url: url.trim() }, { zeitMs: 25000, versuche: 1 });
    if (r.ok && r.daten.text?.trim()) {
      setStelle(r.daten.text.trim());
      setStelleStatus("ok");
      setStelleArt("text");
    } else setStelleStatus("fehler");
  }

  async function hochladen(f: File | undefined) {
    if (!f) return;
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) return setUpload({ status: "fehler", text: tx.uploadTyp });
    if (f.size > GRENZEN.maxUploadMb * 1024 * 1024) return setUpload({ status: "fehler", text: t(tx.uploadZuGross, { mb: GRENZEN.maxUploadMb }) });
    setUpload({ status: "laeuft" });
    const r = await postDatei<KiAuslesenAntwort>("/api/ki/auslesen", f, {}, { zeitMs: 90000 });
    if (r.ok && r.daten.lesbar && r.daten.lebenslauf) {
      setAusgelesen(r.daten.lebenslauf);
      setUpload({ status: "ok" });
    } else if (r.ok) {
      setUpload({ status: "unlesbar", text: r.daten.grund });
    } else {
      setUpload({ status: "fehler", text: r.fehler.code === "limit" ? r.fehler.fehler : tx.uploadUnlesbar });
    }
  }

  function los() {
    const p = neuesProjekt(ziel);
    if (stelle.trim()) {
      const s: Stellenanzeige = { quelle: url.trim() ? "link" : "text", url: url.trim() || undefined, text: stelle.trim() };
      p.stellenanzeige = s;
    }
    if (ausgelesen) p.lebenslauf = ausgelesenUebernehmen(p.lebenslauf, ausgelesen);
    speichereProjekt(p);
    router.push("/editor");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-16">
      {vorhanden && (
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-haupt/20 bg-haupt-hell p-4 sm:px-5">
          <p className="font-bold text-haupt-dunkel">{tx.weitermachen}</p>
          <KnopfLink href="/editor">{tx.weitermachenKnopf}</KnopfLink>
        </div>
      )}

      <h1 id="einstieg-titel" className="mb-6 text-3xl font-bold tracking-tight sm:text-5xl">
        {tx.titel}
      </h1>
      <RadioGroup value={ziel} onValueChange={(z) => setZiel(z as Ziel)} aria-labelledby="einstieg-titel" className="grid gap-3 sm:grid-cols-3">
        {ZIELE.map(({ ziel: z, symbol: Symbol }) => (
          <FieldLabel key={z} htmlFor={`ziel-${z}`}>
            <Field>
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background text-haupt">
                  <Symbol aria-hidden className="size-5" />
                </span>
                <RadioGroupItem value={z} id={`ziel-${z}`} style={{ outline: "none" }} />
              </div>
              <div className="flex flex-col gap-0.5">
                <FieldTitle className="text-lg">{tx.ziele[z].titel}</FieldTitle>
                <FieldDescription>{tx.ziele[z].text}</FieldDescription>
              </div>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>

      <Karte className="mt-8">
        <h2 className="text-xl font-bold tracking-tight">{tx.stelleTitel}</h2>
        <p className="mb-4 mt-1 text-[15px] text-leise">{tx.stelleText}</p>
        <div className="mb-3 inline-flex rounded-full border border-linie bg-grund p-1">
          {(["text", "link"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setStelleArt(a)}
              aria-pressed={stelleArt === a}
              className={cn(
                "min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors",
                stelleArt === a ? "bg-flaeche text-haupt-dunkel shadow-leise" : "text-leise hover:text-text",
              )}
            >
              {a === "link" ? tx.stelleLink : tx.stelleTextTab}
            </button>
          ))}
        </div>
        {stelleArt === "link" && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={tx.stelleLinkPlatzhalter}
              className="flex-1"
              aria-label={tx.stelleLink}
            />
            <Button variant="outline" onClick={() => void anzeigeLaden()} disabled={stelleStatus === "laeuft" || !url.trim()}>
              {stelleStatus === "laeuft" ? texte().allgemein.laden : tx.stelleLaden}
            </Button>
          </div>
        )}
        {stelleArt === "text" && (
          <textarea
            value={stelle}
            onChange={(e) => setStelle(e.target.value)}
            rows={6}
            placeholder={tx.stelleTextPlatzhalter}
            className="block w-full rounded-md border border-input bg-card px-4 py-3 text-[16px] leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground/70 focus:border-primary"
            aria-label={tx.stelleTextTab}
          />
        )}
        {stelleStatus === "ok" && (
          <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-haupt" role="status">
            <Check aria-hidden className="size-4" strokeWidth={3} />
            {tx.stelleGeladen}
          </p>
        )}
        {stelleStatus === "fehler" && <div className="mt-3"><Hinweis art="warnung">{tx.stelleFehler}</Hinweis></div>}
      </Karte>

      {ziel !== "anschreiben" && (
        <Karte className="mt-6">
          <h2 className="text-xl font-bold tracking-tight">{tx.uploadTitel}</h2>
          <p className="mb-4 mt-1 text-[15px] text-leise">{tx.uploadText}</p>
          <input ref={datei} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void hochladen(e.target.files?.[0])} />
          <Button variant="outline" onClick={() => datei.current?.click()} disabled={upload?.status === "laeuft"}>
            <Upload aria-hidden />
            {upload?.status === "laeuft" ? tx.uploadLaeuft : tx.uploadKnopf}
          </Button>
          {upload?.status === "ok" && (
            <div className="mt-3">
              <Hinweis>
                <span className="flex items-start gap-2">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
                  {tx.uploadOk}
                </span>
              </Hinweis>
            </div>
          )}
          {upload?.status === "unlesbar" && <div className="mt-3"><Hinweis art="warnung">{upload.text ? `${upload.text} ` : ""}{tx.uploadUnlesbar}</Hinweis></div>}
          {upload?.status === "fehler" && <div className="mt-3"><Hinweis art="fehler">{upload.text ?? tx.uploadUnlesbar}</Hinweis></div>}
        </Karte>
      )}

      <div className="mt-8">
        <Button size="lg" className="w-full" onClick={los} disabled={upload?.status === "laeuft" || stelleStatus === "laeuft"}>
          {tx.weiter}
          <ArrowRight aria-hidden />
        </Button>
        {vorhanden && <p className="mt-3 text-center text-sm text-leise">{tx.neuHinweis}</p>}
      </div>
    </div>
  );
}
