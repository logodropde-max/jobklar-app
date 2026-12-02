/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { Anschreiben, Lebenslauf } from "@/lib/types";
import { sichereFarbe, vollerName } from "../vorlagen";
import { DIN, absenderZeilen, empfaengerZeilen, ruecksendeZeile } from "../din5008";
import { pdfFett, pdfSchrift } from "./schriften";

const MM = 72 / 25.4; // pt je mm

/** Anschreiben nach DIN 5008 Form B als PDF mit echtem Text. Vor dem Rendern registriereSchriften() aufrufen. */
export function AnschreibenPdf({ anschreiben: a, lebenslauf }: { anschreiben: Anschreiben; lebenslauf: Lebenslauf }) {
  const farbe = sichereFarbe(lebenslauf.design.farbe);
  const schrift = pdfSchrift(lebenslauf.design.schrift);
  const fett = pdfFett(lebenslauf.design.schrift);
  const name = vollerName(lebenslauf) || "Anschreiben";
  const groesse = 11;
  const zeile = groesse * 1.4;

  return (
    <Document title={a.betreff || `Anschreiben ${name}`} author={name} subject="Anschreiben" language="de">
      <Page
        size="A4"
        style={{
          fontFamily: schrift,
          fontSize: groesse,
          lineHeight: 1.4,
          color: "#1f1f1f",
          paddingTop: DIN.betreffOben * MM,
          paddingBottom: 25 * MM,
          paddingLeft: DIN.links * MM,
          paddingRight: DIN.rechts * MM,
        }}
      >
        {/* Briefkopf, Anschriftfeld und Datum nur auf Seite 1 (absolut positioniert) */}
        <View style={{ position: "absolute", top: DIN.kopfOben * MM, left: DIN.links * MM, right: DIN.rechts * MM, alignItems: "flex-end" }}>
          <Text style={{ ...fett, fontSize: 16, color: farbe }}>{name}</Text>
          <Text style={{ fontSize: 8.5, color: "#555", marginTop: 2 }}>{absenderZeilen(lebenslauf).join("  ·  ")}</Text>
        </View>
        <View style={{ position: "absolute", top: DIN.anschriftOben * MM, left: DIN.links * MM, width: DIN.anschriftBreite * MM }}>
          <Text style={{ fontSize: 7, color: "#777", textDecoration: "underline", marginBottom: (DIN.vermerkzone * MM) / 2 }}>{ruecksendeZeile(lebenslauf)}</Text>
          {empfaengerZeilen(a).map((z, i) => (
            <Text key={i}>{z}</Text>
          ))}
        </View>
        <Text style={{ position: "absolute", top: DIN.datumOben * MM, right: DIN.rechts * MM }}>{a.datum}</Text>

        <Text style={{ ...fett, marginBottom: zeile * 2 }}>{a.betreff || "Bewerbung"}</Text>
        <Text style={{ marginBottom: zeile }}>{a.anrede}</Text>
        {a.absaetze.map((p, i) => (
          <Text key={i} style={{ marginBottom: zeile }} orphans={2} widows={2}>
            {p}
          </Text>
        ))}
        <View wrap={false}>
          <Text>{a.gruss}</Text>
          <View style={{ height: zeile * 3 }} />
          <Text>{name}</Text>
        </View>
      </Page>
    </Document>
  );
}
