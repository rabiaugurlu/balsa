import "server-only";
import { z } from "zod";
import { call, callOne } from "../db";
import { NameInput, PasswordInput } from "../forms";
import { changeName, changePassword } from "../session";
import { action, Refused } from "./define";

const SHARED = "This demo account is shared by everyone, so it can’t change. Make your own account to try this.";

export const memberActions = {
  "change-name": action(["member"], NameInput, async ({ name }, person) => {
    if (!(await changeName(person, name))) throw new Refused(SHARED);
    return {};
  }),
  "change-password": action(["member"], PasswordInput, async ({ current, next }, person) => {
    // The current password can be guessed here too, so tries are counted.
    if (!(await callOne("take_turn", { p_key: `password:${person.id}`, p_limit: 10, p_seconds: 600 })).allowed) throw new Refused("That is a lot of tries. Please wait ten minutes.");
    const result = await changePassword(person, current, next);
    if (result !== "changed") throw new Refused(result === "shared" ? SHARED : "That is not your password now.");
    return {};
  }),
  "cancel-booking": action(["member"], z.object({ id: z.uuid() }), async ({ id }, person) => {
    const { status } = await callOne("cancel_booking", { p_visit: person.visit, p_id: id, p_email: person.email });
    if (status === "not_found") throw new Refused("This booking is already gone.");
    return { status };
  }),
  "pause-plan": action(["member"], z.object({ id: z.uuid() }), async ({ id }, person) => {
    const [row] = await call("pause_plan", { p_visit: person.visit, p_email: person.email, p_plan: id });
    if (!row) throw new Refused("Your plan is already paused.");
    return {};
  }),
  "delete-notes": action(["member"], z.object({}), (_, person) => callOne("delete_notes", { p_visit: person.visit, p_email: person.email })),
};
