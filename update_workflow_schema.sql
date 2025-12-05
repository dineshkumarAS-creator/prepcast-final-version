-- 1. Add new columns to processing_sessions
ALTER TABLE public.processing_sessions 
ADD COLUMN IF NOT EXISTS raw_file_path text,
ADD COLUMN IF NOT EXISTS cleaned_file_path text,
ADD COLUMN IF NOT EXISTS report_file_path text,
ADD COLUMN IF NOT EXISTS last_accessed timestamptz DEFAULT now();

-- 2. Ensure Storage RLS allows access to user's folder (recursive)
-- We drop existing policies to ensure we have the correct one
DROP POLICY IF EXISTS "Users can upload session files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view session files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete session files" ON storage.objects;

-- Re-create policies with recursive user folder access
CREATE POLICY "Users can upload session files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'session-files' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can view session files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'session-files' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete session files"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'session-files' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);
