import type { ClassId, InstructorId } from "./studio";

export type Level = "All levels" | "Beginner" | "Intermediate" | "Advanced";
export type SlotKind = ClassId | "first";

/** One class on one date, exactly as the database returns it. The week itself is in supabase/seed.sql. */
export type Slot = {
  id: number;
  /** 2027-01-04 */
  date: string;
  /** 0 is Monday. */
  day: number;
  time: string;
  kind: SlotKind;
  instructor: InstructorId;
  level: Level;
  places: number;
  left: number;
  /** False when the class is more than a week away. */
  bookable: boolean;
  /** Only for a member: how many classes are left on the plan that would pay for this one. */
  fromPlan?: number | null;
};
