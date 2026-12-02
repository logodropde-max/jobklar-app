"use client";

/**
 * Eingabe für den Erzähl-Chat: wachsendes Textfeld, Mikrofon mit Pegelanzeige, Stopp und Senden.
 * Vorlage: 21st.dev „AI Chat Input“ (PromptInput), stark angepasst:
 * ohne Modellauswahl, Effort-Schalter, Bild-Anhänge und Galerie, ohne simulierte Texteingabe.
 * Die Breite folgt dem umgebenden Bereich. Die Spracherkennung selbst liegt außerhalb (useSpracheingabe).
 * Die Pegelanzeige ist eine ruhige Balken-Animation, solange zugehört wird. So braucht es kein zweites Mikrofonrecht.
 */
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const MAX_HOEHE = 320;

const STIL = `
@keyframes chat-pegel { 0%, 100% { transform: scaleY(0.3); } 50% { transform: scaleY(1); } }
.chat-pegel-balken { animation: chat-pegel 0.9s ease-in-out infinite; transform: scaleY(0.3); }
`;
const BALKEN = [0, 0.18, 0.36, 0.12, 0.3];

export interface ChatEingabeTexte {
  /** Name des Textfelds für Screenreader */
  label: string;
  platzhalter: string;
  /** Platzhalter, solange zugehört wird */
  zuhoeren: string;
  senden: string;
  sprechen: string;
  sprechenStopp: string;
  /** Kleiner Hinweis zur Tastenkombination (nur auf breiten Bildschirmen) */
  tastenHinweis?: string;
}

export interface ChatEingabeProps {
  wert: string;
  onWertChange: (wert: string) => void;
  onSenden: () => void;
  /** Senden nicht möglich, zum Beispiel weil gerade eine Antwort läuft. */
  sendenGesperrt?: boolean;
  texte: ChatEingabeTexte;
  /** Ohne diese Angabe (Browser ohne Spracherkennung) gibt es keinen Mikrofonknopf. */
  mikrofon?: { hoertZu: boolean; onStart: () => void; onStopp: () => void } | null;
  /** Weitere Knöpfe links, zum Beispiel „Überspringen“. */
  aktionen?: ReactNode;
  className?: string;
}

function Pegel() {
  return (
    <span aria-hidden className="flex h-6 items-center gap-[3px]">
      <style>{STIL}</style>
      {BALKEN.map((verzug, i) => (
        <span key={i} className="chat-pegel-balken h-5 w-1 rounded-full bg-haupt" style={{ animationDelay: `${verzug}s` }} />
      ))}
    </span>
  );
}

export function ChatEingabe({ wert, onWertChange, onSenden, sendenGesperrt = false, texte, mikrofon, aktionen, className }: ChatEingabeProps) {
  const feld = useRef<HTMLTextAreaElement>(null);
  const hoertZu = !!mikrofon?.hoertZu;
  const kannSenden = !!wert.trim() && !sendenGesperrt;

  // Textfeld wächst mit dem Inhalt bis zu einer festen Höhe
  useLayoutEffect(() => {
    const el = feld.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HOEHE)}px`;
    el.style.overflowY = el.scrollHeight > MAX_HOEHE ? "auto" : "hidden";
  }, [wert]);

  return (
    <div
      data-slot="chat-eingabe"
      className={cn(
        "w-full rounded-[1.5rem] border border-border bg-card p-2 shadow-leise transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-haupt/15",
        hoertZu && "border-primary",
        className,
      )}
    >
      <textarea
        ref={feld}
        value={wert}
        onChange={(e) => onWertChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSenden();
          }
        }}
        rows={3}
        placeholder={hoertZu ? texte.zuhoeren : texte.platzhalter}
        aria-label={texte.label}
        className="block min-h-[5.5rem] w-full resize-none rounded-2xl bg-transparent px-3 pt-2 pb-1 text-[16px] leading-relaxed text-foreground placeholder:text-muted-foreground/70"
        // Der Fokus zeigt sich am ganzen Rahmen (focus-within), nicht am Textfeld selbst
        style={{ outline: "none" }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {mikrofon && (
            <Button
              type="button"
              size="icon"
              variant={hoertZu ? "default" : "outline"}
              aria-pressed={hoertZu}
              aria-label={hoertZu ? texte.sprechenStopp : texte.sprechen}
              title={hoertZu ? texte.sprechenStopp : texte.sprechen}
              onClick={() => (hoertZu ? mikrofon.onStopp() : mikrofon.onStart())}
            >
              {hoertZu ? <Square aria-hidden className="size-4 fill-current" /> : <Mic aria-hidden className="size-5" />}
            </Button>
          )}
          {hoertZu && (
            <span role="status" className="flex items-center gap-2 text-sm font-semibold text-haupt-dunkel">
              <Pegel />
              <span className="sr-only sm:not-sr-only">{texte.zuhoeren}</span>
            </span>
          )}
          {aktionen}
        </div>
        <div className="ml-auto flex items-center gap-3">
          {texte.tastenHinweis && <span className="hidden text-sm text-muted-foreground xl:inline">{texte.tastenHinweis}</span>}
          <Button type="button" size="sm" onClick={onSenden} disabled={!kannSenden}>
            {texte.senden}
            <ArrowUp aria-hidden strokeWidth={2.5} />
          </Button>
        </div>
      </div>
    </div>
  );
}
