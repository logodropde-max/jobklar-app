"use client";
import { useState } from "react";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { Knopf, knopfKlassen } from "@/components/ui/Knopf";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Daten-Export und „Alle meine Daten löschen“. */
export function DatenKarte() {
  const tx = texte().konto.daten;
  const [frage, setFrage] = useState(false);
  const [laedt, setLaedt] = useState(false);
  const [meldung, setMeldung] = useState<{ art: "info" | "fehler"; text: string } | null>(null);

  async function allesLoeschen() {
    setLaedt(true);
    const r = await fetch("/api/konto/loeschen", { method: "POST" }).catch(() => null);
    setLaedt(false);
    setFrage(false);
    if (r?.ok) {
      try {
        localStorage.clear();
      } catch {}
      await supabaseBrowser().auth.signOut().catch(() => {});
      setMeldung({ art: "info", text: tx.geloescht });
      setTimeout(() => (window.location.href = "/"), 2500);
    } else setMeldung({ art: "fehler", text: t(tx.loeschenFehler, { mail: PRODUKT.supportEmail }) });
  }

  return (
    <Karte>
      <h2 className="text-xl font-bold">{tx.titel}</h2>
      <p className="mt-2 text-leise">{tx.text}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href="/api/konto/export" download className={knopfKlassen("zweit")}>{tx.export}</a>
        {!frage && <Knopf art="gefahr" onClick={() => setFrage(true)}>{tx.loeschen}</Knopf>}
      </div>
      {frage && (
        <div className="mt-4 rounded-xl border border-fehler/30 bg-fehler/5 p-4">
          <p className="font-semibold">{tx.loeschenFrage}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Knopf art="gefahr" onClick={allesLoeschen} disabled={laedt}>{tx.loeschenJa}</Knopf>
            <Knopf art="zweit" onClick={() => setFrage(false)}>{tx.loeschenNein}</Knopf>
          </div>
        </div>
      )}
      {meldung && <div className="mt-4"><Hinweis art={meldung.art}>{meldung.text}</Hinweis></div>}
    </Karte>
  );
}
