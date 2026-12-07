import { useState, useEffect, useRef } from "react";
import { Lock, Upload, ExternalLink, ArrowLeft, CheckCircle, Loader2, Trash2, Users, RefreshCw, MousePointerClick, QrCode, BarChart3, RotateCcw, Play, Pause, CheckCircle2, Video, MapPin, X, Wifi, Navigation, MessageCircle, KeyRound, Copy, MoveDown, Gift } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { ARROW_PRESETS, DEFAULT_ARROW_ID, AnimatedArrow, ensureArrowStyles } from "@/components/ArrowPresets";

const ADMIN_PASSWORD = "031";
const REDIRECT_URL = "https://main--comandaficilx.netlify.app/";

const AdminPanel = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [visits24h, setVisits24h] = useState(0);
  const [visitsLiveWindow, setVisitsLiveWindow] = useState(0);
  const [onlineNow, setOnlineNow] = useState(0);
  const [clicksAccess24h, setClicksAccess24h] = useState(0);
  const [clicksQr24h, setClicksQr24h] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [chartData, setChartData] = useState<Array<{ day: string; visitas: number; acessar: number; qr: number }>>([]);
  const [videoViewers, setVideoViewers] = useState<Array<{ session_id: string; video_status: string | null; video_seconds: number | null; video_duration: number | null; last_seen: string }>>([]);
  const [videoHistory, setVideoHistory] = useState<Array<{ id: string; session_id: string; status: string; video_seconds: number | null; video_duration: number | null; created_at: string }>>([]);
  const [visitsHistory, setVisitsHistory] = useState<Array<{ id: string; event_type: string; session_id: string | null; user_agent: string | null; created_at: string; ip: string | null; city: string | null; region: string | null; country: string | null; country_code: string | null; latitude: number | null; longitude: number | null; timezone: string | null; org: string | null }>>([]);
  const [selectedVisit, setSelectedVisit] = useState<any | null>(null);
  const [locationMode, setLocationMode] = useState<"ip" | "gps">("ip");
  const [savingLocationMode, setSavingLocationMode] = useState(false);
  const [marqueeText, setMarqueeText] = useState("★ Teste 15 Dias Grátis Sem Compromisso !!");
  const [marqueeColor, setMarqueeColor] = useState("#ff1a1a");
  const [marqueeEffect, setMarqueeEffect] = useState<"flicker" | "blink" | "pulse" | "rainbow" | "none">("flicker");
  const [savingMarquee, setSavingMarquee] = useState(false);
  const [marqueeSaved, setMarqueeSaved] = useState(false);
  const [arrowStyle, setArrowStyle] = useState<string>(DEFAULT_ARROW_ID);
  const [arrowSize, setArrowSize] = useState<number>(96);
  const [savingArrow, setSavingArrow] = useState(false);
  const [notifTop, setNotifTop] = useState<number>(96);
  const [notifSide, setNotifSide] = useState<"left" | "right">("left");
  const [notifGap, setNotifGap] = useState<number>(12);
  const [savingNotifPos, setSavingNotifPos] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("557799927624");
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [whatsappSaved, setWhatsappSaved] = useState(false);
  const [couponEnabled, setCouponEnabled] = useState<boolean>(false);
  const [couponValue, setCouponValue] = useState<number>(50);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [generatedPin, setGeneratedPin] = useState<string>("");
  const [pinCopied, setPinCopied] = useState(false);
  const [copiedPinId, setCopiedPinId] = useState<string>("");
  const [pinHistory, setPinHistory] = useState<Array<{ pin: string; createdAt: number }>>([]);
  const [pinDuplicateWarning, setPinDuplicateWarning] = useState<string>("");

  const PIN_HISTORY_KEY = "admin_pin_history_v1";
  const PIN_ARCHIVE_KEY = "admin_pin_archive_v1";
  const PIN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  const loadPinHistory = () => {
    try {
      const raw = localStorage.getItem(PIN_HISTORY_KEY);
      const arr: Array<{ pin: string; createdAt: number }> = raw ? JSON.parse(raw) : [];
      const now = Date.now();
      const fresh = arr.filter((p) => now - p.createdAt < PIN_TTL_MS);
      if (fresh.length !== arr.length) {
        localStorage.setItem(PIN_HISTORY_KEY, JSON.stringify(fresh));
      }
      setPinHistory(fresh);
      return fresh;
    } catch {
      setPinHistory([]);
      return [];
    }
  };

  const persistPinHistory = (list: Array<{ pin: string; createdAt: number }>) => {
    localStorage.setItem(PIN_HISTORY_KEY, JSON.stringify(list));
    setPinHistory(list);
  };

  const loadPinArchive = (): Array<{ pin: string; createdAt: number }> => {
    try {
      const raw = localStorage.getItem(PIN_ARCHIVE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const appendToPinArchive = (pin: string, createdAt: number) => {
    const arr = loadPinArchive();
    arr.unshift({ pin, createdAt });
    // Mantém no máximo 5040 entradas (todas combinações possíveis sem repetição)
    const trimmed = arr.slice(0, 5040);
    localStorage.setItem(PIN_ARCHIVE_KEY, JSON.stringify(trimmed));
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const fetchCurrentVideo = async () => {
    const res = await fetch("/api/settings/video_url");
    const data = await res.json();
    if (data.value) setCurrentVideoUrl(data.value);
  };

  // Atualiza a cada 2s: somente "Online agora" e "Ativos"
  const fetchLive = async () => {
    const now = Date.now();
    const since30s = new Date(now - 6 * 1000).toISOString();
    const since5m = new Date(now - 5 * 60 * 1000).toISOString();
    const since24 = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const [online, active, viewers, visits] = await Promise.all([
      supabase.from("site_presence").select("*", { count: "exact", head: true }).gte("last_seen", since30s),
      supabase.from("site_presence").select("*", { count: "exact", head: true }).gte("last_seen", since5m),
      supabase.from("site_presence")
        .select("session_id, video_status, video_seconds, video_duration, last_seen")
        .gte("last_seen", since5m)
        .order("last_seen", { ascending: false }),
      supabase.from("site_visits")
        .select("id, event_type, session_id, user_agent, created_at, ip, city, region, country, country_code, latitude, longitude, timezone, org")
        .gte("created_at", since24)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    setOnlineNow(online.count ?? 0);
    setVisitsLiveWindow(active.count ?? 0);
    setVideoViewers((viewers.data ?? []) as any);
    setVisitsHistory((visits.data ?? []) as any);
    setLastUpdated(new Date());
  };

  // Estatísticas mais "pesadas" (24h + cliques) — atualiza com menos frequência
  const fetchStats = async () => {
    const now = Date.now();
    const since24 = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const [v24, accessClicks, qrClicks, history] = await Promise.all([
      supabase.from("site_visits").select("*", { count: "exact", head: true }).eq("event_type", "visit").gte("created_at", since24),
      supabase.from("site_visits").select("*", { count: "exact", head: true }).eq("event_type", "click_access_site").gte("created_at", since24),
      supabase.from("site_visits").select("*", { count: "exact", head: true }).eq("event_type", "click_qr_apk").gte("created_at", since24),
      supabase.from("site_video_history")
        .select("id, session_id, status, video_seconds, video_duration, created_at")
        .gte("created_at", since24)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    setVisits24h(v24.count ?? 0);
    setClicksAccess24h(accessClicks.count ?? 0);
    setClicksQr24h(qrClicks.count ?? 0);
    setVideoHistory((history.data ?? []) as any);
  };

  // Gráfico dos últimos 7 dias
  const fetchChart = async () => {
    const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("site_visits")
      .select("event_type, created_at")
      .gte("created_at", since7)
      .limit(10000);
    if (error || !data) return;
    const buckets: Record<string, { visitas: number; acessar: number; qr: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      buckets[key] = { visitas: 0, acessar: 0, qr: 0 };
    }
    for (const row of data as any[]) {
      const key = new Date(row.created_at).toISOString().slice(0, 10);
      if (!buckets[key]) continue;
      if (row.event_type === "visit") buckets[key].visitas++;
      else if (row.event_type === "click_access_site") buckets[key].acessar++;
      else if (row.event_type === "click_qr_apk") buckets[key].qr++;
    }
    setChartData(
      Object.entries(buckets).map(([key, v]) => ({
        day: new Date(key).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        ...v,
      }))
    );
  };

  const fetchLocationMode = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "location_mode")
      .maybeSingle();
    if (data?.value === "gps" || data?.value === "ip") setLocationMode(data.value);
  };

  const updateLocationMode = async (mode: "ip" | "gps") => {
    setSavingLocationMode(true);
    const prev = locationMode;
    setLocationMode(mode);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: "location_mode", value: mode }, { onConflict: "key" });
    if (error) {
      console.error("location_mode save error", error);
      setLocationMode(prev);
      alert("Não foi possível salvar o modo de localização.");
    }
    setSavingLocationMode(false);
  };

  const fetchMarquee = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["marquee_text", "marquee_color", "marquee_effect"]);
    (data ?? []).forEach((r: any) => {
      if (r.key === "marquee_text" && r.value) setMarqueeText(r.value);
      else if (r.key === "marquee_color" && r.value) setMarqueeColor(r.value);
      else if (r.key === "marquee_effect" && r.value) setMarqueeEffect(r.value);
    });
  };

  const saveMarquee = async () => {
    setSavingMarquee(true);
    setMarqueeSaved(false);
    const rows = [
      { key: "marquee_text", value: marqueeText },
      { key: "marquee_color", value: marqueeColor },
      { key: "marquee_effect", value: marqueeEffect },
    ];
    const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) {
      console.error("marquee save error", error);
      alert("Não foi possível salvar o letreiro.");
    } else {
      setMarqueeSaved(true);
      setTimeout(() => setMarqueeSaved(false), 2500);
    }
    setSavingMarquee(false);
  };

  const fetchArrowStyle = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["arrow_style", "arrow_size"]);
    (data ?? []).forEach((r: any) => {
      if (r.key === "arrow_style" && r.value) setArrowStyle(r.value);
      else if (r.key === "arrow_size" && r.value) {
        const n = parseInt(r.value, 10);
        if (!isNaN(n)) setArrowSize(n);
      }
    });
  };

  const saveArrowStyle = async (id: string) => {
    setArrowStyle(id);
    setSavingArrow(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert([{ key: "arrow_style", value: id }], { onConflict: "key" });
    if (error) {
      console.error("arrow save error", error);
      alert("Não foi possível salvar a seta.");
    }
    setSavingArrow(false);
  };

  const saveArrowSize = async (size: number) => {
    setArrowSize(size);
    setSavingArrow(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert([{ key: "arrow_size", value: String(size) }], { onConflict: "key" });
    if (error) {
      console.error("arrow size save error", error);
    }
    setSavingArrow(false);
  };


  const fetchNotifPosition = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "notif_position")
      .maybeSingle();
    if (data?.value) {
      try {
        const p = JSON.parse(data.value);
        if (typeof p.top === "number") setNotifTop(p.top);
        if (p.side === "left" || p.side === "right") setNotifSide(p.side);
        if (typeof p.gap === "number") setNotifGap(p.gap);
      } catch {}
    }
  };

  const saveNotifPosition = async (partial?: Partial<{ top: number; side: "left" | "right"; gap: number }>) => {
    const payload = {
      top: partial?.top ?? notifTop,
      side: partial?.side ?? notifSide,
      gap: partial?.gap ?? notifGap,
    };
    setSavingNotifPos(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert([{ key: "notif_position", value: JSON.stringify(payload) }], { onConflict: "key" });
    if (error) {
      console.error("notif position save error", error);
    }
    setSavingNotifPos(false);
  };

  const fetchWhatsapp = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_number")
      .maybeSingle();
    const v = (data?.value ?? "").replace(/\D/g, "");
    if (v) setWhatsappNumber(v);
  };

  const saveWhatsapp = async () => {
    const v = whatsappNumber.replace(/\D/g, "");
    if (v.length < 10) {
      alert("Número inválido. Inclua DDI + DDD + número (ex.: 557799927624).");
      return;
    }
    setSavingWhatsapp(true);
    setWhatsappSaved(false);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: "whatsapp_number", value: v }, { onConflict: "key" });
    if (error) {
      console.error("whatsapp save error", error);
      alert("Não foi possível salvar o número do WhatsApp.");
    } else {
      setWhatsappNumber(v);
      setWhatsappSaved(true);
      setTimeout(() => setWhatsappSaved(false), 2500);
    }
    setSavingWhatsapp(false);
  };

  const fetchCoupon = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["coupon_enabled", "coupon_value"]);
    (data ?? []).forEach((r: any) => {
      if (r.key === "coupon_enabled") setCouponEnabled(r.value === "true");
      else if (r.key === "coupon_value") {
        const n = parseInt(r.value, 10);
        if (!isNaN(n)) setCouponValue(n);
      }
    });
  };

  const saveCoupon = async (partial?: { enabled?: boolean; value?: number }) => {
    const enabled = partial?.enabled ?? couponEnabled;
    const value = partial?.value ?? couponValue;
    setSavingCoupon(true);
    const rows = [
      { key: "coupon_enabled", value: enabled ? "true" : "false" },
      { key: "coupon_value", value: String(value) },
    ];
    const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) {
      console.error("coupon save error", error);
      alert("Não foi possível salvar o cupom.");
    }
    setSavingCoupon(false);
  };

  const generateCoupon = async () => {
    const opts = [50, 60, 75];
    const v = opts[Math.floor(Math.random() * opts.length)];
    setCouponValue(v);
    await saveCoupon({ value: v });
  };

  useEffect(() => {
    if (!authenticated) return;
    fetchCurrentVideo();
    fetchLocationMode();
    fetchMarquee();
    fetchArrowStyle();
    fetchNotifPosition();
    ensureArrowStyles();
    fetchWhatsapp();
    fetchCoupon();
    loadPinHistory();
    fetchLive();
    fetchStats();
    fetchChart();
    const statsInterval = setInterval(() => {
      fetchStats();
      fetchChart();
    }, 30000);
    if (!autoRefresh) {
      return () => clearInterval(statsInterval);
    }
    const liveInterval = setInterval(fetchLive, 2000);
    return () => {
      clearInterval(statsInterval);
      clearInterval(liveInterval);
    };
  }, [authenticated, autoRefresh]);


  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const handleResetStats = async () => {
    if (!confirm("Tem certeza que deseja zerar todas as estatísticas agora?")) return;
    const { error: e1 } = await supabase.from("site_visits").delete().not("id", "is", null);
    const { error: e2 } = await supabase.from("site_presence").delete().not("session_id", "is", null);
    const { error: e3 } = await supabase.from("site_video_history").delete().not("id", "is", null);
    if (e1 || e2 || e3) {
      alert("Erro ao zerar estatísticas.");
      console.error(e1, e2, e3);
      return;
    }
    await Promise.all([fetchLive(), fetchStats(), fetchChart()]);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadSuccess(false);

    try {
      const formData = new FormData();
      formData.append("video", file);

      const res = await fetch("/api/upload-video", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      setCurrentVideoUrl(data.url);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Erro ao enviar o vídeo. Tente novamente.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-6 bg-card border border-border rounded-xl p-8"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
              <Lock className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Área restrita</h1>
            <p className="text-sm text-muted-foreground text-center">
              Digite a senha para acessar o painel.
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(false);
              }}
              placeholder="Senha"
              className="w-full px-4 py-3 rounded-lg bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground"
            />
            {error && (
              <p className="text-sm text-destructive">Senha incorreta.</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all"
          >
            Entrar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-6 py-10">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao site
          </button>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Painel Admin</h1>
          <p className="text-muted-foreground text-sm">
            Faça upload do vídeo que será exibido na página principal.
          </p>
        </div>

        {/* Visitas em tempo real */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Monitoramento ao vivo</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={`w-2 h-2 rounded-full ${autoRefresh ? "bg-green-500 animate-pulse" : "bg-muted-foreground"}`} />
              {autoRefresh ? "Atualizando a cada 2s" : "Pausado"}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setAutoRefresh((v) => !v)}
                className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-secondary transition-colors"
              >
                {autoRefresh ? "Pausar" : "Retomar"}
              </button>
              <button
                onClick={() => { fetchLive(); fetchStats(); fetchChart(); }}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:brightness-110 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Atualizar
              </button>
              <button
                onClick={handleResetStats}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md bg-destructive text-destructive-foreground hover:brightness-110 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Zerar agora
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="rounded-lg bg-secondary p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Online agora</div>
              <div className="text-3xl font-bold text-primary mt-1">{onlineNow}</div>
              <div className="text-xs text-muted-foreground mt-1">Últimos 6 segundos</div>
            </div>
            <div className="rounded-lg bg-secondary p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Ativos</div>
              <div className="text-3xl font-bold text-foreground mt-1">{visitsLiveWindow}</div>
              <div className="text-xs text-muted-foreground mt-1">Últimos 5 min</div>
            </div>
            <div className="rounded-lg bg-secondary p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Visitas 24h</div>
              <div className="text-3xl font-bold text-foreground mt-1">{visits24h}</div>
              <div className="text-xs text-muted-foreground mt-1">Janela móvel</div>
            </div>
            <div className="rounded-lg bg-secondary p-4 flex flex-col gap-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5" /> Cliques "Acessar site"
              </div>
              <div className="text-3xl font-bold text-foreground mt-1">{clicksAccess24h}</div>
              <div className="text-xs text-muted-foreground">Últimas 24h</div>
            </div>
            <div className="rounded-lg bg-secondary p-4 flex flex-col gap-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" /> Cliques no QR (APK)
              </div>
              <div className="text-3xl font-bold text-foreground mt-1">{clicksQr24h}</div>
              <div className="text-xs text-muted-foreground">Últimas 24h</div>
            </div>
            <div className="rounded-lg bg-secondary p-4 flex flex-col justify-center">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Atualizado</div>
              <div className="text-sm font-semibold text-foreground mt-1">
                {lastUpdated.toLocaleTimeString("pt-BR")}
              </div>
            </div>
          </div>
        </div>

        {/* Espectadores do vídeo em tempo real */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Vídeo — quem está assistindo agora</h2>
            <span className="ml-auto text-xs text-muted-foreground">{videoViewers.filter(v => v.video_status && v.video_status !== "not_started").length} sessões</span>
          </div>
          {videoViewers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum visitante ativo no momento.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-auto">
              {videoViewers.map((v) => {
                const fmt = (s: number) => {
                  const m = Math.floor(s / 60);
                  const sec = Math.floor(s % 60);
                  return `${m}:${sec.toString().padStart(2, "0")}`;
                };
                const status = v.video_status || "not_started";
                const seconds = v.video_seconds ?? 0;
                const duration = v.video_duration ?? 0;
                const pct = duration > 0 ? Math.min(100, (seconds / duration) * 100) : 0;
                const label =
                  status === "playing" ? "Assistindo" :
                  status === "paused" ? "Pausado" :
                  status === "completed" ? "Assistiu completo" :
                  "Não iniciou";
                const Icon = status === "playing" ? Play : status === "paused" ? Pause : status === "completed" ? CheckCircle2 : Video;
                const color =
                  status === "playing" ? "text-green-500" :
                  status === "paused" ? "text-amber-500" :
                  status === "completed" ? "text-primary" :
                  "text-muted-foreground";
                return (
                  <div key={v.session_id} className="rounded-lg bg-secondary p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex items-center gap-1.5 text-xs font-semibold ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </div>
                      <div className="text-xs font-mono text-foreground">
                        {fmt(seconds)}{duration > 0 && ` / ${fmt(duration)}`}
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-background rounded-full overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1 text-[10px] text-muted-foreground font-mono truncate">
                      {v.session_id.slice(0, 8)} · {pct.toFixed(0)}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Histórico de visualizações do vídeo (24h) */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Histórico do vídeo — últimas 24h</h2>
            <span className="ml-auto text-xs text-muted-foreground">{videoHistory.length} eventos</span>
          </div>
          {videoHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum evento de vídeo nas últimas 24h.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-auto">
              {videoHistory.map((h) => {
                const fmt = (s: number) => {
                  const m = Math.floor(s / 60);
                  const sec = Math.floor(s % 60);
                  return `${m}:${sec.toString().padStart(2, "0")}`;
                };
                const seconds = h.video_seconds ?? 0;
                const duration = h.video_duration ?? 0;
                const pct = duration > 0 ? Math.min(100, (seconds / duration) * 100) : 0;
                const isCompleted = h.status === "completed";
                const label = isCompleted ? "Assistiu completo" : "Pausou";
                const Icon = isCompleted ? CheckCircle2 : Pause;
                const color = isCompleted ? "text-primary" : "text-amber-500";
                return (
                  <div key={h.id} className="rounded-lg bg-secondary p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex items-center gap-1.5 text-xs font-semibold ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(h.created_at).toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="text-xs font-mono text-foreground">
                        {fmt(seconds)}{duration > 0 && ` / ${fmt(duration)}`} · {pct.toFixed(0)}%
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono truncate">
                        {h.session_id.slice(0, 8)}
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-background rounded-full overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Disparar notificação fake — planos pagos */}
        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Notificações fake — planos pagos</h2>
            <p className="text-xs text-muted-foreground mt-1">Modo automático já está ativo. Clique para disparar uma agora.</p>
          </div>
          <button
            onClick={async () => {
              const ch = supabase.channel("fake-notifications");
              await ch.subscribe();
              await ch.send({ type: "broadcast", event: "show", payload: {} });
              setTimeout(() => supabase.removeChannel(ch), 500);
            }}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:brightness-110 transition"
          >
            Disparar agora
          </button>
        </div>

        {/* Disparar notificação fake — trial 15 dias grátis */}
        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Notificações fake — 15 dias grátis</h2>
            <p className="text-xs text-muted-foreground mt-1">Modo automático já está ativo. Clique para disparar uma agora.</p>
          </div>
          <button
            onClick={async () => {
              const ch = supabase.channel("fake-trial-notifications");
              await ch.subscribe();
              await ch.send({ type: "broadcast", event: "show", payload: {} });
              setTimeout(() => supabase.removeChannel(ch), 500);
            }}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:brightness-110 transition"
          >
            Disparar agora
          </button>
        </div>

        {/* Disparar notificação fake — WhatsApp (verde) */}
        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Notificações fake — Dúvidas WhatsApp</h2>
            <p className="text-xs text-muted-foreground mt-1">Banner verde "DÚVIDAS? CHAME NO WHATSAPP". Modo automático já está ativo.</p>
          </div>
          <button
            onClick={async () => {
              const ch = supabase.channel("fake-whatsapp-notifications");
              await ch.subscribe();
              await ch.send({ type: "broadcast", event: "show", payload: {} });
              setTimeout(() => supabase.removeChannel(ch), 500);
            }}
            style={{ backgroundColor: "#25D366" }}
            className="text-white px-4 py-2 rounded-lg text-sm font-semibold hover:brightness-110 transition"
          >
            Disparar agora
          </button>
        </div>

        {/* Disparar animação de parabéns com confete */}
        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Animação "Parabéns — 15 Dias Grátis"</h2>
            <p className="text-xs text-muted-foreground mt-1">Personagem animado + confete no centro do site (5s). Aparece automaticamente só na 1ª visita.</p>
          </div>
          <button
            onClick={async () => {
              const ch = supabase.channel("congrats-popup");
              await ch.subscribe();
              await ch.send({ type: "broadcast", event: "trigger", payload: {} });
              setTimeout(() => supabase.removeChannel(ch), 500);
            }}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:brightness-110 transition"
          >
            Disparar agora
          </button>
        </div>

        {/* Cupom premiado */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Cupom premiado — botão flutuante</h2>
            <span className={`ml-auto inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full font-semibold ${couponEnabled ? "bg-green-500/15 text-green-600" : "bg-muted text-muted-foreground"}`}>
              <span className={`w-2 h-2 rounded-full ${couponEnabled ? "bg-green-500 animate-pulse" : "bg-muted-foreground"}`} />
              {couponEnabled ? "Ativo" : "Desativado"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Gera um cupom aleatório de R$50, R$60 ou R$75 para 15 dias. Quando desativado, o cliente vê "Sem cupons disponíveis no momento".
          </p>

          <div className="rounded-lg bg-secondary p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Valor atual</div>
              <div className="text-3xl font-black text-primary mt-1">R$ {couponValue}</div>
              <div className="text-[11px] text-muted-foreground mt-1">15 dias de plano</div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={generateCoupon}
                disabled={savingCoupon}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-md bg-primary text-primary-foreground hover:brightness-110 transition disabled:opacity-50"
              >
                {savingCoupon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Gerar aleatório
              </button>
              <div className="flex gap-1">
                {[50, 60, 75].map((v) => (
                  <button
                    key={v}
                    onClick={() => { setCouponValue(v); saveCoupon({ value: v }); }}
                    className={`text-xs px-2 py-1 rounded-md border transition ${couponValue === v ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-secondary"}`}
                  >
                    R${v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => { const n = !couponEnabled; setCouponEnabled(n); saveCoupon({ enabled: n }); }}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition ${couponEnabled ? "bg-destructive text-destructive-foreground hover:brightness-110" : "bg-green-600 text-white hover:brightness-110"}`}
            >
              {couponEnabled ? "Desativar cupom" : "Ativar cupom"}
            </button>
          </div>
        </div>

        {/* Balões flutuantes */}
        <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-foreground">Balões flutuantes de recados</h2>
            <p className="text-xs text-muted-foreground mt-1">Já aparecem automaticamente pelo site a cada ~2 min. Clique para soltar um balão aleatório agora.</p>
          </div>
          <button
            onClick={async () => {
              const ch = supabase.channel("balloons-broadcast");
              await ch.subscribe();
              await ch.send({ type: "broadcast", event: "show", payload: {} });
              setTimeout(() => supabase.removeChannel(ch), 500);
            }}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:brightness-110 transition whitespace-nowrap"
          >
            Soltar balão
          </button>
        </div>


        {/* Histórico de visitas (24h) — tempo real */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Histórico de visitas — últimas 24h</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={`w-2 h-2 rounded-full ${autoRefresh ? "bg-green-500 animate-pulse" : "bg-muted-foreground"}`} />
              ao vivo
            </span>
            <span className="ml-auto text-xs text-muted-foreground">{visitsHistory.length} eventos</span>
          </div>
          {visitsHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma visita nas últimas 24h.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-auto">
              {visitsHistory.map((e) => {
                const labelMap: Record<string, string> = {
                  visit: "Visita",
                  click_access_site: 'Clique "Acessar site"',
                  click_qr_apk: "Clique no QR (APK)",
                };
                const label = labelMap[e.event_type] || e.event_type;
                const Icon = e.event_type === "visit" ? Users : e.event_type === "click_qr_apk" ? QrCode : MousePointerClick;
                const color = e.event_type === "visit" ? "text-primary" : e.event_type === "click_qr_apk" ? "text-blue-500" : "text-green-500";
                const locationParts = [e.city, e.region, e.country_code || e.country].filter(Boolean);
                const locationLabel = locationParts.length ? locationParts.join(", ") : "Localização desconhecida";
                return (
                  <button
                    key={e.id}
                    onClick={() => setSelectedVisit(e)}
                    className="w-full text-left rounded-lg bg-secondary p-3 hover:brightness-110 hover:ring-1 hover:ring-primary/40 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex items-center gap-1.5 text-xs font-semibold ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(e.created_at).toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-foreground">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{locationLabel}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <div className="text-[10px] text-muted-foreground font-mono truncate">
                        {(e.session_id ?? "").slice(0, 8)} {e.ip ? `· ${e.ip}` : ""}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate max-w-[50%] text-right">
                        {e.user_agent ?? ""}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal de detalhes da visita */}
        {selectedVisit && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setSelectedVisit(null)}
          >
            <div
              className="bg-card border border-border rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-auto"
              onClick={(ev) => ev.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    Detalhes da visita
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(selectedVisit.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedVisit(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 text-sm">
                {[
                  ["Evento", selectedVisit.event_type],
                  ["Cidade", selectedVisit.city],
                  ["Estado / Região", selectedVisit.region],
                  ["País", selectedVisit.country],
                  ["Código país", selectedVisit.country_code],
                  ["IP", selectedVisit.ip],
                  ["Provedor", selectedVisit.org],
                  ["Fuso horário", selectedVisit.timezone],
                  ["Coordenadas", selectedVisit.latitude && selectedVisit.longitude ? `${selectedVisit.latitude}, ${selectedVisit.longitude}` : null],
                  ["Sessão", selectedVisit.session_id],
                  ["Navegador", selectedVisit.user_agent],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex flex-col gap-0.5 border-b border-border pb-2 last:border-0">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</span>
                    <span className="text-foreground break-words">{v || <span className="text-muted-foreground italic">—</span>}</span>
                  </div>
                ))}
                {selectedVisit.latitude && selectedVisit.longitude && (
                  <a
                    href={`https://www.google.com/maps?q=${selectedVisit.latitude},${selectedVisit.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:brightness-110 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Ver no Google Maps
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Visitas e cliques — últimos 7 dias</h2>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    color: "hsl(var(--foreground))",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="visitas" name="Visitas" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="acessar" name='Cliques "Acessar site"' stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="qr" name="Cliques no QR" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Modo de detecção de localização */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Modo de localização no site</h2>
            {savingLocationMode && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Escolhe como a cidade/estado do visitante é detectada e exibida em "📍 Disponível em..." na página principal. A mudança é aplicada em tempo real para todos os visitantes.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => updateLocationMode("ip")}
              disabled={savingLocationMode}
              className={`rounded-lg border p-4 text-left transition-all ${
                locationMode === "ip"
                  ? "border-primary bg-primary/10 ring-2 ring-primary"
                  : "border-border bg-secondary hover:border-primary/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <Wifi className={`w-4 h-4 ${locationMode === "ip" ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-sm font-semibold text-foreground">Por IP (automático)</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Detecta automaticamente sem pedir permissão. Pode mostrar a cidade do provedor de internet.
              </p>
            </button>
            <button
              onClick={() => updateLocationMode("gps")}
              disabled={savingLocationMode}
              className={`rounded-lg border p-4 text-left transition-all ${
                locationMode === "gps"
                  ? "border-primary bg-primary/10 ring-2 ring-primary"
                  : "border-border bg-secondary hover:border-primary/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <Navigation className={`w-4 h-4 ${locationMode === "gps" ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-sm font-semibold text-foreground">Por GPS (preciso)</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Pede permissão ao visitante e usa o GPS do dispositivo. Mais preciso, mas requer aceite.
              </p>
            </button>
          </div>
        </div>

        {/* Letreiro LED do site (texto, cor, efeito) */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: marqueeColor }} />
            <h2 className="text-sm font-medium text-foreground">Letreiro LED do site</h2>
            {savingMarquee && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Edita o texto, a cor e o efeito do letreiro. As mudanças aparecem em tempo real no site principal.
          </p>

          {/* Preview */}
          <div
            className="rounded-lg overflow-hidden border border-border bg-black py-2"
            style={{
              boxShadow: `0 4px 20px ${marqueeColor}59`,
              backgroundImage: `radial-gradient(circle, ${marqueeColor}2e 1px, transparent 1.5px)`,
              backgroundSize: "6px 6px",
            }}
          >
            <div
              className={`${
                marqueeEffect === "blink" ? "led-blink" :
                marqueeEffect === "pulse" ? "led-pulse" :
                marqueeEffect === "rainbow" ? "led-rainbow" :
                marqueeEffect === "none" ? "" :
                "led-flicker"
              } text-center font-extrabold uppercase tracking-[0.2em] text-sm md:text-base px-4`}
              style={{
                color: marqueeColor,
                textShadow: `0 0 6px ${marqueeColor}, 0 0 14px ${marqueeColor}`,
              }}
            >
              {marqueeText || "Prévia do letreiro"}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">Texto</label>
            <input
              type="text"
              value={marqueeText}
              onChange={(e) => setMarqueeText(e.target.value)}
              placeholder="Texto do letreiro"
              className="w-full px-4 py-2.5 rounded-lg bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">Cor</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={marqueeColor}
                  onChange={(e) => setMarqueeColor(e.target.value)}
                  className="w-12 h-10 rounded-md border border-border bg-secondary cursor-pointer"
                />
                <input
                  type="text"
                  value={marqueeColor}
                  onChange={(e) => setMarqueeColor(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary text-sm font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["#ff1a1a", "#ff7a00", "#ffd400", "#22c55e", "#00d4ff", "#3b82f6", "#a855f7", "#ec4899", "#ffffff"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setMarqueeColor(c)}
                    className="w-6 h-6 rounded-full border border-border ring-1 ring-black/10 hover:scale-110 transition-transform"
                    style={{ background: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">Efeito</label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: "flicker", label: "Cintilar" },
                  { id: "blink", label: "Piscar" },
                  { id: "pulse", label: "Pulsar" },
                  { id: "rainbow", label: "Arco-íris" },
                  { id: "none", label: "Sem efeito" },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMarqueeEffect(opt.id)}
                    className={`text-xs px-3 py-2 rounded-md border transition-all ${
                      marqueeEffect === opt.id
                        ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary"
                        : "border-border bg-secondary text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={saveMarquee}
              disabled={savingMarquee}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all text-sm disabled:opacity-50"
            >
              {savingMarquee ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Salvar e aplicar agora
            </button>
            {marqueeSaved && (
              <span className="text-xs text-green-600 dark:text-green-400 font-semibold inline-flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Aplicado em tempo real
              </span>
            )}
          </div>
        </div>

        {/* Estilo da seta "Escaneia ou clica pra baixar" */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MoveDown className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Seta do site (Escaneia ou clica)</h2>
            {savingArrow && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Escolha entre {ARROW_PRESETS.length} combinações de formato e animação. A mudança é aplicada em tempo real no site principal.
          </p>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
            <span className="text-xs text-muted-foreground">Atual:</span>
            <div className="flex items-center justify-center" style={{ width: Math.min(arrowSize, 120), height: Math.min(arrowSize, 120) }}>
              <AnimatedArrow id={arrowStyle} size={Math.min(arrowSize, 120)} color="#000000" />
            </div>
            <span className="text-xs font-semibold text-foreground">
              {ARROW_PRESETS.find((p) => p.id === arrowStyle)?.label ?? arrowStyle}
            </span>
          </div>

          <div className="space-y-2 p-3 rounded-lg bg-background border border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Tamanho da seta</label>
              <span className="text-xs font-mono text-muted-foreground">{arrowSize}px</span>
            </div>
            <input
              type="range"
              min={24}
              max={240}
              step={2}
              value={arrowSize}
              onChange={(e) => setArrowSize(parseInt(e.target.value, 10))}
              onMouseUp={(e) => saveArrowSize(parseInt((e.target as HTMLInputElement).value, 10))}
              onTouchEnd={(e) => saveArrowSize(parseInt((e.target as HTMLInputElement).value, 10))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Pequeno</span><span>Médio</span><span>Grande</span>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[420px] overflow-y-auto p-1">
            {ARROW_PRESETS.map((p) => {
              const selected = p.id === arrowStyle;
              return (
                <button
                  key={p.id}
                  onClick={() => saveArrowStyle(p.id)}
                  className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg border transition-all ${
                    selected
                      ? "border-primary bg-primary/10 ring-2 ring-primary"
                      : "border-border bg-background hover:border-primary/50 hover:bg-muted"
                  }`}
                  title={p.label}
                >
                  <div className="h-12 flex items-center justify-center">
                    <AnimatedArrow id={p.id} size={40} color="#000000" />
                  </div>
                  <span className="text-[10px] text-foreground text-center leading-tight line-clamp-2">
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Posição das notificações fake */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MoveDown className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Posição das notificações fake</h2>
            {savingNotifPos && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Ajuste onde as notificações aparecem na tela. Elas ficam enfileiradas (empilhadas) automaticamente quando há mais de uma visível ao mesmo tempo.
          </p>

          <div className="space-y-2 p-3 rounded-lg bg-background border border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Distância do topo</label>
              <span className="text-xs font-mono text-muted-foreground">{notifTop}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={600}
              step={4}
              value={notifTop}
              onChange={(e) => setNotifTop(parseInt(e.target.value, 10))}
              onMouseUp={(e) => saveNotifPosition({ top: parseInt((e.target as HTMLInputElement).value, 10) })}
              onTouchEnd={(e) => saveNotifPosition({ top: parseInt((e.target as HTMLInputElement).value, 10) })}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Topo</span><span>Meio</span><span>Baixo</span>
            </div>
          </div>

          <div className="space-y-2 p-3 rounded-lg bg-background border border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Espaço entre notificações</label>
              <span className="text-xs font-mono text-muted-foreground">{notifGap}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={2}
              value={notifGap}
              onChange={(e) => setNotifGap(parseInt(e.target.value, 10))}
              onMouseUp={(e) => saveNotifPosition({ gap: parseInt((e.target as HTMLInputElement).value, 10) })}
              onTouchEnd={(e) => saveNotifPosition({ gap: parseInt((e.target as HTMLInputElement).value, 10) })}
              className="w-full accent-primary"
            />
          </div>

          <div className="p-3 rounded-lg bg-background border border-border">
            <label className="text-xs font-medium text-foreground block mb-2">Lado da tela</label>
            <div className="grid grid-cols-2 gap-2">
              {(["left", "right"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => { setNotifSide(s); saveNotifPosition({ side: s }); }}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
                    notifSide === s
                      ? "border-primary bg-primary/10 ring-2 ring-primary text-foreground"
                      : "border-border bg-background hover:border-primary/50 text-muted-foreground"
                  }`}
                >
                  {s === "left" ? "Esquerda" : "Direita"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Número do WhatsApp */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-green-500" />
            <h2 className="text-sm font-medium text-foreground">Número do WhatsApp</h2>
            {savingWhatsapp && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground ml-auto" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Aplica em tempo real ao ícone flutuante e à notificação de WhatsApp no site. Use o formato internacional (DDI + DDD + número), só números.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">Número (com DDI)</label>
            <input
              type="tel"
              inputMode="numeric"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
              placeholder="557799927624"
              className="w-full px-4 py-2.5 rounded-lg bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground text-sm font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              Exemplo: <span className="font-mono">557799927624</span> (Brasil 55 + DDD 77 + número).
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={saveWhatsapp}
              disabled={savingWhatsapp}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all text-sm disabled:opacity-50"
            >
              {savingWhatsapp ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Salvar e aplicar agora
            </button>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-md border border-border hover:bg-secondary transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Testar link
            </a>
            {whatsappSaved && (
              <span className="text-xs text-green-600 dark:text-green-400 font-semibold inline-flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Aplicado em tempo real
              </span>
            )}
          </div>
        </div>

        {/* Gerador de senha de 4 dígitos */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-medium text-foreground">Gerar senha de 4 dígitos</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Gera uma senha numérica de 4 dígitos sem repetir nenhum dígito. Senhas geradas ficam no histórico por 7 dias e nunca se repetem nesse período. Além disso, mantemos um arquivo permanente e avisamos se uma senha já foi gerada antes (mesmo já removida do histórico).
          </p>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-[140px] px-4 py-3 rounded-lg bg-secondary border border-border font-mono text-2xl tracking-[0.5em] text-center text-foreground select-all">
              {generatedPin || "----"}
            </div>
            <button
              onClick={() => {
                const current = loadPinHistory();
                const archive = loadPinArchive();
                const usedActive = new Set(current.map((p) => p.pin));
                const archiveMap = new Map(archive.map((p) => [p.pin, p.createdAt]));

                const shuffleDigits = () => {
                  const digits = ["0","1","2","3","4","5","6","7","8","9"];
                  for (let i = digits.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [digits[i], digits[j]] = [digits[j], digits[i]];
                  }
                  return digits.slice(0, 4).join("");
                };

                // 1ª tentativa: nunca vista (nem no histórico ativo, nem no arquivo permanente)
                let pin = "";
                let tries = 0;
                const maxTries = 3000;
                while (tries < maxTries) {
                  const candidate = shuffleDigits();
                  if (!usedActive.has(candidate) && !archiveMap.has(candidate)) {
                    pin = candidate;
                    break;
                  }
                  tries++;
                }

                let warning = "";

                // 2ª tentativa: aceitar uma que só está no arquivo permanente (já foi gerada antes mas saiu do histórico)
                if (!pin) {
                  tries = 0;
                  while (tries < maxTries) {
                    const candidate = shuffleDigits();
                    if (!usedActive.has(candidate) && archiveMap.has(candidate)) {
                      pin = candidate;
                      const prevAt = archiveMap.get(candidate)!;
                      const prevDate = new Date(prevAt).toLocaleString("pt-BR", {
                        day: "2-digit", month: "2-digit", year: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                      });
                      warning = `⚠️ Atenção: a senha ${candidate} já foi gerada em ${prevDate} e foi removida do histórico (mais de 7 dias). Está se repetindo agora.`;
                      alert(warning);
                      break;
                    }
                    tries++;
                  }
                }

                // Fallback extremo: todas as combinações já usadas
                if (!pin) {
                  pin = shuffleDigits();
                  warning = `⚠️ Atenção: a senha ${pin} é repetida! Todas as combinações possíveis já foram geradas.`;
                  alert(warning);
                }

                setPinDuplicateWarning(warning);
                setGeneratedPin(pin);
                setPinCopied(false);
                const createdAt = Date.now();
                const next = [{ pin, createdAt }, ...current.filter((p) => p.pin !== pin)].slice(0, 200);
                persistPinHistory(next);
                appendToPinArchive(pin, createdAt);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Gerar
            </button>
            <button
              onClick={async () => {
                if (!generatedPin) return;
                try {
                  await navigator.clipboard.writeText(generatedPin);
                  setPinCopied(true);
                  setTimeout(() => setPinCopied(false), 2000);
                } catch {
                  alert("Não foi possível copiar.");
                }
              }}
              disabled={!generatedPin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border hover:bg-secondary transition-colors text-sm disabled:opacity-50"
            >
              <Copy className="w-4 h-4" />
              {pinCopied ? "Copiado!" : "Copiar"}
            </button>
          </div>

          {pinDuplicateWarning && (
            <div className="text-xs text-destructive font-semibold p-2 rounded-md border border-destructive/40 bg-destructive/10">
              {pinDuplicateWarning}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Histórico ({pinHistory.length})
              </h3>
              {pinHistory.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm("Limpar todo o histórico de senhas?")) {
                      persistPinHistory([]);
                    }
                  }}
                  className="text-[11px] text-muted-foreground hover:text-destructive transition-colors inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Limpar
                </button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Senhas são removidas automaticamente após 7 dias.
            </p>
            {pinHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-2">Nenhuma senha gerada ainda.</p>
            ) : (
              <ul className="space-y-1.5 max-h-64 overflow-y-auto">
                {pinHistory.map((item) => {
                  const id = `${item.pin}-${item.createdAt}`;
                  const date = new Date(item.createdAt);
                  return (
                    <li key={id} className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary border border-border">
                      <span className="font-mono text-lg tracking-[0.3em] text-foreground flex-1">{item.pin}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(item.pin);
                            setCopiedPinId(id);
                            setTimeout(() => setCopiedPinId(""), 2000);
                          } catch {
                            alert("Não foi possível copiar.");
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border border-border hover:bg-background transition-colors"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedPinId === id ? "Copiado!" : "Copiar"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>


        {/* Upload */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <label className="text-sm font-medium text-foreground block">
            Upload do vídeo
          </label>
          <p className="text-xs text-muted-foreground">
            Selecione um vídeo do seu celular (MP4, MOV, WebM). Máximo 50MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleUpload}
            className="hidden"
            id="video-upload"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all text-sm disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : uploadSuccess ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Vídeo salvo!
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Escolher vídeo
              </>
            )}
          </button>
        </div>

        {/* Redirect link info */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-3">
          <label className="text-sm font-medium text-foreground block">
            Link do botão CTA
          </label>
          <a
            href={REDIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-primary hover:underline text-sm"
          >
            <ExternalLink className="w-4 h-4" />
            {REDIRECT_URL}
          </a>
          <p className="text-xs text-muted-foreground">
            Este é o link fixo do botão na página principal.
          </p>
        </div>

        {/* Preview */}
        {currentVideoUrl && (
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-foreground">Vídeo atual</h2>
            <div className="aspect-video rounded-xl overflow-hidden border border-border bg-secondary">
              <video
                src={currentVideoUrl}
                controls
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
