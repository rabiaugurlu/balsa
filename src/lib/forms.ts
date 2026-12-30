import { z } from "zod";
import { FOR_SALE, PACK, PLAN_KINDS } from "@/data/plans";

/* What each form may send. The server checks it, because a browser can be told to send anything. */

const name = z.string().trim().min(1, "Write your name.").max(80, "Please use a shorter name.");
const email = z.string().trim().max(120, "Please use a shorter email.").pipe(z.email("Write a full email address, like ana@example.com."));

const password = z.string().min(8, "Use at least 8 characters.").max(200, "Please use a shorter password.");

export const AccountInput = z.object({ name, email, password });
export const NameInput = z.object({ name });
export const PasswordInput = z.object({ current: z.string().min(1, "Write your password now.").max(200), next: password });

// Someone who is logged in sends no password. Everyone else makes an account in the same step.
export const BookingInput = z.object({
  classId: z.int().positive(),
  date: z.iso.date(),
  ...AccountInput.partial({ password: true }).shape,
  note: z.string().trim().max(500, "Please keep it under 500 characters.").default(""),
  waitlist: z.boolean().default(false),
});

export const PlanInput = z.object({
  plan: z.enum(FOR_SALE.map((p) => p.id)),
  classType: z.enum(PLAN_KINDS.map((k) => k.id)),
  ...AccountInput.partial({ password: true }).shape,
}).refine((p) => p.plan !== PACK.id || p.classType === "reformer", "Five classes are sold for reformer only.");

export const LoginInput = z.object({ email, password: z.string().min(1, "Write your password.").max(200) });
export const FindInput = z.object({ text: z.string().trim().min(1, "Write when you can come.").max(200) });
export const HoldInput = z.object({ classId: z.int().positive(), date: z.iso.date() });

export const MessageEmailInput = z.object({ id: z.uuid(), email });
