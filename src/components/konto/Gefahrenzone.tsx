"use client";
import { useId, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { PRODUKT } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { abmelden } from "@/lib/konto-speicher";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { melde } from "@/components/ui/toaster";

/** Abgesetzte Gefahrenzone: „Alles löschen“ mit Dialog, in dem man zur Sicherheit das Wort LÖSCHEN eintippt. */
export function Gefahrenzone() {
  const tx = texte().konto.gefahr;
  const allgemein = texte().allgemein;
  const feldId = useId();
  const [offen, setOffen] = useState(false);
  const [eingabe, setEingabe] = useState("");
  const [laedt, setLaedt] = useState(false);
  const stimmt = eingabe.trim() === tx.wort;

  async function allesLoeschen(e: React.FormEvent) {
    e.preventDefault();
    if (!stimmt || laedt) return;
    setLaedt(true);
    const r = await fetch("/api/konto/loeschen", { method: "POST" }).catch(() => null);
    if (r?.ok) {
      try {
        localStorage.clear();
      } catch {}
      await abmelden().catch(() => {});
      setOffen(false);
      melde.erfolg(tx.geloeschtTitel, tx.geloeschtText);
      setTimeout(() => (window.location.href = "/"), 2500);
    } else {
      setLaedt(false);
      melde.fehler(tx.fehlerTitel, t(texte().konto.daten.loeschenFehler, { mail: PRODUKT.supportEmail }));
    }
  }

  return (
    <div className="rounded-lg border border-fehler/30 bg-fehler/[0.03] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <TriangleAlert aria-hidden className="mt-1 size-5 shrink-0 text-fehler" strokeWidth={1.75} />
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-fehler">{tx.titel}</h2>
          <p className="mt-2 text-leise">{tx.text}</p>
        </div>
      </div>

      <Dialog
        open={offen}
        onOpenChange={(o) => {
          if (laedt) return;
          setOffen(o);
          if (!o) setEingabe("");
        }}
      >
        <DialogTrigger asChild>
          <Button type="button" variant="destructive" className="mt-4">
            {tx.knopf}
          </Button>
        </DialogTrigger>
        <DialogContent schliessenText={allgemein.schliessen}>
          <form onSubmit={allesLoeschen} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{tx.dialogTitel}</DialogTitle>
              <DialogDescription>{tx.dialogText}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={feldId} className="text-[15px]">
                {t(tx.eingabeLabel, { wort: tx.wort })}
              </Label>
              <Input
                id={feldId}
                value={eingabe}
                onChange={(e) => setEingabe(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder={tx.wort}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={laedt}
                onClick={() => {
                  setOffen(false);
                  setEingabe("");
                }}
              >
                {allgemein.abbrechen}
              </Button>
              <Button
                type="submit"
                disabled={!stimmt || laedt}
                className="bg-fehler text-white hover:bg-fehler/90"
              >
                {laedt ? tx.laeuft : tx.bestaetigen}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
