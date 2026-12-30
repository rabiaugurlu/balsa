-- Part 1: visits, the weekly timetable and booking.
-- Every rule that must never break lives here, so no bug in the website can break it.

-- This is a public demo, so every visitor works in a private copy of the studio.
-- Nobody can read what someone else typed, and deleting one row here deletes all of it.
create table visits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  filled boolean not null default false, -- true once the sample people are in
  ai_on boolean not null default true    -- the studio's off switch for AI
);

create table weekly_classes (
  id integer generated always as identity primary key,
  weekday smallint not null check (weekday between 0 and 6), -- 0 is Monday
  start_time time not null,
  kind text not null check (kind in ('first', 'reformer', 'mat', 'slow-flow', 'restorative')),
  instructor text not null check (instructor in ('maya', 'jonah', 'lena')),
  level text not null check (level in ('All levels', 'Beginner', 'Intermediate', 'Advanced')),
  places smallint not null check (places > 0),
  -- Members who come to this class every week. Their places are never on sale.
  regulars smallint not null default 0 check (regulars >= 0 and regulars <= places),
  unique (weekday, start_time, instructor) -- nobody teaches two classes at once
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  weekly_class_id integer not null references weekly_classes (id),
  class_date date not null,
  status text not null check (status in ('booked', 'waitlist')),
  is_free_class boolean not null,
  by_member boolean not null default false, -- booked while logged in, so a plan may pay
  name text not null check (length(name) between 1 and 80),
  email text not null check (email = lower(email) and length(email) between 5 and 120),
  note text check (length(note) <= 500), -- can hold health details, so only the instructor may see it
  -- An invented person of the demo. They are some of the "regulars", so they take no extra place:
  -- a spot that a visitor saw as free must not disappear when the demo people arrive.
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  -- The order in the waitlist. A clock can give two people the same moment, a counter can't.
  n bigint generated always as identity,
  unique (visit_id, weekly_class_id, class_date, email) -- one place per person in a class
);
-- One free class per person, ever.
create unique index bookings_one_free_class on bookings (visit_id, email) where is_free_class;

-- A bought number of classes: a plan, or a pack of five. It starts when the studio has the money.
create table plans (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  email text not null check (email = lower(email)),
  plan text not null, -- the id in src/data/plans.ts
  class_type text not null,
  total smallint not null check (total > 0), -- for a monthly plan: the classes of one month
  monthly boolean not null default false,
  days_ahead smallint not null default 7,
  starts_on date not null,
  ends_on date not null,
  paused_until date
);

-- One line for every class a plan paid. What is left is always counted, so it can't drift.
create table plan_uses (
  id bigint generated always as identity primary key,
  plan_id uuid not null references plans (id) on delete cascade,
  booking_id uuid references bookings (id) on delete set null, -- empty after a late cancel: the class stays used
  class_date date not null
);

-- A spot an assistant keeps for five minutes while its person decides. One per visit.
create table holds (
  visit_id uuid primary key references visits (id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  weekly_class_id integer not null references weekly_classes (id),
  class_date date not null,
  expires_at timestamptz not null default now() + interval '5 minutes'
);

-- "Now" on the clock in the studio, wherever the server is.
create function studio_now() returns timestamp
language sql stable set search_path = ''
as $$ select now() at time zone 'America/Los_Angeles' $$;

-- Gives back this visit, or starts a new one. Visits older than a week are deleted here.
create function use_visit(p_visit uuid)
returns table (id uuid)
language plpgsql set search_path = ''
as $$
begin
  return query select v.id from public.visits v where v.id = p_visit;
  if found then return; end if;
  delete from public.visits v where v.created_at < now() - interval '7 days';
  return query insert into public.visits default values returning visits.id;
end $$;

create function delete_visit(p_visit uuid)
returns table (deleted boolean)
language sql set search_path = ''
as $$
  with gone as (delete from public.visits where id = p_visit returning 1) select exists (select 1 from gone)
$$;

-- How many days ahead this member may book: as far as their best plan allows. Everyone else has a week.
create function days_ahead(p_visit uuid, p_member text) returns integer
language sql stable set search_path = ''
as $$
  select coalesce((select max(p.days_ahead) from public.plans p
    where p.visit_id = p_visit and p.email = p_member and p.ends_on >= public.studio_now()::date), 7)
$$;

-- 0 in the first month after p_start, 1 in the second, and so on.
create function month_of(p_start date, p_date date) returns integer
language sql immutable set search_path = ''
as $$ select (extract(year from age(p_date, p_start)) * 12 + extract(month from age(p_date, p_start)))::integer $$;

-- The classes a plan has already paid. A monthly plan starts again every month,
-- so only the month that holds p_date counts.
create function plan_used(p_plan uuid, p_date date) returns integer
language sql stable set search_path = ''
as $$
  select count(*)::integer from public.plan_uses u join public.plans p on p.id = u.plan_id
  where p.id = p_plan and (not p.monthly or public.month_of(p.starts_on, u.class_date) = public.month_of(p.starts_on, p_date))
$$;

-- The plan that pays for a class, and how many classes it still has. The one that ends first goes first.
-- The schedule shows this answer and the booking uses it, so the two can never disagree.
create function plan_for(p_visit uuid, p_email text, p_kind text, p_date date)
returns table (id uuid, "left" integer)
language sql stable set search_path = ''
as $$
  select p.id, p.total - public.plan_used(p.id, p_date) from public.plans p
  where p.visit_id = p_visit and p.email = p_email and p_kind <> 'first'
    and p_date between p.starts_on and p.ends_on
    and (p.paused_until is null or p.paused_until < p_date)
    and (p.class_type = 'reformer' or p_kind <> 'reformer')
    and p.total > public.plan_used(p.id, p_date)
  order by p.ends_on, p.id limit 1
$$;

create function taken(p_visit uuid, p_class integer, p_date date) returns integer
language sql stable set search_path = ''
as $$
  select ((select count(*) from public.bookings b
    where b.visit_id = p_visit and b.weekly_class_id = p_class and b.class_date = p_date and b.status = 'booked' and not b.sample)
  + (select count(*) from public.holds h
    where h.visit_id = p_visit and h.weekly_class_id = p_class and h.class_date = p_date and h.expires_at > now()))::integer
$$;

-- Every class of the next p_days days that has not started yet, with its free places.
-- "fromPlan" is how many classes are left on the plan of this member that would pay, or null.
create function open_classes(p_days integer, p_visit uuid default null, p_member text default null)
returns table (id integer, date text, day integer, "time" text, kind text, instructor text, level text, places integer, "left" integer, bookable boolean, "fromPlan" integer)
language sql stable set search_path = ''
as $$
  select c.id, to_char(d.day, 'YYYY-MM-DD'), c.weekday::integer, to_char(c.start_time, 'HH24:MI'), c.kind, c.instructor, c.level,
    c.places::integer,
    greatest(0, c.places - c.regulars - public.taken(p_visit, c.id, d.day)),
    d.day <= public.studio_now()::date + public.days_ahead(p_visit, p_member),
    case when p_member is not null then (select f."left" from public.plan_for(p_visit, p_member, c.kind, d.day) f) end
  from (select public.studio_now()::date + n as day from generate_series(0, p_days - 1) as n) as d
  join public.weekly_classes c on c.weekday = extract(isodow from d.day) - 1
  where d.day + c.start_time > public.studio_now()
  order by d.day, c.start_time, c.id
$$;

-- Lets a plan pay for a booking, if it was made by a logged-in member with a plan that fits.
create function pay_with_plan(p_booking uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  b public.bookings;
  v_plan uuid;
begin
  select * into b from public.bookings x where x.id = p_booking and x.by_member;
  if not found then return; end if;
  -- Locked, so two bookings in the same moment can't both use the last class.
  perform 1 from public.plans p where p.visit_id = b.visit_id and p.email = b.email order by p.id for update;
  select f.id into v_plan from public.weekly_classes w, public.plan_for(b.visit_id, b.email, w.kind, b.class_date) f where w.id = b.weekly_class_id;
  if v_plan is not null then
    insert into public.plan_uses (plan_id, booking_id, class_date) values (v_plan, b.id, b.class_date);
  end if;
end $$;

-- Books one place, or says why not. Two people can press the button in the same
-- second: "for update" makes the second one wait until the first is finished.
-- p_member is the email of the person who is logged in, or null. Only then a plan pays.
create function book_class(p_visit uuid, p_class integer, p_date date, p_name text, p_email text, p_note text, p_waitlist boolean, p_member text default null)
returns table (status text, place integer)
language plpgsql set search_path = ''
as $$
declare
  c public.weekly_classes;
  v_email text := lower(trim(p_email));
  v_status text;
  v_booking uuid;
begin
  select * into c from public.weekly_classes w where w.id = p_class for update;

  if not found
    or extract(isodow from p_date) - 1 <> c.weekday
    or p_date + c.start_time <= public.studio_now()
    or p_date > public.studio_now()::date + public.days_ahead(p_visit, p_member)
  then return query select 'closed', null::integer; return; end if;

  if exists (select 1 from public.bookings b where b.visit_id = p_visit and b.weekly_class_id = p_class and b.class_date = p_date and b.email = v_email)
  then return query select 'already', null::integer; return; end if;

  if c.kind = 'first' and exists (select 1 from public.bookings b where b.visit_id = p_visit and b.email = v_email and b.is_free_class)
  then return query select 'free_used', null::integer; return; end if;

  -- The spot this visit was holding is the one it now books.
  delete from public.holds h where h.visit_id = p_visit and h.weekly_class_id = p_class and h.class_date = p_date;

  if public.taken(p_visit, p_class, p_date) + c.regulars < c.places then v_status := 'booked';
  elsif p_waitlist then v_status := 'waitlist';
  else return query select 'full', null::integer; return;
  end if;

  insert into public.bookings (visit_id, weekly_class_id, class_date, status, is_free_class, by_member, name, email, note)
  values (p_visit, p_class, p_date, v_status, c.kind = 'first', v_email is not distinct from p_member, trim(p_name), v_email, nullif(trim(p_note), ''))
  returning id into v_booking;
  if v_status = 'booked' then perform public.pay_with_plan(v_booking); end if;

  return query select v_status, case when v_status = 'waitlist' then (
    select count(*)::integer from public.bookings b
    where b.visit_id = p_visit and b.weekly_class_id = p_class and b.class_date = p_date and b.status = 'waitlist') end;
exception
  -- The same person asked for two different free classes in the same moment.
  when unique_violation then return query select 'free_used', null::integer;
end $$;

-- Gives a place back. Free until 12 hours before; after that a plan class is not returned.
-- The first person on the waitlist gets the place.
create function cancel_booking(p_visit uuid, p_id uuid, p_email text)
returns table (status text)
language plpgsql set search_path = ''
as $$
declare
  b public.bookings;
  v_free boolean;
  v_paid boolean;
  v_next uuid;
begin
  -- The class is locked first, as in book_class, so the two can never wait for each other.
  select x.class_date + w.start_time - public.studio_now() >= interval '12 hours' into v_free
    from public.weekly_classes w join public.bookings x on x.weekly_class_id = w.id
    where x.id = p_id and x.visit_id = p_visit and x.email = p_email for update of w;
  v_paid := exists (select 1 from public.plan_uses u where u.booking_id = p_id);
  if v_free then delete from public.plan_uses u where u.booking_id = p_id; end if; -- empty when the booking is not theirs
  delete from public.bookings x where x.id = p_id and x.visit_id = p_visit and x.email = p_email returning * into b;
  if not found then return query select 'not_found'; return; end if;

  if b.status = 'booked' and exists (select 1 from public.weekly_classes w
    where w.id = b.weekly_class_id and w.regulars + public.taken(p_visit, w.id, b.class_date) < w.places) then
    update public.bookings n set status = 'booked', sample = false where n.id = (
      select x.id from public.bookings x
      where x.visit_id = p_visit and x.weekly_class_id = b.weekly_class_id and x.class_date = b.class_date and x.status = 'waitlist'
      order by x.n limit 1) returning n.id into v_next;
    perform public.pay_with_plan(v_next);
  end if;
  return query select case when v_free or not v_paid then 'cancelled' else 'charged' end;
end $$;

create function hold_class(p_visit uuid, p_class integer, p_date date)
returns table (status text, expires_at timestamptz)
language plpgsql set search_path = ''
as $$
begin
  perform 1 from public.weekly_classes w where w.id = p_class for update;
  delete from public.holds h where h.visit_id = p_visit;
  if not exists (select 1 from public.open_classes(8, p_visit) o where o.id = p_class and o.date = p_date::text and o.bookable and o."left" > 0)
  then return query select 'full', null::timestamptz; return; end if;
  return query insert into public.holds (visit_id, weekly_class_id, class_date) values (p_visit, p_class, p_date)
    returning 'held', holds.expires_at;
end $$;

create function release_hold(p_visit uuid)
returns table (released boolean)
language sql set search_path = ''
as $$ delete from public.holds where visit_id = p_visit returning true $$;

-- Counts tries. Gives true while there are turns left in this stretch of time.
create table turns (
  key text primary key, -- what is counted, for whom, and which stretch of time
  count integer not null default 1,
  ends_at timestamptz not null
);
create function take_turn(p_key text, p_limit integer, p_seconds integer)
returns table (allowed boolean)
language plpgsql set search_path = ''
as $$
declare v_stretch bigint := floor(extract(epoch from now()) / p_seconds);
begin
  delete from public.turns t where t.ends_at < now();
  return query insert into public.turns (key, ends_at)
    values (p_key || ':' || v_stretch, to_timestamp((v_stretch + 1) * p_seconds))
    on conflict (key) do update set count = turns.count + 1
    returning turns.count <= p_limit;
end $$;
