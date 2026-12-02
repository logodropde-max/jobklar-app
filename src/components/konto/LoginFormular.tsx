"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Knopf } from "@/components/ui/Knopf";
import { Hinweis, Karte } from "@/components/ui/Karte";
import { texte } from "@/i18n";
import Link from "next/link";

export function LoginFormular({ weiter, linkFehler }: { weiter: string; linkFehler: boolean }) {
  const tx = texte().konto.login;
  const [email, setEmail] = useState("");
  const [zustand, setZustand] = useState<"bereit" | "sendet" | "gesendet" | "fehler">("bereit");

  const rueckweg = () => `${window.location.origin}/auth/callback?weiter=${encodeURIComponent(weiter)}`;

  async function linkSchicken(e: React.FormEvent) {
    e.preventDefault();
    setZustand("sendet");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: rueckweg() },
    });
    setZustand(error ? "fehler" : "gesendet");
  }

  async function mitGoogle() {
    await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: rueckweg() } });
  }

  return (
    <Karte>
      <h1 className="text-2xl font-bold">{tx.titel}</h1>
      <p className="mt-2 text-leise">{tx.text}</p>
      <div className="mt-6 space-y-4">
        {linkFehler && <Hinweis art="fehler">{tx.fehlerLink}</Hinweis>}
        {zustand === "gesendet" ? (
          <Hinweis>{tx.gesendet}</Hinweis>
        ) : (
          <>
            <Knopf art="zweit" gross className="w-full" onClick={mitGoogle} type="button">
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
              </svg>
              {tx.google}
            </Knopf>
            <p className="text-center text-sm text-leise">{tx.oder}</p>
            <form onSubmit={linkSchicken} className="space-y-3">
              <label className="block">
                <span className="mb-1 block font-semibold">{tx.emailLabel}</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tx.emailPlatzhalter}
                  className="min-h-12 w-full rounded-xl border border-linie bg-flaeche px-4 text-[17px] outline-none focus:border-haupt"
                />
              </label>
              <Knopf gross className="w-full" disabled={zustand === "sendet"}>{tx.emailKnopf}</Knopf>
            </form>
            {zustand === "fehler" && <Hinweis art="fehler">{tx.fehler}</Hinweis>}
          </>
        )}
        <p className="text-sm text-leise">
          {tx.hinweis.split("AGB")[0]}
          <Link href="/agb" className="underline">AGB</Link>
          {" und die "}
          <Link href="/datenschutz" className="underline">Datenschutzerklärung</Link>.
        </p>
      </div>
    </Karte>
  );
}
