import { describe, expect, it } from "vitest";
import { jsonAusText } from "@/lib/ki/json";

describe("jsonAusText", () => {
  it("liest reines JSON", () => expect(jsonAusText('{"a":1}')).toEqual({ a: 1 }));
  it("entfernt Code-Zäune", () => expect(jsonAusText('```json\n{"a":[1,2]}\n```')).toEqual({ a: [1, 2] }));
  it("findet JSON in Text", () => expect(jsonAusText('Gern! {"typ":"rueckfrage","frage":"Wann {genau}?"} Danke')).toEqual({ typ: "rueckfrage", frage: "Wann {genau}?" }));
  it("toleriert Komma am Ende", () => expect(jsonAusText('x {"a":[1,2,],} y')).toEqual({ a: [1, 2] }));
  it("wirft ohne JSON", () => expect(() => jsonAusText("kein json")).toThrow());
  it("wirft bei unvollständigem JSON", () => expect(() => jsonAusText('{"a":')).toThrow());
});
