import type { Metadata } from "next";
import { Einstieg } from "@/components/editor/Einstieg";

export const metadata: Metadata = { title: "Loslegen" };

export default function Seite() {
  return <Einstieg />;
}
