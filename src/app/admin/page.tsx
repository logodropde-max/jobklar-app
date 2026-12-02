import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { aktuellerNutzer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { Karte } from "@/components/ui/Karte";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const euro = (cent: number) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cent / 100);
const zahl = (n: number) => new Intl.NumberFormat("de-DE").format(n);

function istAdmin(email: string | undefined | null) {
  const liste = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !!email && liste.includes(email.toLowerCase());
}

export default async function AdminSeite() {
  const nutzer = await aktuellerNutzer();
  if (!nutzer) redirect("/login?weiter=/admin");
  if (!istAdmin(nutzer.email)) notFound();

  const sb = supabaseAdmin();
  const seit = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [auftraege, ki, abos] = await Promise.all([
    sb.from("foto_auftraege").select("id, art, status, kosten_cent, ziel_anzahl, stil, erstellt, bezahlt_mit").order("erstellt", { ascending: false }).limit(200),
    sb.from("ki_nutzung").select("tag, anzahl, eingabe_tokens, ausgabe_tokens").gte("tag", seit.toISOString().slice(0, 10)),
    sb.from("abos").select("plan, status, zugang_bis").in("status", ["aktiv", "gekuendigt", "zahlung_offen"]),
  ]);

  const liste = auftraege.data ?? [];
  const sets = liste.filter((a) => a.art === "set" && a.status === "fertig");
  const fotoKosten = liste.reduce((s, a) => s + (a.kosten_cent ?? 0), 0);
  const kostenProSet = sets.length ? sets.reduce((s, a) => s + a.kosten_cent, 0) / sets.length : 0;

  const tage = new Map<string, { anzahl: number; ein: number; aus: number }>();
  for (const z of ki.data ?? []) {
    const t = tage.get(z.tag) ?? { anzahl: 0, ein: 0, aus: 0 };
    t.anzahl += z.anzahl;
    t.ein += Number(z.eingabe_tokens);
    t.aus += Number(z.ausgabe_tokens);
    tage.set(z.tag, t);
  }
  const kiSumme = [...tage.values()].reduce((s, t) => ({ anzahl: s.anzahl + t.anzahl, ein: s.ein + t.ein, aus: s.aus + t.aus }), { anzahl: 0, ein: 0, aus: 0 });
  const aktiveAbos = (abos.data ?? []).filter((a) => a.zugang_bis && new Date(a.zugang_bis) > new Date());

  const Kennzahl = ({ titel, wert, zusatz }: { titel: string; wert: string; zusatz?: string }) => (
    <Karte>
      <p className="text-[15px] text-leise">{titel}</p>
      <p className="mt-1 text-3xl font-bold">{wert}</p>
      {zusatz && <p className="mt-1 text-sm text-leise">{zusatz}</p>}
    </Karte>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-10">
      <h1 className="text-3xl font-bold">Admin</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kennzahl titel="Aktive Abos" wert={zahl(aktiveAbos.length)} zusatz={`${aktiveAbos.filter((a) => a.plan === "monatlich").length} monatlich · ${aktiveAbos.filter((a) => a.plan === "drei_monate").length} drei Monate`} />
        <Kennzahl titel="Kosten pro Fotoset (Ø)" wert={euro(kostenProSet)} zusatz={`${sets.length} fertige Sets`} />
        <Kennzahl titel="Fotokosten gesamt" wert={euro(fotoKosten)} zusatz={`letzte ${liste.length} Aufträge`} />
        <Kennzahl titel="KI-Anfragen (30 Tage)" wert={zahl(kiSumme.anzahl)} zusatz={`${zahl(kiSumme.ein)} Eingabe- / ${zahl(kiSumme.aus)} Ausgabe-Tokens`} />
      </div>

      <Karte>
        <h2 className="text-xl font-bold">Fotoaufträge</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead className="text-leise">
              <tr><th className="py-2">Datum</th><th>Art</th><th>Bezahlt mit</th><th>Stil</th><th>Status</th><th className="text-right">Kosten</th></tr>
            </thead>
            <tbody className="divide-y divide-linie">
              {liste.map((a) => (
                <tr key={a.id}>
                  <td className="py-2">{new Date(a.erstellt).toLocaleString("de-DE")}</td>
                  <td>{a.art}</td>
                  <td>{a.bezahlt_mit ?? "–"}</td>
                  <td>{a.stil}</td>
                  <td>{a.status}</td>
                  <td className="text-right">{euro(a.kosten_cent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Karte>

      <Karte>
        <h2 className="text-xl font-bold">KI-Nutzung pro Tag</h2>
        <ul className="mt-4 divide-y divide-linie text-[15px]">
          {[...tage.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([tag, t]) => (
            <li key={tag} className="flex justify-between py-2">
              <span>{new Date(tag).toLocaleDateString("de-DE")}</span>
              <span>{zahl(t.anzahl)} Anfragen · {zahl(t.ein + t.aus)} Tokens</span>
            </li>
          ))}
        </ul>
      </Karte>
    </div>
  );
}
