"use client";

/**
 * Vorher-Nachher-Schieber für die Bewerbungsfotos (Client-Teil von FotoVergleich).
 * Vorlage: 21st.dev „Image Compare“ (chatcn), angepasst: eigene Farben, deutsche Texte, Symbole aus lucide,
 * keine eingebetteten Fremdbilder, Bilder nur aus public/beispiele/fotos/.
 *
 * Bedienung: ziehen (Maus und Finger), klicken, Pfeiltasten am Regler.
 * Der Regler wandert von selbst und wechselt die Stile durch. Das pausiert beim Zeigen, bei Tastatur-Fokus,
 * beim Ziehen und außerhalb des Bildschirms. Bei „Bewegung reduzieren“ bleibt alles ruhig in der Mitte stehen.
 */
import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ArrowRight, ChevronsLeftRight, UserRound } from "lucide-react";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { KnopfLink } from "@/components/ui/Knopf";

export type FotoStil = "business" | "freundlich" | "hell";
/** Pfade unter public/ oder null, wenn die Datei noch fehlt. */
export interface FotoBild {
  stil: FotoStil;
  vorher: string | null;
  nachher: string | null;
}

/** Ein Durchlauf pro Stil: Regler fährt nach links, ruht kurz, fährt zurück über die Mitte, ruht, dann der nächste Stil. */
const FAHRT_MS = 1500;
const RUHE_MS = 700;
const STIL_MS = 2 * (FAHRT_MS + RUHE_MS);
const VON = 78;
const BIS = 22;
const ZURUECK = 62;
/** So lange wartet der Selbstlauf nach einer Eingabe. */
const HALT_MS = 2200;
/** Ab so vielen Pixeln zählt eine Fingerbewegung als Ziehen (statt Scrollen der Seite). */
const FINGER_SPIEL = 6;

const begrenzt = (n: number) => Math.min(100, Math.max(0, n));
const weich = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function zielPosition(ms: number): number {
  if (ms < FAHRT_MS) return VON + (BIS - VON) * weich(ms / FAHRT_MS);
  if (ms < FAHRT_MS + RUHE_MS) return BIS;
  const x = (ms - FAHRT_MS - RUHE_MS) / FAHRT_MS;
  return x < 1 ? BIS + (ZURUECK - BIS) * weich(x) : ZURUECK;
}

/** Ein Bild-Platz: das Foto, oder eine ruhige graue Fläche mit Hinweis, solange die Datei fehlt. */
function Platz({
  src,
  alt,
  aktiv,
  dunkler,
  stilTitel,
  hinweis,
  sichtbarerTeil,
}: {
  src: string | null;
  alt: string;
  aktiv: boolean;
  dunkler?: boolean;
  stilTitel: string;
  hinweis: string;
  /** Der Teil des Rahmens, in dem dieser Platz gerade zu sehen ist: Dort wird der Hinweis zentriert. */
  sichtbarerTeil: { left?: string; right?: string };
}) {
  return (
    <div aria-hidden={!aktiv || undefined} className={cn("absolute inset-0 transition-opacity duration-300", aktiv ? "opacity-100" : "opacity-0")}>
      {src ? (
        <Image src={src} alt={aktiv ? alt : ""} fill sizes="(min-width: 1024px) 26rem, 100vw" draggable={false} className="select-none object-cover" />
      ) : (
        <div className="absolute inset-0 bg-grund">
          <div className={cn("absolute inset-0", dunkler ? "bg-black/[0.13]" : "bg-black/[0.05]")} />
          <div className="absolute inset-y-0 flex items-center justify-center overflow-hidden" style={{ left: 0, right: 0, ...sichtbarerTeil }}>
            <div className="flex w-40 shrink-0 flex-col items-center gap-2 text-center text-leise">
              <UserRound aria-hidden className="size-12" strokeWidth={1.25} />
              <span className="text-[15px] font-bold leading-tight text-text">{stilTitel}</span>
              <span className="text-[13px] leading-tight">{hinweis}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SCHILD =
  "pointer-events-none absolute top-3 inline-flex h-7 items-center whitespace-nowrap rounded-full bg-black/55 px-3 text-[13px] font-bold text-white backdrop-blur-sm transition-opacity duration-150";

export function FotoSchieber({ bilder, ohneKnopf = false }: { bilder: FotoBild[]; ohneKnopf?: boolean }) {
  const tx = texte().marketing.fotoVergleich;
  const [stilIndex, setStilIndex] = useState(0);
  const [position, setPosition] = useState(50);
  const [zieht, setZieht] = useState(false);

  const huelleRef = useRef<HTMLDivElement>(null);
  const rahmenRef = useRef<HTMLDivElement>(null);
  const reglerRef = useRef<HTMLDivElement>(null);
  // Zustand des Selbstlaufs, bewusst in Refs: Die Schleife liest sie, ohne neu zu starten.
  const lauf = useRef({ uhr: 0, position: 50, stil: 0, zeigt: false, fokus: false, zieht: false, haltBis: 0 });
  const geste = useRef<{ id: number; x: number; zieht: boolean; finger: boolean } | null>(null);

  const setze = useCallback((wert: number) => {
    const neu = Math.round(begrenzt(wert) * 100) / 100;
    lauf.current.position = neu;
    setPosition(neu);
  }, []);

  const halte = useCallback(() => {
    lauf.current.haltBis = performance.now() + HALT_MS;
  }, []);

  // Selbstlauf: nur im sichtbaren Bereich und nur ohne „Bewegung reduzieren“.
  useEffect(() => {
    const huelle = huelleRef.current;
    if (!huelle || bilder.length === 0) return;
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
    let bild = 0;
    let zuletzt = 0;
    let sichtbar = false;

    const schritt = (jetzt: number) => {
      const z = lauf.current;
      const dt = Math.min(64, jetzt - (zuletzt || jetzt));
      zuletzt = jetzt;
      if (!z.zeigt && !z.fokus && !z.zieht && jetzt >= z.haltBis) {
        z.uhr += dt;
        const stil = Math.floor(z.uhr / STIL_MS) % bilder.length;
        if (stil !== z.stil) {
          z.stil = stil;
          setStilIndex(stil);
        }
        // Weich zum Ziel hin, damit nach einer Pause nichts springt.
        const ziel = zielPosition(z.uhr % STIL_MS);
        const neu = z.position + (ziel - z.position) * Math.min(1, dt / 110);
        if (Math.abs(neu - z.position) > 0.01) {
          z.position = neu;
          setPosition(Math.round(neu * 100) / 100);
        }
      }
      bild = requestAnimationFrame(schritt);
    };
    const start = () => {
      cancelAnimationFrame(bild);
      zuletzt = 0;
      if (sichtbar && !ruhig.matches && !document.hidden) bild = requestAnimationFrame(schritt);
    };

    const beobachter = new IntersectionObserver(
      (eintraege) => {
        sichtbar = eintraege.some((e) => e.isIntersecting);
        start();
      },
      { threshold: 0.25 },
    );
    beobachter.observe(huelle);
    ruhig.addEventListener("change", start);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(bild);
      beobachter.disconnect();
      ruhig.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", start);
    };
  }, [bilder.length]);

  const waehle = (index: number) => {
    const z = lauf.current;
    z.stil = index;
    z.uhr = index * STIL_MS;
    halte();
    setStilIndex(index);
  };

  const ausZeiger = (e: { clientX: number }) => {
    const r = rahmenRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return lauf.current.position;
    return begrenzt(((e.clientX - r.left) / r.width) * 100);
  };

  const zeigerRunter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const finger = e.pointerType !== "mouse";
    geste.current = { id: e.pointerId, x: e.clientX, zieht: !finger, finger };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    halte();
    if (!finger) {
      // Fokus auf den Regler, damit die Pfeiltasten direkt nach dem Klick gehen.
      e.preventDefault();
      reglerRef.current?.focus({ preventScroll: true });
      lauf.current.zieht = true;
      setZieht(true);
      setze(ausZeiger(e));
    }
  };

  const zeigerBewegt = (e: PointerEvent<HTMLDivElement>) => {
    const g = geste.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.zieht) {
      if (Math.abs(e.clientX - g.x) < FINGER_SPIEL) return;
      g.zieht = true;
      lauf.current.zieht = true;
      setZieht(true);
    }
    setze(ausZeiger(e));
  };

  const zeigerEnde = (e: PointerEvent<HTMLDivElement>, abgebrochen: boolean) => {
    const g = geste.current;
    if (!g || g.id !== e.pointerId) return;
    geste.current = null;
    lauf.current.zieht = false;
    setZieht(false);
    halte();
    // Antippen am Handy: Regler springt dorthin, wie bei einem Klick.
    if (!abgebrochen && g.finger && !g.zieht) setze(ausZeiger(e));
  };

  const taste = (e: KeyboardEvent<HTMLDivElement>) => {
    const weite = e.shiftKey ? 10 : 2;
    const jetzt = lauf.current.position;
    let neu: number | undefined;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") neu = jetzt + weite;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") neu = jetzt - weite;
    else if (e.key === "PageUp") neu = jetzt + 10;
    else if (e.key === "PageDown") neu = jetzt - 10;
    else if (e.key === "Home") neu = 0;
    else if (e.key === "End") neu = 100;
    if (neu === undefined) return;
    e.preventDefault();
    halte();
    setze(neu);
  };

  // Tastatur-Fokus hält den Selbstlauf an, ein Mausklick allein nicht.
  const fokusRein = (e: FocusEvent<HTMLDivElement>) => {
    if (e.target.matches(":focus-visible")) lauf.current.fokus = true;
  };
  const fokusRaus = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) lauf.current.fokus = false;
  };

  const rund = Math.round(position);
  const rest = 100 - position;

  return (
    <div
      ref={huelleRef}
      onFocus={fokusRein}
      onBlur={fokusRaus}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") lauf.current.zeigt = true;
      }}
      onPointerLeave={() => {
        lauf.current.zeigt = false;
      }}
      className="grid items-center gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16"
    >
      <div className="mx-auto w-full max-w-[26rem]">
        <div
          ref={rahmenRef}
          onPointerDown={zeigerRunter}
          onPointerMove={zeigerBewegt}
          onPointerUp={(e) => zeigerEnde(e, false)}
          onPointerCancel={(e) => zeigerEnde(e, true)}
          className="relative isolate aspect-[4/5] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-lg border border-border bg-muted shadow-leise [-webkit-tap-highlight-color:transparent]"
        >
          {/* Unten: fertiges Foto. Darüber, von rechts beschnitten: das Selfie. */}
          {bilder.map((b, i) => {
            const stilTitel = tx.stile[b.stil].titel;
            return (
              <Platz
                key={b.stil}
                src={b.nachher}
                alt={t(tx.altNachher, { stil: stilTitel })}
                aktiv={i === stilIndex}
                dunkler
                stilTitel={stilTitel}
                hinweis={tx.bildFolgt}
                sichtbarerTeil={{ left: `${position}%` }}
              />
            );
          })}
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${rest}% 0 0)` }}>
            {bilder.map((b, i) => {
              const stilTitel = tx.stile[b.stil].titel;
              return (
                <Platz
                  key={b.stil}
                  src={b.vorher}
                  alt={t(tx.altVorher, { stil: stilTitel })}
                  aktiv={i === stilIndex}
                  stilTitel={stilTitel}
                  hinweis={tx.bildFolgt}
                  sichtbarerTeil={{ right: `${rest}%` }}
                />
              );
            })}
          </div>

          <span aria-hidden className={cn(SCHILD, "left-3", position < 30 && "opacity-0")}>
            {tx.vorher}
          </span>
          <span aria-hidden className={cn(SCHILD, "right-3", position > 62 && "opacity-0")}>
            {tx.nachher}
          </span>

          {/* Der Regler fährt auf einer Spur in voller Größe, so bewegt ihn nur transform. */}
          <div className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${position}%)` }}>
            <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.18),0_0_8px_rgba(0,0,0,0.25)]" />
            <div
              ref={reglerRef}
              role="slider"
              tabIndex={0}
              aria-label={tx.schieber}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={rund}
              aria-valuetext={t(tx.schieberWert, { vorher: rund, nachher: 100 - rund })}
              onKeyDown={taste}
              className={cn(
                "pointer-events-auto absolute left-0 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full! bg-white text-[#0b1210] shadow-[0_2px_10px_rgba(0,0,0,0.28)] transition-transform duration-150",
                zieht && "scale-95",
              )}
            >
              <ChevronsLeftRight aria-hidden className="size-5" />
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[15px] text-leise">{tx.bedienung}</p>
      </div>

      <div className="min-w-0">
        <h3 className="text-[15px] font-bold uppercase tracking-[0.14em] text-leise">{tx.stileTitel}</h3>
        <ol className="mt-4 flex flex-col gap-2">
          {bilder.map((b, i) => {
            const aktiv = i === stilIndex;
            const s = tx.stile[b.stil];
            return (
              <li key={b.stil}>
                <button
                  type="button"
                  aria-pressed={aktiv}
                  onClick={() => waehle(i)}
                  className={cn(
                    "flex min-h-11 w-full items-start gap-4 rounded-lg! border px-4 py-4 text-left transition-colors",
                    aktiv ? "border-haupt/40 bg-haupt-hell" : "border-transparent hover:bg-muted",
                  )}
                >
                  <span aria-hidden className={cn("pt-0.5 text-[15px] font-bold tabular-nums", aktiv ? "text-haupt-dunkel" : "text-leise")}>
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold leading-snug">{s.titel}</span>
                    <span className="mt-0.5 block text-[15px] text-leise">{s.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {!ohneKnopf && (
          <div className="mt-8">
            <KnopfLink href="/fotos" gross className="max-sm:w-full">
              {tx.knopf}
              <ArrowRight aria-hidden />
            </KnopfLink>
          </div>
        )}
      </div>
    </div>
  );
}
