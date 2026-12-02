import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { aktuellerNutzer, supabaseServer } from "@/lib/supabase/server";
import { aboInfo } from "@/lib/abo";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { KnopfLink } from "@/components/ui/Knopf";
import { AboKarte } from "@/components/konto/AboKarte";
import { DatenKarte } from "@/components/konto/DatenKarte";
import { AbmeldenKnopf } from "@/components/konto/AbmeldenKnopf";

export const metadata: Metadata = { title: `Mein Konto – ${PRODUKT.name}` };
export const dynamic = "force-dynamic";

const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const euro = (cent: number, w: string) => new Intl.NumberFormat("de-DE", { style: "currency", currency: w || "EUR" }).format(cent / 100);

export default async function KontoSeite({ searchParams }: { searchParams: Promise<{ bezahlt?: string }> }) {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) redirect("/login?weiter=/konto");
  const sp = await searchParams;
  const tx = texte().konto;
  const sb = await supabaseServer();

  const [abo, dokumente, rechnungen, aboZeile, fotos] = await Promise.all([
    aboInfo(nutzer.id),
    sb.from("dokumente").select("id, art, titel, aktualisiert").order("aktualisiert", { ascending: false }),
    sb.from("rechnungen").select("id, beschreibung, betrag_cent, waehrung, url, datum").order("datum", { ascending: false }),
    sb.from("abos").select("kunden_portal_url").eq("plan", "monatlich").not("kunden_portal_url", "is", null).limit(1).maybeSingle(),
    sb.from("foto_ergebnisse").select("id", { count: "exact", head: true }),
  ]);

  const docs = dokumente.data ?? [];
  const rechn = rechnungen.data ?? [];
  const fotoAnzahl = fotos.count ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-10 sm:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{tx.titel}</h1>
          <p className="mt-1 text-leise">{t(tx.angemeldetAls, { email: nutzer.email ?? "" })}</p>
        </div>
        <AbmeldenKnopf />
      </div>

      {sp.bezahlt && <Hinweis>{tx.bezahlt}</Hinweis>}

      <AboKarte abo={abo} portalUrl={aboZeile.data?.kunden_portal_url ?? null} />

      <Karte>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{tx.dokumente.titel}</h2>
          <KnopfLink href="/start" art="zweit">{tx.dokumente.neu}</KnopfLink>
        </div>
        {docs.length === 0 ? (
          <p className="mt-4 text-leise">{tx.dokumente.leer}</p>
        ) : (
          <ul className="mt-4 divide-y divide-linie">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{d.titel}</p>
                  <p className="text-sm text-leise">
                    {tx.dokumente.arten[d.art as keyof typeof tx.dokumente.arten] ?? d.art} · {t(tx.dokumente.zuletzt, { datum: datum(d.aktualisiert) })}
                  </p>
                </div>
                <KnopfLink href={`/editor?projekt=${d.id}`} art="leise">{tx.dokumente.oeffnen}</KnopfLink>
              </li>
            ))}
          </ul>
        )}
      </Karte>

      <Karte>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{tx.fotos.titel}</h2>
          <KnopfLink href="/fotos" art="zweit">{tx.fotos.neu}</KnopfLink>
        </div>
        <p className="mt-3 text-leise">{fotoAnzahl ? t(tx.fotos.anzahl, { n: fotoAnzahl }) : tx.fotos.leer}</p>
      </Karte>

      <Karte>
        <h2 className="text-xl font-bold">{tx.rechnungen.titel}</h2>
        {rechn.length === 0 ? (
          <p className="mt-3 text-leise">{tx.rechnungen.leer}</p>
        ) : (
          <ul className="mt-3 divide-y divide-linie">
            {rechn.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{r.beschreibung}</p>
                  <p className="text-sm text-leise">{datum(r.datum)} · {euro(r.betrag_cent, r.waehrung)}</p>
                </div>
                {r.url && (
                  <Link href={r.url} target="_blank" rel="noopener" className="font-semibold text-haupt">
                    {tx.rechnungen.ansehen}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Karte>

      <DatenKarte />
    </div>
  );
}
