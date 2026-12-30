-- FreshCrate pilot schema (multi-vendor).
--
-- Design choices for many vendors:
--  * Every row carries business_id, so Row Level Security checks one indexed
--    column and never joins. Composite foreign keys (crate_id, business_id)
--    stop a child row from pointing at another business's crate.
--  * The database stores FACTS only (arrival, temperatures, dot readings,
--    outcomes). Can wait / sell soon / sell now are calculated by the shared
--    freshness engine and never stored, so nothing needs recomputing on a timer.
--  * readings.client_id makes offline sync safe: a phone can resend the same
--    reading after a dropped connection without creating a duplicate.
--  * outcomes keeps the advice given at the time, for the brief's first metric:
--    how often the advice matched what really happened.


-- ---------------------------------------------------------------- businesses
create table public.businesses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  city        text,
  created_at  timestamptz not null default now()
);

-- A person can belong to several businesses (an aggregator serving many traders).
create table public.memberships (
  user_id     uuid not null references auth.users (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  role        text not null default 'trader' check (role in ('owner', 'trader', 'aggregator', 'staff')),
  language    text not null default 'en' check (language in ('en', 'hi', 'mr')),
  created_at  timestamptz not null default now(),
  primary key (user_id, business_id)
);
create index memberships_business_idx on public.memberships (business_id);

-- ------------------------------------------------------------- crop profiles
-- business_id null = the global default profile; a business may override it later.
create table public.crop_profiles (
  id                       uuid primary key default gen_random_uuid(),
  business_id              uuid references public.businesses (id) on delete cascade,
  crop                     text not null check (crop in ('tomato', 'banana', 'mango')),
  expected_life_hours      numeric not null check (expected_life_hours > 0),
  reference_celsius        numeric not null default 20,
  sell_soon_at             numeric not null default 0.5,
  sell_now_at              numeric not null default 0.8,
  chill_warn_below_celsius numeric,
  evidence_label           text not null check (evidence_label in ('demo-placeholder', 'literature', 'team-tested')),
  version                  int not null default 1,
  created_at               timestamptz not null default now()
);
create unique index crop_profiles_unique_idx
  on public.crop_profiles (coalesce(business_id, '00000000-0000-0000-0000-000000000000'::uuid), crop, version);

-- --------------------------------------------------------------------- crates
create type public.crate_state as enum ('Registered', 'InStock', 'NeedsCheck', 'Sold', 'Discarded');

create table public.crates (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses (id) on delete cascade,
  crop_profile_id uuid not null references public.crop_profiles (id),
  label           text not null check (char_length(label) between 1 and 40),
  weight_kg       numeric not null check (weight_kg > 0 and weight_kg <= 100),
  arrived_at      timestamptz not null,
  state           public.crate_state not null default 'Registered',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (id, business_id)
);
-- The board query: one business's crates still in stock.
create index crates_active_idx on public.crates (business_id, arrived_at)
  where state in ('Registered', 'InStock', 'NeedsCheck');
create index crates_business_updated_idx on public.crates (business_id, updated_at desc);

create table public.patches (
  id          uuid primary key default gen_random_uuid(),
  crate_id    uuid not null,
  business_id uuid not null,
  qr_code     text not null,
  batch_no    text,
  attached_at timestamptz not null default now(),
  active      boolean not null default true,
  foreign key (crate_id, business_id) references public.crates (id, business_id) on delete cascade
);
-- One active crate per QR code.
create unique index patches_active_qr_idx on public.patches (qr_code) where active;
create unique index patches_one_active_per_crate_idx on public.patches (crate_id) where active;

create table public.temperature_periods (
  id          uuid primary key default gen_random_uuid(),
  crate_id    uuid not null,
  business_id uuid not null,
  celsius     numeric not null check (celsius between 0 and 50),
  started_at  timestamptz not null,
  ended_at    timestamptz,
  source      text not null default 'manual' check (source in ('manual', 'demo', 'sensor')),
  check (ended_at is null or ended_at > started_at),
  foreign key (crate_id, business_id) references public.crates (id, business_id) on delete cascade
);
create index temperature_periods_crate_idx on public.temperature_periods (crate_id, started_at);

create table public.readings (
  id                 uuid primary key default gen_random_uuid(),
  client_id          uuid not null unique, -- generated on the phone; makes resends idempotent
  crate_id           uuid not null,
  business_id        uuid not null,
  method             text not null check (method in ('manual-match', 'camera')),
  control_changed    boolean not null default false,
  supersedes_earlier boolean not null default false,
  taken_at           timestamptz not null,
  created_by         uuid references auth.users (id) default auth.uid(),
  created_at         timestamptz not null default now(),
  unique (id, business_id),
  foreign key (crate_id, business_id) references public.crates (id, business_id) on delete cascade
);
create index readings_crate_idx on public.readings (crate_id, taken_at);

create table public.dot_readings (
  id          uuid primary key default gen_random_uuid(),
  reading_id  uuid not null,
  business_id uuid not null,
  dot_type    text not null check (dot_type in ('cabbage', 'permanganate', 'heatStrip', 'control')),
  stage       int not null check (stage between 0 and 2),
  confidence  numeric not null default 1 check (confidence between 0 and 1),
  readable    boolean not null default true,
  unique (reading_id, dot_type),
  foreign key (reading_id, business_id) references public.readings (id, business_id) on delete cascade
);

create table public.outcomes (
  id               uuid primary key default gen_random_uuid(),
  crate_id         uuid not null unique,
  business_id      uuid not null,
  result           text not null check (result in ('sold', 'discarded', 'sold-discounted')),
  kg_discarded     numeric not null default 0 check (kg_discarded >= 0),
  advice_status    text check (advice_status in ('can-wait', 'sell-soon', 'sell-now', 'check-crate')),
  advice_life_used numeric,
  recorded_at      timestamptz not null default now(),
  foreign key (crate_id, business_id) references public.crates (id, business_id) on delete cascade
);
create index outcomes_business_idx on public.outcomes (business_id, recorded_at desc);

-- ------------------------------------------------------------------ triggers
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger crates_touch before update on public.crates
  for each row execute function public.touch_updated_at();

-- Arrival must not be in the future and at most 30 days ago (spec: Input checks).
create function public.check_crate_arrival() returns trigger language plpgsql as $$
begin
  if new.arrived_at > now() + interval '5 minutes' then
    raise exception 'Arrival time cannot be in the future';
  end if;
  if tg_op = 'INSERT' and new.arrived_at < now() - interval '30 days' then
    raise exception 'Arrival time must be within the last 30 days';
  end if;
  return new;
end $$;

create trigger crates_check_arrival before insert or update of arrived_at on public.crates
  for each row execute function public.check_crate_arrival();

-- ------------------------------------------------------- row level security
-- security definer + (select auth.uid()) keeps the check cheap: Postgres runs
-- it once per query instead of once per row.
create function public.is_member(b uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.business_id = b and m.user_id = (select auth.uid())
  );
$$;

alter table public.businesses          enable row level security;
alter table public.memberships         enable row level security;
alter table public.crop_profiles       enable row level security;
alter table public.crates              enable row level security;
alter table public.patches             enable row level security;
alter table public.temperature_periods enable row level security;
alter table public.readings            enable row level security;
alter table public.dot_readings        enable row level security;
alter table public.outcomes            enable row level security;

create policy "members read their business" on public.businesses
  for select to authenticated using (public.is_member(id));

create policy "see own memberships" on public.memberships
  for select to authenticated using (user_id = (select auth.uid()));

create policy "read global or own crop profiles" on public.crop_profiles
  for select to authenticated using (business_id is null or public.is_member(business_id));
create policy "write own crop profiles" on public.crop_profiles
  for all to authenticated
  using (business_id is not null and public.is_member(business_id))
  with check (business_id is not null and public.is_member(business_id));

do $$
declare t text;
begin
  foreach t in array array['crates', 'patches', 'temperature_periods', 'readings', 'dot_readings', 'outcomes'] loop
    execute format(
      'create policy "members manage %1$s" on public.%1$I for all to authenticated
         using (public.is_member(business_id)) with check (public.is_member(business_id));', t);
  end loop;
end $$;

-- Creating a business also makes the caller its owner, in one step.
create function public.create_business(p_name text, p_city text default null)
  returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in first';
  end if;
  insert into public.businesses (name, city) values (p_name, p_city) returning id into new_id;
  insert into public.memberships (user_id, business_id, role) values ((select auth.uid()), new_id, 'owner');
  return new_id;
end $$;
revoke execute on function public.create_business(text, text) from public, anon;
grant execute on function public.create_business(text, text) to authenticated;

-- ------------------------------------------------------------------ realtime
-- Staff on several phones in one shop see each other's changes live.
-- Realtime respects the RLS policies above.
alter publication supabase_realtime add table public.crates, public.readings, public.temperature_periods;

-- ---------------------------------------------------------- default profiles
-- Same placeholder values as src/config/demo-settings.ts. Replace with tested values.
insert into public.crop_profiles (business_id, crop, expected_life_hours, chill_warn_below_celsius, evidence_label)
values
  (null, 'tomato', 96, 10, 'demo-placeholder'),
  (null, 'banana', 72, null, 'demo-placeholder'),
  (null, 'mango', 120, null, 'demo-placeholder');
