"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Fortschritt in Schritten (waagerecht).
 * Vorlage: 21st.dev „Stepper“ (reui), schlank nachgebaut und angepasst:
 * echte Navigation statt Reiter (`aria-current="step"`), „erledigt“ kommt aus den Daten,
 * gesperrte Schritte bleiben erreichbar für die Tastatur und erklären sich (`aria-disabled` + Hinweis).
 * Am Handy zeigt nur der aktuelle Schritt seinen Namen.
 */
export type StepperZustand = "aktiv" | "erledigt" | "offen";

interface StepperWert {
  value: number;
  onValueChange?: (schritt: number) => void;
}
interface SchrittWert {
  step: number;
  zustand: StepperZustand;
  gesperrt: boolean;
}

const StepperKontext = React.createContext<StepperWert | null>(null);
const SchrittKontext = React.createContext<SchrittWert | null>(null);

function useStepper() {
  const k = React.useContext(StepperKontext);
  if (!k) throw new Error("Stepper fehlt");
  return k;
}
function useSchritt() {
  const k = React.useContext(SchrittKontext);
  if (!k) throw new Error("StepperItem fehlt");
  return k;
}

function Stepper({
  value,
  onValueChange,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"nav">, "onChange"> & StepperWert) {
  const wert = React.useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  return (
    <StepperKontext.Provider value={wert}>
      <nav data-slot="stepper" className={cn("w-full", className)} {...props}>
        {children}
      </nav>
    </StepperKontext.Provider>
  );
}

function StepperNav({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="stepper-nav" className={cn("flex w-full items-center", className)} {...props} />;
}

function StepperItem({
  step,
  completed = false,
  locked = false,
  className,
  children,
  ...props
}: React.ComponentProps<"li"> & { step: number; completed?: boolean; locked?: boolean }) {
  const { value } = useStepper();
  const zustand: StepperZustand = value === step ? "aktiv" : completed ? "erledigt" : "offen";
  const wert = React.useMemo(() => ({ step, zustand, gesperrt: locked && value !== step }), [step, zustand, locked, value]);
  return (
    <SchrittKontext.Provider value={wert}>
      <li data-slot="stepper-item" data-state={zustand} className={cn("group/step flex min-w-0 items-center not-last:flex-1", className)} {...props}>
        {children}
      </li>
    </SchrittKontext.Provider>
  );
}

function StepperTrigger({
  className,
  children,
  lockedHint,
  onLockedClick,
  onClick,
  ...props
}: React.ComponentProps<"button"> & {
  /** Kurzer Hinweis, warum der Schritt noch gesperrt ist (Tooltip und für Screenreader). */
  lockedHint?: string;
  onLockedClick?: () => void;
}) {
  const { onValueChange } = useStepper();
  const { step, zustand, gesperrt } = useSchritt();
  const hinweisId = React.useId();
  return (
    <button
      type="button"
      data-slot="stepper-trigger"
      data-state={zustand}
      aria-current={zustand === "aktiv" ? "step" : undefined}
      aria-disabled={gesperrt || undefined}
      aria-describedby={gesperrt && lockedHint ? hinweisId : undefined}
      title={gesperrt ? lockedHint : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (gesperrt) onLockedClick?.();
        else onValueChange?.(step);
      }}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center gap-2.5 rounded-full text-left transition-opacity sm:pr-2",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-55",
        className,
      )}
      {...props}
    >
      {children}
      {gesperrt && lockedHint && (
        <span id={hinweisId} className="sr-only">
          {lockedHint}
        </span>
      )}
    </button>
  );
}

/** Kreis mit Zahl. Erledigte Schritte zeigen einen Haken in Grün. */
function StepperIndicator({ className, children, ...props }: React.ComponentProps<"span">) {
  const { zustand } = useSchritt();
  return (
    <span
      data-slot="stepper-indicator"
      data-state={zustand}
      className={cn(
        "mx-auto grid size-9 shrink-0 place-items-center rounded-full border text-[15px] font-bold transition-colors sm:mx-0",
        "border-border bg-card text-muted-foreground",
        "data-[state=erledigt]:border-haupt data-[state=erledigt]:bg-haupt data-[state=erledigt]:text-white",
        "data-[state=aktiv]:border-haupt data-[state=aktiv]:bg-accent data-[state=aktiv]:text-accent-foreground data-[state=aktiv]:ring-4 data-[state=aktiv]:ring-haupt/15",
        className,
      )}
      {...props}
    >
      {zustand === "erledigt" ? <Check aria-hidden className="size-4.5" strokeWidth={3} /> : children}
    </span>
  );
}

/** Name des Schritts. Am Handy nur beim aktuellen Schritt sichtbar. */
function StepperTitle({ className, ...props }: React.ComponentProps<"span">) {
  const { zustand } = useSchritt();
  return (
    <span
      data-slot="stepper-title"
      data-state={zustand}
      className={cn(
        "min-w-0 truncate text-[15px] font-semibold text-muted-foreground",
        "data-[state=aktiv]:font-bold data-[state=aktiv]:text-foreground data-[state=erledigt]:text-foreground",
        zustand === "aktiv" ? "inline" : "hidden sm:inline",
        className,
      )}
      {...props}
    />
  );
}

function StepperSeparator({ className, ...props }: React.ComponentProps<"span">) {
  const { zustand } = useSchritt();
  return (
    <span
      aria-hidden
      data-slot="stepper-separator"
      data-state={zustand}
      className={cn("mx-1 h-0.5 min-w-3 flex-1 rounded-full bg-border transition-colors data-[state=erledigt]:bg-haupt sm:mx-3", className)}
      {...props}
    />
  );
}

export { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger };
