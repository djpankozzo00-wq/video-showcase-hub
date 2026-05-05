CREATE TABLE public.site_presence (
  session_id TEXT PRIMARY KEY,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_agent TEXT,
  current_path TEXT
);

ALTER TABLE public.site_presence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read presence" ON public.site_presence FOR SELECT USING (true);
CREATE POLICY "Anyone can insert presence" ON public.site_presence FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update presence" ON public.site_presence FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete presence" ON public.site_presence FOR DELETE USING (true);

CREATE INDEX idx_site_presence_last_seen ON public.site_presence(last_seen DESC);