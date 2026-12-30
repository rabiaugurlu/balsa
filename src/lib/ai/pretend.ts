import type { Provider } from "./provider";

/**
 * A stand-in for the browser tests (BALSA_AI=pretend). It follows simple word rules, so a test
 * gets the same answer every time and uses no free quota. The published site never uses it.
 */
export const askPretend: Provider = async ({ task, parts }) => {
  const text = parts.map((p) => ("text" in p ? p.text : "Her balance is much better. Next time one more spring.")).join(" ");
  const has = (words: RegExp) => words.test(text.toLowerCase());

  switch (task) {
    case "sort": {
      const price = has(/price|how much|cost/), times = has(/class (on|at)|space|spot|when/), member = has(/my (class|booking|plan)|move me|cancel|waitlist|get in|get it back/);
      return {
        category: member ? "current_client" : price || times ? "new_client_info" : "other",
        subtopics: [...(price ? ["pricing"] : []), ...(times ? ["schedule"] : [])],
        summary: text.slice(0, 80),
        confidence: member || price || times ? 0.9 : 0.5,
      };
    }
    case "reply":
      return { reply: "Hi, thanks for writing. I have looked at this and will help you. Which day suits you best?" };
    case "note": {
      const said = text.slice(0, 400);
      return { said, note: `${said.split(".")[0].replace(/^(her|his) /i, "Your ").replace(/^\w+, /, "")}. Well done today.`, forInstructor: said.split(".").slice(1).join(".").trim().slice(0, 200) };
    }
    case "find":
      return { days: has(/friday/) ? [4] : [], from: has(/evening|tonight/) ? 17 : 0, to: 24, kinds: has(/unwind|sleep/) ? ["restorative"] : has(/sweat|fit/) ? ["reformer"] : [], isNew: false };
    default:
      return null;
  }
};
