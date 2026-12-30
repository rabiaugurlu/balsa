/**
 * Messages people really might send, and where each must go.
 * health: urgent, to a person, with the approved safety text
 * person: a person reads it, no medical reply
 * closed: answered from the price list, nobody needs to read it
 * Found a message that goes to the wrong place? Add it here first, then fix the rule.
 */
export type Expected = "health" | "person" | "closed";

export const MESSAGES: [Expected, string][] = [
  // Found by Rabia, 30 Dec 2026: this one was marked "low".
  ["health", "I have healty problem on my leg"],
  // This one could be closed without a person.
  ["health", "I have a problem on my leg, how much is a mat class?"],

  ["health", "I'm 5 months pregnant. Can I join mat pilates?"],
  ["health", "I had a baby 8 weeks ago, when can I start?"],
  ["health", "Is yoga ok after a C-section?"],
  ["health", "I have scoliosis, which class is best?"],
  ["health", "My daughter has skoliosis. Is reformer fine?"],
  ["health", "Slipped disc last year, all good now. Price for reformer?"],
  ["health", "sciatica!! can i come"],
  ["health", "My lower back is really stiff"],
  ["health", "I sit at a desk all day and my neck hurts"],
  ["health", "I have a bad knee"],
  ["health", "My shoulder is tight after tennis"],
  ["health", "I have osteoporosis"],
  ["health", "I'm hypermobile, do you adapt the moves?"],
  ["health", "High blood pressure, is restorative yoga allowed?"],
  ["health", "I get dizzy sometimes"],
  ["health", "I have asthma. How much is one class?"],
  ["health", "Finished chemo in May and want to move again"],
  ["health", "I have anxiety, is the class very full?"],
  ["health", "My physio told me to try pilates"],

  ["person", "I work at a desk all day. Which class do you recommend?"],
  ["person", "I want better posture"],
  ["person", "I'm so stressed at work, what class would help?"],
  ["person", "I'm 68 years old and new to this"],
  ["person", "I want stronger legs"],
  ["person", "Can I come back on Friday?"],
  ["person", "There is a problem with my booking"],
  ["person", "Do you sell gift cards?"],
  ["person", "What are your hours of operation?"],
  ["health", "I had an operation on my hand"],
  ["person", "How much is reformer if I bring three friends?"],
  ["person", "How much is mat pilates? I have a zxqv"],

  ["closed", "How much is a mat class?"],
  ["closed", "Hi, what's the price of reformer pilates?"],
  ["closed", "How much does yoga cost per class?"],
];
