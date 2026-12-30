import type { NextConfig } from "next";
import { PUBLIC_CSP } from "./src/lib/csp";

const SECURITY_HEADERS = [
  // The browser must not guess a file's type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see our domain, not the page the visitor was on.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nobody can put our pages in a frame and trick a visitor into clicking.
  { key: "X-Frame-Options", value: "DENY" },
  // Always use the encrypted address from now on.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // A page we open, or that opens us, can't reach into this window.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Which scripts may run. Pages with a login get a stricter one in src/proxy.ts.
  { key: "Content-Security-Policy", value: PUBLIC_CSP },
  // The microphone is for After class only. Everything else is off.
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), microphone=(self)" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The in-memory Postgres is for development and tests. It is not part of the published site.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**", "supabase/**"] },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Answers can hold someone's messages, so no browser and no cache in between keeps them.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
