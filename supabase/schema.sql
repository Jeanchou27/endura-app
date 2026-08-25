-- ENDURA — Schéma de base de données Supabase
-- À exécuter UNE FOIS dans Supabase > SQL Editor.
-- Script conçu pour être relançable sans erreur (safe à ré-exécuter).

create extension if not exists pgcrypto;

-- ============ TABLES ============

create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  goal_weight_kg numeric,
  goal_10k_seconds integer,
  created_at timestamptz default now()
);

create table if not exists programs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists program_days (
  id uuid default gen_random_uuid() primary key,
  program_id uuid references programs on delete cascade not null,
  day_of_week integer not null, -- 0=dimanche .. 6=samedi (convention JS Date.getDay())
  label text not null,
  session_type text not null, -- 'strength' | 'run' | 'bike' | 'rest'
  estimated_duration_min integer,
  sort_order integer default 0
);

create table if not exists program_exercises (
  id uuid default gen_random_uuid() primary key,
  program_day_id uuid references program_days on delete cascade not null,
  exercise_name text not null,
  target_sets integer,
  target_reps integer,
  target_rir numeric,
  target_load_kg numeric,
  rest_seconds integer default 120,
  sort_order integer default 0
);

create table if not exists session_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  program_day_id uuid references program_days,
  date date not null default current_date,
  started_at timestamptz,
  completed_at timestamptz,
  total_tonnage numeric,
  notes text
);

create table if not exists set_logs (
  id uuid default gen_random_uuid() primary key,
  session_log_id uuid references session_logs on delete cascade not null,
  exercise_name text not null,
  set_number integer not null,
  target_reps integer,
  target_load_kg numeric,
  target_rir numeric,
  actual_reps integer,
  actual_load_kg numeric,
  actual_rir numeric,
  created_at timestamptz default now()
);

create table if not exists runs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  distance_km numeric,
  duration_seconds integer,
  avg_pace_seconds_per_km integer,
  avg_hr integer,
  max_hr integer,
  cadence integer,
  elevation_gain_m integer,
  rpe integer,
  notes text,
  created_at timestamptz default now()
);

create table if not exists rides (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  distance_km numeric,
  duration_seconds integer,
  avg_speed_kmh numeric,
  avg_hr integer,
  avg_power_watts integer,
  elevation_gain_m integer,
  calories integer,
  rpe integer,
  created_at timestamptz default now()
);

create table if not exists weight_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  weight_kg numeric not null,
  created_at timestamptz default now()
);

create table if not exists measurements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  waist_cm numeric,
  chest_cm numeric,
  arm_cm numeric,
  thigh_cm numeric,
  custom jsonb,
  created_at timestamptz default now()
);

create table if not exists photos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  category text not null, -- 'face' | 'profil' | 'dos'
  storage_path text not null,
  created_at timestamptz default now()
);

create table if not exists personal_records (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  record_key text not null,
  label text not null,
  value numeric not null,
  unit text not null,
  achieved_at timestamptz default now(),
  previous_value numeric,
  session_log_id uuid references session_logs,
  run_id uuid references runs
);

alter table personal_records drop constraint if exists unique_user_record;
alter table personal_records add constraint unique_user_record unique (user_id, record_key);

create table if not exists goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  current_value numeric,
  target_value numeric,
  unit text,
  target_date date,
  created_at timestamptz default now()
);

create table if not exists recovery_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  date date not null default current_date,
  sleep_hours numeric,
  sleep_quality integer,
  fatigue integer,
  soreness integer,
  motivation integer,
  stress integer,
  rpe_general integer,
  score integer,
  created_at timestamptz default now()
);

-- ============ NUTRITION ============
create table if not exists nutrition_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  date date not null default current_date,
  meal_type text not null default 'lunch',
  food_name text not null,
  quantity_g numeric,
  kcal numeric not null default 0,
  protein_g numeric default 0,
  carbs_g numeric default 0,
  fat_g numeric default 0,
  created_at timestamptz default now()
);

alter table nutrition_entries enable row level security;
drop policy if exists "nutrition_entries_own" on nutrition_entries;
create policy "nutrition_entries_own" on nutrition_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ SÉCURITÉ (RLS) ============
-- Chaque utilisateur ne peut voir/modifier que ses propres données.

alter table profiles enable row level security;
drop policy if exists "profiles_own" on profiles;
create policy "profiles_own" on profiles for all using (auth.uid() = id);

alter table programs enable row level security;
drop policy if exists "programs_own" on programs;
create policy "programs_own" on programs for all using (auth.uid() = user_id);

alter table program_days enable row level security;
drop policy if exists "program_days_own" on program_days;
create policy "program_days_own" on program_days for all using (
  exists (select 1 from programs where programs.id = program_days.program_id and programs.user_id = auth.uid())
);

alter table program_exercises enable row level security;
drop policy if exists "program_exercises_own" on program_exercises;
create policy "program_exercises_own" on program_exercises for all using (
  exists (
    select 1 from program_days
    join programs on programs.id = program_days.program_id
    where program_days.id = program_exercises.program_day_id and programs.user_id = auth.uid()
  )
);

alter table session_logs enable row level security;
drop policy if exists "session_logs_own" on session_logs;
create policy "session_logs_own" on session_logs for all using (auth.uid() = user_id);

alter table set_logs enable row level security;
drop policy if exists "set_logs_own" on set_logs;
create policy "set_logs_own" on set_logs for all using (
  exists (select 1 from session_logs where session_logs.id = set_logs.session_log_id and session_logs.user_id = auth.uid())
);

alter table runs enable row level security;
drop policy if exists "runs_own" on runs;
create policy "runs_own" on runs for all using (auth.uid() = user_id);

alter table rides enable row level security;
drop policy if exists "rides_own" on rides;
create policy "rides_own" on rides for all using (auth.uid() = user_id);

alter table weight_logs enable row level security;
drop policy if exists "weight_logs_own" on weight_logs;
create policy "weight_logs_own" on weight_logs for all using (auth.uid() = user_id);

alter table measurements enable row level security;
drop policy if exists "measurements_own" on measurements;
create policy "measurements_own" on measurements for all using (auth.uid() = user_id);

alter table photos enable row level security;
drop policy if exists "photos_own" on photos;
create policy "photos_own" on photos for all using (auth.uid() = user_id);

alter table personal_records enable row level security;
drop policy if exists "personal_records_own" on personal_records;
create policy "personal_records_own" on personal_records for all using (auth.uid() = user_id);

alter table goals enable row level security;
drop policy if exists "goals_own" on goals;
create policy "goals_own" on goals for all using (auth.uid() = user_id);

alter table recovery_logs enable row level security;
drop policy if exists "recovery_logs_own" on recovery_logs;
create policy "recovery_logs_own" on recovery_logs for all using (auth.uid() = user_id);

-- ============ CRÉATION AUTOMATIQUE DU PROFIL À L'INSCRIPTION ============

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============ STOCKAGE PHOTOS (infrastructure prête pour la V2) ============

insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

drop policy if exists "photos_storage_own" on storage.objects;
create policy "photos_storage_own" on storage.objects for all using (
  bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]
);
