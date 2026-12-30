import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

function colours(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const light = colours(":root");
const dark = { ...light, ...colours(':root[data-theme="dark"]') };

/** The contrast formula from WCAG 2.2. */
function contrast(a: string, b: string): number {
  const light = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const TEXT = [
  ["ink", "page"], ["ink", "card"], ["ink", "sage"],
  ["muted", "page"], ["muted", "card"], ["muted", "sage"],
  ["on-action", "action"], ["on-action", "action-hover"],
  ["on-deep", "deep"], ["on-deep", "selected-deep"], ["on-deep-muted", "deep"],
  ["on-selected", "selected"], ["error", "page"], ["error", "card"],
  ["on-good", "good"], ["on-hot", "hot"], ["on-bad", "bad"],
];

describe.each([["light", light], ["dark", dark]])("%s theme", (_name, theme) => {
  it.each(TEXT)("%s on %s is readable (4.5 or more)", (front, back) => {
    expect(contrast(theme[front], theme[back])).toBeGreaterThanOrEqual(4.5);
  });
  it("shows where an input is (3 or more)", () => {
    expect(contrast(theme.field, theme.card)).toBeGreaterThanOrEqual(3);
  });
});
