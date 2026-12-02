"use client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Knopf } from "@/components/ui/Knopf";
import { texte } from "@/i18n";

export function AbmeldenKnopf() {
  return (
    <Knopf
      art="leise"
      onClick={async () => {
        await supabaseBrowser().auth.signOut();
        window.location.href = "/";
      }}
    >
      {texte().konto.abmelden}
    </Knopf>
  );
}
