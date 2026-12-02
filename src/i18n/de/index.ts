import { allgemein } from "./allgemein";
import { startseite } from "./startseite";
import { editor } from "./editor";
import { ki } from "./ki";
import { zahlung } from "./zahlung";
import { konto } from "./konto";
import { fotos } from "./fotos";
import { recht } from "./recht";

/** Deutsche Sprachdatei, aufgeteilt nach Bereichen. Weitere Sprachen: Ordner en/ mit gleicher Struktur. */
export const de = { allgemein, startseite, editor, ki, zahlung, konto, fotos, recht };
export type Texte = typeof de;
