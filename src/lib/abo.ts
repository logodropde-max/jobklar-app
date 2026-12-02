import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import type { AboInfo } from "./types";
import { istTestmodus } from "./testmodus";

const KEIN_ABO: AboInfo = { plan: null, status: "keins", zugangBis: null, verlaengertAm: null, kuendbar: false };

/** Abo-Status eines Nutzers. Download ist frei, solange zugangBis in der Zukunft liegt. */
export async function aboInfo(nutzerId: string | null | undefined): Promise<AboInfo> {
  if (istTestmodus() && nutzerId) {
    // Testmodus: Test-Abo aus dem Cookie, ohne Lemon Squeezy.
    const test = await (await import("./testmodus/server")).testAbo();
    if (test) return test;
  }
  if (!nutzerId || !process.env.SUPABASE_SERVICE_ROLE_KEY) return KEIN_ABO;
  const { data } = await supabaseAdmin()
    .from("abos")
    .select("plan, status, zugang_bis, verlaengert_am")
    .eq("nutzer_id", nutzerId)
    .order("zugang_bis", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (!data) return KEIN_ABO;
  const bisInZukunft = !!data.zugang_bis && new Date(data.zugang_bis) > new Date();
  const status = data.status !== "abgelaufen" && !bisInZukunft ? "abgelaufen" : data.status;
  return {
    plan: data.plan,
    status,
    zugangBis: data.zugang_bis,
    verlaengertAm: data.plan === "monatlich" && status === "aktiv" ? data.verlaengert_am : null,
    kuendbar: data.plan === "monatlich" && status === "aktiv",
  };
}

export function hatZugang(abo: AboInfo): boolean {
  return !!abo.zugangBis && new Date(abo.zugangBis) > new Date() && abo.status !== "abgelaufen";
}
