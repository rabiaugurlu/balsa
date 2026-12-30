-- Part 2: accounts, sessions and notes for members.

create table people (
  id text primary key default gen_random_uuid()::text,
  -- Empty for the studio's own people. An account that a visitor makes belongs to their copy and is deleted with it.
  visit_id uuid references visits (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  email text not null check (email = lower(email)),
  role text not null check (role in ('member', 'instructor', 'owner', 'support')),
  instructor text check (instructor in ('maya', 'jonah', 'lena')), -- which classes are theirs
  password_hash text not null -- scrypt, never the password itself
  check (visit_id is null or role = 'member') -- nobody can sign up as staff
);
create unique index people_one_email on people (email, coalesce(visit_id, '00000000-0000-0000-0000-000000000000'));

create table sessions (
  token_hash text primary key, -- a stolen copy of this table opens nothing: the token itself is only in the browser
  person_id text not null references people (id) on delete cascade,
  visit_id uuid not null references visits (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '1 day'
);

create function find_login(p_email text, p_visit uuid)
returns table (id text, password_hash text)
language sql stable set search_path = ''
as $$
  select p.id, p.password_hash from public.people p
  where p.email = lower(trim(p_email)) and (p.visit_id is null or p.visit_id = p_visit)
$$;

-- Makes a member account. No row means that this email already has one.
create function create_account(p_visit uuid, p_name text, p_email text, p_password_hash text)
returns table (id text)
language sql set search_path = ''
as $$
  insert into public.people (visit_id, name, email, role, password_hash)
  select p_visit, trim(p_name), lower(trim(p_email)), 'member', p_password_hash
  where not exists (select 1 from public.find_login(p_email, p_visit))
  on conflict do nothing returning id
$$;

create function start_session(p_token_hash text, p_person text, p_visit uuid)
returns table (expires_at timestamptz)
language sql set search_path = ''
as $$
  delete from public.sessions where expires_at < now();
  insert into public.sessions (token_hash, person_id, visit_id) values (p_token_hash, p_person, p_visit) returning expires_at
$$;

create function read_session(p_token_hash text)
returns table (id text, name text, email text, role text, instructor text, visit uuid, ai_on boolean, own boolean)
language sql stable set search_path = ''
as $$
  select p.id, p.name, p.email, p.role, p.instructor, v.id, v.ai_on, p.visit_id is not null
  from public.sessions s join public.people p on p.id = s.person_id join public.visits v on v.id = s.visit_id
  where s.token_hash = p_token_hash and s.expires_at > now()
$$;

-- Both only change an account that a visitor made. The demo people are shared by everyone, so they stay as they are.
create function change_name(p_visit uuid, p_person text, p_name text)
returns table (changed boolean)
language sql set search_path = ''
as $$
  with mine as (update public.people set name = trim(p_name) where id = p_person and visit_id = p_visit returning email),
  bookings as (update public.bookings b set name = trim(p_name) from mine where b.visit_id = p_visit and b.email = mine.email)
  select exists (select 1 from mine)
$$;

-- Every other browser that was logged in with the old password is logged out.
create function change_password(p_visit uuid, p_person text, p_password_hash text, p_keep_token_hash text)
returns table (changed boolean)
language sql set search_path = ''
as $$
  with mine as (update public.people set password_hash = p_password_hash where id = p_person and visit_id = p_visit returning id),
  others as (delete from public.sessions s using mine where s.person_id = mine.id and s.token_hash <> p_keep_token_hash)
  select exists (select 1 from mine)
$$;

create function end_session(p_token_hash text)
returns table (ended boolean)
language sql set search_path = ''
as $$ delete from public.sessions where token_hash = p_token_hash returning true $$;

-- Notes after a class. The instructor's words are never stored, only what was approved.
create table class_notes (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits (id) on delete cascade,
  instructor text not null check (instructor in ('maya', 'jonah', 'lena')),
  person_name text not null,
  email text not null check (email = lower(email)),
  info text not null,
  class_name text not null,
  class_date date not null,
  position smallint not null default 0,
  ai_draft text,
  sent text check (length(sent) between 1 and 600),
  for_instructor text check (length(for_instructor) <= 400),
  next_class_id integer references weekly_classes (id),
  next_date date,
  sent_at timestamptz,
  reported boolean not null default false
);

-- Moves the end of the plan by the same two weeks. A pack has no pause. Pausing again starts from today.
create function pause_plan(p_visit uuid, p_email text, p_plan uuid)
returns table (paused_until date)
language sql set search_path = ''
as $$
  update public.plans set paused_until = public.studio_now()::date + 14, ends_on = ends_on + 14
  where id = p_plan and visit_id = p_visit and email = p_email and plan <> '5-classes' and (paused_until is null or paused_until < public.studio_now()::date)
  returning paused_until
$$;

create function delete_notes(p_visit uuid, p_email text)
returns table (deleted integer)
language sql set search_path = ''
as $$
  with gone as (delete from public.class_notes where visit_id = p_visit and email = p_email and sent is not null returning 1)
  select count(*)::integer from gone
$$;
