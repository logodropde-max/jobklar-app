"use client";
import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Gleiches Aussehen wie der Grundbaustein `input`, für Textfelder und Auswahllisten. */
const feldKlassen =
  "w-full min-w-0 rounded-md border border-input bg-card px-4 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/70 focus:border-primary disabled:pointer-events-none disabled:opacity-50";

function Beschriftung({ id, children }: { id: string; children: string }) {
  return (
    <Label htmlFor={id} className="mb-1.5 text-muted-foreground">
      {children}
    </Label>
  );
}

export function Feld({ label, className, id, ...rest }: ComponentProps<"input"> & { label: string }) {
  const eigene = useId();
  const feldId = id ?? eigene;
  return (
    <div className={cn("min-w-0", className)}>
      <Beschriftung id={feldId}>{label}</Beschriftung>
      <Input id={feldId} {...rest} />
    </div>
  );
}

export function Textfeld({ label, className, id, ...rest }: ComponentProps<"textarea"> & { label: string }) {
  const eigene = useId();
  const feldId = id ?? eigene;
  return (
    <div className={cn("min-w-0", className)}>
      <Beschriftung id={feldId}>{label}</Beschriftung>
      <textarea id={feldId} data-slot="textarea" className={cn(feldKlassen, "block py-3 leading-relaxed")} {...rest} />
    </div>
  );
}

export function Auswahl({ label, className, id, children, ...rest }: ComponentProps<"select"> & { label: string }) {
  const eigene = useId();
  const feldId = id ?? eigene;
  return (
    <div className={cn("min-w-0", className)}>
      <Beschriftung id={feldId}>{label}</Beschriftung>
      <select id={feldId} data-slot="select" className={cn(feldKlassen, "min-h-12")} {...rest}>
        {children}
      </select>
    </div>
  );
}
