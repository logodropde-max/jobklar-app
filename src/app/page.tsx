import { Menue } from "@/components/start/Menue";
import { Hero } from "@/components/start/Hero";
import { SoGehts } from "@/components/start/SoGehts";
import { VorlagenRaster } from "@/components/start/VorlagenRaster";
import { Preise } from "@/components/start/Preise";
import { Fragen } from "@/components/start/Fragen";
import { Abschluss } from "@/components/start/Abschluss";
import { FussUnterschrift } from "@/components/start/FussUnterschrift";

/**
 * Startseite mit sechs Abschnitten: Menü, Hero, So geht's, Vorlagen, Preis, Fragen
 * (danach ein kurzer Abschluss und die Fußzeile).
 * Nicht mehr eingebunden, liegen aber weiter in src/components/start/: Fakten, Funktionen, VorlagenRad, Stimmen.
 * Der Foto-Vergleich steht auf /fotos. Kundenstimmen kommen erst zurück, wenn es echte Bewertungen gibt.
 */
export default function Startseite() {
  return (
    <>
      <Menue />
      <Hero />
      <SoGehts />
      <VorlagenRaster />
      <Preise />
      <Fragen />
      <Abschluss />
      <FussUnterschrift />
    </>
  );
}
