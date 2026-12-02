/** @jsxRuntime automatic */
/** @jsxImportSource react */
/* eslint-disable jsx-a11y/alt-text -- react-pdf <Image> hat kein alt-Attribut */
import { Document, Image, Page, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { ReactNode } from "react";
import type { Lebenslauf, Station } from "@/lib/types";
import {
  type Bereich,
  aufhellen,
  hatInhalt,
  kontaktZeilen,
  sichereFarbe,
  sortiereStationen,
  titelFuer,
  vollerName,
  vorlage,
  zeitraum,
} from "../vorlagen";
import { pdfFett, pdfSchrift } from "./schriften";

/**
 * Lebenslauf als PDF mit echtem, durchsuchbarem Text (ATS-tauglich).
 * Stationen werden nie über einen Seitenwechsel zerrissen, Überschriften stehen nie allein am Seitenende.
 * Vor dem Rendern registriereSchriften() aufrufen.
 */
export function LebenslaufPdf({ lebenslauf: l, autor }: { lebenslauf: Lebenslauf; autor?: string }) {
  const v = vorlage(l.design.vorlage);
  const farbe = sichereFarbe(l.design.farbe);
  const schrift = pdfSchrift(l.design.schrift);
  const fett = pdfFett(l.design.schrift);
  const dicht = v.dicht;
  const name = vollerName(l) || "Lebenslauf";
  const foto = v.foto && l.persoenlich.fotoUrl ? l.persoenlich.fotoUrl : null;
  const kontakt = kontaktZeilen(l);

  const ctx: Ctx = { farbe, fett, dicht, l, v };
  const basis: Style = { fontFamily: schrift, fontSize: dicht ? 9.2 : 10, lineHeight: dicht ? 1.35 : 1.45, color: "#222" };

  const bereich = (b: Bereich, inSeite = false) =>
    hatInhalt(l, b) ? <Abschnitt key={b} ctx={ctx} b={b} inSeite={inSeite} /> : null;

  const meta = { title: `Lebenslauf ${name}`, author: autor ?? name, subject: "Lebenslauf", language: "de" };

  if (v.aufbau === "seitenleiste") {
    const seite = 180;
    return (
      <Document {...meta}>
        <Page size="A4" style={{ ...basis, paddingVertical: 40, flexDirection: "row" }}>
          <View fixed style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: seite, backgroundColor: aufhellen(farbe, 0.1) }} />
          <View style={{ width: seite, paddingHorizontal: 20 }}>
            {foto && (
              <View style={{ alignItems: "center", marginBottom: 18 }}>
                <Image src={foto} style={{ width: 112, height: 112, borderRadius: 56, objectFit: "cover" }} />
              </View>
            )}
            <Ueberschrift ctx={ctx} inSeite>Kontakt</Ueberschrift>
            {kontakt.map((k) => (
              <Text key={k} style={{ fontSize: basis.fontSize as number - 0.6, marginBottom: 1 }}>{k}</Text>
            ))}
            {l.persoenlich.geburtsdatum ? <Text style={{ fontSize: basis.fontSize as number - 0.6 }}>geb. {l.persoenlich.geburtsdatum}</Text> : null}
            {v.seite.map((b) => bereich(b, true))}
          </View>
          <View style={{ flex: 1, paddingLeft: 28, paddingRight: 36 }}>
            <Kopfname ctx={ctx} name={name} />
            {v.haupt.map((b) => bereich(b))}
          </View>
        </Page>
      </Document>
    );
  }

  if (v.aufbau === "kopfband") {
    return (
      <Document {...meta}>
        <Page size="A4" style={{ ...basis, paddingBottom: 40 }}>
          <View style={{ backgroundColor: farbe, color: "white", paddingVertical: 28, paddingHorizontal: 42, flexDirection: "row", alignItems: "center" }}>
            {foto && <Image src={foto} style={{ width: 82, height: 82, borderRadius: 41, objectFit: "cover", marginRight: 20, borderWidth: 2, borderColor: "white" }} />}
            <View style={{ flex: 1 }}>
              <Text style={{ ...fett, fontSize: 22, lineHeight: 1.15, color: "white" }}>{name}</Text>
              {l.persoenlich.berufsbezeichnung ? <Text style={{ fontSize: 11.5, color: "white", marginTop: 3 }}>{l.persoenlich.berufsbezeichnung}</Text> : null}
              <Text style={{ fontSize: 8.8, color: "white", marginTop: 7 }}>{kontakt.join("  ·  ")}</Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 42, paddingTop: 6 }}>{v.haupt.map((b) => bereich(b))}</View>
          <Seitenzahl />
        </Page>
      </Document>
    );
  }

  return (
    <Document {...meta}>
      <Page size="A4" style={{ ...basis, paddingVertical: dicht ? 34 : 42, paddingHorizontal: dicht ? 38 : 44 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1.5, borderBottomColor: farbe, paddingBottom: dicht ? 10 : 14 }}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Kopfname ctx={ctx} name={name} />
            <Text style={{ fontSize: (basis.fontSize as number) - 0.6, color: "#444" }}>{kontakt.join("  ·  ")}</Text>
            {l.persoenlich.geburtsdatum ? <Text style={{ fontSize: (basis.fontSize as number) - 0.6, color: "#444" }}>geb. {l.persoenlich.geburtsdatum}</Text> : null}
          </View>
          {foto && <Image src={foto} style={{ width: dicht ? 72 : 86, height: dicht ? 96 : 115, objectFit: "cover", borderRadius: 4 }} />}
        </View>
        {v.haupt.map((b) => bereich(b))}
        <Seitenzahl />
      </Page>
    </Document>
  );
}

interface Ctx {
  farbe: string;
  fett: { fontFamily: string; fontWeight?: number };
  dicht: boolean;
  l: Lebenslauf;
  v: ReturnType<typeof vorlage>;
}

function Seitenzahl() {
  return (
    <Text
      fixed
      style={{ position: "absolute", bottom: 18, right: 40, fontSize: 7.5, color: "#999" }}
      render={({ pageNumber, totalPages }) => (totalPages > 1 ? `Seite ${pageNumber} von ${totalPages}` : "")}
    />
  );
}

function Kopfname({ ctx, name }: { ctx: Ctx; name: string }) {
  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={{ ...ctx.fett, fontSize: ctx.dicht ? 19 : 21, lineHeight: 1.15, color: "#1a1a1a" }}>{name}</Text>
      {ctx.l.persoenlich.berufsbezeichnung ? (
        <Text style={{ fontSize: 11, lineHeight: 1.3, color: ctx.farbe, marginTop: 3 }}>{ctx.l.persoenlich.berufsbezeichnung}</Text>
      ) : null}
    </View>
  );
}

function Ueberschrift({ ctx, inSeite, children }: { ctx: Ctx; inSeite?: boolean; children: string }) {
  return (
    <Text
      minPresenceAhead={48}
      style={{
        ...ctx.fett,
        fontSize: inSeite ? 8.2 : 9,
        letterSpacing: 0.8,
        textTransform: "uppercase",
        color: ctx.farbe,
        marginTop: ctx.dicht ? 10 : 15,
        marginBottom: ctx.dicht ? 4 : 7,
        paddingBottom: inSeite ? 0 : 2.5,
        borderBottomWidth: inSeite ? 0 : 0.6,
        borderBottomColor: aufhellen(ctx.farbe, 0.3),
      }}
    >
      {children}
    </Text>
  );
}

function Abschnitt({ ctx, b, inSeite }: { ctx: Ctx; b: Bereich; inSeite: boolean }) {
  const { l } = ctx;
  const titel = titelFuer(ctx.v, b);
  const klein = { fontSize: ctx.dicht ? 8.4 : 9, color: "#555" };
  let inhalt: ReactNode = null;
  switch (b) {
    case "profil":
      inhalt = <Text>{l.persoenlich.kurzprofil}</Text>;
      break;
    case "erfahrung":
    case "ausbildung":
      // Überschrift klebt an der ersten Station, damit sie nie allein am Seitenende steht.
      return <Stationen ctx={ctx} liste={b === "erfahrung" ? l.erfahrung : l.ausbildung} kopf={<Ueberschrift ctx={ctx} inSeite={inSeite}>{titel}</Ueberschrift>} />;
    case "kenntnisse":
      inhalt = inSeite ? (
        l.kenntnisse.map((k) => (
          <View key={k.id} wrap={false} style={{ marginBottom: 3 }}>
            <Text style={ctx.fett}>{k.name}</Text>
            {k.niveau ? <Text style={klein}>{k.niveau}</Text> : null}
          </View>
        ))
      ) : (
        <Zweispaltig ctx={ctx} zeilen={l.kenntnisse.map((k) => [k.name, k.niveau ?? ""])} />
      );
      break;
    case "sprachen":
      inhalt = inSeite ? (
        l.sprachen.map((s) => (
          <View key={s.id} wrap={false} style={{ marginBottom: 3 }}>
            <Text style={ctx.fett}>{s.name}</Text>
            <Text style={klein}>{s.niveau}</Text>
          </View>
        ))
      ) : (
        <Zweispaltig ctx={ctx} zeilen={l.sprachen.map((s) => [s.name, s.niveau])} />
      );
      break;
    case "hobbys":
      inhalt = <Text>{l.hobbys.filter((h) => h.trim()).join(", ")}</Text>;
      break;
  }
  // Kurze Abschnitte bleiben als Ganzes zusammen.
  return (
    <View wrap={false}>
      <Ueberschrift ctx={ctx} inSeite={inSeite}>{titel}</Ueberschrift>
      {inhalt}
    </View>
  );
}

function Zweispaltig({ ctx, zeilen }: { ctx: Ctx; zeilen: string[][] }) {
  return (
    <View>
      {zeilen.map(([a, b], i) => (
        <View key={i} wrap={false} style={{ flexDirection: "row", marginBottom: 1.5 }}>
          <Text style={{ ...ctx.fett, width: "50%", paddingRight: 8 }}>{a}</Text>
          <Text style={{ width: "50%", color: "#555" }}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

function Stationen({ ctx, liste, kopf }: { ctx: Ctx; liste: Station[]; kopf: ReactNode }) {
  return (
    <View>
      {sortiereStationen(liste).map((s, nr) => {
        const punkte = s.punkte.filter((p) => p.trim());
        return (
          <View key={s.id} wrap={false}>
            {nr === 0 ? kopf : null}
          <View style={{ flexDirection: "row", marginBottom: ctx.dicht ? 6 : 9 }}>
            <Text style={{ width: 96, paddingRight: 8, color: "#555", fontSize: ctx.dicht ? 8.2 : 8.8, paddingTop: 0.5 }}>{zeitraum(s)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={ctx.fett}>{s.titel}</Text>
              <Text style={{ color: "#444" }}>{[s.organisation, s.ort].filter(Boolean).join(", ")}</Text>
              {punkte.map((p, i) => (
                <View key={i} style={{ flexDirection: "row", marginTop: i === 0 ? 2 : 0.5 }}>
                  <Text style={{ width: 9 }}>•</Text>
                  <Text style={{ flex: 1 }}>{p}</Text>
                </View>
              ))}
            </View>
          </View>
          </View>
        );
      })}
    </View>
  );
}
