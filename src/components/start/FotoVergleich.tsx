/**
 * Startseite, Punkt 7: Bewerbungsfotos im Vorher-Nachher-Vergleich.
 * Server-Teil: prüft, welche Beispielbilder in public/beispiele/fotos/ liegen, damit der Browser
 * keine fehlenden Dateien anfragt. Fehlt ein Bild, zeigt der Schieber eine graue Fläche mit Hinweis.
 */
import fs from "node:fs";
import path from "node:path";
import { GRENZEN } from "@/config/produkt";
import { texte, t } from "@/i18n";
import { Einblenden } from "@/components/start/Einblenden";
import { FotoSchieber, type FotoBild, type FotoStil } from "@/components/start/FotoSchieber";

const ORDNER = "beispiele/fotos";
/** Reihenfolge in der Liste und im Selbstlauf. */
const STILE: FotoStil[] = ["business", "freundlich", "hell"];

function bildPfad(datei: string): string | null {
  return fs.existsSync(path.join(process.cwd(), "public", ORDNER, datei)) ? `/${ORDNER}/${datei}` : null;
}

/** `eingebettet`: auf der Seite /fotos, mit weniger Abstand und ohne den Knopf, der dorthin führt. */
export function FotoVergleich({ eingebettet = false }: { eingebettet?: boolean }) {
  const tx = texte().marketing.fotoVergleich;
  const bilder: FotoBild[] = STILE.map((stil) => ({
    stil,
    vorher: bildPfad(`${stil}-vorher.webp`),
    nachher: bildPfad(`${stil}-nachher.webp`),
  }));

  return (
    <section id="bewerbungsfotos" aria-labelledby="bewerbungsfotos-titel" className={eingebettet ? "mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:py-16" : "mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:py-28"}>
      <Einblenden>
        <p className="text-[15px] font-bold uppercase tracking-[0.14em] text-haupt">{tx.kicker}</p>
        <h2 id="bewerbungsfotos-titel" className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
          {tx.titel}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-leise">{t(tx.text, { min: GRENZEN.selfiesMin, max: GRENZEN.selfiesMax })}</p>
      </Einblenden>
      <Einblenden className="mt-10 sm:mt-14" verzoegerung={80}>
        <FotoSchieber bilder={bilder} ohneKnopf={eingebettet} />
      </Einblenden>
    </section>
  );
}
