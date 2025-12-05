ALTER TABLE public.processing_sessions 
ADD COLUMN IF NOT EXISTS last_accessed timestamptz DEFAULT now();
