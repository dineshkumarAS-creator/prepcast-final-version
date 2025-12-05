-- Add missing columns to processing_sessions table to support the application state
ALTER TABLE public.processing_sessions 
ADD COLUMN IF NOT EXISTS current_step INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS cleaning_config JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS weight_config JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS statistics JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS original_record_count INTEGER DEFAULT 0;

-- Ensure RLS policies allow updates to these columns (usually covered by "Users can update their own sessions")
-- No extra policy needed if the existing one covers UPDATE on the table.
