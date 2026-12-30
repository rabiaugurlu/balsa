import { createClient } from "@supabase/supabase-js";
import type { Database } from "./calls";

/** The real database. The secret key opens everything, so it is only ever used on the server. */
export function supabaseDatabase(url: string, secretKey: string): Database {
  const client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async call(name, args) {
      const { data, error } = await client.rpc(name, args).abortSignal(AbortSignal.timeout(8000));
      if (error) throw new Error(`Supabase: ${error.message}`);
      return data;
    },
  };
}
