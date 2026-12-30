import type { Action } from "./define";
import { deskActions } from "./desk";
import { memberActions } from "./member";
import { supportActions } from "./support";

/** Every action of the site in one table. */
export const ACTIONS: Record<string, Action> = { ...memberActions, ...deskActions, ...supportActions };
