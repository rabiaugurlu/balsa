import type { Slot } from "@/data/timetable";

/*
  Everything the site may ask the database, and nothing else. The SQL is in supabase/migrations.
  p_visit is the visitor's private copy of the studio. Every call that touches people needs it.
*/

export type Role = "member" | "instructor" | "owner" | "support";
export type Instructor = "maya" | "jonah" | "lena";
type Kind = Slot["kind"];

export type MyPage = {
  /** `line` is the place in the waitlist, or null when the spot is booked. */
  coming: { id: string; date: string; time: string; kind: Kind; instructor: Instructor; line: number | null; free: boolean }[];
  done: { date: string; kind: Kind; instructor: Instructor }[];
  /** Soonest to end first. `renewsOn` is only set for a monthly plan, and `total` and `used` are then about this month. */
  plans: { id: string; plan: string; classType: string; total: number; used: number; startsOn: string; endsOn: string; pausedUntil: string | null; renewsOn: string | null }[];
  /** Plans they asked for and the studio has not started yet. */
  asked: { name: string; due: string }[];
  note: { instructor: Instructor; date: string; text: string; withAi: boolean; nextClass: number | null; nextDate: string | null } | null;
};

export type DeskMessage = {
  id: string; channel: string; from_name: string; info: string; body: string; email: string | null;
  category: string; priority: string; reasons: string[]; status: "waiting" | "passed" | "answered" | "sent" | "blocked"; passed_to: string | null;
  auto_reply: string; ai_draft: string | null; reply: string | null;
  action: { title: string; detail: string; button: string; reply?: string } | null;
  reported: boolean; created_at: string; answered_at: string | null;
  events: { at: string; what: string }[];
};

export type DeskClass = {
  time: string; kind: Kind; instructor: Instructor; places: number; taken: number; waiting: number;
  people: { name: string; note: string | null; last: string | null }[];
};

export type ClassNote = {
  id: string; person_name: string; email: string; info: string; class_name: string; class_date: string;
  ai_draft: string | null; sent: string | null; for_instructor: string | null; next_class_id: number | null; next_date: string | null; reported: boolean;
};

export type Results = Record<string, { ok: boolean; ms: number }>;
export type Run = { id: string; model: string; instructions: string; results: Results; finished_at: string | null };
type AiNumbers = { minutes: number | null; aiMs: number | null; corrections: { title: string; draft: string; sent: string }[] };
export type Issue = { id: string; topic: string; question: string; answer: string; expected: string; reported_by: string; status: "open" | "live"; created_at: string };
export type Version = { id: string; title: string; model: string; passed: number; published_by: string; live: boolean; created_at: string };

/** One message in the visitor's own panel. `needsEmail`: a person will answer and we don't know where to. */
export type ChatMessage = { id: string; body: string; autoReply: string; reply: string | null; waiting: boolean; needsEmail: boolean };

/** What a plan request carries, so that the desk can start it with one yes. */
export type PlanAction = { plan: string; name: string; classType: string; total: number; monthly: boolean; daysAhead: number; lasts: string; due: string; title: string; detail: string; button: string; reply: string };

type Call<Args, Row> = { args: Args; row: Row };
type Visit = { p_visit: string };

export type Calls = {
  use_visit: Call<{ p_visit: string | null }, { id: string }>;
  delete_visit: Call<Visit, { deleted: boolean }>;
  fill_visit: Call<Visit, { filled: boolean }>;
  take_turn: Call<{ p_key: string; p_limit: number; p_seconds: number }, { allowed: boolean }>;

  open_classes: Call<{ p_days: number; p_visit: string | null; p_member: string | null }, Slot>;
  book_class: Call<
    Visit & { p_class: number; p_date: string; p_name: string; p_email: string; p_note: string; p_waitlist: boolean; p_member: string | null },
    { status: "booked" | "waitlist" | "full" | "already" | "free_used" | "closed"; place: number | null }
  >;
  cancel_booking: Call<Visit & { p_id: string; p_email: string }, { status: "cancelled" | "charged" | "not_found" }>;
  hold_class: Call<Visit & { p_class: number; p_date: string }, { status: "held" | "full"; expires_at: string | null }>;
  release_hold: Call<Visit, { released: boolean }>;
  request_plan: Call<Visit & { p_name: string; p_email: string; p_by_member: boolean; p_body: string; p_reply: string; p_action: PlanAction }, { id: string }>;

  find_login: Call<{ p_email: string; p_visit: string | null }, { id: string; password_hash: string }>;
  create_account: Call<Visit & { p_name: string; p_email: string; p_password_hash: string }, { id: string }>;
  start_session: Call<Visit & { p_token_hash: string; p_person: string }, { expires_at: string }>;
  read_session: Call<{ p_token_hash: string }, { id: string; name: string; email: string; role: Role; instructor: Instructor | null; visit: string; ai_on: boolean; own: boolean }>;
  change_name: Call<Visit & { p_person: string; p_name: string }, { changed: boolean }>;
  change_password: Call<Visit & { p_person: string; p_password_hash: string; p_keep_token_hash: string }, { changed: boolean }>;
  end_session: Call<{ p_token_hash: string }, { ended: boolean }>;
  my_page: Call<Visit & { p_email: string }, { data: MyPage }>;
  pause_plan: Call<Visit & { p_email: string; p_plan: string }, { paused_until: string }>;
  delete_notes: Call<Visit & { p_email: string }, { deleted: number }>;

  save_message: Call<
    Visit & { p_body: string; p_category: string; p_priority: string; p_status: string; p_reasons: string[]; p_reply: string; p_name: string | null; p_email: string | null },
    { id: string; email: string | null }
  >;
  add_message_email: Call<Visit & { p_id: string; p_email: string }, { saved: boolean }>;
  my_messages: Call<Visit & { p_member: string | null }, ChatMessage>;
  desk_messages: Call<Visit, { data: DeskMessage }>;
  save_draft: Call<Visit & { p_id: string; p_draft: string }, { saved: boolean }>;
  answer_message: Call<Visit & { p_id: string; p_reply: string; p_who: string }, { status: "sent" | "already" | "full" | "gone" | "not_found" }>;
  pass_message: Call<Visit & { p_id: string; p_to: string; p_who: string }, { passed: boolean }>;
  desk_today: Call<Visit & { p_instructor: string | null }, { data: DeskClass }>;
  desk_notes: Call<Visit & { p_instructor: string | null }, ClassNote>;
  send_note: Call<
    Visit & { p_id: string; p_instructor: string | null; p_draft: string | null; p_text: string; p_for_instructor: string; p_class: number | null; p_date: string | null },
    { sent: boolean }
  >;

  set_ai: Call<Visit & { p_on: boolean }, { ai_on: boolean }>;
  ai_is_on: Call<Visit, { ai_on: boolean }>;
  log_ai_call: Call<{ p_task: string; p_model: string; p_ms: number; p_ok: boolean }, { logged: boolean }>;
  ai_numbers: Call<Visit, { data: AiNumbers }>;
  start_run: Call<Visit & { p_model: string; p_instructions: string }, { id: string }>;
  add_result: Call<Visit & { p_run: string; p_test: string; p_ok: boolean; p_ms: number; p_total: number }, { finished: boolean }>;
  read_run: Call<Visit & { p_run: string }, Run>;
  last_run: Call<{ p_model: string; p_instructions: string }, Run>;
  report_answer: Call<Visit & { p_message: string; p_topic: string; p_expected: string; p_who: string }, { id: string }>;
  support_issues: Call<Visit, Issue>;
  current_version: Call<Visit, { id: string; model: string; instructions: string }>;
  publish_version: Call<
    Visit & { p_issue: string | null; p_title: string; p_model: string; p_instructions: string; p_passed: number; p_who: string },
    { id: string }
  >;
  undo_version: Call<Visit, { id: string }>;
  version_history: Call<Visit, Version>;
};

export type Database = { call<Name extends keyof Calls>(name: Name, args: Calls[Name]["args"]): Promise<Calls[Name]["row"][]> };
