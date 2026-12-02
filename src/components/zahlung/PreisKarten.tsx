"use client";

/**
 * Preis-Karten mit Umschalter „1 Monat“ / „3 Monate“ und leichtem Kippen unter der Maus.
 * Vorlage: 21st.dev „Pricing Plan Tilt“, angepasst (Texte deutsch, Preise nur aus PRODUKT,
 * Farben aus dem Projekt, keine Dauer-Animation, echter Kauf über KaufKnopf).
 */
import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Check, Sparkles } from "lucide-react";
import { GRENZEN, PRODUKT, istPlatzhalter } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { KnopfLink } from "@/components/ui/Knopf";
import { KaufKnopf } from "@/components/zahlung/KaufKnopf";

type Laufzeit = "monat" | "drei";

/** Liest einen Preis im deutschen Format („6,99 €“, „1.299,00 €“). Platzhalter und Unlesbares ergeben null. */
function preisZahl(wert: string): number | null {
  if (istPlatzhalter(wert)) return null;
  const roh = wert.replace(/[^\d.,]/g, "");
  if (!/^\d/.test(roh)) return null;
  const zahl = Number(roh.includes(",") ? roh.replace(/\./g, "").replace(",", ".") : roh);
  return Number.isFinite(zahl) && zahl > 0 ? zahl : null;
}

/** Ersparnis des 3-Monats-Plans gegenüber drei Einzelmonaten in ganzen Prozent. Nur mit zwei echten Preisen. */
function ersparnisProzent(): number | null {
  const monat = preisZahl(PRODUKT.preisMonat);
  const drei = preisZahl(PRODUKT.preis3Monate);
  if (monat === null || drei === null) return null;
  const prozent = Math.round(((monat * 3 - drei) / (monat * 3)) * 100);
  return prozent > 0 ? prozent : null;
}

/** Preis als großer Text. Platzhalter wie [PREIS_3MONATE] werden kleiner gesetzt und dürfen umbrechen. */
function Preis({ wert }: { wert: string }) {
  const lang = istPlatzhalter(wert) || wert.length > 9;
  return (
    <span className={cn("block font-bold tracking-tight [overflow-wrap:anywhere]", lang ? "text-2xl leading-10" : "text-4xl leading-10 tabular-nums")}>
      {wert}
    </span>
  );
}

function PreisKarte({
  name,
  zeile,
  preis,
  preisSchluessel,
  laufzeit,
  mwst,
  punkte,
  beliebt,
  children,
}: {
  name: string;
  zeile: string;
  preis: string;
  /** Wechselt der Schlüssel, tauscht der Preis weich aus. */
  preisSchluessel: string;
  laufzeit: string;
  mwst?: string;
  punkte: string[];
  beliebt?: string;
  children: ReactNode;
}) {
  const ruhig = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const feder = { stiffness: 170, damping: 18 };
  const rx = useSpring(useTransform(my, [0, 1], [5, -5]), feder);
  const ry = useSpring(useTransform(mx, [0, 1], [-6, 6]), feder);
  const gx = useTransform(mx, (v) => `${v * 100}%`);
  const gy = useTransform(my, (v) => `${v * 100}%`);
  const glanz = useMotionTemplate`radial-gradient(220px circle at ${gx} ${gy}, rgba(255,255,255,0.55), transparent 65%)`;
  const [zeigt, setZeigt] = useState(false);

  function bewegt(e: PointerEvent<HTMLLIElement>) {
    if (ruhig || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - b.left) / b.width);
    my.set((e.clientY - b.top) / b.height);
    setZeigt(true);
  }
  function verlassen() {
    mx.set(0.5);
    my.set(0.5);
    setZeigt(false);
  }

  return (
    <li className="relative list-none [perspective:1000px]" onPointerMove={bewegt} onPointerLeave={verlassen}>
      <motion.div
        style={{ rotateX: rx, rotateY: ry }}
        className={cn(
          "relative flex h-full flex-col overflow-hidden rounded-lg border bg-card p-6 text-card-foreground shadow-leise sm:p-7",
          beliebt ? "border-haupt/50 ring-1 ring-haupt/25" : "border-border",
        )}
      >
        {/* Lichtfleck unter der Maus. Bei „Bewegung reduzieren“ und am Handy bleibt er aus (siehe bewegt). */}
        <motion.span
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 rounded-lg mix-blend-soft-light transition-opacity duration-300", zeigt ? "opacity-100" : "opacity-0")}
          style={{ background: glanz }}
        />

        <div className="relative flex min-h-8 items-start justify-between gap-3">
          <h3 className="text-xl font-bold tracking-tight">{name}</h3>
          {beliebt && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-haupt-hell px-3 py-1 text-sm font-semibold text-haupt-dunkel">
              <Sparkles aria-hidden className="size-3.5" />
              {beliebt}
            </span>
          )}
        </div>
        <p className="relative mt-1 text-[15px] text-leise">{zeile}</p>

        <div className="relative mt-6 min-h-[7.5rem]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={preisSchluessel}
              initial={ruhig ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={ruhig ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Preis wert={preis} />
              <p className="mt-2 text-[15px] leading-snug text-leise">
                {laufzeit}
                {mwst && (
                  <>
                    <br />
                    {mwst}
                  </>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <ul className="relative mt-4 flex-1 space-y-2.5 border-t border-linie pt-5 text-[15px]">
          {punkte.map((p) => (
            <li key={p} className="flex items-start gap-2.5">
              <span aria-hidden className="mt-[3px] grid size-[18px] shrink-0 place-items-center rounded-full bg-haupt text-white">
                <Check className="size-3" strokeWidth={3.5} />
              </span>
              {p}
            </li>
          ))}
        </ul>

        <div className="relative mt-7">{children}</div>
      </motion.div>
    </li>
  );
}

/** Drei Karten: Kostenlos, Abo (mit Umschalter für die Laufzeit) und Fotoset extra. Für Startseite und /preise. */
export function PreisKarten({ className }: { className?: string }) {
  const tx = texte().zahlung;
  const k = tx.karten;
  const ruhig = useReducedMotion();
  const uid = useId();
  const [laufzeit, setLaufzeit] = useState<Laufzeit>("monat");
  const ersparnis = ersparnisProzent();
  const drei = laufzeit === "drei";

  const optionen: { id: Laufzeit; text: string }[] = [
    { id: "monat", text: k.einMonat },
    { id: "drei", text: k.dreiMonate },
  ];

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const neu: Laufzeit = drei ? "monat" : "drei";
    setLaufzeit(neu);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-laufzeit="${neu}"]`)?.focus();
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div
          role="radiogroup"
          aria-labelledby={`${uid}-titel`}
          onKeyDown={taste}
          className="relative inline-grid grid-cols-2 rounded-full border border-border bg-card p-1 shadow-leise"
        >
          <span id={`${uid}-titel`} className="sr-only">
            {k.umschalter}
          </span>
          {optionen.map((o) => {
            const aktiv = laufzeit === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={aktiv}
                tabIndex={aktiv ? 0 : -1}
                data-laufzeit={o.id}
                onClick={() => setLaufzeit(o.id)}
                className={cn(
                  "relative min-h-11 min-w-28 rounded-full px-5 text-base font-semibold transition-colors",
                  aktiv ? "text-white" : "text-leise hover:text-text",
                )}
              >
                {aktiv && (
                  <motion.span
                    layoutId={`${uid}-pille`}
                    className="absolute inset-0 rounded-full bg-haupt"
                    transition={ruhig ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{o.text}</span>
              </button>
            );
          })}
        </div>
        {ersparnis !== null && (
          <span
            className={cn(
              "rounded-full px-3 py-1 text-sm font-semibold transition-colors",
              drei ? "bg-haupt-hell text-haupt-dunkel" : "bg-muted text-leise",
            )}
          >
            {k.dreiMonate}: {t(k.ersparnis, { prozent: ersparnis })}
          </span>
        )}
      </div>

      <ul className="mx-auto mt-8 grid max-w-xl items-stretch gap-5 lg:max-w-none lg:grid-cols-3">
        <PreisKarte
          name={k.kostenlos.name}
          zeile={k.kostenlos.zeile}
          preis={k.kostenlos.preis}
          preisSchluessel="kostenlos"
          laufzeit={k.kostenlos.laufzeit}
          punkte={[...k.kostenlos.punkte]}
        >
          <KnopfLink href="/start" art="zweit" gross className="w-full">
            {k.kostenlos.knopf}
          </KnopfLink>
        </PreisKarte>

        <PreisKarte
          name={k.abo.name}
          zeile={k.abo.zeile}
          preis={drei ? PRODUKT.preis3Monate : PRODUKT.preisMonat}
          preisSchluessel={laufzeit}
          laufzeit={drei ? k.abo.laufzeitDrei : k.abo.laufzeitMonat}
          mwst={k.inklMwst}
          punkte={[...k.abo.punkte, drei ? k.abo.punktDrei : k.abo.punktMonat]}
          beliebt={k.beliebt}
        >
          {/* Eigener Schlüssel je Laufzeit: Ladezustand und Fehler gehören zum gewählten Plan. */}
          <KaufKnopf key={laufzeit} art={drei ? "drei_monate" : "monatlich"} text={drei ? k.abo.knopfDrei : k.abo.knopfMonat} />
        </PreisKarte>

        <PreisKarte
          name={k.fotoset.name}
          zeile={k.fotoset.zeile}
          preis={PRODUKT.preisFotoset}
          preisSchluessel="fotoset"
          laufzeit={k.fotoset.laufzeit}
          mwst={k.inklMwst}
          punkte={k.fotoset.punkte.map((p) => t(p, { anzahl: GRENZEN.fotosProDurchgang, tage: GRENZEN.selfiesLoeschenNachTagen }))}
        >
          <KaufKnopf art="fotoset" text={k.fotoset.knopf} zweit />
        </PreisKarte>
      </ul>

      <p className="mt-8 text-[15px] text-leise">{tx.zahlungHinweis}</p>
    </div>
  );
}
