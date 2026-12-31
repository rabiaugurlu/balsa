import type { Provider } from "./provider";

export const askGemini: Provider = async ({ model, system, parts, schema }) => {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY!,
      },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [
          {
            role: "user",
            parts: parts.map((p) =>
              "text" in p
                ? { text: p.text }
                : { inlineData: { mimeType: p.type, data: p.audio } },
            ),
          },
        ],
        generationConfig: {
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
        },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
  const data = await response.json();
  // A model can send its thinking as an extra part. The answer is the last part with text.
  const texts: { text?: string; thought?: boolean }[] =
    data?.candidates?.[0]?.content?.parts ?? [];
  return JSON.parse(
    texts.findLast((p) => p.text && !p.thought)?.text ?? "null",
  );
};
