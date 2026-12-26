-- Time Detectives: paste into the Supabase SQL editor and run once, then run seed.sql.
-- This is mock-up security. Scores are worked out on the phone, so a real launch needs server-side checks.

create table public.schools (id text primary key, name text not null);
create table public.cases (id text primary key, title text not null, blurb text not null, "order" int not null);

create table public.spots (
  id text primary key,
  code text not null unique,
  case_id text not null references public.cases,
  type text not null check (type in ('art', 'history')),
  name text not null,
  lat double precision not null,
  lng double precision not null,
  voice_text text not null,
  voice_clip_url text,                       -- a path in the clips bucket, such as approved/abc.m4a
  speaker text,
  question text not null,
  answers jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) = 3),
  correct_index smallint not null check (correct_index between 0 and 2),
  clue_card text not null,
  riddle text not null,
  status text not null default 'placeholder' check (status in ('placeholder', 'draft', 'approved')),
  answer_verified boolean not null default false,
  step_free boolean not null default false,
  active boolean not null default true,
  coord_confidence text not null check (coord_confidence in ('H', 'M', 'L')),
  look_for text not null default '',
  review_note text not null default '',
  sources jsonb not null default '[]'
);

create table public.families (
  id uuid primary key,
  -- Names come from fixed lists. The pattern stops free text being slipped in.
  nickname text not null check (nickname ~ '^The [A-Z][a-z]{2,11} [A-Z][a-z]{2,11} Agency$'),
  school_id text references public.schools,
  claim_hash text not null check (claim_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null
);

create table public.finds (
  id uuid primary key,
  spot_id text not null references public.spots,
  family_id uuid not null references public.families,
  tries smallint not null check (tries between 1 and 3),
  points smallint not null check (points between 2 and 40),
  method text not null check (method in ('gps', 'tag')),
  travel text not null check (travel in ('feet', 'scooter', 'bike')),
  created_at timestamptz not null,
  unique (family_id, spot_id)                -- a spot can be solved once per family, ever
);
create index on public.finds (spot_id);

create table public.submissions (
  id uuid primary key,
  spot_code text not null references public.spots (code) on update cascade,
  speaker text check (length(speaker) <= 80),
  voice_text text not null check (length(voice_text) <= 600),
  voice_clip_path text,
  question text not null check (length(question) <= 200),
  answers jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) = 3 and length(answers::text) <= 400),
  correct_index smallint not null check (correct_index between 0 and 2),
  created_at timestamptz not null default now(),
  reviewed boolean not null default false
);

create table public.winners (
  id uuid primary key,
  family_id uuid not null unique references public.families,
  prize_label text not null,
  drawn_at timestamptz not null default now(),
  claimed boolean not null default false
);

-- Who counts as an organiser. New Supabase projects let anyone sign up, so being signed in is not enough.
create table public.organisers (user_id uuid primary key references auth.users on delete cascade);
create function public.is_organiser() returns boolean language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.organisers where user_id = (select auth.uid())) $$;

alter table public.schools enable row level security;
alter table public.cases enable row level security;
alter table public.spots enable row level security;
alter table public.families enable row level security;
alter table public.finds enable row level security;
alter table public.submissions enable row level security;
alter table public.winners enable row level security;
alter table public.organisers enable row level security;

-- Start from nothing, then allow only what the brief lists.
revoke all on public.schools, public.cases, public.spots, public.families, public.finds, public.submissions, public.winners, public.organisers from anon, authenticated;
grant select on public.schools, public.cases, public.spots, public.finds, public.winners to anon, authenticated;
-- Phones can read families but not claim hashes: an 8-character code could be guessed from its hash.
grant select (id, nickname, school_id, created_at) on public.families to anon;
grant select on public.families to authenticated;
grant insert on public.families, public.finds, public.submissions to anon, authenticated;
grant select, update on public.submissions to authenticated;
grant update on public.spots to authenticated;
grant insert, update on public.winners to authenticated;

create policy "anyone reads schools" on public.schools for select using (true);
create policy "anyone reads cases" on public.cases for select using (true);
create policy "anyone reads spots" on public.spots for select using (true);
create policy "anyone reads finds" on public.finds for select using (true);
create policy "anyone reads winners" on public.winners for select using (true);
create policy "phones read families" on public.families for select to anon using (true);
create policy "organisers read families" on public.families for select to authenticated using (public.is_organiser());

create policy "anyone joins" on public.families for insert with check (true);
create policy "anyone records a find" on public.finds for insert with check (true);
create policy "anyone submits" on public.submissions for insert with check (reviewed = false);

create policy "organisers read submissions" on public.submissions for select to authenticated using (public.is_organiser());
create policy "organisers mark submissions" on public.submissions for update to authenticated using (public.is_organiser()) with check (public.is_organiser());
create policy "organisers edit spots" on public.spots for update to authenticated using (public.is_organiser()) with check (public.is_organiser());
create policy "organisers record winners" on public.winners for insert to authenticated with check (public.is_organiser());
create policy "organisers mark prizes claimed" on public.winners for update to authenticated using (public.is_organiser()) with check (public.is_organiser());

-- Artist recordings. The bucket is private: phones can only fetch what has been approved.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('clips', 'clips', false, 1048576, array['audio/mp4', 'audio/webm', 'audio/ogg']);
create policy "anyone uploads to pending" on storage.objects for insert
  with check (bucket_id = 'clips' and (storage.foldername(name))[1] = 'pending');
create policy "anyone hears approved clips" on storage.objects for select
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = 'approved');
create policy "organisers hear every clip" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and public.is_organiser());
create policy "organisers move clips" on storage.objects for update to authenticated
  using (bucket_id = 'clips' and public.is_organiser()) with check (bucket_id = 'clips' and public.is_organiser());
