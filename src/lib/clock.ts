import { CONTACT } from "@/data/site";
import { addDays, dayAndMonth, shortDay, studioToday } from "./timetable";

/** A moment as people at the desk say it: 09:20 today, "Yesterday" or "Mon", and "4 January" after a week. */
export function sayTime(iso: string, now = new Date(), withClock = false): string {
  const at = new Date(iso);
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: CONTACT.timeZone, hour: "2-digit", minute: "2-digit" }).format(at);
  const [date, today] = [studioToday(at), studioToday(now)];
  if (date === today) return clock;
  const day = date === addDays(today, -1) ? "Yesterday" : date > addDays(today, -7) ? shortDay(date) : dayAndMonth(date);
  return withClock ? `${day} ${clock}` : day;
}
