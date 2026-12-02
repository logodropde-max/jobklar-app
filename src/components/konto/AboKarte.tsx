"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AboInfo } from "@/lib/types";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";
import { melde } from "@/components/ui/toaster";

const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");

/** Abo-Status mit Kündigung in zwei Klicks. Meldungen laufen über den Toaster. */
export function AboKarte({ abo, portalUrl, id, className }: { abo: AboInfo; portalUrl: string | null; id?: string; className?: string }) {
  const tx = texte().konto.abo;
  const router = useRouter();
  const [frage, setFrage] = useState(false);
  const [laedt, setLaedt] = useState(false);

  async function kuendigen() {
    setLaedt(true);
    const r = await fetch("/api/zahlung/kuendigen", { method: "POST" }).catch(() => null);
    setLaedt(false);
    setFrage(false);
    if (r?.ok) {
      melde.erfolg(tx.gekuendigtTitel, tx.gekuendigtText);
      router.refresh();
    } else melde.fehler(tx.kuendigenFehlerTitel, t(tx.kuendigenFehler, { mail: PRODUKT.supportEmail }));
  }

  const marke =
    abo.status === "aktiv"
      ? "bg-haupt-hell text-haupt-dunkel"
      : abo.status === "zahlung_offen"
        ? "bg-warnung/10 text-warnung"
        : "bg-muted text-leise";

  return (
    <Karte id={id} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{tx.titel}</h2>
        {abo.status !== "keins" && (
          <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold", marke)}>
            {abo.status === "aktiv" && <span aria-hidden className="size-2 rounded-full bg-haupt" />}
            {abo.plan ? `${tx.plan[abo.plan]} · ` : ""}
            {tx.status[abo.status]}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        {abo.status === "keins" && (
          <>
            <p className="text-leise">{tx.keins}</p>
            <KnopfLink href="/preise">{tx.keinsKnopf}</KnopfLink>
          </>
        )}
        {abo.status === "aktiv" && abo.verlaengertAm && <p>{t(tx.verlaengertAm, { datum: datum(abo.verlaengertAm) })}</p>}
        {abo.status === "aktiv" && !abo.verlaengertAm && <p>{t(tx.laeuftBis, { datum: datum(abo.zugangBis) })}</p>}
        {abo.status === "gekuendigt" && <p>{t(tx.gekuendigtBis, { datum: datum(abo.zugangBis) })}</p>}
        {abo.status === "abgelaufen" && (
          <>
            <p>{tx.abgelaufen}</p>
            <KnopfLink href="/preise">{tx.keinsKnopf}</KnopfLink>
          </>
        )}
        {abo.status === "zahlung_offen" && <Hinweis art="warnung">{tx.zahlungOffen}</Hinweis>}

        {(((abo.kuendbar || abo.status === "zahlung_offen") && !frage) || (portalUrl && abo.status !== "abgelaufen")) && (
          <div className="flex flex-wrap gap-3">
            {(abo.kuendbar || abo.status === "zahlung_offen") && !frage && (
              <Knopf art="gefahr" onClick={() => setFrage(true)}>{tx.kuendigen}</Knopf>
            )}
            {portalUrl && abo.status !== "abgelaufen" && (
              <KnopfLink href={portalUrl} art="zweit">{tx.zahlungsart}</KnopfLink>
            )}
          </div>
        )}

        {frage && (
          <div role="group" aria-label={tx.kuendigen} className="rounded-md border border-fehler/30 bg-fehler/5 p-4">
            <p className="font-semibold">{tx.kuendigenFrage}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Knopf art="gefahr" onClick={kuendigen} disabled={laedt} autoFocus>
                {laedt ? tx.kuendigtGerade : tx.kuendigenJa}
              </Knopf>
              <Knopf art="zweit" onClick={() => setFrage(false)} disabled={laedt}>{tx.kuendigenNein}</Knopf>
            </div>
          </div>
        )}
      </div>
    </Karte>
  );
}
