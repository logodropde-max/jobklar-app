import type { Metadata } from "next";
import { PRODUKT } from "@/config/produkt";
import { texte } from "@/i18n";
import { RechtSeite } from "@/components/recht/RechtSeite";

export const metadata: Metadata = { title: `${texte().recht.impressum.titel} – ${PRODUKT.name}` };

export default function ImpressumSeite() {
  return <RechtSeite inhalt={texte().recht.impressum} />;
}
