"use client";

import { MoonIcon } from "./ui/icons";

/** Switches light and dark, and remembers the choice in this browser. */
export function ThemeToggle() {
  function flip() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private windows can block storage. The switch still works for this visit.
    }
  }

  return (
    <button type="button" onClick={flip} aria-label="Switch between light and dark" className="grid size-control place-items-center rounded-full">
      <MoonIcon />
    </button>
  );
}
