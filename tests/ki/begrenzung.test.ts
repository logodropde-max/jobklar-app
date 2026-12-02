import { beforeEach, describe, expect, it } from "vitest";
import { ipHash, speicherLeeren, speicherZaehlen, textBegrenzen } from "@/lib/ki/begrenzung";

describe("Begrenzung im Speicher", () => {
  beforeEach(() => speicherLeeren());
  it("zählt bis zum Limit und sperrt dann", () => {
    expect(speicherZaehlen("a", 2, "2026-12-02")).toBe(1);
    expect(speicherZaehlen("a", 2, "2026-12-02")).toBe(2);
    expect(speicherZaehlen("a", 2, "2026-12-02")).toBe(-1);
    expect(speicherZaehlen("b", 2, "2026-12-02")).toBe(1);
  });
  it("neuer Tag, neues Glück", () => {
    speicherZaehlen("a", 1, "2026-12-02");
    expect(speicherZaehlen("a", 1, "2026-12-03")).toBe(1);
  });
  it("IP wird gehasht, nicht gespeichert", () => {
    const h = ipHash("1.2.3.4");
    expect(h).not.toContain("1.2.3.4");
    expect(h).toBe(ipHash("1.2.3.4"));
  });
  it("kürzt zu lange Eingaben", () => {
    expect(textBegrenzen("abcdef", 3)).toBe("abc");
    expect(textBegrenzen(undefined, 3)).toBe("");
  });
});
