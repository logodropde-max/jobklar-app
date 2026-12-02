"use client";
/**
 * Anmelden: Magic Link und (optional) Google. Im Testmodus ohne Supabase genügt ein Klick.
 * Vorlage: 21st.dev „Social Auth Card“, angepasst (kein Passwort, kein GitHub/LinkedIn, deutsche Texte, eigene Farben).
 */
import { useId, useState } from "react";
import { FlaskConical, MailCheck } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { istTestKontoBrowser, testAnmelden } from "@/lib/konto-speicher";
import { texte } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Hinweis } from "@/components/ui/Karte";
import { melde } from "@/components/ui/toaster";
import { TextMitLinks } from "./TextMitLinks";

const GOOGLE_AN = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

function Trenner({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-leise">
      <span aria-hidden className="h-px flex-1 bg-linie" />
      <span>{text}</span>
      <span aria-hidden className="h-px flex-1 bg-linie" />
    </div>
  );
}

export function LoginFormular({ weiter, linkFehler }: { weiter: string; linkFehler: boolean }) {
  const tx = texte().konto.login;
  const txTest = texte().testmodus;
  const feldId = useId();
  const [email, setEmail] = useState("");
  const [zustand, setZustand] = useState<"bereit" | "sendet" | "gesendet" | "fehler">("bereit");
  const testKonto = istTestKontoBrowser();

  const rueckweg = () => `${window.location.origin}/auth/callback?weiter=${encodeURIComponent(weiter)}`;

  /** Testmodus ohne Supabase: sofort als „Test Nutzer“ anmelden, keine E-Mail, kein Aufruf nach außen. */
  function testLogin() {
    testAnmelden();
    melde.erfolg(txTest.angemeldet, txTest.angemeldetText);
    window.location.href = weiter;
  }

  async function linkSchicken(e: React.FormEvent) {
    e.preventDefault();
    if (testKonto) return testLogin();
    setZustand("sendet");
    try {
      const { error } = await supabaseBrowser().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: rueckweg() },
      });
      setZustand(error ? "fehler" : "gesendet");
    } catch {
      setZustand("fehler");
    }
  }

  async function mitGoogle() {
    if (testKonto) return testLogin();
    try {
      await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: rueckweg() } });
    } catch {
      melde.fehler(tx.fehlerTitel, tx.fehler);
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-3xl font-bold tracking-tight">{tx.titel}</h1>
      <p className="mt-2 text-leise">{tx.text}</p>

      <div className="mt-7 flex flex-col gap-5">
        {linkFehler && <Hinweis art="fehler">{tx.fehlerLink}</Hinweis>}

        {zustand === "gesendet" ? (
          <div role="status" className="rounded-md border border-haupt/20 bg-haupt-hell p-5 text-center">
            <span aria-hidden className="mx-auto grid size-12 place-items-center rounded-full bg-card text-haupt shadow-leise">
              <MailCheck className="size-6" strokeWidth={1.75} />
            </span>
            <p className="mt-3 text-lg font-bold tracking-tight text-haupt-dunkel">{tx.gesendetTitel}</p>
            <p className="mt-1 text-[15px] text-haupt-dunkel">{tx.gesendet}</p>
            <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setZustand("bereit")}>
              {tx.andereAdresse}
            </Button>
          </div>
        ) : (
          <>
            {testKonto && (
              <>
                <div className="rounded-md border border-linie bg-grund p-4">
                  <p className="flex items-start gap-2.5 text-[15px] text-leise">
                    <FlaskConical aria-hidden className="mt-0.5 size-5 shrink-0 text-haupt" strokeWidth={1.75} />
                    {txTest.loginHinweis}
                  </p>
                  <Button type="button" size="lg" className="mt-4 w-full" onClick={testLogin}>
                    {txTest.loginKnopf}
                  </Button>
                </div>
                <Trenner text={tx.oder} />
              </>
            )}

            {GOOGLE_AN && !testKonto && (
              <>
                <Button type="button" variant="outline" size="lg" className="w-full bg-white text-[#1f1f1f] hover:bg-white" onClick={mitGoogle}>
                  <GoogleLogo />
                  {tx.google}
                </Button>
                <Trenner text={tx.oder} />
              </>
            )}

            <form onSubmit={linkSchicken} className="flex flex-col gap-3" noValidate={testKonto}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={feldId} className="text-[15px]">
                  {tx.emailLabel}
                </Label>
                <Input
                  id={feldId}
                  type="email"
                  required={!testKonto}
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tx.emailPlatzhalter}
                  aria-invalid={zustand === "fehler" || undefined}
                  aria-describedby={zustand === "fehler" ? `${feldId}-fehler` : undefined}
                />
              </div>
              <Button type="submit" size="lg" variant={testKonto ? "outline" : "default"} className="w-full" disabled={zustand === "sendet"}>
                {zustand === "sendet" ? tx.sendet : tx.emailKnopf}
              </Button>
            </form>

            {zustand === "fehler" && (
              <div id={`${feldId}-fehler`}>
                <Hinweis art="fehler">{tx.fehler}</Hinweis>
              </div>
            )}
          </>
        )}

        <p className="text-center text-sm text-leise">
          <TextMitLinks
            text={tx.hinweisLinks}
            linkKlasse="text-text underline underline-offset-2 hover:text-haupt"
            links={{
              agb: { href: "/agb", text: tx.agb },
              datenschutz: { href: "/datenschutz", text: tx.datenschutz },
            }}
          />
        </p>
      </div>
    </Card>
  );
}
