import type { NextConfig } from "next";
import { testmodusAus } from "./src/lib/testmodus";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "sharp"],
  poweredByHeader: false,
  env: {
    // Entscheidung des Servers für den Browser (dort gibt es keinen ANTHROPIC_API_KEY). In Produktion immer aus.
    NEXT_PUBLIC_TESTMODUS_AKTIV: testmodusAus(process.env) ? "1" : "",
  },
};

export default nextConfig;
