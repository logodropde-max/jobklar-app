"use client";
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Check, FileText, PenLine, Pencil, Plus, Trash2 } from "lucide-react";
import { texte, t } from "@/i18n";
import { dokumenteListe, dokumentLoeschen, dokumentUmbenennen, type DokumentZeile } from "@/lib/konto-speicher";
import { Karte } from "@/components/ui/Karte";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Leer } from "@/components/ui/leer";
import { melde } from "@/components/ui/toaster";

const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

/**
 * „Meine Bewerbungen“: Liste mit Öffnen, Umbenennen und Löschen, sonst leerer Zustand.
 * Lädt im Browser, damit es mit Supabase und im Testmodus (localStorage) gleich funktioniert.
 */
export function BewerbungenListe() {
  const tx = texte().konto.dokumente;
  const allgemein = texte().allgemein;
  const feldId = useId();
  const [liste, setListe] = useState<DokumentZeile[] | null>(null);
  const [umbenennen, setUmbenennen] = useState<DokumentZeile | null>(null);
  const [name, setName] = useState("");
  const [loeschen, setLoeschen] = useState<DokumentZeile | null>(null);
  const [laedt, setLaedt] = useState(false);

  useEffect(() => {
    let aktiv = true;
    dokumenteListe()
      .then((l) => aktiv && setListe(l))
      .catch(() => aktiv && setListe([]));
    return () => {
      aktiv = false;
    };
  }, []);

  async function umbenennenSpeichern(e: React.FormEvent) {
    e.preventDefault();
    const neu = name.trim();
    if (!umbenennen || !neu || laedt) return;
    setLaedt(true);
    const ok = await dokumentUmbenennen(umbenennen.id, neu).catch(() => false);
    setLaedt(false);
    if (!ok) return melde.fehler(tx.umbenennenFehler, tx.nochmal);
    const id = umbenennen.id;
    setListe((l) => (l ?? []).map((d) => (d.id === id ? { ...d, titel: neu.slice(0, 120), aktualisiert: d.aktualisiert } : d)));
    setUmbenennen(null);
    melde.erfolg(tx.umbenannt);
  }

  async function loeschenBestaetigt() {
    if (!loeschen || laedt) return;
    setLaedt(true);
    const ok = await dokumentLoeschen(loeschen.id).catch(() => false);
    setLaedt(false);
    if (!ok) return melde.fehler(tx.loeschenFehler, tx.nochmal);
    const id = loeschen.id;
    setListe((l) => (l ?? []).filter((d) => d.id !== id));
    setLoeschen(null);
    melde.erfolg(tx.geloescht);
  }

  return (
    <Karte>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{tx.titel}</h2>
        {!!liste?.length && (
          <Button asChild variant="outline" size="sm">
            <Link href="/start">
              <Plus aria-hidden />
              {tx.neu}
            </Link>
          </Button>
        )}
      </div>

      {liste === null ? (
        <div role="status" className="mt-4 space-y-3">
          <span className="sr-only">{tx.laden}</span>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden className="h-16 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : liste.length === 0 ? (
        <Leer
          className="mt-4"
          symbole={[FileText, PenLine, Check]}
          titel={tx.leerTitel}
          text={tx.leerText}
          aktion={{ text: tx.leerKnopf, href: "/start" }}
        />
      ) : (
        <ul className="mt-4 divide-y divide-linie">
          {liste.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
              <span aria-hidden className="hidden size-11 shrink-0 place-items-center rounded-md bg-haupt-hell text-haupt sm:grid">
                <FileText className="size-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate font-semibold">{d.titel}</p>
                <p className="text-sm text-leise">
                  {tx.arten[d.art as keyof typeof tx.arten] ?? d.art} · {t(tx.zuletzt, { datum: datum(d.aktualisiert) })}
                </p>
              </div>
              <div className="-ml-2 flex shrink-0 items-center sm:ml-0">
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/editor?projekt=${d.id}`}>{tx.oeffnen}</Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-leise hover:text-text"
                  aria-label={t(tx.umbenennenVon, { titel: d.titel })}
                  title={tx.umbenennen}
                  onClick={() => {
                    setName(d.titel);
                    setUmbenennen(d);
                  }}
                >
                  <Pencil aria-hidden className="size-[18px]" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-leise hover:bg-fehler/5 hover:text-fehler"
                  aria-label={t(tx.loeschenVon, { titel: d.titel })}
                  title={tx.loeschen}
                  onClick={() => setLoeschen(d)}
                >
                  <Trash2 aria-hidden className="size-[18px]" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Umbenennen */}
      <Dialog open={!!umbenennen} onOpenChange={(o) => !o && !laedt && setUmbenennen(null)}>
        <DialogContent schliessenText={allgemein.schliessen}>
          <form onSubmit={umbenennenSpeichern} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{tx.umbenennenTitel}</DialogTitle>
              <DialogDescription>{tx.umbenennenText}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={feldId} className="text-[15px]">
                {tx.umbenennenLabel}
              </Label>
              <Input id={feldId} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required autoComplete="off" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUmbenennen(null)} disabled={laedt}>
                {allgemein.abbrechen}
              </Button>
              <Button type="submit" disabled={!name.trim() || laedt}>
                {allgemein.speichern}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Löschen mit Bestätigung */}
      <Dialog open={!!loeschen} onOpenChange={(o) => !o && !laedt && setLoeschen(null)}>
        <DialogContent schliessenText={allgemein.schliessen}>
          <DialogHeader>
            <DialogTitle>{tx.loeschenTitel}</DialogTitle>
            <DialogDescription>{t(tx.loeschenFrage, { titel: loeschen?.titel ?? "" })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLoeschen(null)} disabled={laedt}>
              {allgemein.abbrechen}
            </Button>
            <Button type="button" variant="destructive" onClick={loeschenBestaetigt} disabled={laedt}>
              {tx.loeschenJa}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Karte>
  );
}
