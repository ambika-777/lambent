-- Add soft delete support
ALTER TABLE public.entries
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;

-- Create index for filtering deleted entries
CREATE INDEX entries_is_deleted_idx ON public.entries (is_deleted);

-- Update entriesQueryOptions to filter out deleted entries by default
-- (this is handled in the application code)