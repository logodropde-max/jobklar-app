import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ExternalLink, Receipt } from "lucide-react";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { aktuellerNutzer, supabaseServer } from "@/lib/supabase/server";
import { aboInfo } from "@/lib/abo";
import { TEST_NUTZER, istTestKonto, supabaseEingerichtet } from "@/lib/testmodus";
import { Karte } from "@/components/ui/Karte";
import { AboKarte } from "@/components/konto/AboKarte";
import { DatenKarte } from "@/components/konto/DatenKarte";
import { AbmeldenKnopf } from "@/components/konto/AbmeldenKnopf";
import { BewerbungenListe } from "@/components/konto/BewerbungenListe";
import { FotosKarte } from "@/components/konto/FotosKarte";
import { Gefahrenzone } from "@/components/konto/Gefahrenzone";
import { KontoMeldung } from "@/components/konto/KontoMeldung";
import { KontoNavigation, type KontoBereich } from "@/components/konto/KontoNavigation";

export const metadata: Metadata = { title: `Mein Konto – ${PRODUKT.name}` };
export const dynamic = "force-dynamic";

const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const euro = (cent: number, w: string) => new Intl.NumberFormat("de-DE", { style: "currency", currency: w || "EUR" }).format(cent / 100);

interface RechnungZeile {
  id: string;
  beschreibung: string;
  betrag_cent: number;
  waehrung: string;
  url: string | null;
  datum: string;
}

/** Server-Abfragen nur mit echter Supabase-Anbindung. Ohne sie (Testmodus) gibt es leere Werte. */
async function serverDaten(): Promise<{ rechnungen: RechnungZeile[]; portalUrl: string | null; fotoAnzahl: number | null }> {
  if (!supabaseEingerichtet()) return { rechnungen: [], portalUrl: null, fotoAnzahl: null };
  const sb = await supabaseServer();
  const [rechnungen, aboZeile, fotos] = await Promise.all([
    sb.from("rechnungen").select("id, beschreibung, betrag_cent, waehrung, url, datum").order("datum", { ascending: false }),
    sb.from("abos").select("kunden_portal_url").eq("plan", "monatlich").not("kunden_portal_url", "is", null).limit(1).maybeSingle(),
    sb.from("foto_ergebnisse").select("id", { count: "exact", head: true }),
  ]);
  return {
    rechnungen: (rechnungen.data ?? []) as RechnungZeile[],
    portalUrl: (aboZeile.data?.kunden_portal_url as string | null | undefined) ?? null,
    fotoAnzahl: fotos.count ?? 0,
  };
}

function Bereich({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[calc(var(--band)+8.5rem)] lg:scroll-mt-[calc(var(--band)+5rem)]">
      {children}
    </section>
  );
}

export default async function KontoSeite({ searchParams }: { searchParams: Promise<{ bezahlt?: string }> }) {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) redirect("/login?weiter=/konto");
  const sp = await searchParams;
  const tx = texte().konto;

  const [abo, daten] = await Promise.all([aboInfo(nutzer.id), serverDaten()]);

  const bereiche: KontoBereich[] = [
    { id: "bewerbungen", text: tx.nav.bewerbungen },
    { id: "abo", text: tx.nav.abo },
    { id: "fotos", text: tx.nav.fotos },
    { id: "rechnungen", text: tx.nav.rechnungen },
    { id: "daten", text: tx.nav.daten },
    { id: "gefahrenzone", text: tx.nav.gefahr, gefahr: true },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:pt-14">
      <KontoMeldung bezahlt={!!sp.bezahlt} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{tx.titel}</h1>
          <p className="mt-2 truncate text-leise">
            {istTestKonto() ? TEST_NUTZER.name : t(tx.angemeldetAls, { email: nutzer.email ?? "" })}
          </p>
        </div>
        <AbmeldenKnopf />
      </header>

      <div className="mt-6 lg:mt-10 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
        <KontoNavigation bereiche={bereiche} titel={tx.nav.titel} />

        <div className="mt-6 space-y-6 lg:mt-0">
          <Bereich id="bewerbungen">
            <BewerbungenListe />
          </Bereich>

          <Bereich id="abo">
            <AboKarte abo={abo} portalUrl={daten.portalUrl} />
          </Bereich>

          <Bereich id="fotos">
            <FotosKarte anzahl={daten.fotoAnzahl} />
          </Bereich>

          <Bereich id="rechnungen">
            <Karte>
              <h2 className="text-xl font-bold tracking-tight">{tx.rechnungen.titel}</h2>
              {daten.rechnungen.length === 0 ? (
                <p className="mt-3 flex items-center gap-3 text-leise">
                  <Receipt aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
                  {tx.rechnungen.leer}
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-linie">
                  {daten.rechnungen.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-3 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{r.beschreibung}</p>
                        <p className="text-sm text-leise">
                          {datum(r.datum)} · {euro(r.betrag_cent, r.waehrung)}
                        </p>
                      </div>
                      {r.url && (
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-semibold text-haupt hover:bg-haupt-hell"
                        >
                          {tx.rechnungen.ansehen}
                          <ExternalLink aria-hidden className="size-4" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Karte>
          </Bereich>

          <Bereich id="daten">
            <DatenKarte />
          </Bereich>

          <Bereich id="gefahrenzone">
            <div className="pt-6">
              <Gefahrenzone />
            </div>
          </Bereich>
        </div>
      </div>
    </div>
  );
}
