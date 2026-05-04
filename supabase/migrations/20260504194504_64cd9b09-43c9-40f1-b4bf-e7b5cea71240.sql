ALTER TABLE public.site_visits ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'visit';
CREATE INDEX IF NOT EXISTS idx_site_visits_event_type ON public.site_visits(event_type);