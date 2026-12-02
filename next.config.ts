import type { NextConfig } from "next";
import { testmodusAus } from "./src/lib/testmodus";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "sharp"],
  poweredByHeader: false,
  // pdfkit lädt seine Standardschriften (Helvetica) zur Laufzeit nach: auf Vercel ausdrücklich mit ausliefern.
  outputFileTracingIncludes: {
    "/api/export/pdf": ["./node_modules/pdfkit/js/standard-fonts/**", "./node_modules/pdfkit/js/data/**"],
  },
  env: {
    // Entscheidung des Servers für den Browser (dort gibt es keinen ANTHROPIC_API_KEY). In Produktion immer aus.
    NEXT_PUBLIC_TESTMODUS_AKTIV: testmodusAus(process.env) ? "1" : "",
  },
};

export default nextConfig;
