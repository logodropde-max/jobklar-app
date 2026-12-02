import { describe, expect, it, beforeEach } from "vitest";
import { createHmac } from "node:crypto";
import { aboZustand, artZuVariante, dreiMonateZugangBis, signaturGueltig, varianteFuer } from "@/lib/zahlung/lemonsqueezy";

describe("Webhook-Signatur", () => {
  const geheim = "test-geheimnis";
  const inhalt = JSON.stringify({ meta: { event_name: "order_created" } });
  const sig = createHmac("sha256", geheim).update(inhalt).digest("hex");

  it("akzeptiert eine korrekte Signatur", () => {
    expect(signaturGueltig(inhalt, sig, geheim)).toBe(true);
  });
  it("lehnt veränderten Inhalt, falsche oder fehlende Signatur ab", () => {
    expect(signaturGueltig(inhalt + " ", sig, geheim)).toBe(false);
    expect(signaturGueltig(inhalt, "abc", geheim)).toBe(false);
    expect(signaturGueltig(inhalt, null, geheim)).toBe(false);
    expect(signaturGueltig(inhalt, sig, undefined)).toBe(false);
  });
});

describe("Abo-Zustand aus Lemon Squeezy", () => {
  it("aktiv: Zugang bis zur nächsten Verlängerung", () => {
    expect(aboZustand({ status: "active", renews_at: "2027-01-10T00:00:00Z" })).toEqual({
      status: "aktiv",
      zugangBis: "2027-01-10T00:00:00Z",
      verlaengertAm: "2027-01-10T00:00:00Z",
    });
  });
  it("gekündigt: Zugang bis Periodenende, keine Verlängerung", () => {
    const z = aboZustand({ status: "cancelled", renews_at: "2027-01-10T00:00:00Z", ends_at: "2027-01-10T00:00:00Z" });
    expect(z.status).toBe("gekuendigt");
    expect(z.zugangBis).toBe("2027-01-10T00:00:00Z");
    expect(z.verlaengertAm).toBeNull();
  });
  it("Zahlung offen und abgelaufen", () => {
    expect(aboZustand({ status: "past_due", renews_at: "2027-01-10T00:00:00Z" }).status).toBe("zahlung_offen");
    expect(aboZustand({ status: "unpaid" }).status).toBe("zahlung_offen");
    expect(aboZustand({ status: "expired", ends_at: "2026-12-01T00:00:00Z" }).status).toBe("abgelaufen");
    expect(aboZustand({ status: "paused" }).status).toBe("abgelaufen");
  });
});

describe("3-Monats-Plan", () => {
  it("läuft genau 3 Monate ab Kauf", () => {
    expect(dreiMonateZugangBis(new Date("2026-12-02T10:00:00Z"))).toBe("2027-03-02T10:00:00.000Z");
  });
  it("Monatsende wird abgefangen (30.11. + 3 Monate = Ende Februar)", () => {
    expect(dreiMonateZugangBis(new Date("2026-11-30T10:00:00Z"))).toBe("2027-02-28T10:00:00.000Z");
  });
  it("verlängert einen noch laufenden Zugang ab dessen Ende", () => {
    expect(dreiMonateZugangBis(new Date("2026-12-02T10:00:00Z"), "2027-01-15T00:00:00Z")).toBe("2027-04-15T00:00:00.000Z");
  });
  it("ein abgelaufener Zugang zählt nicht", () => {
    expect(dreiMonateZugangBis(new Date("2026-12-02T10:00:00Z"), "2026-01-01T00:00:00Z")).toBe("2027-03-02T10:00:00.000Z");
  });
});

describe("Varianten", () => {
  beforeEach(() => {
    process.env.LEMONSQUEEZY_VARIANT_MONATLICH = "111";
    process.env.LEMONSQUEEZY_VARIANT_3MONATE = "222";
    process.env.LEMONSQUEEZY_VARIANT_FOTOSET = "333";
  });
  it("ordnet Varianten den Kaufarten zu", () => {
    expect(varianteFuer("drei_monate")).toBe("222");
    expect(artZuVariante(333)).toBe("fotoset");
    expect(artZuVariante("111")).toBe("monatlich");
    expect(artZuVariante("999")).toBeNull();
    expect(artZuVariante(null)).toBeNull();
  });
});
