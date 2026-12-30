/*
  Which code may run on our pages. If someone manages to put a script into a page, the browser refuses to run it.

  Public pages are built ahead of time, so a secret per visit can't be in them. They allow inline scripts but
  nothing from another website, and nothing may be sent to one.
  Pages with a login are made for each visit, so they are strict: only scripts with this visit's secret run.
*/
const DEV = process.env.NODE_ENV === "development";

const COMMON = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src 'self'${DEV ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];
const DEV_SCRIPTS = DEV ? " 'unsafe-eval'" : "";

export const PUBLIC_CSP = [...COMMON, `script-src 'self' 'unsafe-inline'${DEV_SCRIPTS}`].join("; ");
export const strictCsp = (nonce: string, themeHash: string) => [...COMMON, `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'sha256-${themeHash}'${DEV_SCRIPTS}`].join("; ");
