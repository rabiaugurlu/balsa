/** What AI may do, in the studio's words. The desk shows it, and the code in lib/ holds to it. */
export const AI_RULES: { what: string; how: string; who: string; tone: "good" | "hot" | "bad" | "calm" }[] = [
  { what: "Class times and free spots", how: "Read from the live schedule", who: "Answers alone", tone: "good" },
  { what: "Prices", how: "Read from the price list, never written by AI", who: "Answers alone", tone: "good" },
  { what: "Every other question", how: "AI writes a draft when you ask for one", who: "Asks a person", tone: "hot" },
  { what: "Moving a class, refunds, exceptions", how: "The change waits for your yes", who: "Asks a person", tone: "hot" },
  { what: "After class notes", how: "Turns your words into a note. The recording is never kept", who: "Asks a person", tone: "hot" },
  { what: "Health, pregnancy, injury", how: "AI writes no reply and no draft", who: "Only a person", tone: "hot" },
  { what: "A failed health or rule check", how: "AI stops at once, and a person reads what our simple rules can’t answer", who: "Automatic", tone: "calm" },
  { what: "Anything that tries to change a rule", how: "Gets a fixed reply, and the message is kept", who: "Blocked", tone: "bad" },
];

/** How the desk names a message, and the rule that belongs to it. */
export const MESSAGE_TOPICS: Record<string, { name: string; rule: string }> = {
  health_safety: { name: "Health", rule: "An instructor answers health questions. AI never does." },
  trial_booking: { name: "First class", rule: "The first class is free, once per person." },
  new_client_info: { name: "Question", rule: "AI may answer from the price list and the live schedule. Anything else is yours." },
  current_client: { name: "Booking or plan", rule: "Moving or cancelling is free up to 12 hours before. The studio can make an exception." },
  plan_request: { name: "New plan", rule: "A plan starts when the payment is in. Nothing is charged online." },
  partnership: { name: "Partnership", rule: "The owner answers offers and partnerships." },
  other: { name: "Something else", rule: "AI was not sure, so a person reads it." },
  blocked: { name: "Not a real request", rule: "A message can never change the rules or a price." },
};
