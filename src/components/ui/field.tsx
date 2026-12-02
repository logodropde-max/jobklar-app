import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Hilfsbausteine für Auswahl-Karten (Radio-Karten).
 * Vorlage: 21st.dev „Icon Radio Group“ (c-radio-group-11), `field`-Hilfsdatei selbst nachgebaut und angepasst.
 *
 * Aufbau: <FieldLabel htmlFor=id> <Field> <RadioGroupItem id /> <FieldTitle/> <FieldDescription/> </Field> </FieldLabel>
 * Die Karte färbt sich, sobald das enthaltene Radio gewählt ist, und zeigt den Fokus an der ganzen Karte.
 */
function FieldLabel({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="field-label"
      className={cn(
        "group/field relative block cursor-pointer rounded-lg border border-border bg-card text-left transition-colors hover:border-primary",
        "has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent",
        "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function Field({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & { orientation?: "vertical" | "horizontal" }) {
  return (
    <div
      data-slot="field"
      data-orientation={orientation}
      className={cn("flex min-w-0 gap-3 p-4", orientation === "vertical" ? "flex-col" : "flex-row items-start", className)}
      {...props}
    />
  );
}

function FieldTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="field-title" className={cn("block font-bold leading-snug text-foreground", className)} {...props} />;
}

function FieldDescription({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="field-description" className={cn("block text-[15px] leading-snug text-muted-foreground", className)} {...props} />;
}

export { Field, FieldDescription, FieldLabel, FieldTitle };
