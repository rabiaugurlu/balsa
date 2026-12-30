import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { strictCsp } from "@/lib/csp";
import { THEME_SCRIPT } from "@/lib/theme";

const THEME_HASH = createHash("sha256").update(THEME_SCRIPT).digest("base64");

/** Runs before the pages with a login. It gives each visit a new secret, and Next.js puts it on its own scripts. */
export function proxy(request: NextRequest) {
  const csp = strictCsp(randomBytes(16).toString("base64"), THEME_HASH);
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store"); // never kept in a shared cache
  return response;
}

export const config = { matcher: ["/login", "/join", "/my-classes", "/account", "/desk/:path*", "/support/:path*"] };
