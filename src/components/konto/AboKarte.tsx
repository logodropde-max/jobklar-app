"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AboInfo } from "@/lib/types";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { Knopf, KnopfLink } from "@/components/ui/Knopf";

const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");

/** Abo-Status mit Kündigung in zwei Klicks. */
export function AboKarte({ abo, portalUrl }: { abo: AboInfo; portalUrl: string | null }) {
  const tx = texte().konto.abo;
  const router = useRouter();
  const [frage, setFrage] = useState(false);
  const [laedt, setLaedt] = useState(false);
  const [meldung, setMeldung] = useState<{ art: "info" | "fehler"; text: string } | null>(null);

  async function kuendigen() {
    setLaedt(true);
    const r = await fetch("/api/zahlung/kuendigen", { method: "POST" }).catch(() => null);
    setLaedt(false);
    setFrage(false);
    if (r?.ok) {
      setMeldung({ art: "info", text: tx.gekuendigtOk });
      router.refresh();
    } else setMeldung({ art: "fehler", text: t(tx.kuendigenFehler, { mail: PRODUKT.supportEmail }) });
  }

  return (
    <Karte>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{tx.titel}</h2>
        {abo.status !== "keins" && (
          <span className="rounded-full bg-haupt-hell px-3 py-1 text-sm font-semibold text-haupt-dunkel">
            {abo.plan ? tx.plan[abo.plan] : ""} · {tx.status[abo.status]}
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

        {meldung && <Hinweis art={meldung.art}>{meldung.text}</Hinweis>}

        <div className="flex flex-wrap gap-3">
          {(abo.kuendbar || abo.status === "zahlung_offen") && !frage && (
            <Knopf art="gefahr" onClick={() => setFrage(true)}>{tx.kuendigen}</Knopf>
          )}
          {portalUrl && abo.status !== "abgelaufen" && (
            <KnopfLink href={portalUrl} art="zweit">{tx.zahlungsart}</KnopfLink>
          )}
        </div>

        {frage && (
          <div className="rounded-xl border border-fehler/30 bg-fehler/5 p-4">
            <p className="font-semibold">{tx.kuendigenFrage}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Knopf art="gefahr" onClick={kuendigen} disabled={laedt}>{tx.kuendigenJa}</Knopf>
              <Knopf art="zweit" onClick={() => setFrage(false)}>{tx.kuendigenNein}</Knopf>
            </div>
          </div>
        )}
      </div>
    </Karte>
  );
}
