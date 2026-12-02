import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Art = "haupt" | "zweit" | "leise" | "gefahr";

const KLASSEN: Record<Art, string> = {
  haupt: "bg-haupt text-white hover:bg-haupt-dunkel shadow-sm",
  zweit: "bg-flaeche text-text border border-linie hover:border-haupt",
  leise: "text-haupt hover:bg-haupt-hell",
  gefahr: "bg-flaeche text-fehler border border-fehler/40 hover:bg-fehler/5",
};

export function knopfKlassen(art: Art = "haupt", gross = false) {
  return `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none ${
    gross ? "min-h-14 px-7 text-lg" : "min-h-12 px-5 text-base"
  } ${KLASSEN[art]}`;
}

export function Knopf({
  art = "haupt",
  gross,
  className = "",
  ...rest
}: ComponentProps<"button"> & { art?: Art; gross?: boolean }) {
  return <button className={`${knopfKlassen(art, gross)} ${className}`} {...rest} />;
}

export function KnopfLink({
  href,
  art = "haupt",
  gross,
  className = "",
  children,
}: {
  href: string;
  art?: Art;
  gross?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${knopfKlassen(art, gross)} ${className}`}>
      {children}
    </Link>
  );
}
