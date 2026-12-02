import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Sprechblasen für den Erzähl-Chat.
 * Vorlage: 21st.dev „Bubble“ (bubble6), Hilfsdatei selbst nachgebaut und angepasst.
 *
 * `variant="muted"` ist die helle Blase der KI (links), `variant="default"` die grüne Blase des Nutzers.
 * `align="end"` rückt die Blase nach rechts.
 */
function BubbleGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="bubble-group" className={cn("flex min-w-0 flex-1 flex-col items-start gap-1.5", className)} {...props} />;
}

function Bubble({
  className,
  variant = "default",
  align = "start",
  ...props
}: React.ComponentProps<"div"> & { variant?: "default" | "muted"; align?: "start" | "end" }) {
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      className={cn(
        "w-fit max-w-[min(100%,34rem)] rounded-[1.25rem] text-[16px] leading-relaxed",
        variant === "muted" ? "border border-border bg-card text-foreground" : "bg-haupt text-white",
        align === "end" ? "self-end rounded-br-md" : "self-start rounded-bl-md",
        className,
      )}
      {...props}
    />
  );
}

function BubbleContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="bubble-content" className={cn("px-4 py-2.5 whitespace-pre-line break-words", className)} {...props} />;
}

export { Bubble, BubbleContent, BubbleGroup };
