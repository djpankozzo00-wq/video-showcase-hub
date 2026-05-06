CREATE TABLE IF NOT EXISTS public.site_video_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id text NOT NULL,
  status text NOT NULL,
  video_seconds numeric,
  video_duration numeric,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_video_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read video history" ON public.site_video_history FOR SELECT USING (true);
CREATE POLICY "Anyone can insert video history" ON public.site_video_history FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can delete video history" ON public.site_video_history FOR DELETE USING (true);

CREATE INDEX IF NOT EXISTS idx_site_video_history_created_at ON public.site_video_history(created_at DESC);

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  PERFORM cron.unschedule('cleanup-video-history-24h');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'cleanup-video-history-24h',
  '*/30 * * * *',
  $$ DELETE FROM public.site_video_history WHERE created_at < now() - interval '24 hours'; $$
);