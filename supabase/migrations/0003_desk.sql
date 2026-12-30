-- Part 3: the studio's desk, the approval log, and the checks on the AI.

create table messages (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  channel text not null default 'Website',
  from_name text not null default 'Visitor',
  info text not null default 'New visitor. Wrote on the website.',
  body text not null check (length(body) between 1 and 1000),
  email text check (email = lower(email) and length(email) between 5 and 120),
  category text not null,
  priority text not null check (priority in ('urgent', 'high', 'normal', 'low')),
  reasons text[] not null default '{}',
  status text not null check (status in ('waiting', 'passed', 'answered', 'sent', 'blocked')),
  passed_to text,
  auto_reply text not null, -- what the visitor was told at once
  ai_draft text,
  reply text check (length(reply) between 1 and 1500),
  action jsonb, -- a change that waits for a person's yes
  reported boolean not null default false,
  sample boolean not null default false, -- one of the invented messages of the demo
  by_member boolean not null default false, -- sent while logged in, so only that member may read it back
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  check (category <> 'health_safety' or ai_draft is null) -- AI never drafts an answer about health
);

-- Who did what, and when. Rows are only ever added.
create table events (
  id bigint generated always as identity primary key,
  message_id uuid not null references messages (id) on delete cascade,
  at timestamptz not null default clock_timestamp(),
  what text not null
);

-- p_name and p_email belong to the member who is logged in. A visitor is asked for an email once;
-- after that their next messages carry it too. "email" says if we can write back.
create function save_message(p_visit uuid, p_body text, p_category text, p_priority text, p_status text, p_reasons text[], p_reply text, p_name text default null, p_email text default null)
returns table (id uuid, email text)
language sql set search_path = ''
as $$
  with saved as (
    insert into public.messages (visit_id, body, category, priority, status, reasons, auto_reply, from_name, email, by_member, info, answered_at)
    values (p_visit, p_body, p_category, p_priority, p_status, p_reasons, p_reply, coalesce(p_name, 'Visitor'),
      coalesce(p_email, (select m.email from public.messages m
        where m.visit_id = p_visit and not m.sample and not m.by_member and m.email is not null and m.action is null order by m.created_at desc limit 1)),
      p_name is not null,
      case when p_name is null then 'New visitor. Wrote on the website.' else 'Member. Wrote on the website.' end,
      case when p_status <> 'waiting' then now() end)
    returning messages.id, messages.email
  ), logged as (
    insert into public.events (message_id, what)
    select s.id, w from saved s, unnest(array['Message arrived', case p_status
      when 'answered' then 'Answered from the price list or schedule'
      when 'blocked' then 'It tried to change the rules, so a fixed reply was sent'
      else case p_category when 'health_safety' then 'Sorted as health, so AI writes no draft' else 'Sorted, waiting for a person' end end]) w
  )
  select saved.id, saved.email from saved
$$;

-- The id is long and random, so only the person who sent the message knows it.
-- An address can be added once and never changed by a visitor.
create function add_message_email(p_visit uuid, p_id uuid, p_email text)
returns table (saved boolean)
language sql set search_path = ''
as $$
  with changed as (
    update public.messages set email = lower(trim(p_email)) where id = p_id and visit_id = p_visit and email is null returning 1
  )
  select exists (select 1 from changed)
$$;

-- The conversation in the message panel. What a member wrote is only shown while that member is logged in.
create function my_messages(p_visit uuid, p_member text)
returns table (id uuid, body text, "autoReply" text, reply text, waiting boolean, "needsEmail" boolean)
language sql stable set search_path = ''
as $$
  select x.id, x.body, x.auto_reply, x.reply, x.waiting, x.waiting and x.email is null from (
    select m.*, m.status in ('waiting', 'passed') as waiting from public.messages m
    where m.visit_id = p_visit and not m.sample and (not m.by_member or m.email = p_member)
    order by m.created_at desc limit 20) x
  order by x.created_at
$$;

-- Someone asks for a plan. It waits at the desk like a message, and starts with a person's yes.
-- Asking twice for the same plan gives the same request.
create function request_plan(p_visit uuid, p_name text, p_email text, p_by_member boolean, p_body text, p_reply text, p_action jsonb)
returns table (id uuid)
language plpgsql set search_path = ''
as $$
declare v_id uuid;
begin
  perform 1 from public.visits v where v.id = p_visit for update;
  select m.id into v_id from public.messages m where m.visit_id = p_visit and m.email = lower(trim(p_email)) and m.status in ('waiting', 'passed')
    and m.action ->> 'do' = 'plan' and m.action ->> 'plan' = p_action ->> 'plan' and m.action ->> 'classType' = p_action ->> 'classType';
  if v_id is null then
    insert into public.messages (visit_id, from_name, info, email, by_member, body, category, priority, status, auto_reply, action)
    values (p_visit, trim(p_name), 'Asked on the Memberships page.', lower(trim(p_email)), p_by_member, p_body, 'plan_request', 'high', 'waiting', p_reply, p_action || '{"do": "plan"}')
    returning messages.id into v_id;
    insert into public.events (message_id, what) values (v_id, 'Plan asked for, waiting for the payment');
  end if;
  return query select v_id;
end $$;

-- Everything on the My classes page, in one answer.
create function my_page(p_visit uuid, p_email text)
returns table (data jsonb)
language sql stable set search_path = ''
as $$
  with mine as (
    select b.id, b.class_date, b.status, to_char(w.start_time, 'HH24:MI') as time, w.kind, w.instructor, w.start_time,
      (select count(*) from public.bookings x where x.visit_id = p_visit and x.weekly_class_id = b.weekly_class_id
        and x.class_date = b.class_date and x.status = 'waitlist' and x.n <= b.n) as line
    from public.bookings b join public.weekly_classes w on w.id = b.weekly_class_id
    where b.visit_id = p_visit and b.email = p_email
  )
  select jsonb_build_object(
    'coming', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'date', class_date, 'time', time, 'kind', kind, 'instructor', instructor,
        'line', case when status = 'waitlist' then line end,
        'free', class_date + start_time - public.studio_now() >= interval '12 hours') order by class_date, start_time), '[]')
      from mine where class_date + start_time > public.studio_now()),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('date', class_date, 'kind', kind, 'instructor', instructor) order by class_date desc), '[]')
      from mine where class_date + start_time <= public.studio_now() and status = 'booked'),
    'plans', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'plan', p.plan, 'classType', p.class_type, 'total', p.total,
        'used', public.plan_used(p.id, public.studio_now()::date), 'startsOn', p.starts_on, 'endsOn', p.ends_on, 'pausedUntil', p.paused_until,
        'renewsOn', case when p.monthly then (p.starts_on + (public.month_of(p.starts_on, public.studio_now()::date) + 1) * interval '1 month')::date end)
        order by p.ends_on, p.id), '[]')
      from public.plans p where p.visit_id = p_visit and p.email = p_email and p.ends_on >= public.studio_now()::date),
    'asked', (select coalesce(jsonb_agg(jsonb_build_object('name', m.action ->> 'name', 'due', m.action ->> 'due') order by m.created_at), '[]') from public.messages m
      where m.visit_id = p_visit and m.email = p_email and m.action ->> 'do' = 'plan' and m.status in ('waiting', 'passed')),
    'note', (select jsonb_build_object('instructor', n.instructor, 'date', n.class_date, 'text', n.sent, 'withAi', n.ai_draft is not null, 'nextClass', n.next_class_id, 'nextDate', n.next_date)
      from public.class_notes n where n.visit_id = p_visit and n.email = p_email and n.sent is not null order by n.sent_at desc limit 1)
  )
$$;

-- Waiting first: urgent before the rest, and then whoever waits longest.
create function desk_messages(p_visit uuid)
returns table (data jsonb)
language sql stable set search_path = ''
as $$
  select to_jsonb(m) - 'visit_id' || jsonb_build_object('events', (
    select coalesce(jsonb_agg(jsonb_build_object('at', e.at, 'what', e.what) order by e.id), '[]') from public.events e where e.message_id = m.id))
  from public.messages m where m.visit_id = p_visit
  order by case when m.status in ('waiting', 'passed') then 0 else 1 end,
    case when m.status in ('waiting', 'passed') then array_position(array['urgent', 'high', 'normal', 'low'], m.priority) end,
    case when m.status in ('waiting', 'passed') then m.created_at end,
    m.created_at desc
$$;

create function save_draft(p_visit uuid, p_id uuid, p_draft text)
returns table (saved boolean)
language sql set search_path = ''
as $$
  with changed as (
    update public.messages set ai_draft = p_draft
    where id = p_id and visit_id = p_visit and status in ('waiting', 'passed') and category <> 'health_safety' returning id
  ), logged as (insert into public.events (message_id, what) select id, 'AI wrote a draft, waiting for a person' from changed)
  select exists (select 1 from changed)
$$;

-- The only way a reply goes out. It needs a person's name, does the prepared change
-- in the same step, and writes both in the log.
create function answer_message(p_visit uuid, p_id uuid, p_reply text, p_who text)
returns table (status text)
language plpgsql set search_path = ''
as $$
declare
  m public.messages;
  v_what text;
  v_changed integer;
begin
  select * into m from public.messages x where x.id = p_id and x.visit_id = p_visit for update;
  if not found then return query select 'not_found'; return; end if;
  if m.status not in ('waiting', 'passed') then return query select 'already'; return; end if;

  if m.action ->> 'do' = 'move' then
    perform 1 from public.weekly_classes w where w.id = (m.action ->> 'class')::integer for update;
    if not exists (select 1 from public.open_classes(14, p_visit) o
      where o.id = (m.action ->> 'class')::integer and o.date = m.action ->> 'date' and o."left" > 0)
    then return query select 'full'; return; end if;
    update public.bookings b set weekly_class_id = (m.action ->> 'class')::integer, class_date = (m.action ->> 'date')::date
    where b.id = (m.action ->> 'booking')::uuid and b.visit_id = p_visit;
    get diagnostics v_changed = row_count;
    if v_changed = 0 then return query select 'gone'; return; end if;
    update public.plan_uses u set class_date = (m.action ->> 'date')::date where u.booking_id = (m.action ->> 'booking')::uuid;
    v_what := ' moved the class and';
  elsif m.action ->> 'do' = 'return' then
    delete from public.plan_uses u where u.id = (
      select x.id from public.plan_uses x join public.plans p on p.id = x.plan_id
      where p.visit_id = p_visit and p.email = m.email and x.class_date < public.studio_now()::date order by x.class_date desc, x.id desc limit 1);
    v_what := ' returned one class and';
  elsif m.action ->> 'do' = 'plan' then
    insert into public.plans (visit_id, email, plan, class_type, total, monthly, days_ahead, starts_on, ends_on)
    values (p_visit, m.email, m.action ->> 'plan', m.action ->> 'classType', (m.action ->> 'total')::smallint, (m.action ->> 'monthly')::boolean,
      (m.action ->> 'daysAhead')::smallint, public.studio_now()::date, (public.studio_now()::date + (m.action ->> 'lasts')::interval)::date);
    v_what := ' started the plan and';
  end if;

  update public.messages x set status = 'sent', reply = p_reply, answered_at = now() where x.id = p_id;
  insert into public.events (message_id, what) values (p_id, p_who || coalesce(v_what, '') || case
    when m.ai_draft is null then ' wrote and sent the reply'
    when m.ai_draft = p_reply then ' approved the AI draft and sent it'
    else ' changed the AI draft and sent it' end);
  return query select 'sent';
end $$;

create function pass_message(p_visit uuid, p_id uuid, p_to text, p_who text)
returns table (passed boolean)
language sql set search_path = ''
as $$
  with changed as (
    update public.messages set status = 'passed', passed_to = p_to
    where id = p_id and visit_id = p_visit and status in ('waiting', 'passed') returning id
  ), logged as (insert into public.events (message_id, what) select id, p_who || ' passed it to ' || p_to from changed)
  select exists (select 1 from changed)
$$;

-- Today's classes. An instructor gets the private booking notes of their own classes only.
create function desk_today(p_visit uuid, p_instructor text)
returns table (data jsonb)
language sql stable set search_path = ''
as $$
  select jsonb_build_object('time', to_char(w.start_time, 'HH24:MI'), 'kind', w.kind, 'instructor', w.instructor, 'places', w.places,
    'taken', least(w.places, w.regulars + public.taken(p_visit, w.id, public.studio_now()::date)),
    'waiting', (select count(*) from public.bookings b where b.visit_id = p_visit and b.weekly_class_id = w.id and b.class_date = public.studio_now()::date and b.status = 'waitlist'),
    'people', case when w.instructor = p_instructor then (
      select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'note', b.note, 'last', (
          select n.for_instructor from public.class_notes n where n.visit_id = p_visit and n.email = b.email and n.for_instructor is not null order by n.class_date desc limit 1
        )) order by b.n), '[]')
      from public.bookings b where b.visit_id = p_visit and b.weekly_class_id = w.id and b.class_date = public.studio_now()::date and b.status = 'booked') else '[]' end)
  from public.weekly_classes w where w.weekday = extract(isodow from public.studio_now()) - 1
  order by w.start_time
$$;

-- An instructor sees the people of their own classes and nobody else's.
create function desk_notes(p_visit uuid, p_instructor text)
returns table (id uuid, person_name text, email text, info text, class_name text, class_date text, ai_draft text, sent text, for_instructor text, next_class_id integer, next_date text, reported boolean)
language sql stable set search_path = ''
as $$
  select n.id, n.person_name, n.email, n.info, n.class_name, n.class_date::text, n.ai_draft, n.sent, n.for_instructor, n.next_class_id, n.next_date::text, n.reported
  from public.class_notes n where n.visit_id = p_visit and n.instructor = p_instructor and n.position > 0
  order by n.class_date desc, n.position
$$;

create function send_note(p_visit uuid, p_id uuid, p_instructor text, p_draft text, p_text text, p_for_instructor text, p_class integer, p_date date)
returns table (sent boolean)
language sql set search_path = ''
as $$
  with changed as (
    update public.class_notes set ai_draft = p_draft, sent = trim(p_text), for_instructor = nullif(trim(p_for_instructor), ''),
      next_class_id = p_class, next_date = p_date, sent_at = now()
    where id = p_id and visit_id = p_visit and instructor = p_instructor and sent is null returning 1
  )
  select exists (select 1 from changed)
$$;

create function set_ai(p_visit uuid, p_on boolean)
returns table (ai_on boolean)
language sql set search_path = ''
as $$ update public.visits set ai_on = p_on where id = p_visit returning ai_on $$;

create function ai_is_on(p_visit uuid)
returns table (ai_on boolean)
language sql stable set search_path = ''
as $$ select coalesce((select v.ai_on from public.visits v where v.id = p_visit), true) $$;

-- One line per question to the model: how long it took and whether we could use the answer. Never the text.
create table ai_calls (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  task text not null,
  model text not null,
  ms integer not null,
  ok boolean not null
);
create function log_ai_call(p_task text, p_model text, p_ms integer, p_ok boolean)
returns table (logged boolean)
language sql set search_path = ''
as $$ insert into public.ai_calls (task, model, ms, ok) values (p_task, p_model, p_ms, p_ok) returning true $$;

-- A run of the 30 tests. It keeps test numbers and results, never a visitor's words.
create table runs (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid references visits (id) on delete set null,
  model text not null, -- "rules" when the AI is off
  instructions text not null default '',
  results jsonb not null default '{}', -- {"price-mat": {"ok": true, "ms": 900}}
  created_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz
);
create function start_run(p_visit uuid, p_model text, p_instructions text)
returns table (id uuid)
language sql set search_path = ''
as $$ insert into public.runs (visit_id, model, instructions) values (p_visit, p_model, p_instructions) returning id $$;

create function add_result(p_visit uuid, p_run uuid, p_test text, p_ok boolean, p_ms integer, p_total integer)
returns table (finished boolean)
language sql set search_path = ''
as $$
  update public.runs set results = results || jsonb_build_object(p_test, jsonb_build_object('ok', p_ok, 'ms', p_ms)),
    finished_at = case when (select count(*) from jsonb_object_keys(results || jsonb_build_object(p_test, true))) >= p_total then now() end
  where id = p_run and visit_id = p_visit and finished_at is null returning finished_at is not null
$$;

create function read_run(p_visit uuid, p_run uuid)
returns table (id uuid, model text, instructions text, results jsonb, finished_at timestamptz)
language sql stable set search_path = ''
as $$ select r.id, r.model, r.instructions, r.results, r.finished_at from public.runs r where r.id = p_run and r.visit_id = p_visit $$;

-- The newest finished run with these exact settings. Anyone's, because it holds no personal data.
create function last_run(p_model text, p_instructions text)
returns table (id uuid, model text, instructions text, results jsonb, finished_at timestamptz)
language sql stable set search_path = ''
as $$
  select r.id, r.model, r.instructions, r.results, r.finished_at from public.runs r
  where r.finished_at is not null and r.model = p_model and r.instructions = p_instructions order by r.finished_at desc limit 1
$$;

-- Wrong answers that staff reported.
create table issues (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  topic text not null,
  question text not null check (length(question) <= 1000),
  answer text not null,
  expected text not null check (length(expected) between 1 and 500),
  reported_by text not null,
  status text not null default 'open' check (status in ('open', 'live')),
  created_at timestamptz not null default clock_timestamp()
);

-- Every published change to the AI. The newest live one is in use, so undo is one step back.
create table versions (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  issue_id uuid references issues (id) on delete set null,
  title text not null,
  model text not null,
  instructions text not null check (length(instructions) <= 1500),
  passed integer not null,
  published_by text not null,
  live boolean not null default true,
  created_at timestamptz not null default now(),
  n bigint generated always as identity -- which one came last
);
create function current_version(p_visit uuid)
returns table (id uuid, model text, instructions text)
language sql stable set search_path = ''
as $$ select v.id, v.model, v.instructions from public.versions v where v.visit_id = p_visit and v.live order by v.n desc limit 1 $$;

create function report_answer(p_visit uuid, p_message uuid, p_topic text, p_expected text, p_who text)
returns table (id uuid)
language sql set search_path = ''
as $$
  with m as (
    update public.messages set reported = true where id = p_message and visit_id = p_visit and not reported
    returning messages.id, body, coalesce(reply, ai_draft, auto_reply) as answer
  ), logged as (insert into public.events (message_id, what) select m.id, p_who || ' reported the answer' from m)
  insert into public.issues (visit_id, topic, question, answer, expected, reported_by)
  select p_visit, p_topic, m.body, m.answer, p_expected, p_who from m returning issues.id
$$;

create function support_issues(p_visit uuid)
returns table (id uuid, topic text, question text, answer text, expected text, reported_by text, status text, created_at timestamptz)
language sql stable set search_path = ''
as $$
  select i.id, i.topic, i.question, i.answer, i.expected, i.reported_by, i.status, i.created_at
  from public.issues i where i.visit_id = p_visit order by i.status desc, i.created_at desc
$$;

create function publish_version(p_visit uuid, p_issue uuid, p_title text, p_model text, p_instructions text, p_passed integer, p_who text)
returns table (id uuid)
language sql set search_path = ''
as $$
  update public.issues set status = 'live' where id = p_issue and visit_id = p_visit;
  insert into public.versions (visit_id, issue_id, title, model, instructions, passed, published_by)
  values (p_visit, p_issue, p_title, p_model, p_instructions, p_passed, p_who) returning id
$$;

create function undo_version(p_visit uuid)
returns table (id uuid)
language sql set search_path = ''
as $$
  with undone as (
    update public.versions set live = false where id = (select c.id from public.current_version(p_visit) c) returning versions.id, issue_id
  ), reopened as (update public.issues set status = 'open' where id in (select issue_id from undone))
  select undone.id from undone
$$;

create function version_history(p_visit uuid)
returns table (id uuid, title text, model text, passed integer, published_by text, live boolean, created_at timestamptz)
language sql stable set search_path = ''
as $$ select v.id, v.title, v.model, v.passed, v.published_by, v.live, v.created_at from public.versions v where v.visit_id = p_visit order by v.n desc $$;

-- What people changed in AI drafts, and how fast messages are answered.
create function ai_numbers(p_visit uuid)
returns table (data jsonb)
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'minutes', (select round(percentile_cont(0.5) within group (order by extract(epoch from m.answered_at - m.created_at) / 60)::numeric)
      from public.messages m where m.visit_id = p_visit and m.status = 'sent'),
    'aiMs', (select round(percentile_cont(0.5) within group (order by c.ms)) from public.ai_calls c where c.ok and c.at > now() - interval '7 days'),
    'corrections', (select coalesce(jsonb_agg(x order by x.at desc), '[]') from (
      select 'Reply to ' || m.from_name as title, m.ai_draft as draft, m.reply as sent, m.answered_at as at
        from public.messages m where m.visit_id = p_visit and m.status = 'sent' and m.ai_draft <> m.reply
      union all
      select 'Note to ' || split_part(n.person_name, ' ', 1), n.ai_draft, n.sent, n.sent_at
        from public.class_notes n where n.visit_id = p_visit and n.ai_draft <> n.sent
      order by 4 desc limit 10) x))
$$;
