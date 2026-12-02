"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Knopf } from "@/components/ui/Knopf";
import { melde } from "@/components/ui/toaster";
import { texte } from "@/i18n";

export function KaufKnopf({ art, text, zweit }: { art: "monatlich" | "drei_monate" | "fotoset"; text: string; zweit?: boolean }) {
  const router = useRouter();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const tx = texte().zahlung;

  async function kaufen() {
    setLaedt(true);
    setFehler(null);
    try {
      const r = await fetch("/api/zahlung/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: art }),
      });
      if (r.status === 401) {
        router.push(`/login?weiter=${encodeURIComponent("/preise")}`);
        return;
      }
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.fehler ?? tx.fehlerCheckout);
      window.location.href = j.url;
    } catch (e) {
      const meldung = e instanceof Error ? e.message : tx.fehlerCheckout;
      setFehler(meldung);
      melde.fehler(meldung);
      setLaedt(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Knopf art={zweit ? "zweit" : "haupt"} gross onClick={kaufen} disabled={laedt} className="w-full whitespace-normal py-2 text-center leading-snug">
        {laedt ? tx.weiterleitung : text}
      </Knopf>
      {fehler && <p role="alert" className="text-[15px] text-fehler">{fehler}</p>}
    </div>
  );
}
