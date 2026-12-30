import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Database } from "./calls";

const read = (file: string) => readFileSync(join(process.cwd(), "supabase", file), "utf8");

/** A real Postgres that lives in memory, built from the same SQL files as Supabase. */
export async function newLocalPostgres(): Promise<PGlite> {
  const pg = new PGlite();
  // Supabase starts with these three roles, and gives them rights on every new table and function.
  // Our migration takes those rights away again, so the tests must start from the same place.
  await pg.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const file of readdirSync(join(process.cwd(), "supabase/migrations")).sort()) await pg.exec(read(`migrations/${file}`));
  await pg.exec(read("seed.sql"));
  return pg;
}

/** For development and tests: no account and no internet needed. It starts empty again on every restart. */
export async function localDatabase(): Promise<Database> {
  const pg = await newLocalPostgres();
  await pg.exec("set role service_role"); // the same rights our server has on Supabase
  return {
    async call(name, args) {
      const names = Object.keys(args);
      const sql = `select * from ${name}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")})`;
      return (await pg.query(sql, Object.values(args))).rows as never;
    },
  };
}
