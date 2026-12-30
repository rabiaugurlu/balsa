import type { Slot } from "@/data/timetable";
import { newLocalPostgres } from "@/lib/db/local";
import { addDays } from "@/lib/timetable";

/** The studio's week from supabase/seed.sql, on fixed dates (Monday 4 January 2027), so a test never depends on today. */
export async function sampleWeek(): Promise<Slot[]> {
  const pg = await newLocalPostgres();
  const { rows } = await pg.query<Omit<Slot, "date" | "bookable">>(`
    select id, weekday::integer as day, to_char(start_time, 'HH24:MI') as time, kind, instructor, level,
      places::integer, (places - regulars)::integer as "left"
    from weekly_classes order by weekday, start_time, id`);
  await pg.close();
  return rows.map((row) => ({ ...row, date: addDays("2027-01-04", row.day), bookable: true }));
}
