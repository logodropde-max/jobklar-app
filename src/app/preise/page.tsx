import type { Metadata } from "next";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { Karte } from "@/components/ui/Karte";
import { KaufKnopf } from "@/components/zahlung/KaufKnopf";

export const metadata: Metadata = { title: `Preise – ${PRODUKT.name}` };

function Haken() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0 text-haupt" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PreisSeite() {
  const tx = texte().zahlung;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-12 sm:pt-20">
      <h1 className="text-3xl font-bold sm:text-5xl">{tx.titel}</h1>
      <p className="mt-4 max-w-2xl text-lg text-leise">{tx.unterzeile}</p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Karte className="flex flex-col">
          <h2 className="text-xl font-bold">{tx.monatlich.name}</h2>
          <p className="mt-4 text-5xl font-bold tracking-tight">{PRODUKT.preisMonat}</p>
          <p className="mt-1 text-leise">{tx.monatlich.laufzeit}</p>
          <p className="mt-4 font-semibold text-haupt-dunkel">{tx.monatlich.zusatz}</p>
          <div className="mt-auto pt-8">
            <KaufKnopf art="monatlich" text={tx.monatlich.knopf} />
          </div>
        </Karte>
        <Karte className="flex flex-col border-haupt/50 ring-1 ring-haupt/30">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{tx.dreiMonate.name}</h2>
            <span className="rounded-full bg-haupt-hell px-3 py-1 text-sm font-semibold text-haupt-dunkel">{tx.dreiMonate.empfehlung}</span>
          </div>
          <p className="mt-4 text-5xl font-bold tracking-tight">{PRODUKT.preis3Monate}</p>
          <p className="mt-1 text-leise">{tx.dreiMonate.laufzeit}</p>
          <p className="mt-4 font-semibold text-haupt-dunkel">{tx.dreiMonate.zusatz}</p>
          <div className="mt-auto pt-8">
            <KaufKnopf art="drei_monate" text={tx.dreiMonate.knopf} />
          </div>
        </Karte>
      </div>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <ul className="space-y-2">
          {tx.enthalten.map((p) => (
            <li key={p} className="flex gap-3"><Haken />{p}</li>
          ))}
        </ul>
        <ul className="space-y-2">
          {tx.versprechen.map((p) => (
            <li key={p} className="flex gap-3"><Haken />{p}</li>
          ))}
        </ul>
      </div>

      <Karte className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">{tx.fotoset.titel}</h2>
          <p className="mt-1 text-leise">{tx.fotoset.text}</p>
          <p className="mt-2 font-semibold">{PRODUKT.preisFotoset} <span className="font-normal text-leise">{tx.fotoset.preiszusatz}</span></p>
        </div>
        <div className="sm:w-64"><KaufKnopf art="fotoset" text={tx.fotoset.knopf} zweit /></div>
      </Karte>

      <p className="mt-8 text-[15px] text-leise">{tx.zahlungHinweis}</p>
    </div>
  );
}
