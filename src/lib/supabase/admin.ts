import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Dienst-Zugang ohne RLS. Nur auf dem Server (Webhooks, Cron, Begrenzung). */
export function supabaseAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
