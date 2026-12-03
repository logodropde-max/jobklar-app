"use client";

/**
 * Vorlagen-Rad: Drehrad mit den sechs Vorlagennamen, daneben die Live-Vorschau der gewählten Vorlage.
 *
 * Vorlage: 21st.dev „Agency Interactive Awards Feature“ (Cathedral), stark angepasst:
 * Vorlagennamen statt Award-Daten, Vorschau statt Textblock, ohne Jahresfilter, ohne Akkordeon,
 * ohne eingebettete Schrift, Lichteffekt in Grün, kein Abfangen des Mausrads (die Seite scrollt normal weiter).
 *
 * Rad und Lichteffekt stammen aus der Vorlage:
 * MIT License
 * Copyright (c) 2026 Cathedral / Michael Rowlinson
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown, ChevronUp } from "lucide-react";
import { hauptfarbeCss } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { VORLAGEN } from "@/vorlagen/vorlagen";
import { BEISPIEL_LEBENSLAUF } from "@/vorlagen/beispiel";
import { LebenslaufVorschau } from "@/vorlagen/html/LebenslaufVorschau";
import { Einblenden } from "@/components/start/Einblenden";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ANZAHL = VORLAGEN.length;
/** Die Namen stehen dreimal auf dem Rad, damit es rundum gefüllt ist und endlos dreht. */
const KOPIEN = 3;
const PLAETZE = ANZAHL * KOPIEN;
const SCHRITT = 360 / PLAETZE;
const START = Math.max(0, VORLAGEN.findIndex((v) => v.id === "modern"));

const rest = (wert: number, laenge: number) => ((wert % laenge) + laenge) % laenge;

interface Geste {
  zeiger: number;
  x: number;
  y: number;
  letzterWinkel: number;
  start: number;
  drehung: number;
  finger: boolean;
  bewegt: boolean;
}

export function VorlagenRad() {
  const alle = texte().startseite;
  const tx = alle.rad;

  /** Fortlaufende Stellung des Rads (darf über die Anzahl hinauslaufen, damit es endlos dreht). */
  const [stellung, setStellung] = useState(START);
  /** Drehwinkel während des Ziehens, sonst null. */
  const [ziehWinkel, setZiehWinkel] = useState<number | null>(null);

  const drehpunkt = useRef<HTMLDivElement>(null);
  const knoepfe = useRef<(HTMLButtonElement | null)[]>([]);
  const vorschau = useRef<HTMLDivElement>(null);
  const geste = useRef<Geste | null>(null);
  const klickSperreBis = useRef(0);
  const fokusFolgt = useRef(false);
  const ersterLauf = useRef(true);
  const raster = useRef<HTMLDivElement>(null);
  /** Immer die aktuelle zuPlatz-Funktion, damit der Scroll-Effekt keinen alten Stand benutzt. */
  const zuPlatzAktuell = useRef<(ziel: number) => void>(() => {});

  const platz = rest(stellung, PLAETZE);
  const index = platz % ANZAHL;
  const kopie = Math.floor(platz / ANZAHL);
  const gewaehlt = VORLAGEN[index];
  const drehung = ziehWinkel ?? -stellung * SCHRITT;

  // Nur die gewählte Vorlage wird gerendert, mit ihrer empfohlenen Schrift und der Hauptfarbe.
  const lebenslauf = useMemo(
    () => ({
      ...BEISPIEL_LEBENSLAUF,
      design: { ...BEISPIEL_LEBENSLAUF.design, vorlage: gewaehlt.id, schrift: gewaehlt.schrift, farbe: hauptfarbeCss() },
    }),
    [gewaehlt],
  );

  useEffect(() => {
    // Nach Pfeiltasten wandert der Fokus auf den neuen Namen
    if (fokusFolgt.current) {
      fokusFolgt.current = false;
      knoepfe.current[rest(stellung, PLAETZE)]?.focus({ preventScroll: true });
    }
    // Vorschau beim Wechsel weich einblenden (nicht beim ersten Anzeigen)
    if (ersterLauf.current) {
      ersterLauf.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    vorschau.current?.animate?.(
      [
        { opacity: 0.25, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [stellung]);

  function waehle(neu: number, fokus = false) {
    fokusFolgt.current = fokus;
    setZiehWinkel(null);
    setStellung(neu);
  }

  /** Auf kürzestem Weg zu einem Platz auf dem Rad drehen. */
  function zuPlatz(ziel: number, fokus = false) {
    let weg = rest(ziel - platz, PLAETZE);
    if (weg > PLAETZE / 2) weg -= PLAETZE;
    waehle(stellung + weg, fokus);
  }

  zuPlatzAktuell.current = (ziel) => zuPlatz(ziel);

  // Am großen Bildschirm dreht Scrollen das Rad: Rad und Vorschau bleiben stehen (sticky),
  // der Scrollweg durch den Bereich wählt nacheinander alle Vorlagen. Klicks und Tasten gehen weiter.
  // Bei „Bewegung reduzieren“ und unter 1024 px normales Verhalten.
  useEffect(() => {
    const el = raster.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      let letzter = 0;
      ScrollTrigger.create({
        trigger: el,
        start: "top 25%",
        end: "bottom bottom",
        onUpdate: (st) => {
          const schritt = Math.min(ANZAHL - 1, Math.floor(st.progress * ANZAHL));
          if (schritt === letzter) return;
          letzter = schritt;
          zuPlatzAktuell.current((START + schritt) % ANZAHL);
        },
      });
    });
    return () => mm.revert();
  }, []);

  function tasten(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      waehle(stellung + 1, true);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      waehle(stellung - 1, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      zuPlatz(kopie * ANZAHL, true);
    } else if (e.key === "End") {
      e.preventDefault();
      zuPlatz(kopie * ANZAHL + ANZAHL - 1, true);
    }
  }

  // ---------- Ziehen (Maus: um den Drehpunkt, Finger: waagerecht, damit die Seite senkrecht scrollbar bleibt) ----------

  function winkelZu(x: number, y: number) {
    const p = drehpunkt.current?.getBoundingClientRect();
    return p ? (Math.atan2(y - p.top, x - p.left) * 180) / Math.PI : 0;
  }

  function gesteAbbrechen(e: PointerEvent<HTMLDivElement>) {
    if (geste.current?.zeiger !== e.pointerId) return;
    geste.current = null;
    setZiehWinkel(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }

  function gesteBeginnen(e: PointerEvent<HTMLDivElement>) {
    if (geste.current || e.button !== 0) return;
    klickSperreBis.current = 0;
    const start = -stellung * SCHRITT;
    geste.current = {
      zeiger: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      letzterWinkel: winkelZu(e.clientX, e.clientY),
      start,
      drehung: start,
      finger: e.pointerType !== "mouse",
      bewegt: false,
    };
  }

  function gesteBewegen(e: PointerEvent<HTMLDivElement>) {
    const g = geste.current;
    if (!g || g.zeiger !== e.pointerId) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) {
      gesteAbbrechen(e);
      return;
    }
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.bewegt) {
      if (Math.hypot(dx, dy) < 7) return;
      if (g.finger && Math.abs(dy) > Math.abs(dx)) {
        gesteAbbrechen(e);
        return;
      }
      g.bewegt = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const winkel = winkelZu(e.clientX, e.clientY);
    g.drehung = g.finger ? g.start + dx * 0.22 : g.drehung + ((winkel - g.letzterWinkel + 540) % 360) - 180;
    g.letzterWinkel = winkel;
    setZiehWinkel(g.drehung);
  }

  function gesteBeenden(e: PointerEvent<HTMLDivElement>) {
    const g = geste.current;
    if (!g || g.zeiger !== e.pointerId) return;
    const bewegt = g.bewegt;
    const ziel = Math.round(-g.drehung / SCHRITT);
    if (bewegt) klickSperreBis.current = performance.now() + 500;
    gesteAbbrechen(e);
    if (bewegt) waehle(ziel);
  }

  const zaehler = t(tx.zaehler, { nr: index + 1, anzahl: ANZAHL });

  return (
    <section id="vorlagen" aria-labelledby="vorlagen-titel" className="bereich-dunkel relative isolate scroll-mt-16 overflow-clip">
      <Licht />

      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <Einblenden className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-akzent-hell">{tx.kicker}</p>
          <h2 id="vorlagen-titel" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
            {tx.titel}
          </h2>
          <p className="mt-4 text-lg text-leise">{tx.text}</p>
        </Einblenden>

        <div
          ref={raster}
          className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14 lg:motion-safe:min-h-[250vh]"
        >
          {/* Rad (am Handy über der Vorschau) */}
          <div className="min-w-0 self-start lg:sticky lg:top-[calc(var(--band,0px)_+_6rem)]">
            <div
              role="radiogroup"
              aria-label={tx.radLabel}
              onKeyDown={tasten}
              onPointerDown={gesteBeginnen}
              onPointerMove={gesteBewegen}
              onPointerUp={gesteBeenden}
              onPointerCancel={gesteAbbrechen}
              onLostPointerCapture={gesteAbbrechen}
              onPointerLeave={(e) => {
                if (geste.current && !geste.current.bewegt) gesteAbbrechen(e);
              }}
              onClickCapture={(e) => {
                // Nach dem Ziehen löst das Loslassen keinen Klick auf einen Namen aus
                if (e.detail !== 0 && performance.now() < klickSperreBis.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  klickSperreBis.current = 0;
                }
              }}
              className={cn(
                "relative h-[300px] touch-pan-y select-none overflow-hidden [--bahn:300px] [--rx:-180px] [--ry:150px] sm:[--rx:-140px] lg:h-[560px] lg:[--rx:-48px] lg:[--ry:280px]",
                ziehWinkel === null ? "cursor-grab" : "cursor-grabbing",
              )}
              style={{
                maskImage: "linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent)",
                WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent)",
              }}
            >
              <div ref={drehpunkt} className="pointer-events-none absolute left-[var(--rx)] top-[var(--ry)] size-0" />
              <div
                className="absolute left-[var(--rx)] top-[var(--ry)] size-0"
                style={{
                  transform: `rotate(${drehung}deg)`,
                  transition: ziehWinkel === null ? "transform 550ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
                }}
              >
                {Array.from({ length: PLAETZE }, (_, p) => {
                  const v = VORLAGEN[p % ANZAHL];
                  const aktiv = p === platz;
                  // Für Tastatur und Vorlesegeräte zählt nur die Kopie, in der die Auswahl gerade steht.
                  const echt = Math.floor(p / ANZAHL) === kopie;
                  return (
                    <div key={p} className="absolute size-0" style={{ transform: `rotate(${p * SCHRITT}deg)` }}>
                      <button
                        type="button"
                        ref={(el) => {
                          knoepfe.current[p] = el;
                        }}
                        role={echt ? "radio" : undefined}
                        aria-checked={echt ? aktiv : undefined}
                        aria-hidden={echt ? undefined : true}
                        tabIndex={aktiv ? 0 : -1}
                        onClick={() => zuPlatz(p)}
                        className={cn(
                          "absolute left-[var(--bahn)] top-0 flex min-h-11 w-56 -translate-y-1/2 items-center whitespace-nowrap rounded-md text-left text-2xl font-bold tracking-tight transition-[opacity,color,translate] duration-300 lg:text-[2rem]",
                          aktiv ? "translate-x-4 opacity-100" : "text-leise opacity-55 hover:opacity-90",
                        )}
                      >
                        {v.name}
                      </button>
                    </div>
                  );
                })}
              </div>
              {/* Markierung der Auswahl */}
              <span
                aria-hidden
                className="pointer-events-none absolute left-[calc(var(--rx)_+_var(--bahn)_-_14px)] top-[calc(var(--ry)_-_4px)] size-2 rounded-full bg-akzent-hell shadow-[0_0_14px_2px_rgba(74,222,128,0.55)]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-linie pt-4">
              <p className="text-sm text-leise">{tx.hinweis}</p>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  aria-label={tx.zurueck}
                  onClick={() => waehle(stellung - 1)}
                  className="flex size-11 items-center justify-center rounded-full border border-linie transition-colors hover:border-akzent-hell hover:text-akzent-hell"
                >
                  <ChevronUp aria-hidden className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label={tx.weiter}
                  onClick={() => waehle(stellung + 1)}
                  className="flex size-11 items-center justify-center rounded-full border border-linie transition-colors hover:border-akzent-hell hover:text-akzent-hell"
                >
                  <ChevronDown aria-hidden className="size-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Vorschau der gewählten Vorlage (am großen Bildschirm bleibt sie beim Scrollen stehen) */}
          <div className="min-w-0 self-start lg:motion-safe:sticky lg:motion-safe:top-[calc(var(--band,0px)_+_6rem)]">
            <div className="flex items-end justify-between gap-4 border-b border-linie pb-4">
              <div className="min-w-0">
                <h3 className="text-2xl font-bold tracking-tight">{gewaehlt.name}</h3>
                <p className="mt-1 text-leise">{gewaehlt.beschreibung}</p>
              </div>
              <p className="shrink-0 text-sm tabular-nums text-leise">{zaehler}</p>
            </div>

            <div
              ref={vorschau}
              role="img"
              aria-label={t(tx.vorschauLabel, { name: gewaehlt.name })}
              className="mx-auto mt-6 aspect-[794/1123] w-full max-w-[36rem] overflow-hidden lg:motion-safe:max-w-[min(36rem,calc((100svh_-_var(--band,0px)_-_19rem)*0.707))] rounded-md bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] ring-1 ring-white/10 lg:mx-0"
            >
              <LebenslaufVorschau lebenslauf={lebenslauf} />
            </div>

            <div className="mt-8 flex justify-center lg:justify-start">
              <Link href="/start" className={buttonVariants({ variant: "hell" })}>
                {alle.hero.knopf}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {t(tx.ansage, { name: gewaehlt.name, nr: index + 1, anzahl: ANZAHL })}
      </p>
    </section>
  );
}

// ---------- Lichteffekt (WebGL, rein dekorativ) ----------

const ECKEN = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;

const LICHT = `
precision highp float;
uniform vec2 uSize;
uniform vec2 uOrigin;
uniform float uTime;
uniform float uIntensity;
uniform float uGrain;
uniform vec3 uLime;
uniform vec3 uLight;

float hash(float n) { return fract(sin(n*127.1+311.7)*43758.5453); }
float filmGrain(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
mat2 turn(float angle) { return mat2(cos(angle),-sin(angle),sin(angle),cos(angle)); }
void main() {
  vec2 point = (gl_FragCoord.xy-uSize*vec2(uOrigin.x,1.0-uOrigin.y))/uSize.y;
  float radius = length(point);
  float total = 0.0;
  vec3 tinted = vec3(0.0);
  mat2 yaw = turn(.36*sin(uTime*.19));
  mat2 roll = turn(uTime*.115);
  for (int i=0; i<16; i++) {
    float id = float(i);
    float seed = hash(id+3.0);
    float theta = id*.3926991 + .18*sin(id*2.3+uTime*.24);
    vec3 axis = vec3(cos(theta),sin(theta),.6*sin(id*1.7+uTime*.14));
    axis.xz = yaw*axis.xz;
    axis.xy = roll*axis.xy;
    vec2 direction = normalize(axis.xy);
    float along = dot(point,direction);
    float across = abs(point.x*direction.y-point.y*direction.x);
    float focus = .66+.34*sin(uTime*.38+id*1.82);
    float spread = mix(.025,.14,seed)*(.65+.55*focus);
    float width = max(.001,abs(along)*spread);
    float profile = exp(-pow(across/width,2.25));
    float emergence = smoothstep(.025,.25+seed*.13,along);
    float reach = 1.0-smoothstep(.75+seed*.6,2.0+seed,along);
    float shoulder = .55+.45*sin(along*2.6+id*.8+uTime*.3);
    float energy = profile*emergence*reach*(.42+.58*focus)*shoulder;
    float pale = smoothstep(.18,.93,.5+.5*sin(id*1.3+along*2.2));
    vec3 tint = mix(uLime,uLight,pale);
    total += energy;
    tinted += tint*energy;
  }
  float noise = filmGrain(gl_FragCoord.xy+floor(uTime*30.0)*vec2(37.0,19.0));
  float alpha = (1.0-exp(-total*1.75*uIntensity))*smoothstep(.02,.16,radius);
  alpha *= mix(1.0,.35+noise*1.3,uGrain);
  gl_FragColor = vec4(tinted/max(total,.0001),clamp(alpha,0.0,.96));
}
`;

/** #4ADE80 und der helle Textton #ECF5EF als Anteile 0..1 */
const GRUEN: [number, number, number] = [74 / 255, 222 / 255, 128 / 255];
const BLASS: [number, number, number] = [236 / 255, 245 / 255, 239 / 255];
const BILDER_PRO_SEKUNDE = 30;
const TEMPO = 0.3;

/**
 * Grüne Lichtstrahlen hinter dem Rad. Läuft nur, solange der Abschnitt sichtbar ist.
 * Bei „Bewegung reduzieren“ steht ein einzelnes Bild. Ohne WebGL bleibt ein weicher Verlauf.
 */
function Licht() {
  const wirt = useRef<HTMLDivElement>(null);
  const flaeche = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wirt.current;
    const canvas = flaeche.current;
    if (!el || !canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
    } catch {
      gl = null;
    }
    if (!gl) return;
    const g = gl;

    const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)");
    const schmal = window.matchMedia("(max-width: 1023px), (pointer: coarse)");
    const teile: WebGLShader[] = [];
    let programm: WebGLProgram | null = null;
    let puffer: WebGLBuffer | null = null;
    let orte: Record<string, WebGLUniformLocation | null> = {};

    const freigeben = () => {
      if (puffer) g.deleteBuffer(puffer);
      if (programm) g.deleteProgram(programm);
      teile.forEach((s) => g.deleteShader(s));
    };

    try {
      const bauen = (art: number, quelle: string) => {
        const s = g.createShader(art);
        if (!s) throw new Error("shader");
        teile.push(s);
        g.shaderSource(s, quelle);
        g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error("shader");
        return s;
      };
      programm = g.createProgram();
      if (!programm) throw new Error("programm");
      g.attachShader(programm, bauen(g.VERTEX_SHADER, ECKEN));
      // Ältere Handy-Grafikchips kennen im Fragment-Shader kein highp
      const genau = (g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT)?.precision ?? 0) > 0;
      const quelle = genau
        ? LICHT
        : LICHT.replace("precision highp float;", "precision mediump float;").replace(
            "dot(p,vec2(12.9898,78.233))",
            "dot(mod(p,128.0),vec2(12.9898,78.233))",
          );
      g.attachShader(programm, bauen(g.FRAGMENT_SHADER, quelle));
      g.linkProgram(programm);
      if (!g.getProgramParameter(programm, g.LINK_STATUS)) throw new Error("programm");
      g.useProgram(programm);
      puffer = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, puffer);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const ort = g.getAttribLocation(programm, "aPosition");
      g.enableVertexAttribArray(ort);
      g.vertexAttribPointer(ort, 2, g.FLOAT, false, 0, 0);
      const p = programm;
      orte = Object.fromEntries(
        ["uSize", "uOrigin", "uTime", "uIntensity", "uGrain", "uLime", "uLight"].map((n) => [n, g.getUniformLocation(p, n)]),
      );
    } catch {
      freigeben();
      return;
    }

    let bild = 0;
    let zuletzt = 0;
    let zeit = 2.4;
    let sichtbar = false;
    let verloren = false;

    const zeichnen = () => {
      if (verloren || !canvas.width || !canvas.height) return;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.uniform2f(orte.uSize, canvas.width, canvas.height);
      // Lichtquelle links am Drehpunkt des Rads, am Handy weiter oben
      if (schmal.matches) g.uniform2f(orte.uOrigin, 0.0, 0.3);
      else g.uniform2f(orte.uOrigin, 0.05, 0.5);
      g.uniform1f(orte.uTime, zeit);
      g.uniform1f(orte.uIntensity, 1.1);
      g.uniform1f(orte.uGrain, 0.34);
      g.uniform3fv(orte.uLime, GRUEN);
      g.uniform3fv(orte.uLight, BLASS);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const takt = (jetzt: number) => {
      bild = 0;
      if (!sichtbar || document.hidden || verloren) return;
      if (!zuletzt || jetzt - zuletzt >= 1000 / BILDER_PRO_SEKUNDE) {
        if (zuletzt) zeit += Math.min((jetzt - zuletzt) / 1000, 0.12) * TEMPO;
        zuletzt = jetzt;
        zeichnen();
      }
      if (!reduziert.matches) bild = requestAnimationFrame(takt);
    };
    const planen = () => {
      cancelAnimationFrame(bild);
      bild = 0;
      zuletzt = 0;
      if (sichtbar && !document.hidden && !verloren) bild = requestAnimationFrame(takt);
    };
    const messen = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      // Kleinere Zeichenfläche statt voller Auflösung: schont Akku und Grafikchip
      const grenze = schmal.matches ? { dpr: 1.25, pixel: 700000 } : { dpr: 1.5, pixel: 1200000 };
      const faktor = Math.min(window.devicePixelRatio || 1, grenze.dpr, Math.sqrt(grenze.pixel / (width * height)));
      canvas.width = Math.max(1, Math.round(width * faktor));
      canvas.height = Math.max(1, Math.round(height * faktor));
      planen();
    };
    const weg = (e: Event) => {
      e.preventDefault();
      verloren = true;
      cancelAnimationFrame(bild);
      delete el.dataset.webgl;
    };

    canvas.addEventListener("webglcontextlost", weg);
    reduziert.addEventListener("change", planen);
    document.addEventListener("visibilitychange", planen);
    const groesse = new ResizeObserver(messen);
    groesse.observe(el);
    const sicht = new IntersectionObserver(
      (eintraege) => {
        sichtbar = eintraege[0]?.isIntersecting ?? true;
        planen();
      },
      { rootMargin: "100px" },
    );
    sicht.observe(el);
    el.dataset.webgl = "an";
    messen();

    return () => {
      cancelAnimationFrame(bild);
      groesse.disconnect();
      sicht.disconnect();
      canvas.removeEventListener("webglcontextlost", weg);
      reduziert.removeEventListener("change", planen);
      document.removeEventListener("visibilitychange", planen);
      delete el.dataset.webgl;
      freigeben();
    };
  }, []);

  const rand = "linear-gradient(to bottom, transparent, #000 16%, #000 80%, transparent)";
  return (
    <div ref={wirt} aria-hidden className="group pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(1050px,100%)] overflow-hidden">
      <div className="absolute inset-0 opacity-35" style={{ maskImage: rand, WebkitMaskImage: rand }}>
        {/* Rückfall ohne WebGL: weicher grüner Schein */}
        <div
          className="absolute inset-0 group-data-[webgl=an]:hidden"
          style={{ background: "radial-gradient(ellipse at 5% 45%, transparent 12%, rgba(74,222,128,0.33) 44%, transparent 70%)" }}
        />
        <canvas ref={flaeche} className="absolute inset-0 block h-full w-full opacity-0 group-data-[webgl=an]:opacity-100" />
      </div>
    </div>
  );
}
