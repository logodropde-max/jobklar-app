import { allgemein } from "./allgemein";
import { startseite } from "./startseite";
import { marketing } from "./marketing";
import { editor } from "./editor";
import { ki } from "./ki";
import { zahlung } from "./zahlung";
import { konto } from "./konto";
import { fotos } from "./fotos";
import { recht } from "./recht";
import { testmodus } from "./testmodus";

/** Deutsche Sprachdatei, aufgeteilt nach Bereichen. Weitere Sprachen: Ordner en/ mit gleicher Struktur. */
export const de = { allgemein, startseite, marketing, editor, ki, zahlung, konto, fotos, recht, testmodus };
export type Texte = typeof de;
