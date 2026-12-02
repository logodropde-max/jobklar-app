"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { texte } from "@/i18n";
import { istTestKontoBrowser, testBewerbungen } from "@/lib/konto-speicher";
import { Karte } from "@/components/ui/Karte";
import { Button } from "@/components/ui/button";
import { melde } from "@/components/ui/toaster";

/** „Meine Daten“: Export aller Daten als Datei. Das Löschen liegt in der Gefahrenzone. */
export function DatenKarte() {
  const tx = texte().konto.daten;
  const [laedt, setLaedt] = useState(false);
  const testKonto = istTestKontoBrowser();

  /** Testmodus ohne Supabase: Die Bewerbungen liegen nur im Browser und werden dem Export hier beigelegt. */
  async function testExport() {
    setLaedt(true);
    const id = melde.laden(tx.exportLaeuft);
    try {
      const r = await fetch("/api/konto/export");
      if (!r.ok) throw new Error("export");
      const daten = (await r.json()) as Record<string, unknown>;
      const inhalt = JSON.stringify({ ...daten, bewerbungen: testBewerbungen() }, null, 2);
      const url = URL.createObjectURL(new Blob([inhalt], { type: "application/json;charset=utf-8" }));
      const heute = new Date();
      const tag = `${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, "0")}-${String(heute.getDate()).padStart(2, "0")}`;
      const a = document.createElement("a");
      a.href = url;
      a.download = `meine-daten-${tag}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      melde.fertig(id, tx.exportFertig, tx.exportFertigText);
    } catch {
      melde.fehlgeschlagen(id, tx.exportFehler, texte().konto.dokumente.nochmal);
    } finally {
      setLaedt(false);
    }
  }

  return (
    <Karte>
      <h2 className="text-xl font-bold tracking-tight">{tx.titel}</h2>
      <p className="mt-2 text-leise">{tx.exportText}</p>
      <div className="mt-4">
        {testKonto ? (
          <Button type="button" variant="outline" onClick={testExport} disabled={laedt}>
            <Download aria-hidden />
            {tx.export}
          </Button>
        ) : (
          <Button asChild variant="outline">
            <a href="/api/konto/export" download>
              <Download aria-hidden />
              {tx.export}
            </a>
          </Button>
        )}
      </div>
    </Karte>
  );
}
