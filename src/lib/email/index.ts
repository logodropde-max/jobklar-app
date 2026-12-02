import "server-only";
import { Resend } from "resend";
import { PRODUKT, hauptfarbeCss } from "@/config/produkt";
import { istTestmodus } from "@/lib/testmodus";

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? `https://${PRODUKT.domain}`;

function escape(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

/** Schlichte E-Mail-Vorlage mit Produktwerten. */
export function emailHtml(o: { titel: string; absaetze: string[]; knopf?: { text: string; url: string } }): string {
  const farbe = hauptfarbeCss();
  const knopf = o.knopf
    ? `<p style="margin:28px 0"><a href="${escape(o.knopf.url)}" style="background:${farbe};color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:bold;display:inline-block">${escape(o.knopf.text)}</a></p>`
    : "";
  return `<!doctype html><html lang="de"><body style="margin:0;background:#fbfaf7;font-family:Helvetica,Arial,sans-serif;color:#1c1b19">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="font-weight:bold;font-size:18px;margin:0 0 24px">${escape(PRODUKT.name)}</p>
<h1 style="font-size:22px;margin:0 0 16px">${escape(o.titel)}</h1>
${o.absaetze.map((a) => `<p style="font-size:16px;line-height:1.55;margin:0 0 12px">${escape(a)}</p>`).join("")}
${knopf}
<hr style="border:none;border-top:1px solid #e7e3dc;margin:32px 0 16px">
<p style="font-size:13px;color:#5d5a54;line-height:1.5">Fragen? Antworte einfach auf diese E-Mail oder schreib an ${escape(PRODUKT.supportEmail)}.<br>${escape(PRODUKT.firmennameAdresse)}</p>
</div></body></html>`;
}

export async function emailSenden(an: string, betreff: string, html: string): Promise<boolean> {
  if (istTestmodus()) {
    // Testmodus: E-Mails werden nicht verschickt, nur in die Konsole geschrieben.
    console.log(`[Testmodus] E-Mail an ${an}\nBetreff: ${betreff}\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`);
    return true;
  }
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_ABSENDER) {
    console.warn("E-Mail nicht gesendet: RESEND_API_KEY oder EMAIL_ABSENDER fehlt");
    return false;
  }
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.EMAIL_ABSENDER,
    to: an,
    replyTo: PRODUKT.supportEmail,
    subject: betreff,
    html,
  });
  if (error) console.error("E-Mail", error);
  return !error;
}

const datumDe = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Erinnerung 3 Tage vor der Verlängerung des Monatsabos. */
export function erinnerungVerlaengerung(o: { verlaengertAm: string }) {
  return {
    betreff: `Dein ${PRODUKT.name}-Abo verlängert sich am ${datumDe(o.verlaengertAm)}`,
    html: emailHtml({
      titel: "Kurze Erinnerung",
      absaetze: [
        `Dein Abo verlängert sich am ${datumDe(o.verlaengertAm)} um einen Monat für ${PRODUKT.preisMonat}.`,
        "Brauchst du es nicht mehr? Kein Problem. Du kannst in deinem Konto mit zwei Klicks kündigen. Bis zum Ende der bezahlten Zeit kannst du weiter herunterladen.",
      ],
      knopf: { text: "Zum Konto", url: `${appUrl()}/konto` },
    }),
  };
}

/** Benachrichtigung, wenn die Bewerbungsfotos fertig sind. */
export function fotosFertig(o: { anzahl: number }) {
  return {
    betreff: `Deine Bewerbungsfotos sind fertig`,
    html: emailHtml({
      titel: "Deine Fotos sind da",
      absaetze: [
        `Wir haben ${o.anzahl} Bewerbungsfotos für dich erstellt. Such dir dein Lieblingsbild aus und setz es direkt in deinen Lebenslauf.`,
        "Deine Selfies löschen wir spätestens nach 7 Tagen automatisch. Die fertigen Fotos bleiben in deinem Konto, bis du sie löschst.",
      ],
      knopf: { text: "Fotos ansehen", url: `${appUrl()}/fotos` },
    }),
  };
}
