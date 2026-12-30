import "server-only";
import { cache } from "react";
import { call } from "./db";
import type { DeskMessage, Instructor } from "./db/calls";

// The layout counts and the page lists: `cache` makes that one question to the database.
export const deskMessages = cache(async (visit: string): Promise<DeskMessage[]> => (await call("desk_messages", { p_visit: visit })).map((row) => row.data));
export const deskNotes = cache((visit: string, instructor: Instructor | null) => call("desk_notes", { p_visit: visit, p_instructor: instructor }));
