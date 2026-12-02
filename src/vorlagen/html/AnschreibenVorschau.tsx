"use client";

import type { Anschreiben, Lebenslauf } from "@/lib/types";
import { SCHRIFTEN, sichereFarbe, vollerName } from "../vorlagen";
import { A4Blatt } from "./A4Blatt";
import { DIN, absenderZeilen, empfaengerZeilen, ruecksendeZeile } from "../din5008";

const MM = 96 / 25.4; // px je mm

/** HTML-Vorschau des Anschreibens nach DIN 5008 Form B. Gleicher Aufbau wie das PDF. */
export function AnschreibenVorschau({
  anschreiben,
  lebenslauf,
  wasserzeichen,
  wasserzeichenText = "Vorschau",
}: {
  anschreiben: Anschreiben;
  lebenslauf: Lebenslauf;
  wasserzeichen?: boolean;
  wasserzeichenText?: string;
}) {
  const a = anschreiben;
  const farbe = sichereFarbe(lebenslauf.design.farbe);
  const schrift = SCHRIFTEN.find((s) => s.id === lebenslauf.design.schrift)?.css ?? SCHRIFTEN[0].css;
  const name = vollerName(lebenslauf) || "Dein Name";

  return (
    <A4Blatt wasserzeichen={wasserzeichen} wasserzeichenText={wasserzeichenText}>
      <div style={{ fontFamily: schrift, fontSize: 14.5, lineHeight: 1.5, color: "#1f1f1f", position: "relative", minHeight: 1123 }}>
        {/* Briefkopf */}
        <div style={{ position: "absolute", top: DIN.kopfOben * MM, left: DIN.links * MM, right: DIN.rechts * MM, textAlign: "right" }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: farbe }}>{name}</div>
          <div style={{ fontSize: 12.5, color: "#555" }}>{absenderZeilen(lebenslauf).join("  ·  ")}</div>
        </div>
        {/* Anschriftfeld */}
        <div style={{ position: "absolute", top: DIN.anschriftOben * MM, left: DIN.links * MM, width: DIN.anschriftBreite * MM }}>
          <div style={{ fontSize: 10, color: "#777", textDecoration: "underline", marginBottom: (DIN.vermerkzone * MM) / 2 }}>{ruecksendeZeile(lebenslauf)}</div>
          {empfaengerZeilen(a).map((z, i) => (
            <div key={i}>{z}</div>
          ))}
        </div>
        {/* Datum */}
        <div style={{ position: "absolute", top: DIN.datumOben * MM, right: DIN.rechts * MM }}>{a.datum}</div>
        {/* Text */}
        <div style={{ paddingTop: DIN.betreffOben * MM, paddingLeft: DIN.links * MM, paddingRight: DIN.rechts * MM, paddingBottom: 25 * MM }}>
          <div style={{ fontWeight: 700, marginBottom: 2 * 14.5 * 1.5 }}>{a.betreff || "Bewerbung"}</div>
          <p style={{ margin: 0, marginBottom: 14.5 * 1.5 }}>{a.anrede}</p>
          {a.absaetze.map((p, i) => (
            <p key={i} style={{ margin: 0, marginBottom: 14.5 * 1.5 }}>{p}</p>
          ))}
          <p style={{ margin: 0 }}>{a.gruss}</p>
          <div style={{ height: 3 * 14.5 * 1.5 }} />
          <p style={{ margin: 0 }}>{name}</p>
        </div>
      </div>
    </A4Blatt>
  );
}
