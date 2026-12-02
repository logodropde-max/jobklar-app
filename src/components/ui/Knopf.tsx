import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";

type Art = "haupt" | "zweit" | "leise" | "gefahr";

/** Bestehende Arten zeigen intern auf die Varianten des neuen Grundbausteins `button`. */
const VARIANTE = { haupt: "default", zweit: "outline", leise: "ghost", gefahr: "destructive" } as const;

export function knopfKlassen(art: Art = "haupt", gross = false) {
  return buttonVariants({ variant: VARIANTE[art], size: gross ? "lg" : "default" });
}

export function Knopf({
  art = "haupt",
  gross,
  className,
  ...rest
}: ComponentProps<"button"> & { art?: Art; gross?: boolean }) {
  return <Button variant={VARIANTE[art]} size={gross ? "lg" : "default"} className={className} {...rest} />;
}

export function KnopfLink({
  href,
  art = "haupt",
  gross,
  className,
  children,
}: {
  href: string;
  art?: Art;
  gross?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cn(knopfKlassen(art, gross), className)}>
      {children}
    </Link>
  );
}
