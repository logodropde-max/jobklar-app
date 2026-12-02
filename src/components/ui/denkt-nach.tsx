"use client";

/**
 * „KI denkt nach“: wechselnde kurze Sätze, solange eine Antwort läuft.
 * Vorlage: 21st.dev „Reasoning Text“ (beui.dev/components/agents/loading-states), Variante „swap“, angepasst.
 * Der ASCII-Loader ist durch einen kleinen grünen Punkt-Loader ersetzt, Hilfsdateien sind hier schlank nachgebaut.
 * Bei „Bewegung reduzieren“ steht ein Satz ruhig da.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const WEICH_AUS = [0.16, 1, 0.3, 1] as const;

const STIL = `
@keyframes denkt-punkt { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.75); } 40% { opacity: 1; transform: scale(1); } }
@keyframes denkt-schimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
.denkt-punkt { animation: denkt-punkt 1.2s ease-in-out infinite; }
.denkt-schimmer {
  background-image: linear-gradient(90deg, var(--text-leise) 0%, var(--text-leise) 40%, var(--text) 50%, var(--text-leise) 60%, var(--text-leise) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: denkt-schimmer 2.2s linear infinite;
}
`;

export interface DenktNachProps {
  /** Sätze, die nacheinander gezeigt werden (ohne Auslassungspunkte). */
  saetze: readonly string[];
  /** Millisekunden je Satz. */
  intervall?: number;
  className?: string;
}

function PunktLoader({ ruhig }: { ruhig: boolean }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn("size-1.5 rounded-full bg-haupt", !ruhig && "denkt-punkt")}
          style={ruhig ? undefined : { animationDelay: `${i * 0.16}s` }}
        />
      ))}
    </span>
  );
}

export function DenktNach({ saetze, intervall = 1800, className }: DenktNachProps) {
  const ruhig = useReducedMotion() ?? false;
  const [index, setIndex] = useState(0);
  const anzahl = saetze.length;

  useEffect(() => {
    if (ruhig || anzahl < 2) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % anzahl), Math.max(600, intervall));
    return () => window.clearInterval(timer);
  }, [ruhig, anzahl, intervall]);

  if (!anzahl) return null;
  const satz = saetze[ruhig ? 0 : index % anzahl];
  const laengster = saetze.reduce((a, b) => (b.length > a.length ? b : a));

  return (
    <span role="status" className={cn("inline-flex max-w-full items-center gap-2.5 text-[15px] font-medium text-leise", className)}>
      {!ruhig && <style>{STIL}</style>}
      <PunktLoader ruhig={ruhig} />
      {ruhig ? (
        <span>{satz} …</span>
      ) : (
        <>
          <span aria-hidden className="grid overflow-hidden text-left">
            <span className="invisible col-start-1 row-start-1 whitespace-nowrap">{laengster} …</span>
            <AnimatePresence initial={false}>
              <motion.span
                key={satz}
                className="denkt-schimmer col-start-1 row-start-1 inline-block justify-self-start whitespace-nowrap will-change-[opacity,transform]"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.2, ease: WEICH_AUS }}
              >
                {satz} …
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Für Screenreader ein ruhiger, gleichbleibender Satz statt ständig neuer Ansagen */}
          <span className="sr-only">{saetze[0]} …</span>
        </>
      )}
    </span>
  );
}
