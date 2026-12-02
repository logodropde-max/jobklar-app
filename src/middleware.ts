import type { NextRequest } from "next/server";
import { sitzungAktualisieren } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return sitzungAktualisieren(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/|api/zahlung/webhook|api/fotos/webhook|.*\\.(?:png|jpg|jpeg|webp|svg|ttf)$).*)"],
};
