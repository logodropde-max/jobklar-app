import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Knopf-Grundbaustein (shadcn, Stil „new-york“), angepasst: voll rund, Klickfläche mindestens 44 px. */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.1em]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:bg-haupt-dunkel",
        outline: "border border-border bg-card text-foreground hover:border-primary",
        secondary: "bg-muted text-foreground hover:bg-border",
        ghost: "text-primary hover:bg-accent",
        destructive: "border border-destructive/40 bg-card text-destructive hover:bg-destructive/5",
        hell: "bg-white text-[#0b1210] shadow-sm hover:bg-white/90",
        link: "text-primary underline underline-offset-4 hover:no-underline",
      },
      size: {
        default: "min-h-12 px-5 text-base",
        sm: "min-h-11 px-4 text-[15px]",
        lg: "min-h-14 px-7 text-lg",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
