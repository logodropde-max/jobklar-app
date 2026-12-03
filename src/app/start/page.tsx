import { Suspense } from "react";
import type { Metadata } from "next";
import { Einstieg } from "@/components/editor/Einstieg";

export const metadata: Metadata = { title: "Loslegen" };

export default function Seite() {
  // Suspense: Der Einstieg liest ?vorlage= aus der Adresse
  return (
    <Suspense fallback={null}>
      <Einstieg />
    </Suspense>
  );
}
