-- ==============================================================================
-- STORAGE BUCKET SETUP & RLS POLICIES
-- ==============================================================================

-- 1. Create Buckets (if they don't exist)
insert into storage.buckets (id, name, public) values ('session-files', 'session-files', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('session_processing_steps', 'session_processing_steps', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('processing_templates', 'processing_templates', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('user-avatars', 'user-avatars', true) on conflict (id) do nothing;

-- 2. Enable RLS on Objects
alter table storage.objects enable row level security;

-- 3. Helper to drop existing policies safely
do $$ 
begin
    -- session-files
    drop policy if exists "Users can upload session files" on storage.objects;
    drop policy if exists "Users can view session files" on storage.objects;
    drop policy if exists "Users can delete session files" on storage.objects;
    
    -- session_processing_steps
    drop policy if exists "Users can upload processing steps" on storage.objects;
    drop policy if exists "Users can view processing steps" on storage.objects;
    
    -- processing_templates
    drop policy if exists "Users can upload templates" on storage.objects;
    drop policy if exists "Users can view templates" on storage.objects;
    
    -- user-avatars
    drop policy if exists "Public Access to Avatars" on storage.objects;
    drop policy if exists "Users can upload their own avatar" on storage.objects;
end $$;

-- ==============================================================================
-- POLICY: session-files (Private, User-Scoped)
-- Path structure: session-files/{user_id}/{filename}
-- ==============================================================================

create policy "Users can upload session files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'session-files' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can view session files"
on storage.objects for select to authenticated
using (
  bucket_id = 'session-files' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete session files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'session-files' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ==============================================================================
-- POLICY: session_processing_steps (Private, User-Scoped)
-- Path structure: session_processing_steps/{user_id}/{filename}
-- ==============================================================================

create policy "Users can upload processing steps"
on storage.objects for insert to authenticated
with check (its 
  bucket_id = 'session_processing_steps' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can view processing steps"
on storage.objects for select to authenticated
using (
  bucket_id = 'session_processing_steps' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ==============================================================================
-- POLICY: processing_templates (Private, User-Scoped)
-- Path structure: processing_templates/{user_id}/{filename}
-- ==============================================================================

create policy "Users can upload templates"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'processing_templates' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can view templates"
on storage.objects for select to authenticated
using (
  bucket_id = 'processing_templates' 
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ==============================================================================
-- POLICY: user-avatars (Public Read, Private Write)
-- Path structure: user-avatars/{user_id}/{filename}
-- ==============================================================================

create policy "Public Access to Avatars"
on storage.objects for select to public
using (bucket_id = 'user-avatars');

create policy "Users can upload their own avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'user-avatars' 
  and (storage.foldername(name))[1] = auth.uid()::text
);
