"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/* Minimale Typen für die Web Speech API (nicht in allen TS-Libs enthalten). */
interface SpracheErgebnis {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpracheEreignis {
  resultIndex: number;
  results: ArrayLike<SpracheErgebnis>;
}
interface Erkennung {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: SpracheEreignis) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type ErkennungKlasse = new () => Erkennung;

function klasse(): ErkennungKlasse | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: ErkennungKlasse; webkitSpeechRecognition?: ErkennungKlasse };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Spracheingabe über den Browser (Chrome, Edge, Safari). Text wird laufend gemeldet.
 * Audio geht dabei an den Spracherkennungsdienst des Browsers, nicht an unsere Server.
 */
export function useSpracheingabe(beiText: (text: string, endgueltig: boolean) => void) {
  const [verfuegbar, setVerfuegbar] = useState(false);
  const [hoertZu, setHoertZu] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const ref = useRef<Erkennung | null>(null);
  const rueckruf = useRef(beiText);
  rueckruf.current = beiText;

  useEffect(() => setVerfuegbar(!!klasse()), []);

  const start = useCallback(() => {
    const K = klasse();
    if (!K) return;
    setFehler(null);
    const r = new K();
    r.lang = "de-DE";
    r.continuous = true;
    r.interimResults = true;
    let fertig = "";
    r.onresult = (e) => {
      let zwischen = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const erg = e.results[i];
        if (erg.isFinal) fertig += erg[0].transcript + " ";
        else zwischen += erg[0].transcript;
      }
      rueckruf.current((fertig + zwischen).trim(), !zwischen);
    };
    r.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") setFehler(e.error);
    };
    r.onend = () => setHoertZu(false);
    ref.current = r;
    try {
      r.start();
      setHoertZu(true);
    } catch {
      setFehler("start");
    }
  }, []);

  const stopp = useCallback(() => {
    ref.current?.stop();
    setHoertZu(false);
  }, []);

  useEffect(() => () => ref.current?.stop(), []);

  return { verfuegbar, hoertZu, fehler, start, stopp };
}
