"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A4 bei 96 dpi */
export const A4_BREITE = 794;
export const A4_HOEHE = 1123;

const SCHRIFT_CSS = `
@font-face { font-family: 'PT Serif Vorschau'; src: url('/fonts/PT_Serif-Web-Regular.ttf') format('truetype'); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: 'PT Serif Vorschau'; src: url('/fonts/PT_Serif-Web-Bold.ttf') format('truetype'); font-weight: 700; font-style: normal; font-display: swap; }
@font-face { font-family: 'PT Serif Vorschau'; src: url('/fonts/PT_Serif-Web-Italic.ttf') format('truetype'); font-weight: 400; font-style: italic; font-display: swap; }
`;

/**
 * Zeigt Inhalt als A4-Blatt, skaliert auf die verfügbare Breite.
 * Seitenwechsel werden als feine Linie markiert. Optional mit dezentem Wasserzeichen.
 */
export function A4Blatt({
  children,
  wasserzeichen,
  wasserzeichenText = "Vorschau",
}: {
  children: ReactNode;
  wasserzeichen?: boolean;
  wasserzeichenText?: string;
}) {
  const aussen = useRef<HTMLDivElement>(null);
  const innen = useRef<HTMLDivElement>(null);
  const [skala, setSkala] = useState(1);
  const [hoehe, setHoehe] = useState(A4_HOEHE);

  useEffect(() => {
    const a = aussen.current;
    const i = innen.current;
    if (!a || !i) return;
    const messen = () => {
      setSkala(Math.min(1, a.clientWidth / A4_BREITE));
      setHoehe(Math.max(A4_HOEHE, Math.ceil(i.scrollHeight / A4_HOEHE) * A4_HOEHE));
    };
    messen();
    const ro = new ResizeObserver(messen);
    ro.observe(a);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  const seiten = Math.round(hoehe / A4_HOEHE);

  return (
    <div ref={aussen} className="w-full overflow-hidden" style={{ height: hoehe * skala }}>
      <style>{SCHRIFT_CSS}</style>
      <div
        className="relative origin-top-left overflow-hidden bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.06)]"
        style={{ width: A4_BREITE, height: hoehe, transform: `scale(${skala})` }}
        aria-label={`Vorschau, ${seiten} ${seiten === 1 ? "Seite" : "Seiten"}`}
      >
        <div ref={innen} style={{ minHeight: A4_HOEHE }}>
          {children}
        </div>
        {Array.from({ length: seiten - 1 }, (_, i) => (
          <div
            key={i}
            aria-hidden
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-neutral-300"
            style={{ top: (i + 1) * A4_HOEHE }}
          >
            <span className="absolute right-2 top-1 rounded bg-white px-1.5 text-[11px] text-neutral-400">Seite {i + 2}</span>
          </div>
        ))}
        {wasserzeichen && <Wasserzeichen text={wasserzeichenText} hoehe={hoehe} />}
      </div>
    </div>
  );
}

function Wasserzeichen({ text, hoehe }: { text: string; hoehe: number }) {
  const zeilen = Math.ceil(hoehe / 260);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden">
      {Array.from({ length: zeilen }, (_, i) => (
        <div
          key={i}
          className="absolute whitespace-nowrap font-bold uppercase"
          style={{
            top: 120 + i * 260,
            left: -60,
            transform: "rotate(-28deg)",
            fontSize: 64,
            letterSpacing: "0.2em",
            color: "rgba(0,0,0,0.055)",
          }}
        >
          {`${text}   ${text}   ${text}`}
        </div>
      ))}
    </div>
  );
}
