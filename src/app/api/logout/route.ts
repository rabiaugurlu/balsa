import { readJson } from "@/lib/api";
import { logOut } from "@/lib/session";
import { z } from "zod";

export async function POST(request: Request) {
  const input = await readJson(request, z.object({}));
  if (!input.ok) return input.response;
  await logOut();
  return Response.json({ done: true });
}
