import "server-only"; // the build fails if a browser file ever imports this
import type { Calls, Database } from "./calls";

async function connect(): Promise<Database> {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, BALSA_DB, NODE_ENV } = process.env;
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    return (await import("./supabase")).supabaseDatabase(SUPABASE_URL, SUPABASE_SECRET_KEY);
  }
  if (BALSA_DB === "local" || NODE_ENV === "development") return (await import("./local")).localDatabase();
  throw new Error("No database: set SUPABASE_URL and SUPABASE_SECRET_KEY");
}

// One connection for the whole server. globalThis survives a code change while developing.
const shared = globalThis as typeof globalThis & { balsaDb?: Promise<Database> };

/** Runs one of our database functions. Values travel apart from the SQL, so text can never become a command. */
export async function call<Name extends keyof Calls>(name: Name, args: Calls[Name]["args"]): Promise<Calls[Name]["row"][]> {
  shared.balsaDb ??= connect();
  try {
    return await (await shared.balsaDb).call(name, args);
  } catch (error) {
    console.error("database_failed", name, error instanceof Error ? error.message : "unknown");
    throw error;
  }
}

/** The same, for functions that always answer with one row. */
export async function callOne<Name extends keyof Calls>(name: Name, args: Calls[Name]["args"]): Promise<Calls[Name]["row"]> {
  return (await call(name, args))[0];
}
