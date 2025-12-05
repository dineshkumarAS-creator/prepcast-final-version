-- Add is_pinned column to processing_sessions table
ALTER TABLE processing_sessions 
ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE;

-- Add index for faster sorting
CREATE INDEX IF NOT EXISTS idx_processing_sessions_pinned ON processing_sessions(is_pinned);
