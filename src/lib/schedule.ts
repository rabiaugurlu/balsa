import "server-only";
import { cache } from "react";
import type { Slot } from "@/data/timetable";
import { call } from "./db";

/**
 * Every class of the next two weeks, or null when the database doesn't answer.
 * With a visit it counts that visitor's own bookings; with a member it opens as early as their plan allows.
 */
export const getSchedule = cache(async (visit: string | null = null, member: string | null = null): Promise<Slot[] | null> => {
  try {
    return await call("open_classes", { p_days: 14, p_visit: visit, p_member: member });
  } catch {
    return null; // each page then says so, and the rest of the page still works
  }
});
