import type { ReactNode } from "react";

/**
 * Weicher Übergang beim Seitenwechsel: Der Inhalt blendet in 250 ms ein, Kopf und Fuß bleiben stehen
 * (sie liegen im Layout). Nur Deckkraft, damit feste Leisten auf der Seite nicht verrutschen.
 * Bei „Bewegung reduzieren“ ausgeschaltet (globals.css).
 */
export default function Seitenwechsel({ children }: { children: ReactNode }) {
  return <div className="seite-wechsel">{children}</div>;
}
