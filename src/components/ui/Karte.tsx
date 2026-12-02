import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "./card";

/** Karte mit Innenabstand. Nutzt intern den Grundbaustein `card`. */
export function Karte({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <Card id={id} className={cn("p-5 sm:p-6", className)}>
      {children}
    </Card>
  );
}

export function Hinweis({ art = "info", children }: { art?: "info" | "warnung" | "fehler"; children: ReactNode }) {
  const farbe =
    art === "fehler" ? "border-fehler/30 bg-fehler/5 text-fehler" : art === "warnung" ? "border-warnung/30 bg-warnung/5 text-warnung" : "border-haupt/20 bg-haupt-hell text-haupt-dunkel";
  return (
    <div role={art === "fehler" ? "alert" : "status"} className={cn("rounded-md border px-4 py-3 text-[15px]", farbe)}>
      {children}
    </div>
  );
}
