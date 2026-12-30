import type { z } from "zod";
import type { Role } from "../db/calls";
import type { Person } from "../session";

/**
 * Something a logged-in person can do. `who` is not optional: an action without a list
 * of roles does not compile, and tests/access.test.ts tries every action with every role.
 */
export type Action = {
  who: Role[];
  input: z.ZodType;
  /** Only for the voice note. Everything else is small. */
  maxBytes?: number;
  run: (data: never, person: Person) => Promise<object>;
};

export function action<T extends z.ZodType>(who: Role[], input: T, run: (data: z.infer<T>, person: Person) => Promise<object>, maxBytes?: number): Action {
  return { who, input, run: run as Action["run"], maxBytes };
}

/** A clear "no" that the person reads. */
export class Refused extends Error {}
