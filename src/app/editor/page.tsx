import type { Metadata } from "next";
import { EditorSeite } from "@/components/editor/EditorSeite";

export const metadata: Metadata = { title: "Deine Bewerbung", robots: { index: false } };

export default function Seite() {
  return <EditorSeite />;
}
