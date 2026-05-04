CREATE TABLE public.site_visits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert visits"
ON public.site_visits FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Anyone can read visits"
ON public.site_visits FOR SELECT
TO public
USING (true);

CREATE INDEX idx_site_visits_created_at ON public.site_visits(created_at DESC);

ALTER TABLE public.site_visits REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_visits;