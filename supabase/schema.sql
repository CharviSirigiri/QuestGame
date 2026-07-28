-- QuestClock schema
-- Run this in Supabase: Project -> SQL Editor -> New query -> paste -> Run

create extension if not exists "uuid-ossp";

-- One row per user, created automatically on first sign-in via trigger below
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text default 'Adventurer',
  level int not null default 1,
  xp int not null default 0,
  bosses_defeated int not null default 0,
  created_at timestamptz not null default now()
);

-- A quest = a task wrapped as a boss fight
create table public.quests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  difficulty text not null default 'normal' check (difficulty in ('easy','normal','hard','epic')),
  duration_minutes int not null default 25,
  boss_max_hp int not null,
  boss_current_hp int not null,
  status text not null default 'active' check (status in ('active','defeated','abandoned')),
  created_at timestamptz not null default now(),
  defeated_at timestamptz
);

-- Optional AI-generated (or manually added) sub-steps for a quest
create table public.quest_steps (
  id uuid primary key default uuid_generate_v4(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  order_index int not null default 0
);

-- A single focus/battle session against a quest's boss
create table public.focus_sessions (
  id uuid primary key default uuid_generate_v4(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  planned_seconds int not null,
  actual_seconds int not null default 0,
  damage_dealt int not null default 0,
  completed boolean not null default false
);

-- Row Level Security: every user only ever sees their own data
alter table public.profiles enable row level security;
alter table public.quests enable row level security;
alter table public.quest_steps enable row level security;
alter table public.focus_sessions enable row level security;

create policy "profiles: read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles: update own" on public.profiles for update using (auth.uid() = id);

create policy "quests: full access own" on public.quests for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "quest_steps: full access via quest ownership" on public.quest_steps for all
  using (exists (select 1 from public.quests q where q.id = quest_id and q.user_id = auth.uid()))
  with check (exists (select 1 from public.quests q where q.id = quest_id and q.user_id = auth.uid()));

create policy "focus_sessions: full access own" on public.focus_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create a profile row whenever a new user signs up
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'Adventurer'));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
