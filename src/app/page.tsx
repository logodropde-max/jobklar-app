import { Menue } from "@/components/start/Menue";
import { Hero } from "@/components/start/Hero";
import { Fakten } from "@/components/start/Fakten";
import { SoGehts } from "@/components/start/SoGehts";
import { Funktionen } from "@/components/start/Funktionen";
import { VorlagenRad } from "@/components/start/VorlagenRad";
import { FotoVergleich } from "@/components/start/FotoVergleich";
import { Preise } from "@/components/start/Preise";
import { Stimmen } from "@/components/start/Stimmen";
import { Fragen } from "@/components/start/Fragen";
import { Abschluss } from "@/components/start/Abschluss";
import { FussUnterschrift } from "@/components/start/FussUnterschrift";
import { ScrollEffekte } from "@/components/start/ScrollEffekte";
import { Lesebalken } from "@/components/effekte/Lesebalken";

/** Startseite: oben dunkel und filmisch, darunter helle, ruhige Abschnitte. */
export default function Startseite() {
  return (
    <>
      <Lesebalken />
      <ScrollEffekte />
      <Menue />
      <Hero />
      <Fakten />
      <SoGehts />
      <Funktionen />
      <VorlagenRad />
      <FotoVergleich />
      <Preise />
      <Stimmen />
      <Fragen />
      <Abschluss />
      <FussUnterschrift />
    </>
  );
}
