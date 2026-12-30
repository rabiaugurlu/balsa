// Puts every database file into one, supabase/setup.sql, so setting up means pasting once. Run: npm run db:file
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const folder = "supabase/migrations";
const parts = readdirSync(folder).sort().map((file) => readFileSync(`${folder}/${file}`, "utf8"));
const seed = readFileSync("supabase/seed.sql", "utf8");
// The seed comes before the last file, which closes every door.
const all = [...parts.slice(0, -1), seed, parts.at(-1)];
writeFileSync("supabase/setup.sql", `-- Made by "npm run db:file" from the files in this folder. Change those, not this one.\n-- Paste all of it into the Supabase SQL Editor once, and press Run.\n\n${all.join("\n")}`);
console.log("Wrote supabase/setup.sql");
