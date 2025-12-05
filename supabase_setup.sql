-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ==========================================
-- 1. TABLES (Safe Creation)
-- ==========================================

create table if not exists public.user_profiles (
  id uuid references auth.users on delete cascade not null primary key,
  full_name text,
  organization text,
  avatar_url text,
  preferences jsonb default '{"theme": "dark", "notifications": true, "language": "en"}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.processing_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  session_name text not null,
  session_type text not null,
  description text,
  tags text[],
  is_public boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.session_files (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  file_name text not null,
  file_path text,
  bucket_name text default 'session-files',
  file_size bigint,
  file_type text,
  file_data text,
  processing_status text default 'pending',
  original_row_count int default 0,
  cleaned_row_count int default 0,
  uploaded_by uuid references auth.users(id),
  is_processed boolean default false,
  processed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.session_activity_logs (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id),
  activity_type text not null,
  activity_details text,
  metadata jsonb,
  created_at timestamptz default now()
);

create table if not exists public.session_collaborators (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id) not null,
  invited_by uuid references auth.users(id),
  permission_level text default 'viewer',
  invitation_status text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.session_data_sources (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  source_name text not null,
  source_type text,
  source_config jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.session_processing_steps (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  step_number int not null,
  step_name text not null,
  step_status text default 'pending',
  step_config jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.session_exports (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.processing_sessions(id) on delete cascade not null,
  export_name text not null,
  export_format text,
  export_path text,
  created_at timestamptz default now()
);

create table if not exists public.processing_templates (
  id uuid default gen_random_uuid() primary key,
  template_name text not null,
  template_description text,
  template_config jsonb,
  created_by uuid references auth.users(id),
  is_public boolean default false,
  created_at timestamptz default now()
);

-- ==========================================
-- 2. VIEWS & FUNCTIONS
-- ==========================================

create or replace view public.users as
select id, email, raw_user_meta_data
from auth.users;

create or replace function log_activity(
  p_session_id uuid,
  p_user_id uuid,
  p_activity_type text,
  p_activity_details text,
  p_metadata jsonb default '{}'::jsonb
) returns uuid as $$
declare
  v_log_id uuid;
begin
  insert into public.session_activity_logs (session_id, user_id, activity_type, activity_details, metadata)
  values (p_session_id, p_user_id, p_activity_type, p_activity_details, p_metadata)
  returning id into v_log_id;
  return v_log_id;
end;
$$ language plpgsql security definer;

-- Trigger for new users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing; -- Prevent error if profile exists
  return new;
end;
$$ language plpgsql security definer;

-- Safely drop trigger before creating to avoid errors
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- 3. SECURITY POLICIES (RLS)
-- ==========================================

-- Enable RLS
alter table public.user_profiles enable row level security;
alter table public.processing_sessions enable row level security;
alter table public.session_files enable row level security;
alter table public.session_activity_logs enable row level security;
alter table public.session_collaborators enable row level security;
alter table public.session_data_sources enable row level security;
alter table public.session_processing_steps enable row level security;
alter table public.session_exports enable row level security;
alter table public.processing_templates enable row level security;

-- Helper to safely drop policies
do $$ 
begin
    -- User Profiles
    drop policy if exists "Users can view their own profile" on public.user_profiles;
    drop policy if exists "Users can update their own profile" on public.user_profiles;
    
    -- Sessions
    drop policy if exists "Users can view their own sessions" on public.processing_sessions;
    drop policy if exists "Users can insert their own sessions" on public.processing_sessions;
    drop policy if exists "Users can update their own sessions" on public.processing_sessions;
    drop policy if exists "Users can delete their own sessions" on public.processing_sessions;

    -- Files
    drop policy if exists "Users can view files of their sessions" on public.session_files;
    drop policy if exists "Users can insert files to their sessions" on public.session_files;
    drop policy if exists "Users can update files of their sessions" on public.session_files;
    drop policy if exists "Users can delete files of their sessions" on public.session_files;
end $$;

-- Re-create Policies
create policy "Users can view their own profile" on public.user_profiles
  for select using (auth.uid() = id);
create policy "Users can update their own profile" on public.user_profiles
  for update using (auth.uid() = id);

create policy "Users can view their own sessions" on public.processing_sessions
  for select using (auth.uid() = user_id);
create policy "Users can insert their own sessions" on public.processing_sessions
  for insert with check (auth.uid() = user_id);
create policy "Users can update their own sessions" on public.processing_sessions
  for update using (auth.uid() = user_id);
create policy "Users can delete their own sessions" on public.processing_sessions
  for delete using (auth.uid() = user_id);

create policy "Users can view files of their sessions" on public.session_files
  for select using (exists (select 1 from public.processing_sessions where id = session_files.session_id and user_id = auth.uid()));
create policy "Users can insert files to their sessions" on public.session_files
  for insert with check (exists (select 1 from public.processing_sessions where id = session_files.session_id and user_id = auth.uid()));
create policy "Users can update files of their sessions" on public.session_files
  for update using (exists (select 1 from public.processing_sessions where id = session_files.session_id and user_id = auth.uid()));
create policy "Users can delete files of their sessions" on public.session_files
  for delete using (exists (select 1 from public.processing_sessions where id = session_files.session_id and user_id = auth.uid()));

-- Grant access to 'users' view
grant select on public.users to authenticated;

-- ==========================================
-- 4. STORAGE BUCKETS
-- ==========================================
-- Note: You might need to run this separately or ensure you have permissions
insert into storage.buckets (id, name, public) values ('session-files', 'session-files', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('user-avatars', 'user-avatars', true) on conflict (id) do nothing;

create policy "Authenticated users can upload session files"
on storage.objects for insert to authenticated
with check (bucket_id = 'session-files' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can view their own session files"
on storage.objects for select to authenticated
using (bucket_id = 'session-files' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can delete their own session files"
on storage.objects for delete to authenticated
using (bucket_id = 'session-files' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Public Access to Avatars"
on storage.objects for select to public
using (bucket_id = 'user-avatars');

create policy "Users can upload their own avatar"
on storage.objects for insert to authenticated
with check (bucket_id = 'user-avatars' and auth.uid()::text = (storage.foldername(name))[1]);
