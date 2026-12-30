import "server-only";
import { runModel } from "./actions/support";
import { aiIsConnected, currentSettings, NEXT_MODEL } from "./ai/ask";
import { call } from "./db";
import type { Person } from "./session";

/** What every support page needs: the settings in use now, and their last checks. */
export async function supportState(person: Person) {
  const live = await currentSettings(person.visit);
  const lastRun = async (model: string) => (await call("last_run", { p_model: runModel(model), p_instructions: live.instructions }))[0] ?? null;
  return {
    live,
    liveRun: await lastRun(live.model),
    nextModel: NEXT_MODEL,
    nextRun: NEXT_MODEL === live.model ? null : await lastRun(NEXT_MODEL),
    connected: aiIsConnected(),
    /** A break between two checks: the free model allows about ten questions a minute. */
    pause: process.env.GEMINI_API_KEY ? 5000 : 0,
  };
}
