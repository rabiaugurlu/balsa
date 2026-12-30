import "server-only";
import { z } from "zod";
import { aiIsConnected, currentSettings, NEXT_MODEL, START } from "../ai/ask";
import { CHECK_LIST, CHECKS } from "../checks";
import { call, callOne } from "../db";
import { compare, mustBePerfect, passed, publishProblem } from "../runs";
import { action, Refused } from "./define";

const instructions = z.string().trim().max(1500, "Please keep it under 1500 characters.");
const RUNS_A_DAY = 6; // 6 runs of 30 questions leave enough of the free limit for visitors

/** The model name a run is kept under. Without AI the plain rules are checked. */
export const runModel = (model: string) => (aiIsConnected() ? model : "rules only");

export const supportActions = {
  "start-run": action(["support"], z.object({ instructions, next: z.boolean().default(false) }), async (data, person) => {
    if (aiIsConnected()) {
      const { allowed } = await callOne("take_turn", { p_key: "runs", p_limit: process.env.BALSA_AI ? 1e6 : RUNS_A_DAY, p_seconds: 86_400 });
      if (!allowed) throw new Refused("Today’s test runs are used up. They start again tomorrow.");
    }
    const live = await currentSettings(person.visit);
    return callOne("start_run", { p_visit: person.visit, p_model: runModel(data.next ? NEXT_MODEL : live.model), p_instructions: data.instructions });
  }),
  /** One check per request, so no request takes long and the page can show progress. */
  "run-check": action(["support"], z.object({ run: z.uuid(), check: z.enum(CHECKS.map((c) => c.id)) }), async (data, person) => {
    const [run] = await call("read_run", { p_visit: person.visit, p_run: data.run });
    if (!run || run.finished_at) throw new Refused("This run is already finished.");
    const start = Date.now();
    const ok = await CHECKS.find((c) => c.id === data.check)!.passes({ model: run.model, instructions: run.instructions });
    const ms = Date.now() - start;
    const [{ finished }] = await call("add_result", { p_visit: person.visit, p_run: run.id, p_test: data.check, p_ok: ok, p_ms: ms, p_total: CHECKS.length });

    // A failed health or rule check on what is live stops the AI by itself. A person turns it on again.
    const live = await currentSettings(person.visit);
    const isLive = run.model === runModel(live.model) && run.instructions === live.instructions;
    const stopped = finished && isLive && mustBePerfect(CHECK_LIST, { ...run.results, [data.check]: { ok, ms } }).length > 0;
    if (stopped) await call("set_ai", { p_visit: person.visit, p_on: false });
    return { ok, ms, finished, stopped };
  }),
  publish: action(["support"], z.object({ run: z.uuid(), issue: z.uuid().nullable(), title: z.string().min(1).max(200) }), async (data, person) => {
    const [run] = await call("read_run", { p_visit: person.visit, p_run: data.run });
    if (!run?.finished_at) throw new Refused("Run all the checks first.");
    const live = await currentSettings(person.visit);
    const [before] = await call("last_run", { p_model: runModel(live.model), p_instructions: live.instructions });
    // The page hides the button, but the decision is made here.
    const problem = publishProblem(CHECK_LIST, before?.results ?? null, run.results);
    if (problem) throw new Refused(problem);
    const model = run.model === "rules only" ? START.model : run.model;
    await call("publish_version", {
      p_visit: person.visit, p_issue: data.issue, p_title: data.title, p_model: model, p_instructions: run.instructions,
      p_passed: passed(run.results), p_who: person.name,
    });
    return compare(before.results, run.results);
  }),
  undo: action(["support"], z.object({}), async (_, person) => {
    if ((await call("undo_version", { p_visit: person.visit })).length === 0) throw new Refused("There is nothing to undo.");
    return {};
  }),
};
