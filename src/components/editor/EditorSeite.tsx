"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Editor } from "./Editor";

function MitParametern() {
  const sp = useSearchParams();
  // ?projekt=<uuid> (aus dem Konto) oder ?id=<uuid>; ?foto=<id> übernimmt ein fertiges Bewerbungsfoto
  return <Editor kontoId={sp.get("projekt") ?? sp.get("id")} fotoId={sp.get("foto")} />;
}

/** Editor-Seite. ?projekt=<uuid> lädt ein im Konto gespeichertes Projekt. */
export function EditorSeite() {
  return (
    <Suspense fallback={null}>
      <MitParametern />
    </Suspense>
  );
}
