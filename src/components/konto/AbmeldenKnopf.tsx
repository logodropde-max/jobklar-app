"use client";
import { LogOut } from "lucide-react";
import { abmelden } from "@/lib/konto-speicher";
import { Button } from "@/components/ui/button";
import { texte } from "@/i18n";

export function AbmeldenKnopf() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await abmelden();
        window.location.href = "/";
      }}
    >
      <LogOut aria-hidden />
      {texte().konto.abmelden}
    </Button>
  );
}
