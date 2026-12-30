import "server-only";
import { Classification } from "../lead/schema";
import { askAi, type Settings } from "./ask";

const SYSTEM = `You sort messages sent to a yoga and pilates studio.

Categories:
- health_safety: any injury, pain, pregnancy or recent birth, spine or joint condition, illness, surgery or medication, even if the message also asks something else, is misspelled or only hints at it
- trial_booking: wants a trial class or a specific time
- new_client_info: prices, packages, class types, class times, how things work
- current_client: an existing client about cancelling, moving, a waitlist or paying
- partnership: brands, events, sponsorship
- other: everything else, including spam

Subtopics: pricing for prices, schedule for class times and free places, cancellation, payment, and class_fit when someone asks which class suits them, or mentions a desk job, posture, stress, age or fitness level.
A desk job or stress alone is not health_safety. With pain, numbness or a condition, it is.

If you are unsure, use "other" and a low confidence.`;

export const sortMessage = (message: string, visit: string | null, settings?: Settings) =>
  askAi({ task: "sort", system: SYSTEM, parts: [{ text: message }], schema: Classification, visit, settings });
