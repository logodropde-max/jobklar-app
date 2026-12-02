import type { Metadata } from "next";
import { PRODUKT } from "@/config/produkt";
import { LoginFormular } from "@/components/konto/LoginFormular";

export const metadata: Metadata = { title: `Anmelden – ${PRODUKT.name}` };

function sichererPfad(p: string | undefined) {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/konto";
}

export default async function LoginSeite({ searchParams }: { searchParams: Promise<{ weiter?: string; fehler?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="relative isolate px-4 pt-12 pb-20 sm:pt-20">
      {/* Leiser grüner Schein hinter der Karte, rein dekorativ */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,var(--haupt-hell),transparent)]"
      />
      <div className="mx-auto max-w-md">
        <LoginFormular weiter={sichererPfad(sp.weiter)} linkFehler={!!sp.fehler} />
      </div>
    </div>
  );
}
