// Stops a key from reaching GitHub. Run with: npm run secrets
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SKIP = new Set(["node_modules", ".next", ".git", "test-results", "playwright-report", "package-lock.json"]);
const PATTERNS = {
    "Google key": /AIza[\w-]{35}|\bAQ\.[\w-]{20,}/,
  "Supabase secret key": /sb_secret_[\w-]{16,}/,
  "GitHub token": /\b(gh[pousr]_\w{36,}|github_pat_\w{40,})/,
  "AI provider key": /\bsk-[\w-]{20,}/,
  "Signed token (JWT)": /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/,
  "Private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
};

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || (name.startsWith(".env") && name !== ".env.example")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else yield path;
  }
}

const root = process.argv[2] ?? process.cwd();
const found = [];
for (const path of files(root)) {
  readFileSync(path, "utf8").split("\n").forEach((line, i) => {
    for (const [name, pattern] of Object.entries(PATTERNS)) {
      // Only the place is printed, never the key itself.
      if (pattern.test(line)) found.push(`${relative(root, path)}:${i + 1}  ${name}`);
    }
  });
}

if (found.length) {
  console.error(`Possible secrets found:\n${found.join("\n")}`);
  process.exit(1);
}
console.log("No secrets found.");
