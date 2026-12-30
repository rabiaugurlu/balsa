import type { Role } from "@/lib/db/calls";

/*
  Who may do what, written down once by a person. tests/rules.test.ts checks that the code says the same,
  and tests/e2e/staff.spec.ts tries every line of it, with every role, against the running site.
*/
const staff: Role[] = ["owner", "instructor"];

export const ACTIONS_FOR: Record<string, Role[]> = {
  "cancel-booking": ["member"], "pause-plan": ["member"], "delete-notes": ["member"], "change-name": ["member"], "change-password": ["member"],
  "draft-reply": staff, "answer-message": staff, "pass-message": staff, "report-answer": staff, "write-note": staff, "send-note": staff,
  "set-ai": ["owner"],
  "start-run": ["support"], "run-check": ["support"], publish: ["support"], undo: ["support"],
};

export const PAGES_FOR: Record<string, Role[]> = {
  "/my-classes": ["member"], "/account": ["member"],
  "/desk": staff, "/desk/after-class": staff, "/desk/today": staff, "/desk/ai-check": ["owner"], "/desk/settings": ["owner"],
  "/support": ["support"], "/support/model": ["support"], "/support/history": ["support"],
};

export const EMAILS: Record<Role, string> = { member: "ana@example.com", instructor: "lena@balsa.example", owner: "maya@balsa.example", support: "rabia@balsa.example" };
