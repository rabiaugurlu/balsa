import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Database } from "@/lib/db/calls";
import { supabaseDatabase } from "@/lib/db/supabase";

/* A small stand-in for Supabase: it shows what we send, and that an error never passes as an answer. */

let seen: { url?: string; key?: string | string[]; body: string };
let answer = { status: 200, body: "[]" };
const server = createServer(async (request: IncomingMessage, response) => {
  let body = "";
  for await (const part of request) body += part;
  seen = { url: request.url, key: request.headers.apikey, body };
  response.writeHead(answer.status, { "Content-Type": "application/json" }).end(answer.body);
});
let db: Database;

beforeAll(async () => {
  await new Promise<void>((ready) => server.listen(0, ready));
  db = supabaseDatabase(`http://localhost:${(server.address() as AddressInfo).port}`, "test-key");
});
afterAll(() => server.close());

it("calls our function by name, with the key and named values", async () => {
  answer = { status: 200, body: '[{"id":"1"}]' };
  const args = { p_visit: "v", p_name: "Ana", p_email: "ana@example.com", p_password_hash: "salt.hash" };
  expect(await db.call("create_account", args)).toEqual([{ id: "1" }]);
  expect(seen).toMatchObject({ url: "/rest/v1/rpc/create_account", key: "test-key" });
  expect(JSON.parse(seen.body)).toEqual(args);
});

it("throws when Supabase refuses", async () => {
  answer = { status: 401, body: '{"message":"Invalid API key"}' };
  await expect(db.call("open_classes", { p_days: 7, p_visit: null, p_member: null })).rejects.toThrow("Invalid API key");
});
