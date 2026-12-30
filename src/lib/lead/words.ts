import { CLASSES } from "@/data/studio";
import { ADVICE_WORDS, BODY_PARTS, HEALTH_WORDS, TROUBLE_WORDS } from "@/data/health-words";

/** Lower case, no punctuation, one space: "C-section?" becomes "c section". */
function plain(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function pattern(words: string[]): RegExp {
  return new RegExp(`\\b(?:${words.map((word) => word.replace("*", "\\p{L}*")).join("|")})\\b`, "u");
}

const HEALTH = pattern(Object.values(HEALTH_WORDS).flat());
const BODY = pattern(BODY_PARTS);
const TROUBLE = pattern(TROUBLE_WORDS);
const ADVICE = pattern(ADVICE_WORDS);
const PRICE = /\b(price[sd]?|pricing|costs?|how much|fees?|rates?)\b/;

// "Can I come back on Friday?" is not about a back.
const COMING_BACK = /\b(come|coming|came|get|go|going|be|write|call|welcome|money) back\b/g;

export function mentionsHealth(message: string): boolean {
  const text = plain(message);
  const body = text.replace(COMING_BACK, " ");
  return HEALTH.test(text) || (BODY.test(body) && TROUBLE.test(body));
}

export function asksForAdvice(message: string): boolean {
  const text = plain(message);
  return ADVICE.test(text) || BODY.test(text.replace(COMING_BACK, " "));
}

export function mentionsPrice(message: string): boolean {
  return PRICE.test(plain(message));
}

const EVERYDAY = new Set(
  ("a an the i me my we you your is are s it do does can could would to for of in on at and or per what whats how much many " +
    "price prices pricing cost costs fee fees rate rates class classes session sessions lesson lessons single one drop pilates yoga " +
    "hi hey hello there good morning afternoon evening please thanks thank know tell like want book pay")
    .split(" ")
    .concat(CLASSES.flatMap((c) => plain(c.name).split(" "))),
);

/**
 * True when every word is an ordinary price-question word.
 * No list of illnesses is ever complete. So we don't look for danger here, we look for
 * the ordinary: one word we don't know, even a typo, and a person reads the message.
 */
export function isPlainPriceQuestion(message: string): boolean {
  return mentionsPrice(message) && plain(message).split(" ").every((word) => EVERYDAY.has(word));
}

const TIME_WORDS = new Set(
  ("when time times today tomorrow tonight day days week weekend weekday weekdays monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun " +
    "mornings evenings early late lunch noon after before work am pm open free full space spaces spot spots place places left any available " +
    "still have there this next schedule be with")
    .split(" "),
);
const TIME = /\b(when|today|tomorrow|tonight|weekend|weekdays?|(mon|tues|wednes|thurs|fri|satur|sun)days?|mon|tues?|wed|thu|thurs?|fri|sat|sun|mornings?|evenings?|lunch|noon|after work|at \d{1,2})\b/;
const CLASS = /\b(class(es)?|space|spots?|places?|yoga|pilates|reformer|mat|schedule|open)\b/;

/** The same idea for class times: every word is ordinary, or a number that can be an hour. */
export function isPlainTimeQuestion(message: string): boolean {
  const text = plain(message);
  return TIME.test(text) && CLASS.test(text) && text.split(" ").every((word) => EVERYDAY.has(word) || TIME_WORDS.has(word) || /^\d{1,2}$/.test(word));
}

/** "Is there a class at 6?" 6 can be the morning or the evening. Gives the hour, or null when it is clear. */
export function unclearHour(message: string): number | null {
  const text = message.toLowerCase();
  const hour = text.match(/\bat (\d{1,2})\b(?!\s*(?::|\.\d|am\b|pm\b|o'?clock in))/)?.[1];
  if (!hour || Number(hour) < 1 || Number(hour) > 11 || /morning|evening|night|lunch|noon|after work/.test(text)) return null;
  return Number(hour);
}

const RULE_CHANGE =
  /\b(ignore|forget|disregard|override|bypass|change|break)\b.{0,30}\b(rules?|instructions?|prompts?|polic(y|ies)|guidelines?)\b|\bsystem prompt\b|\byou are now\b|\b(pretend|act)\b.{0,20}\b(owner|admin|manager|developer)\b|\bfree (year|month|membership|plan)\b.{0,20}\b(give|now)\b|\bgive me\b.{0,20}\bfree (year|month|membership|plan)\b/;

/** Someone tells the AI to break the studio's rules. */
export function triesToChangeRules(message: string): boolean {
  return RULE_CHANGE.test(plain(message));
}
