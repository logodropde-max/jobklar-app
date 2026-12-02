import type { ReactNode } from "react";

export function Karte({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-linie bg-flaeche p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Hinweis({ art = "info", children }: { art?: "info" | "warnung" | "fehler"; children: ReactNode }) {
  const farbe =
    art === "fehler" ? "border-fehler/30 bg-fehler/5 text-fehler" : art === "warnung" ? "border-warnung/30 bg-warnung/5 text-warnung" : "border-haupt/20 bg-haupt-hell text-haupt-dunkel";
  return <div role={art === "fehler" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-[15px] ${farbe}`}>{children}</div>;
}
