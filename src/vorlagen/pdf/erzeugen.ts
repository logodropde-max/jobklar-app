import { renderToBuffer } from "@react-pdf/renderer";
import { createElement, type ReactElement } from "react";
import type { DocumentProps } from "@react-pdf/renderer";
import type { Anschreiben, Lebenslauf } from "@/lib/types";
import { LebenslaufPdf } from "./LebenslaufPdf";
import { AnschreibenPdf } from "./AnschreibenPdf";
import { registriereSchriften } from "./schriften";

/** Erzeugt das PDF als Buffer. schriftBasis: Ordner oder URL der Schriften (…/fonts). */
export async function lebenslaufPdf(l: Lebenslauf, schriftBasis: string): Promise<Buffer> {
  registriereSchriften(schriftBasis);
  return renderToBuffer(createElement(LebenslaufPdf, { lebenslauf: l }) as unknown as ReactElement<DocumentProps>);
}

export async function anschreibenPdf(a: Anschreiben, l: Lebenslauf, schriftBasis: string): Promise<Buffer> {
  registriereSchriften(schriftBasis);
  return renderToBuffer(createElement(AnschreibenPdf, { anschreiben: a, lebenslauf: l }) as unknown as ReactElement<DocumentProps>);
}

/** Dateiname wie Lebenslauf_Lena_Hoffmann.pdf (ohne Umlaute und Sonderzeichen). */
export function dateiname(art: "Lebenslauf" | "Anschreiben", l: Lebenslauf): string {
  const teile = [art, l.persoenlich.vorname, l.persoenlich.nachname]
    .filter((x) => x && x.trim())
    .map((x) =>
      x
        .trim()
        .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss")
        .normalize("NFKD").replace(/[^\w-]+/g, "_"),
    );
  return `${teile.join("_")}.pdf`;
}
