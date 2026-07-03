
import { useEffect, useRef, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import QRlogo from "@/assets/QRlogo.png";
import WhatsappIcon from "@/assets/whatsapp-icon.png";
import FakeNotifications from "@/components/FakeNotifications";
import FakeTrialNotifications from "@/components/FakeTrialNotifications";
import FakeWhatsappNotifications from "@/components/FakeWhatsappNotifications";
import CongratsPopup from "@/components/CongratsPopup";
import { supabase } from "@/integrations/supabase/client";
import { useWhatsappNumber } from "@/hooks/useWhatsappNumber";
import { AnimatedArrow, DEFAULT_ARROW_ID, ensureArrowStyles } from "@/components/ArrowPresets";

const REDIRECT_URL = "https://comandafacilx.netlify.app/";
const APK_URL = "https://www.mediafire.com/file/j62wjx1pzz1uw1o/Comandafacil.apk/file";
const VIDEO_URL = "/uploads/video-demo.mp4";

const Index = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mainCtaRef = useRef<HTMLAnchorElement>(null);
  const { waUrl } = useWhatsappNumber();
  const [userLocation, setUserLocation] = useState<{ city?: string; region?: string }>({});
  const [waChoiceOpen, setWaChoiceOpen] = useState(false);
  const [showFloatingCta, setShowFloatingCta] = useState(true);
  const [arrowStyle, setArrowStyle] = useState<string>(DEFAULT_ARROW_ID);
  const [marquee, setMarquee] = useState<{ text: string; color: string; effect: string }>({
    text: "★ Teste 15 Dias Grátis Sem Compromisso !!",
    color: "#ff1a1a",
    effect: "flicker",
  });
  const videoStateRef = useRef<{ status: string; seconds: number; duration: number }>({
    status: "not_started",
    seconds: 0,
    duration: 0,
  });

  useEffect(() => {
    const VISITOR_KEY = "site_visitor_id";
    const COUNTED_KEY = "site_visitor_counted";
    const GEO_KEY = "site_visitor_geo";
    let visitorId = localStorage.getItem(VISITOR_KEY);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
    sessionStorage.setItem("site_visit_session", visitorId);

    // Cache de geolocalização por IP (24h)
    type Geo = {
      ip?: string; city?: string; region?: string; country?: string; country_code?: string;
      latitude?: number; longitude?: number; timezone?: string; org?: string;
    };
    let geo: Geo = {};
    try {
      const cached = localStorage.getItem(GEO_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.ts && Date.now() - parsed.ts < 24 * 60 * 60 * 1000) {
          geo = parsed.data || {};
        }
      }
    } catch {}

    const saveGeo = (g: Geo) => {
      try { localStorage.setItem(GEO_KEY, JSON.stringify({ ts: Date.now(), data: g })); } catch {}
      geo = g;
    };

    const reverseGeocode = async (lat: number, lon: number): Promise<Partial<Geo>> => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`);
        if (!r.ok) return {};
        const d = await r.json();
        const a = d.address || {};
        return {
          city: a.city || a.town || a.village || a.municipality || a.county,
          region: a.state,
          country: a.country,
          country_code: (a.country_code || "").toUpperCase(),
        };
      } catch { return {}; }
    };

    const fetchPreciseGeo = (): Promise<Geo | null> => {
      return new Promise((resolve) => {
        if (!("geolocation" in navigator)) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude, longitude } = pos.coords;
            const rev = await reverseGeocode(latitude, longitude);
            const g: Geo = { ...geo, latitude, longitude, ...rev };
            saveGeo(g);
            if (rev.city || rev.region) setUserLocation({ city: rev.city, region: rev.region });
            resolve(g);
          },
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
    };

    const fetchGeo = async (): Promise<Geo> => {
      // Detecção automática via IP (sem pedir permissão ao usuário)
      try {
        const res = await fetch("https://ipapi.co/json/", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          const g: Geo = {
            ip: d.ip,
            city: d.city,
            region: d.region,
            country: d.country_name,
            country_code: d.country_code,
            latitude: d.latitude,
            longitude: d.longitude,
            timezone: d.timezone,
            org: d.org,
          };
          saveGeo(g);
          if (g.city || g.region) setUserLocation({ city: g.city, region: g.region });
          return g;
        }
      } catch {}
      return geo;
    };

    // Modo de localização configurado pelo admin (ip | gps)
    type LocMode = "ip" | "gps";
    let locationMode: LocMode = "ip";

    const detectByMode = async (mode: LocMode) => {
      if (mode === "gps") {
        const precise = await fetchPreciseGeo();
        if (!precise) await fetchGeo(); // fallback IP se permissão negada
      } else {
        await fetchGeo();
      }
    };

    const logVisitOnce = () => {
      if (localStorage.getItem(COUNTED_KEY)) return;
      localStorage.setItem(COUNTED_KEY, "1");
      supabase
        .from("site_visits")
        .insert({ session_id: visitorId, user_agent: navigator.userAgent, event_type: "visit", ...geo })
        .then(({ error }) => {
          if (error) console.error("visit log error", error);
        });
    };

    // Heartbeat de presença em tempo real (quem está no site agora)
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
    const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
    const heartbeat = () => {
      const vs = videoStateRef.current;
      supabase
        .from("site_presence")
        .upsert(
          {
            session_id: visitorId!,
            last_seen: new Date().toISOString(),
            user_agent: navigator.userAgent,
            current_path: window.location.pathname,
            video_status: vs.status,
            video_seconds: Math.floor(vs.seconds),
            video_duration: Math.floor(vs.duration),
            ...geo,
          },
          { onConflict: "session_id" }
        )
        .then(({ error }) => {
          if (error) console.error("presence error", error);
        });
    };

    // Carrega o modo, detecta, registra visita e inicia heartbeat
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "location_mode")
      .maybeSingle()
      .then(async ({ data }) => {
        if (data?.value === "gps" || data?.value === "ip") locationMode = data.value;
        await detectByMode(locationMode);
        logVisitOnce();
        heartbeat();
      });

    // Realtime: quando o admin muda o modo, re-detecta na hora
    const settingsChannel = supabase
      .channel("site-settings-location-mode")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings", filter: "key=eq.location_mode" },
        async (payload: any) => {
          const newValue = payload?.new?.value;
          if (newValue !== "ip" && newValue !== "gps") return;
          if (newValue === locationMode) return;
          locationMode = newValue;
          await detectByMode(locationMode);
          heartbeat();
        }
      )
      .subscribe();

    // Listeners do vídeo
    const v = videoRef.current;
    const logHistory = (status: string) => {
      const s = videoStateRef.current;
      supabase
        .from("site_video_history")
        .insert({
          session_id: visitorId!,
          status,
          video_seconds: Math.floor(s.seconds),
          video_duration: Math.floor(s.duration),
          user_agent: navigator.userAgent,
        })
        .then(({ error }) => { if (error) console.error("video history error", error); });
    };
    const onPlay = () => { videoStateRef.current.status = "playing"; heartbeat(); };
    const onPause = () => {
      const s = videoStateRef.current;
      if (s.duration && s.seconds >= s.duration - 0.5) s.status = "completed";
      else s.status = "paused";
      logHistory(s.status);
      heartbeat();
    };
    const onEnded = () => { videoStateRef.current.status = "completed"; logHistory("completed"); heartbeat(); };
    const onTimeUpdate = () => {
      if (!v) return;
      videoStateRef.current.seconds = v.currentTime;
      videoStateRef.current.duration = v.duration || 0;
    };
    const onLoaded = () => { if (v) videoStateRef.current.duration = v.duration || 0; };
    if (v) {
      v.addEventListener("play", onPlay);
      v.addEventListener("pause", onPause);
      v.addEventListener("ended", onEnded);
      v.addEventListener("timeupdate", onTimeUpdate);
      v.addEventListener("loadedmetadata", onLoaded);
    }

    // Remove presença imediatamente quando o usuário sai (sendBeacon sobrevive ao unload)
    const removePresence = () => {
      const url = `${SUPABASE_URL}/rest/v1/site_presence?session_id=eq.${visitorId}`;
      try {
        const blob = new Blob([JSON.stringify({})], { type: "application/json" });
        // sendBeacon só faz POST; usamos fetch com keepalive para DELETE
        fetch(url, {
          method: "DELETE",
          keepalive: true,
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            "Content-Type": "application/json",
          },
        }).catch(() => {});
        // fallback adicional via sendBeacon (POST com header X-HTTP-Method-Override não é suportado em PostgREST,
        // então mantemos apenas o fetch keepalive acima)
        void blob;
      } catch {}
    };
    const interval = setInterval(heartbeat, 2000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") heartbeat();
      else removePresence();
    };
    const onLeave = () => removePresence();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      clearInterval(interval);
      supabase.removeChannel(settingsChannel);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("beforeunload", onLeave);
      if (v) {
        v.removeEventListener("play", onPlay);
        v.removeEventListener("pause", onPause);
        v.removeEventListener("ended", onEnded);
        v.removeEventListener("timeupdate", onTimeUpdate);
        v.removeEventListener("loadedmetadata", onLoaded);
      }
    };
  }, []);

  // Marquee LED dinâmico (texto, cor, efeito) via site_settings em tempo real
  useEffect(() => {
    ensureArrowStyles();
    const applyRow = (key: string, value: string) => {
      if (key === "marquee_text" && value) setMarquee((m) => ({ ...m, text: value }));
      else if (key === "marquee_color" && value) setMarquee((m) => ({ ...m, color: value }));
      else if (key === "marquee_effect" && value) setMarquee((m) => ({ ...m, effect: value }));
      else if (key === "arrow_style" && value) setArrowStyle(value);
    };
    supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["marquee_text", "marquee_color", "marquee_effect", "arrow_style"])
      .then(({ data }) => {
        (data ?? []).forEach((r: any) => applyRow(r.key, r.value));
      });
    const channel = supabase
      .channel("site-settings-marquee")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings" },
        (payload: any) => {
          const row = payload?.new ?? payload?.old;
          if (!row) return;
          applyRow(row.key, row.value);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Esconde o botão flutuante quando o CTA principal entra na tela
  useEffect(() => {
    const el = mainCtaRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowFloatingCta(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const trackEvent = (event_type: string) => {
    const sessionId = sessionStorage.getItem("site_visit_session") || crypto.randomUUID();
    let geo: any = {};
    try {
      const cached = localStorage.getItem("site_visitor_geo");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.data) geo = parsed.data;
      }
    } catch {}
    supabase
      .from("site_visits")
      .insert({ session_id: sessionId, user_agent: navigator.userAgent, event_type, ...geo })
      .then(({ error }) => {
        if (error) console.error("event log error", error);
      });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <CongratsPopup />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center">
            <span className="font-bold text-foreground text-lg tracking-tight">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </div>
        </div>
      </header>

      {/* LED Marquee (sticky) */}
      {(() => {
        const effectClass =
          marquee.effect === "blink" ? "led-blink" :
          marquee.effect === "pulse" ? "led-pulse" :
          marquee.effect === "rainbow" ? "led-rainbow" :
          marquee.effect === "none" ? "" :
          "led-flicker";
        const items = Array.from({ length: 4 }).map((_, i) => (
          <span key={i}>{marquee.text}</span>
        ));
        return (
          <div
            className="sticky top-16 z-40 w-full overflow-hidden border-y border-black/30 bg-black py-2"
            style={{
              boxShadow: `0 4px 20px ${marquee.color}59`,
              backgroundImage: `radial-gradient(circle, ${marquee.color}2e 1px, transparent 1.5px)`,
              backgroundSize: "6px 6px",
            }}
            role="marquee"
            aria-label="Promoção"
          >
            <div
              className="led-marquee-track font-extrabold uppercase tracking-[0.25em] text-base md:text-xl"
              style={{
                color: marquee.color,
                textShadow: `0 0 6px ${marquee.color}, 0 0 14px ${marquee.color}`,
              }}
            >
              <div className={`${effectClass} flex-shrink-0 flex items-center gap-12 pr-12`}>
                {items}
              </div>
              <div className={`${effectClass} flex-shrink-0 flex items-center gap-12 pr-12`} aria-hidden="true">
                {items}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-primary/10 rounded-full blur-[120px]" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 md:px-10 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-semibold mb-6 uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Sistema Pra Estabelecimento
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground leading-tight mb-6">
            Gerencie seu estabelecimento<br />
            com <span className="text-primary">muito mais facilidade</span>
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
            O ComandaFácil transforma a gestão de comandas do seu estabelecimento — mais agilidade, menos erro e controle total na palma da mão.
          </p>
          {(userLocation.city || userLocation.region) && (
            <div className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400 text-sm font-semibold shadow-sm">
              <MapPin className="w-4 h-4" />
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Disponível em {[userLocation.city, userLocation.region].filter(Boolean).join(" - ")}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Video + Button */}
      <section id="video" className="max-w-5xl mx-auto w-full px-6 md:px-10 pb-20 flex flex-col items-center gap-8">
        <div className="relative w-full">
          <div className="absolute -inset-1 bg-primary/20 rounded-2xl blur-xl" />
          <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl bg-card">
            <div className="aspect-video">
              <video
                ref={videoRef}
                src={VIDEO_URL}
                controls
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full object-contain bg-background"
              />
            </div>
          </div>
        </div>

        <div className="w-full flex flex-col items-center gap-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
            Tutorial <span className="text-primary">Básico</span>
          </h2>
          <div className="relative w-full">
            <div className="absolute -inset-1 bg-primary/20 rounded-2xl blur-xl" />
            <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl bg-card">
              <div className="aspect-video">
                <video
                  src="/uploads/video-tutorial.mp4"
                  controls
                  controlsList="nodownload"
                  onContextMenu={(e) => e.preventDefault()}
                  className="w-full h-full object-contain bg-background"
                />
              </div>
            </div>
          </div>
        </div>

        <a
          ref={mainCtaRef}
          href={REDIRECT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("click_access_site")}
          className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-10 py-4 rounded-xl font-bold text-lg hover:brightness-110 transition-all shadow-lg"
        >
          Acessar o site
          <ExternalLink className="w-5 h-5" />
        </a>

        <div className="flex flex-col items-center gap-1">
          <span className="text-sm font-extrabold uppercase tracking-wider" style={{ color: "#000000", textShadow: "0 0 8px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
            Escaneia ou clica pra baixar
          </span>
          <svg viewBox="0 0 24 24" fill="none" className="arrow-down-anim" style={{ width: 96, height: 96 }}>
            <path d="M12 4v16m0 0l-7-7m7 7l7-7" stroke="#000000" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <style>{`
            @keyframes arrowDownAnim {
              0%,100% { transform: translateY(0) scale(1); filter: drop-shadow(0 0 6px rgba(0,0,0,0.4)); }
              50%     { transform: translateY(14px) scale(1.15); filter: drop-shadow(0 0 16px rgba(255,26,26,0.7)); }
            }
            .arrow-down-anim { animation: arrowDownAnim 1s ease-in-out infinite; transform-origin: center; }
          `}</style>
        </div>

        <a
          href={APK_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("click_qr_apk")}
          className="hover:scale-105 transition-transform"
        >
          <img src={QRlogo} alt="Baixar aplicativo ComandaFácil" className="w-48 h-auto" />
        </a>
      </section>

      <FakeNotifications />
      <FakeTrialNotifications />
      <FakeWhatsappNotifications />

      {/* Floating "Acessar o site" CTA — some quando o botão principal entra na tela */}
      <a
        href={REDIRECT_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("click_access_site_floating")}
        aria-label="Acessar o site"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-full font-bold text-base shadow-lg hover:brightness-110 transition-all duration-300 ${
          showFloatingCta ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-6 pointer-events-none"
        }`}
        style={{ backgroundColor: "hsl(var(--primary) / 1)", filter: "brightness(0.85)", boxShadow: "0 8px 24px rgba(0,0,0,0.45)" }}
      >
        Acessar o site
        <ExternalLink className="w-4 h-4" />
      </a>

      {/* Floating WhatsApp */}
      <button
        type="button"
        onClick={() => setWaChoiceOpen(true)}
        aria-label="Suporte WhatsApp"
        className="fixed bottom-5 right-5 z-50 w-12 h-12 flex items-center justify-center hover:scale-110 transition-transform"
      >
        <img src={WhatsappIcon} alt="WhatsApp" className="w-12 h-12 object-contain drop-shadow-lg" />
      </button>

      {/* WhatsApp choice modal */}
      {waChoiceOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setWaChoiceOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-black border-2 border-primary/40 rounded-t-2xl sm:rounded-2xl p-6 m-0 sm:m-4 shadow-2xl animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-200"
            style={{ boxShadow: "0 10px 40px hsl(var(--primary) / 0.35)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">
                Como podemos <span className="text-primary">ajudar?</span>
              </h3>
              <button
                onClick={() => setWaChoiceOpen(false)}
                aria-label="Fechar"
                className="text-white/60 hover:text-white transition-colors text-xl leading-none"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-white/70 mb-5">Escolha o motivo do contato:</p>
            <div className="flex flex-col gap-3">
              <a
                href={`${waUrl}?text=${encodeURIComponent("Olá! Tenho dúvidas sobre o ComandaFácil.")}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { trackEvent("click_wa_duvidas"); setWaChoiceOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-white/15 bg-white/5 hover:border-primary hover:bg-primary/10 transition-all"
              >
                <span className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-xl">❓</span>
                <div className="flex-1 text-left">
                  <div className="font-bold text-white">Dúvidas</div>
                  <div className="text-xs text-white/60">Tire suas dúvidas sobre o sistema</div>
                </div>
              </a>
              <a
                href={`${waUrl}?text=${encodeURIComponent("Olá! Quero falar sobre pagamento do ComandaFácil.")}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { trackEvent("click_wa_pagamento"); setWaChoiceOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-white/15 bg-white/5 hover:border-primary hover:bg-primary/10 transition-all"
              >
                <span className="w-10 h-10 rounded-full bg-white border border-primary/40 flex items-center justify-center text-xl">💠</span>
                <div className="flex-1 text-left">
                  <div className="font-bold text-white">Pagamento</div>
                  <div className="text-xs text-white/60">Planos, cobrança e formas de pagamento</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-border py-10 relative">
        <div className="max-w-6xl mx-auto px-6 md:px-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <span className="font-semibold text-sm text-foreground">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </div>
          <p className="text-muted-foreground text-sm text-center">
            © {new Date().getFullYear()} ComandaFácil. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
