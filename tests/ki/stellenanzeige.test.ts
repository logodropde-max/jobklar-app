import { describe, expect, it } from "vitest";
import { htmlZuText, istPrivateIp, urlPruefen } from "@/lib/ki/stellenanzeige";
import { dateiArtErkennen } from "@/lib/ki/datei";

describe("Stellenanzeige-URL", () => {
  it("erlaubt öffentliche http(s)-Links", () => {
    expect(urlPruefen("https://www.stepstone.de/stellenangebote--123.html")).not.toBeNull();
    expect(urlPruefen("http://jobs.example.com/a")).not.toBeNull();
  });
  it("blockt alles andere", () => {
    for (const u of ["file:///etc/passwd", "ftp://x.de", "http://localhost/", "http://127.0.0.1/", "http://10.0.0.5/", "http://192.168.1.1", "http://169.254.169.254/latest", "http://[::1]/", "https://user:pw@x.de", "http://x.de:8080/", "http://intranet/", "kein link"]) {
      expect(urlPruefen(u), u).toBeNull();
    }
  });
  it("erkennt private IPs", () => {
    expect(istPrivateIp("172.16.0.1")).toBe(true);
    expect(istPrivateIp("::ffff:127.0.0.1")).toBe(true);
    expect(istPrivateIp("fd00::1")).toBe(true);
    expect(istPrivateIp("8.8.8.8")).toBe(false);
  });
  it("macht aus HTML lesbaren Text", () => {
    const t = htmlZuText("<html><head><title>x</title></head><body><script>alert(1)</script><h1>Lagerist (m/w/d)</h1><ul><li>Stapler</li></ul><p>Gehalt &amp; mehr</p></body></html>");
    expect(t).toContain("Lagerist (m/w/d)");
    expect(t).toContain("- Stapler");
    expect(t).toContain("Gehalt & mehr");
    expect(t).not.toContain("alert");
  });
});

describe("Dateiart", () => {
  it("erkennt PDF, JPG, PNG am Inhalt", () => {
    expect(dateiArtErkennen(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))?.art).toBe("pdf");
    expect(dateiArtErkennen(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe("image/jpeg");
    expect(dateiArtErkennen(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime).toBe("image/png");
    expect(dateiArtErkennen(new Uint8Array([0x4d, 0x5a, 0, 0]))).toBeNull();
  });
});
