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
    <div className="mx-auto max-w-md px-4 pt-12 sm:pt-20">
      <LoginFormular weiter={sichererPfad(sp.weiter)} linkFehler={!!sp.fehler} />
    </div>
  );
}
