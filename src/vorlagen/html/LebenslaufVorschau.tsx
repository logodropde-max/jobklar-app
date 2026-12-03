"use client";

import { createContext, useContext, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Lebenslauf, Station } from "@/lib/types";
import {
  type Bereich,
  SCHRIFTEN,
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
import { A4Blatt, A4_HOEHE } from "./A4Blatt";

/** Macht die Stellen der Vorschau anklickbar (nur im Editor, nie im PDF). */
export interface VorschauKlick {
  /** Feld-Schlüssel: "persoenlich", "profil", "erfahrung", "erfahrung:<id>", "kenntnisse" … */
  onFeld: (feld: string) => void;
  /** Beschriftung für Screenreader, z. B. „Berufserfahrung bearbeiten“ */
  label: (bereich: string) => string;
  /** Name für Kopf und Kontakt */
  persoenlich: string;
}

const KlickKontext = createContext<VorschauKlick | null>(null);

/** HTML-Vorschau des Lebenslaufs. Gleicher Aufbau wie das PDF (src/vorlagen/pdf/LebenslaufPdf.tsx). */
export function LebenslaufVorschau({
  lebenslauf,
  wasserzeichen,
  wasserzeichenText = "Vorschau",
  klick,
}: {
  lebenslauf: Lebenslauf;
  wasserzeichen?: boolean;
  wasserzeichenText?: string;
  klick?: VorschauKlick;
}) {
  return (
    <A4Blatt wasserzeichen={wasserzeichen} wasserzeichenText={wasserzeichenText}>
      <KlickKontext.Provider value={klick ?? null}>
        <LebenslaufInhalt l={lebenslauf} />
      </KlickKontext.Provider>
    </A4Blatt>
  );
}

/**
 * Eine Stelle der Vorschau. Trägt immer ihren Feld-Schlüssel (`data-feld`, für das grüne Aufleuchten).
 * Mit Klick-Kontext ist sie zusätzlich ein Knopf: Maus, Enter und Leertaste springen zum Feld.
 */
function Stelle({ feld, name, style, children }: { feld: string; name: string; style?: CSSProperties; children: ReactNode }) {
  const k = useContext(KlickKontext);
  if (!k) {
    return (
      <div data-feld={feld} style={style}>
        {children}
      </div>
    );
  }
  const taste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    k.onFeld(feld);
  };
  return (
    <div data-feld={feld} className="vorschau-klick" role="button" tabIndex={0} aria-label={k.label(name)} onClick={() => k.onFeld(feld)} onKeyDown={taste} style={style}>
      {children}
    </div>
  );
}

function usePersoenlichName() {
  return useContext(KlickKontext)?.persoenlich ?? "Persönliche Daten";
}

function LebenslaufInhalt({ l }: { l: Lebenslauf }) {
  const v = vorlage(l.design.vorlage);
  const farbe = sichereFarbe(l.design.farbe);
  const schrift = SCHRIFTEN.find((s) => s.id === l.design.schrift)?.css ?? SCHRIFTEN[0].css;
  const dicht = v.dicht;
  const basis: CSSProperties = {
    fontFamily: schrift,
    color: "#222",
    fontSize: dicht ? 12.5 : 13.5,
    lineHeight: dicht ? 1.4 : 1.5,
  };
  const foto = v.foto && l.persoenlich.fotoUrl ? l.persoenlich.fotoUrl : null;
  const name = vollerName(l) || "Dein Name";
  const kontakt = kontaktZeilen(l);
  const ich = usePersoenlichName();

  const bereich = (b: Bereich, inSeite = false) =>
    hatInhalt(l, b) ? (
      <Abschnitt key={b} feld={b} titel={titelFuer(v, b)} farbe={farbe} dicht={dicht} inSeite={inSeite}>
        <BereichInhalt l={l} b={b} farbe={farbe} inSeite={inSeite} />
      </Abschnitt>
    ) : null;

  if (v.aufbau === "seitenleiste") {
    return (
      <div style={{ ...basis, display: "flex", minHeight: A4_HOEHE }}>
        <aside style={{ width: "32%", background: aufhellen(farbe, 0.1), padding: "48px 26px", flexShrink: 0 }}>
          {foto && <Foto url={foto} breite={150} rund />}
          <div style={{ marginTop: foto ? 26 : 0 }}>
            <Abschnitt feld="persoenlich" titel="Kontakt" farbe={farbe} dicht={dicht} inSeite>
              {kontakt.map((k) => (
                <div key={k} style={{ fontSize: "0.92em", wordBreak: "break-word" }}>{k}</div>
              ))}
              {l.persoenlich.geburtsdatum && <div style={{ fontSize: "0.92em" }}>geb. {l.persoenlich.geburtsdatum}</div>}
            </Abschnitt>
            {v.seite.map((b) => bereich(b, true))}
          </div>
        </aside>
        <div style={{ flex: 1, padding: "48px 40px" }}>
          <Stelle feld="persoenlich" name={ich}>
            <Kopfname name={name} beruf={l.persoenlich.berufsbezeichnung} farbe={farbe} />
          </Stelle>
          {v.haupt.map((b) => bereich(b))}
        </div>
      </div>
    );
  }

  if (v.aufbau === "kopfband") {
    return (
      <div style={basis}>
        <header style={{ background: farbe, color: "white", padding: "40px 56px", display: "flex", alignItems: "center", gap: 28 }}>
          {foto && <Foto url={foto} breite={110} rund rahmen="white" />}
          <Stelle feld="persoenlich" name={ich}>
            <div style={{ fontSize: "2.2em", fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.1 }}>{name}</div>
            {l.persoenlich.berufsbezeichnung && <div style={{ fontSize: "1.15em", opacity: 0.9, marginTop: 6 }}>{l.persoenlich.berufsbezeichnung}</div>}
            <div style={{ fontSize: "0.9em", opacity: 0.9, marginTop: 10 }}>{kontakt.join("  ·  ")}</div>
          </Stelle>
        </header>
        <div style={{ padding: "28px 56px 48px" }}>{v.haupt.map((b) => bereich(b))}</div>
      </div>
    );
  }

  // einspaltig (klassisch, kompakt, azubi, ohne Foto)
  return (
    <div style={{ ...basis, padding: dicht ? "40px 48px" : "52px 56px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 24, borderBottom: `2px solid ${farbe}`, paddingBottom: dicht ? 14 : 20, marginBottom: 6 }}>
        <Stelle feld="persoenlich" name={ich}>
          <Kopfname name={name} beruf={l.persoenlich.berufsbezeichnung} farbe={farbe} />
          <div style={{ fontSize: "0.92em", color: "#444" }}>{kontakt.join("  ·  ")}</div>
          {l.persoenlich.geburtsdatum && <div style={{ fontSize: "0.92em", color: "#444" }}>geb. {l.persoenlich.geburtsdatum}</div>}
        </Stelle>
        {foto && <Foto url={foto} breite={dicht ? 100 : 120} />}
      </header>
      {v.haupt.map((b) => bereich(b))}
    </div>
  );
}

function Kopfname({ name, beruf, farbe }: { name: string; beruf?: string; farbe: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: "2.1em", fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.1, color: "#1a1a1a" }}>{name}</div>
      {beruf && <div style={{ fontSize: "1.1em", color: farbe, marginTop: 4 }}>{beruf}</div>}
    </div>
  );
}

function Foto({ url, breite, rund, rahmen }: { url: string; breite: number; rund?: boolean; rahmen?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt="Bewerbungsfoto"
      style={{
        width: breite,
        height: rund ? breite : (breite * 4) / 3,
        objectFit: "cover",
        borderRadius: rund ? "50%" : 6,
        border: rahmen ? `3px solid ${rahmen}` : undefined,
        flexShrink: 0,
        display: "block",
        margin: rund && !rahmen ? "0 auto" : undefined,
      }}
    />
  );
}

function Abschnitt({
  feld,
  titel,
  farbe,
  dicht,
  inSeite,
  children,
}: {
  /** Feld-Schlüssel des Abschnitts. Bei Stationen ist nur die Überschrift anklickbar, jede Station einzeln. */
  feld: string;
  titel: string;
  farbe: string;
  dicht: boolean;
  inSeite?: boolean;
  children: ReactNode;
}) {
  const einzeln = feld === "erfahrung" || feld === "ausbildung";
  const kopf = (
      <h3
        style={{
          fontSize: inSeite ? "0.82em" : "0.9em",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: farbe,
          margin: 0,
          marginBottom: dicht ? 6 : 10,
          paddingBottom: inSeite ? 0 : 4,
          borderBottom: inSeite ? "none" : `1px solid ${aufhellen(farbe, 0.25)}`,
        }}
      >
        {titel}
      </h3>
  );
  return (
    <section style={{ marginTop: dicht ? 14 : 22 }}>
      {einzeln ? (
        <>
          <Stelle feld={feld} name={titel}>
            {kopf}
          </Stelle>
          {children}
        </>
      ) : (
        <Stelle feld={feld} name={titel}>
          {kopf}
          {children}
        </Stelle>
      )}
    </section>
  );
}

function BereichInhalt({ l, b, farbe, inSeite }: { l: Lebenslauf; b: Bereich; farbe: string; inSeite: boolean }) {
  switch (b) {
    case "profil":
      return <p style={{ margin: 0 }}>{l.persoenlich.kurzprofil}</p>;
    case "erfahrung":
      return <Stationen liste={l.erfahrung} feld="erfahrung" />;
    case "ausbildung":
      return <Stationen liste={l.ausbildung} feld="ausbildung" />;
    case "kenntnisse":
      return inSeite ? (
        <div>
          {l.kenntnisse.map((k) => (
            <div key={k.id} style={{ marginBottom: 4 }}>
              <div style={{ fontWeight: 700, fontSize: "0.95em" }}>{k.name}</div>
              {k.niveau && <div style={{ fontSize: "0.85em", color: "#555" }}>{k.niveau}</div>}
            </div>
          ))}
        </div>
      ) : (
        <Tabelle zeilen={l.kenntnisse.map((k) => [k.name, k.niveau ?? ""])} />
      );
    case "sprachen":
      return inSeite ? (
        <div>
          {l.sprachen.map((s) => (
            <div key={s.id} style={{ marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: "0.95em" }}>{s.name}</span>
              <span style={{ fontSize: "0.85em", color: "#555" }}> · {s.niveau}</span>
            </div>
          ))}
        </div>
      ) : (
        <Tabelle zeilen={l.sprachen.map((s) => [s.name, s.niveau])} />
      );
    case "hobbys":
      return <p style={{ margin: 0, color: inSeite ? "#333" : undefined }}>{l.hobbys.filter((h) => h.trim()).join(", ")}</p>;
  }
  void farbe;
}

function Tabelle({ zeilen }: { zeilen: string[][] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", columnGap: 16, rowGap: 3 }}>
      {zeilen.map(([a, b], i) => (
        <div key={i} style={{ display: "contents" }}>
          <div style={{ fontWeight: 700 }}>{a}</div>
          <div style={{ color: "#555" }}>{b}</div>
        </div>
      ))}
    </div>
  );
}

function Stationen({ liste, feld }: { liste: Station[]; feld: "erfahrung" | "ausbildung" }) {
  return (
    <div>
      {sortiereStationen(liste).map((s) => (
        <Stelle key={s.id} feld={`${feld}:${s.id}`} name={s.titel || s.organisation || feld} style={{ display: "flex", gap: 16, marginBottom: 12 }}>
          <div style={{ width: 118, flexShrink: 0, color: "#555", fontSize: "0.92em", paddingTop: 1 }}>{zeitraum(s)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{s.titel}</div>
            <div style={{ color: "#444" }}>{[s.organisation, s.ort].filter(Boolean).join(", ")}</div>
            {s.punkte.filter((p) => p.trim()).length > 0 && (
              <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                {s.punkte
                  .filter((p) => p.trim())
                  .map((p, i) => (
                    <li key={i} style={{ marginBottom: 1 }}>{p}</li>
                  ))}
              </ul>
            )}
          </div>
        </Stelle>
      ))}
    </div>
  );
}
