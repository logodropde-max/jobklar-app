/**
 * Leerer Zustand: ein bis drei Symbol-Kacheln, Titel, kurzer Satz und ein Knopf.
 * Vorlage: 21st.dev „Empty State“, angepasst (Farben, Größen, deutsche Texte von außen, Link statt nur onClick).
 */
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface LeerAktion {
  text: string;
  /** Link-Ziel. Ohne `href` wird `onClick` ausgelöst. */
  href?: string;
  onClick?: () => void;
}

const KACHEL =
  "relative grid size-12 place-items-center rounded-md bg-card text-leise shadow-leise ring-1 ring-linie transition duration-500 group-hover/leer:duration-200";

export function Leer({
  titel,
  text,
  symbole = [],
  aktion,
  className,
  ueberschrift: Ueberschrift = "h3",
}: {
  titel: string;
  text?: string;
  /** Ein Symbol oder drei Symbole (dann aufgefächert). */
  symbole?: LucideIcon[];
  aktion?: LeerAktion;
  className?: string;
  ueberschrift?: "h2" | "h3" | "p";
}) {
  const drei = symbole.length >= 3;
  return (
    <div
      className={cn(
        "group/leer rounded-lg border-2 border-dashed border-linie bg-grund/60 px-5 py-10 text-center transition-colors duration-500 hover:border-haupt/30 hover:duration-200 sm:px-10 sm:py-12",
        className,
      )}
    >
      {symbole.length > 0 && (
        <div aria-hidden className="isolate flex justify-center">
          {drei ? (
            <>
              <span className={cn(KACHEL, "top-1.5 left-2.5 -rotate-6 group-hover/leer:-translate-x-4 group-hover/leer:-translate-y-0.5 group-hover/leer:-rotate-12")}>
                <Symbol s={symbole[0]} />
              </span>
              <span className={cn(KACHEL, "z-10 text-haupt group-hover/leer:-translate-y-1")}>
                <Symbol s={symbole[1]} />
              </span>
              <span className={cn(KACHEL, "top-1.5 right-2.5 rotate-6 group-hover/leer:translate-x-4 group-hover/leer:-translate-y-0.5 group-hover/leer:rotate-12")}>
                <Symbol s={symbole[2]} />
              </span>
            </>
          ) : (
            <span className={cn(KACHEL, "text-haupt group-hover/leer:-translate-y-1")}>
              <Symbol s={symbole[0]} />
            </span>
          )}
        </div>
      )}
      <Ueberschrift className="mt-6 text-lg font-bold tracking-tight text-text">{titel}</Ueberschrift>
      {text && <p className="mx-auto mt-1 max-w-sm text-[15px] text-leise">{text}</p>}
      {aktion &&
        (aktion.href ? (
          <Button asChild className="mt-5">
            <Link href={aktion.href}>{aktion.text}</Link>
          </Button>
        ) : (
          <Button type="button" className="mt-5" onClick={aktion.onClick}>
            {aktion.text}
          </Button>
        ))}
    </div>
  );
}

function Symbol({ s: S }: { s: LucideIcon }) {
  return <S className="size-6" strokeWidth={1.75} />;
}
