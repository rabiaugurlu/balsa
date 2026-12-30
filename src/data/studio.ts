// Classes and prices live here and nowhere else. Pages, plans and replies read this list;
// the AI never writes a price. The studio and its prices are fictional.
export type ClassId = "reformer" | "mat" | "slow-flow" | "restorative";
export type InstructorId = "maya" | "jonah" | "lena";

export type StudioClass = {
  id: ClassId;
  name: string;
  priceUsd: number;
  minutes: number;
  places: number;
  instructor: InstructorId;
  /** Matches the way visitors refer to this class. */
  pattern: RegExp;
  short: string;
  about: string;
  goodFor: string;
  uses: string;
  bring: string;
  /** How the minutes are used. They add up to `minutes`. */
  parts: { minutes: number; what: string }[];
  suits: string[];
};

export const CLASSES: StudioClass[] = [
  {
    id: "reformer",
    name: "Reformer Pilates",
    priceUsd: 32,
    minutes: 50,
    places: 8,
    instructor: "maya",
    pattern: /\breformer\b/i,
    short: "Strength work on a sliding carriage, with springs to help or challenge you.",
    about:
      "The reformer is a low frame with a carriage that slides on rails. Springs pull against you, so one move can be made harder or easier in seconds. You lie, sit, kneel and stand on it, and your instructor sets the springs.",
    goodFor: "Good if you want to get stronger without jumping or heavy weights.",
    uses: "Reformer, springs, straps",
    bring: "Grip socks. You can buy a pair at the desk. We have everything else.",
    parts: [
      { minutes: 5, what: "Settle in and breathe" },
      { minutes: 10, what: "Footwork, lying down" },
      { minutes: 25, what: "Legs, arms and centre" },
      { minutes: 10, what: "Stretch" },
    ],
    suits: ["You want strength without heavy weights", "You sit for most of the day", "You like to feel supported while you learn"],
  },
  {
    id: "mat",
    name: "Mat Pilates",
    priceUsd: 22,
    minutes: 50,
    places: 12,
    instructor: "jonah",
    pattern: /\bmat\b/i,
    short: "The same slow control, using only your own weight.",
    about:
      "This is pilates in its original form, on the floor. You work the deep muscles around your stomach, back and hips with small, controlled moves and steady breathing. A ring or a ball adds a little resistance.",
    goodFor: "Good as a first class. You can repeat most of it at home.",
    uses: "Mat, ring, small ball",
    bring: "Only yourself. Mats are here and clean.",
    parts: [
      { minutes: 5, what: "Settle in and breathe" },
      { minutes: 10, what: "Warm up the spine" },
      { minutes: 25, what: "Centre, hips and back" },
      { minutes: 10, what: "Stretch" },
    ],
    suits: ["You are new to pilates", "You want exercises you can use at home", "You like clear, short instructions"],
  },
  {
    id: "slow-flow",
    name: "Slow Flow Yoga",
    priceUsd: 20,
    minutes: 60,
    places: 14,
    instructor: "lena",
    pattern: /\b(slow flow|yoga)\b/i,
    short: "Linked poses at a pace that leaves room to breathe.",
    about:
      "One pose leads to the next, and you move with your breath. You stay in each pose for a few breaths, so there is time to find it. Expect standing poses, gentle balances and long stretches.",
    goodFor: "Good if you want to move the whole time, but never hurry.",
    uses: "Mat, cork blocks",
    bring: "Water. Mats and blocks are here.",
    parts: [
      { minutes: 5, what: "Arrive" },
      { minutes: 10, what: "Warm up" },
      { minutes: 35, what: "Standing and floor poses" },
      { minutes: 10, what: "Rest" },
    ],
    suits: ["You like to keep moving", "You feel stiff in the hips or shoulders", "You want an easier version offered every time"],
  },
  {
    id: "restorative",
    name: "Restorative Yoga",
    priceUsd: 20,
    minutes: 60,
    places: 10,
    instructor: "lena",
    pattern: /\b(restorative|yoga)\b/i,
    short: "Long, supported poses. You will mostly lie down.",
    about:
      "You hold four or five poses for several minutes each, while bolsters and blocks carry your weight. The aim is rest, not a deep stretch. Your muscles let go because nothing has to hold you up.",
    goodFor: "Good at the end of a long day, or after a hard week.",
    uses: "Bolster, blocks, eye pillow",
    bring: "A warm layer. You cool down when you lie still.",
    parts: [
      { minutes: 10, what: "Arrive and lie down" },
      { minutes: 40, what: "Five long poses" },
      { minutes: 10, what: "Rest" },
    ],
    suits: ["You sleep badly or feel worn out", "You are recovering from a busy season", "You prefer quiet"],
  },
];

export const TELL_US_FIRST = [
  "You are pregnant or gave birth this year",
  "You had surgery in the last six months",
  "Your back, neck or knees hurt now",
];

export const INSTRUCTORS: Record<InstructorId, { name: string; teaches: string; role: string; note: string; about: string; match: string }> = {
  maya: {
    name: "Maya Ellis",
    teaches: "Reformer Pilates",
    role: "Reformer Pilates and most first classes",
    note: "Teaches most first classes",
    about:
      "Maya danced for ten years, then hurt her knee and found the reformer. She explains every spring before you use it, and she never rushes the first class.",
    match: "A good match if you are new, or coming back after a break.",
  },
  jonah: {
    name: "Jonah Reed",
    teaches: "Mat Pilates",
    role: "Mat Pilates",
    note: "Here every early morning",
    about:
      "Jonah opens the studio most mornings. His classes are quiet and exact: few exercises, done properly, with time to try again.",
    match: "A good match if you like clear instructions and early hours.",
  },
  lena: {
    name: "Lena Ortiz",
    teaches: "Slow Flow and Restorative Yoga",
    role: "Slow Flow and Restorative Yoga",
    note: "Ends the day with you",
    about: "Lena teaches the evening classes. She keeps the light low and gives you an easier version before you have to ask.",
    match: "A good match if your day was long.",
  },
};

export const VALUES = [
  { name: "Balance", line: "Every class starts with a few slow minutes to find your centre." },
  { name: "Alignment", line: "Your instructor checks your position before adding a spring." },
  { name: "Life", line: "You go home with one small thing to try, not a list." },
  { name: "Soul", line: "No mirrors and no loud music, so you can hear yourself breathe." },
  { name: "Ataraxia", line: "Greek for a calm mind. The last ten minutes are quiet." },
];

export function getClass(id: string): StudioClass | undefined {
  return CLASSES.find((c) => c.id === id);
}
