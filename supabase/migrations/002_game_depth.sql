-- Game depth migration 002
-- Add boss typing for quest flavor and future systems.

alter table public.quests
  add column if not exists boss_type text not null default 'wanderer';

alter table public.quests
  drop constraint if exists quests_boss_type_check;

alter table public.quests
  add constraint quests_boss_type_check
  check (boss_type in ('sludge_beast', 'mirror_wraith', 'time_serpent', 'ink_golem', 'wanderer'));

-- Perks / skill tree
create table if not exists public.perks (
  perk_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, perk_id),
  constraint perks_perk_id_check check (perk_id in ('second_wind', 'longer_steps', 'loot_luck', 'deep_focus', 'extra_slot'))
);

create index if not exists perks_user_id_idx on public.perks (user_id);

alter table public.perks enable row level security;

drop policy if exists "perks: read own" on public.perks;
drop policy if exists "perks: insert own" on public.perks;
drop function if exists public.get_active_perks(uuid);
drop function if exists public.unlock_perk(text);

create policy "perks: read own" on public.perks
  for select using (auth.uid() = user_id);

create policy "perks: insert own" on public.perks
  for insert with check (auth.uid() = user_id);

create or replace function public.get_active_perks(p_user_id uuid default auth.uid())
returns table (perk_id text, unlocked_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.perk_id, p.unlocked_at
  from public.perks p
  where p.user_id = coalesce(p_user_id, auth.uid())
  order by p.unlocked_at asc;
$$;

create or replace function public.unlock_perk(p_perk_id text)
returns table (perk_id text, unlocked_at timestamptz, xp_spent int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cost int;
  v_xp int;
  v_unlocked_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  case p_perk_id
    when 'second_wind' then v_cost := 200;
    when 'longer_steps' then v_cost := 120;
    when 'loot_luck' then v_cost := 160;
    when 'deep_focus' then v_cost := 180;
    when 'extra_slot' then v_cost := 220;
    else
      raise exception 'Unknown perk id: %', p_perk_id;
  end case;

  if exists (
    select 1 from public.perks
    where user_id = v_user_id and perk_id = p_perk_id
  ) then
    return query
      select p.perk_id, p.unlocked_at, 0::int
      from public.perks p
      where p.user_id = v_user_id and p.perk_id = p_perk_id;
    return;
  end if;

  select xp into v_xp
  from public.profiles
  where id = v_user_id
  for update;

  if v_xp is null then
    raise exception 'Profile not found';
  end if;

  if v_xp < v_cost then
    raise exception 'Not enough XP';
  end if;

  update public.profiles
  set xp = xp - v_cost
  where id = v_user_id;

  insert into public.perks (perk_id, user_id)
  values (p_perk_id, v_user_id)
  returning public.perks.perk_id, public.perks.unlocked_at into perk_id, unlocked_at;

  xp_spent := v_cost;
  return next;
end;
$$;


-- Loot / inventory
create table if not exists public.inventory (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id uuid references public.quests(id) on delete set null,
  item_id text not null,
  item_title text not null,
  item_description text not null,
  item_theme_key text not null,
  drop_chance numeric not null default 0,
  dropped_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists inventory_user_id_idx on public.inventory (user_id);
create index if not exists inventory_quest_id_idx on public.inventory (quest_id);

alter table public.inventory enable row level security;

drop policy if exists "inventory: read own" on public.inventory;
drop policy if exists "inventory: insert own" on public.inventory;

create policy "inventory: read own" on public.inventory
  for select using (auth.uid() = user_id);

create policy "inventory: insert own" on public.inventory
  for insert with check (auth.uid() = user_id);
