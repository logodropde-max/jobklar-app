/**
 * Robustes JSON-Parsen von KI-Antworten: entfernt Code-Zäune, findet das erste
 * vollständige JSON-Objekt oder -Array und toleriert Text davor oder danach.
 */
export function jsonAusText(text: string): unknown {
  const ohneZaun = text.replace(/```(?:json)?/gi, "").trim();
  try {
    return JSON.parse(ohneZaun);
  } catch {
    // weiter unten suchen
  }
  const start = ohneZaun.search(/[{[]/);
  if (start === -1) throw new Error("Kein JSON gefunden");
  const offen = ohneZaun[start];
  const zu = offen === "{" ? "}" : "]";
  let tiefe = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < ohneZaun.length; i++) {
    const c = ohneZaun[i];
    if (inString) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === offen) tiefe++;
    else if (c === zu) {
      tiefe--;
      if (tiefe === 0) {
        const stueck = ohneZaun.slice(start, i + 1);
        return JSON.parse(stueck.replace(/,\s*([}\]])/g, "$1"));
      }
    }
  }
  throw new Error("Unvollständiges JSON");
}
