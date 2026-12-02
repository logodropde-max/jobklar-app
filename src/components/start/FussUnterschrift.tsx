"use client";

/**
 * Startseite, Punkt 12: Fuß mit Unterschrift. Ein Stift schreibt den Produktnamen, hebt ab und ruht daneben.
 * Vorlage: 21st.dev „Signature Pen Footer“, angepasst und neu gebaut:
 * - Die eingebetteten Glyphen-Daten der Vorlage (EMS Allure, SIL Open Font License 1.1) sind NICHT übernommen.
 *   Geschrieben wird in Lato kursiv aus dem Projekt (SIL Open Font License 1.1, siehe public/fonts/OFL-Lato.txt).
 * - Schreib-Effekt: SVG-Text hinter einer Maske. Die Maske ist eine breite Zickzack-Linie, die per
 *   stroke-dashoffset wächst. Die Stiftspitze fährt genau diese Linie ab.
 * - Keine Knöpfe, kein Mitschreiben mit der Maus. Höhe etwa 60 svh.
 *
 * Ohne JavaScript und bei „Bewegung reduzieren“ steht die Unterschrift sofort fertig da.
 * Sonst startet das Schreiben einmalig, sobald der Fuß sichtbar wird.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { produktnameAnzeige } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { FussLeiste } from "@/components/Fuss";

/** Maße im SVG-Raster */
const HOEHE = 200;
const GRUNDLINIE = 138;
const SCHRIFT = 120;
const RAND = 110;
/** Stift: Neigung in Grad und Ruheplatz rechts neben dem letzten Buchstaben */
const NEIGUNG = 32;
const RUHE = { x: 18, y: -30 };

const EINFLUG_MS = 750;
const ABHEBEN_MS = 650;

type Phase = "statisch" | "wartet" | "schreibt" | "fertig";
interface Geometrie {
  breite: number;
  /** Zickzack-Spur der Maske */
  d: string;
  laenge: number;
  ruheX: number;
}

const weich = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const dazwischen = (a: number, b: number, x: number) => a + (b - a) * x;

/** Baut die Schreibspur: auf und ab über die ganze Schrifthöhe, leicht nach rechts geneigt wie die kursive Schrift. */
function geometrie(textLaenge: number): Geometrie {
  const oben = GRUNDLINIE - SCHRIFT * 0.84;
  const unten = GRUNDLINIE + SCHRIFT * 0.3;
  const schritt = 34;
  const schraeg = 14;
  let x = RAND - 12;
  const punkte: [number, number][] = [[x, unten]];
  while (x < RAND + textLaenge + 12) {
    punkte.push([x + schritt / 2 + schraeg, oben]);
    x += schritt;
    punkte.push([x, unten]);
  }
  let laenge = 0;
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1]!;
    const b = punkte[i]!;
    laenge += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return {
    breite: Math.ceil(textLaenge + 2 * RAND),
    d: "M" + punkte.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join("L"),
    laenge: Math.ceil(laenge) + 1,
    ruheX: RAND + textLaenge + RUHE.x,
  };
}

export function FussUnterschrift() {
  const tx = texte().marketing.fuss;
  const name = produktnameAnzeige();
  const maskeId = `unterschrift-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const [phase, setPhase] = useState<Phase>("statisch");
  const [geo, setGeo] = useState<Geometrie | null>(null);
  const [datum, setDatum] = useState<string | null>(null);

  const buehneRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const spurRef = useRef<SVGPathElement>(null);
  const stiftRef = useRef<SVGGElement>(null);
  const stiftInnenRef = useRef<SVGGElement>(null);
  const schattenRef = useRef<SVGEllipseElement>(null);

  // Nach dem Laden: Datum setzen (erst im Browser, damit Server und Browser gleich starten) und die Schrift ausmessen.
  useEffect(() => {
    let weg = false;
    const messen = () => {
      if (weg) return;
      setDatum(new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }));
      const laenge = textRef.current?.getComputedTextLength() ?? 0;
      if (laenge <= 0) return;
      setGeo(geometrie(laenge));
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof IntersectionObserver !== "undefined") setPhase("wartet");
    };
    // Erst messen, wenn Lato geladen ist, sonst stimmt die Breite nicht.
    if (document.fonts?.ready) document.fonts.ready.then(messen, messen);
    else messen();
    return () => {
      weg = true;
    };
  }, []);

  // Einmalig starten, sobald die Bühne sichtbar wird.
  useEffect(() => {
    const buehne = buehneRef.current;
    if (phase !== "wartet" || !buehne) return;
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        if (!eintraege.some((e) => e.isIntersecting)) return;
        beobachter.disconnect();
        setPhase("schreibt");
      },
      { threshold: 0.6 },
    );
    beobachter.observe(buehne);
    return () => beobachter.disconnect();
  }, [phase]);

  // Der Ablauf: Stift fliegt ein und setzt auf, schreibt, hebt ab und ruht neben dem Wort.
  // useLayoutEffect, damit der Stift vor dem ersten Bild schon am Startpunkt steht (kein Aufblitzen am Ruheplatz).
  useLayoutEffect(() => {
    const spur = spurRef.current;
    const stift = stiftRef.current;
    const innen = stiftInnenRef.current;
    const schatten = schattenRef.current;
    if (phase !== "schreibt" || !geo || !spur || !stift || !innen || !schatten) return;

    const anfang = spur.getPointAtLength(0);
    const von = { x: geo.breite + 80, y: -140 };
    const ruhe = { x: geo.ruheX, y: GRUNDLINIE + RUHE.y };
    const schreibMs = Math.min(3400, Math.max(1800, geo.laenge * 0.85));
    const start = performance.now();
    let bild = 0;

    const zeichne = (x: number, y: number, hub: number, sichtbar: number) => {
      stift.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      innen.style.opacity = String(sichtbar);
      // Der Schatten rückt an die Spitze, wenn der Stift aufsetzt.
      schatten.setAttribute("transform", `translate(${(x + 6 + hub * 20).toFixed(1)} ${(y + 4 + hub * 12).toFixed(1)})`);
      schatten.style.opacity = String(sichtbar * (0.22 - hub * 0.1));
    };

    const schritt = (jetzt: number) => {
      const z = jetzt - start;
      if (z < EINFLUG_MS) {
        const e = weich(z / EINFLUG_MS);
        zeichne(dazwischen(von.x, anfang.x, e), dazwischen(von.y, anfang.y, e), 1 - e, Math.min(1, e * 2.5));
      } else if (z < EINFLUG_MS + schreibMs) {
        const weg = geo.laenge * ((z - EINFLUG_MS) / schreibMs);
        const p = spur.getPointAtLength(weg);
        spur.style.strokeDashoffset = String(geo.laenge - weg);
        zeichne(p.x, p.y, 0, 1);
      } else if (z < EINFLUG_MS + schreibMs + ABHEBEN_MS) {
        const e = weich((z - EINFLUG_MS - schreibMs) / ABHEBEN_MS);
        const ende = spur.getPointAtLength(geo.laenge);
        spur.style.strokeDashoffset = "0";
        zeichne(dazwischen(ende.x, ruhe.x, e), dazwischen(ende.y, ruhe.y, e), e, 1);
      } else {
        zeichne(ruhe.x, ruhe.y, 1, 1);
        setPhase("fertig");
        return;
      }
      bild = requestAnimationFrame(schritt);
    };
    zeichne(von.x, von.y, 1, 0);
    bild = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(bild);
  }, [phase, geo]);

  // Vor dem Ausmessen (Server, ohne JavaScript): geschätzte Breite, Text mittig.
  const breite = geo?.breite ?? Math.round(name.length * SCHRIFT * 0.5 + 2 * RAND);
  const verborgen = phase === "wartet" || phase === "schreibt";
  const ruheX = geo?.ruheX ?? breite - RAND + RUHE.x;
  const ruheY = GRUNDLINIE + RUHE.y;

  return (
    <footer className="relative isolate flex min-h-[60svh] flex-col overflow-hidden border-t border-linie bg-grund">
      {/* Leiser heller Schein hinter der Unterschrift, reine Zierde */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_38%,rgba(255,255,255,0.9),transparent_70%)]" />

      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-24 text-center sm:pt-28">
        <div ref={buehneRef} className="max-w-full" style={{ width: `min(100%, ${((breite / HOEHE) * 9).toFixed(2)}rem)` }}>
          <svg
            viewBox={`0 0 ${breite} ${HOEHE}`}
            role="img"
            aria-label={t(tx.unterschrift, { name })}
            className="block h-auto w-full overflow-visible"
            style={{ aspectRatio: `${breite} / ${HOEHE}` }}
          >
            {geo && (
              <defs>
                <mask id={maskeId} maskUnits="userSpaceOnUse" x={-20} y={-40} width={breite + 40} height={HOEHE + 80}>
                  <path
                    ref={spurRef}
                    d={geo.d}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={46}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={geo.laenge}
                    strokeDashoffset={geo.laenge}
                  />
                </mask>
              </defs>
            )}

            {/* Linie zum Unterschreiben, weicht am Ende dem Datum */}
            <line
              aria-hidden
              x1={RAND - 24}
              x2={breite - RAND + 24}
              y1={GRUNDLINIE + 26}
              y2={GRUNDLINIE + 26}
              strokeWidth={2}
              strokeLinecap="round"
              className={cn("stroke-linie transition-opacity duration-700", verborgen ? "opacity-100" : "opacity-0")}
            />

            <g mask={phase === "schreibt" ? `url(#${maskeId})` : undefined} opacity={phase === "wartet" ? 0 : 1}>
              <text
                ref={textRef}
                x={breite / 2}
                y={GRUNDLINIE}
                textAnchor="middle"
                fontSize={SCHRIFT}
                fill="currentColor"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinejoin="round"
                className="font-sans italic text-haupt-dunkel"
                style={{ letterSpacing: "-0.01em" }}
              >
                {name}
              </text>
            </g>

            {/* Stift mit Schatten. Vor dem Ausmessen und beim Warten unsichtbar. */}
            <g aria-hidden style={{ opacity: geo && phase !== "wartet" ? 1 : 0 }}>
              <ellipse ref={schattenRef} rx={17} ry={4.5} fill="#000" opacity={0.12} transform={`translate(${ruheX + 26} ${ruheY + 16})`} />
              <g ref={stiftRef} transform={`translate(${ruheX} ${ruheY})`}>
                <g ref={stiftInnenRef}>
                  <g transform={`rotate(${NEIGUNG})`}>
                    {/* Schaft */}
                    <path d="M-11 -70 L-11 -182 Q-11 -192 0 -192 Q11 -192 11 -182 L11 -70 Z" fill="#fff" />
                    <path d="M-11 -70 L-11 -182 Q-11 -192 0 -192 Q11 -192 11 -182 L11 -70 Z" fill={`url(#${maskeId}-schaft)`} stroke="rgba(0,0,0,0.22)" strokeWidth={1} />
                    {/* Ring in der Hauptfarbe */}
                    <rect x={-11} y={-78} width={22} height={8} className="fill-haupt" />
                    {/* Kegel und Spitze */}
                    <path d="M-11 -70 L-4.5 -20 L4.5 -20 L11 -70 Z" fill="#fff" stroke="rgba(0,0,0,0.22)" strokeWidth={1} strokeLinejoin="round" />
                    <path d="M-11 -70 L-4.5 -20 L0 -20 L0 -70 Z" fill="rgba(0,0,0,0.07)" />
                    <path d="M-4.5 -20 L0 0 L4.5 -20 Z" className="fill-text" />
                  </g>
                </g>
              </g>
            </g>
            <defs>
              <linearGradient id={`${maskeId}-schaft`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#000" stopOpacity={0.14} />
                <stop offset="0.35" stopColor="#000" stopOpacity={0} />
                <stop offset="1" stopColor="#000" stopOpacity={0.1} />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div
          className={cn("mt-6 transition-[opacity,transform] duration-700 ease-out sm:mt-8", verborgen ? "translate-y-3 opacity-0" : "translate-y-0 opacity-100")}
        >
          <h2 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">{tx.titel}</h2>
          <p className="mt-2 text-leise">{tx.text}</p>
        </div>
        <p
          className={cn(
            "mt-5 inline-flex min-h-6 items-center gap-2 text-[15px] text-leise transition-opacity delay-200 duration-700",
            datum && !verborgen ? "opacity-100" : "opacity-0",
          )}
        >
          {datum && (
            <>
              <span aria-hidden className="size-1.5 rounded-full bg-haupt ring-4 ring-haupt/15" />
              {t(tx.stempel, { datum })}
            </>
          )}
        </p>
      </div>

      <div className="border-t border-linie">
        <FussLeiste />
      </div>
    </footer>
  );
}
