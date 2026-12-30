/** One question to a model. `parts` is the data; the rules are only ever in `system`. */
export type Question = {
  task: string;
  model: string;
  system: string;
  parts: ({ text: string } | { audio: string; type: string })[];
  /** JSON Schema of the answer we want. */
  schema: object;
};

/**
 * The only contract between the app and any AI company. To change company, write one new file like gemini.ts.
 * It returns `unknown` on purpose: nothing trusts it until it is checked.
 */
export type Provider = (question: Question) => Promise<unknown>;
