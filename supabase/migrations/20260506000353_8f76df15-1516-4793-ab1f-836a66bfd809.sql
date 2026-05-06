ALTER TABLE public.site_presence
  ADD COLUMN IF NOT EXISTS video_status text,
  ADD COLUMN IF NOT EXISTS video_seconds numeric,
  ADD COLUMN IF NOT EXISTS video_duration numeric;