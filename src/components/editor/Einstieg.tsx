"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { KiAuslesenAntwort, Lebenslauf, Projekt, Stellenanzeige, Ziel } from "@/lib/types";
import { GRENZEN } from "@/config/produkt";
import { neuesProjekt } from "@/lib/leer";
import { ladeProjekt, speichereProjekt } from "@/lib/speicher";
import { texte, t } from "@/i18n";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";
import { Karte, Hinweis } from "@/components/ui/Karte";
import { postDatei, postJson } from "./api";
import { datenUebernehmen } from "./uebernehmen";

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
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      {vorhanden && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-haupt/20 bg-haupt-hell p-4">
          <p className="font-semibold text-haupt-dunkel">{tx.weitermachen}</p>
          <KnopfLink href="/editor">{tx.weitermachenKnopf}</KnopfLink>
        </div>
      )}

      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">{tx.titel}</h1>
      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
        {(["lebenslauf", "anschreiben", "beides"] as Ziel[]).map((z) => (
          <button
            key={z}
            role="radio"
            aria-checked={ziel === z}
            onClick={() => setZiel(z)}
            className={`rounded-2xl border p-4 text-left transition-colors ${ziel === z ? "border-haupt bg-haupt-hell ring-2 ring-haupt/20" : "border-linie bg-flaeche hover:border-haupt"}`}
          >
            <span className="block text-lg font-bold">{tx.ziele[z].titel}</span>
            <span className="text-[15px] text-leise">{tx.ziele[z].text}</span>
          </button>
        ))}
      </div>

      <Karte className="mt-8">
        <h2 className="text-xl font-bold">{tx.stelleTitel}</h2>
        <p className="mb-4 mt-1 text-[15px] text-leise">{tx.stelleText}</p>
        <div className="mb-3 inline-flex rounded-xl border border-linie p-1">
          {(["text", "link"] as const).map((a) => (
            <button
              key={a}
              onClick={() => setStelleArt(a)}
              aria-pressed={stelleArt === a}
              className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${stelleArt === a ? "bg-haupt-hell text-haupt-dunkel" : "text-leise"}`}
            >
              {a === "link" ? tx.stelleLink : tx.stelleTextTab}
            </button>
          ))}
        </div>
        {stelleArt === "link" && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={tx.stelleLinkPlatzhalter}
              className="min-h-12 flex-1 rounded-xl border border-linie bg-flaeche px-4 text-[16px] focus:border-haupt focus:outline-none"
              aria-label={tx.stelleLink}
            />
            <Knopf art="zweit" onClick={() => void anzeigeLaden()} disabled={stelleStatus === "laeuft" || !url.trim()}>
              {stelleStatus === "laeuft" ? texte().allgemein.laden : tx.stelleLaden}
            </Knopf>
          </div>
        )}
        {stelleArt === "text" && (
          <textarea
            value={stelle}
            onChange={(e) => setStelle(e.target.value)}
            rows={6}
            placeholder={tx.stelleTextPlatzhalter}
            className="w-full rounded-xl border border-linie bg-flaeche px-4 py-3 text-[16px] leading-relaxed focus:border-haupt focus:outline-none"
            aria-label={tx.stelleTextTab}
          />
        )}
        {stelleStatus === "ok" && <p className="mt-2 text-sm text-haupt">✓ {tx.stelleGeladen}</p>}
        {stelleStatus === "fehler" && <div className="mt-3"><Hinweis art="warnung">{tx.stelleFehler}</Hinweis></div>}
      </Karte>

      {ziel !== "anschreiben" && (
        <Karte className="mt-6">
          <h2 className="text-xl font-bold">{tx.uploadTitel}</h2>
          <p className="mb-4 mt-1 text-[15px] text-leise">{tx.uploadText}</p>
          <input ref={datei} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void hochladen(e.target.files?.[0])} />
          <Knopf art="zweit" onClick={() => datei.current?.click()} disabled={upload?.status === "laeuft"}>
            {upload?.status === "laeuft" ? tx.uploadLaeuft : tx.uploadKnopf}
          </Knopf>
          {upload?.status === "ok" && <div className="mt-3"><Hinweis>✓ {tx.uploadOk}</Hinweis></div>}
          {upload?.status === "unlesbar" && <div className="mt-3"><Hinweis art="warnung">{upload.text ? `${upload.text} ` : ""}{tx.uploadUnlesbar}</Hinweis></div>}
          {upload?.status === "fehler" && <div className="mt-3"><Hinweis art="fehler">{upload.text ?? tx.uploadUnlesbar}</Hinweis></div>}
        </Karte>
      )}

      <div className="mt-8">
        <Knopf gross className="w-full" onClick={los} disabled={upload?.status === "laeuft" || stelleStatus === "laeuft"}>
          {tx.weiter}
        </Knopf>
        {vorhanden && <p className="mt-3 text-center text-sm text-leise">{tx.neuHinweis}</p>}
      </div>
    </div>
  );
}
