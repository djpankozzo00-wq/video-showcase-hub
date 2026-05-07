
import { useEffect, useRef } from "react";
import { ExternalLink } from "lucide-react";
import QRlogo from "@/assets/QRlogo.png";
import { supabase } from "@/integrations/supabase/client";

const REDIRECT_URL = "https://comandafacilx.netlify.app/";
const APK_URL = "https://www.mediafire.com/file/j62wjx1pzz1uw1o/Comandafacil.apk/file";
const VIDEO_URL = "/uploads/video-demo.mp4";

const Index = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoStateRef = useRef<{ status: string; seconds: number; duration: number }>({
    status: "not_started",
    seconds: 0,
    duration: 0,
  });

  useEffect(() => {
    const VISITOR_KEY = "site_visitor_id";
    const COUNTED_KEY = "site_visitor_counted";
    let visitorId = localStorage.getItem(VISITOR_KEY);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
    sessionStorage.setItem("site_visit_session", visitorId);
    // Conta apenas visitantes novos (uma vez por dispositivo, para sempre)
    if (!localStorage.getItem(COUNTED_KEY)) {
      localStorage.setItem(COUNTED_KEY, "1");
      supabase
        .from("site_visits")
        .insert({ session_id: visitorId, user_agent: navigator.userAgent, event_type: "visit" })
        .then(({ error }) => {
          if (error) console.error("visit log error", error);
        });
    }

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
          },
          { onConflict: "session_id" }
        )
        .then(({ error }) => {
          if (error) console.error("presence error", error);
        });
    };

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
    heartbeat();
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

  const trackEvent = (event_type: string) => {
    const sessionId = sessionStorage.getItem("site_visit_session") || crypto.randomUUID();
    supabase
      .from("site_visits")
      .insert({ session_id: sessionId, user_agent: navigator.userAgent, event_type })
      .then(({ error }) => {
        if (error) console.error("event log error", error);
      });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">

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
          href={REDIRECT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("click_access_site")}
          className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-10 py-4 rounded-xl font-bold text-lg hover:brightness-110 transition-all shadow-lg"
        >
          Acessar o site
          <ExternalLink className="w-5 h-5" />
        </a>

        <div className="flex flex-col items-center animate-bounce">
          <span className="text-sm font-extrabold uppercase tracking-wider" style={{ color: "#000000", textShadow: "0 0 8px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.4)" }}>
            Escaneia ou clica pra baixar
          </span>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 4v16m0 0l-6-6m6 6l6-6" stroke="#000000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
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

      {/* Floating WhatsApp */}
      <a
        href="https://wa.me/557799927624"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Suporte WhatsApp"
        className="group fixed bottom-6 right-6 z-50 flex items-center gap-3 pl-4 pr-5 py-3 rounded-full bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white shadow-[0_10px_30px_-5px_rgba(18,140,126,0.5)] ring-1 ring-white/20 hover:shadow-[0_14px_40px_-5px_rgba(18,140,126,0.7)] hover:-translate-y-0.5 transition-all duration-300"
      >
        <span className="relative flex items-center justify-center">
          <span className="absolute inline-flex h-full w-full rounded-full bg-white/30 animate-ping" />
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" className="relative w-6 h-6" fill="currentColor">
            <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 01-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.49-1.46-2.18-.156-.346.143-.557.439-.844.213-.205.488-.51.671-.738.187-.232.335-.473.193-.751-.142-.279-.726-1.78-1.018-2.45-.291-.671-.554-.609-.715-.609-.156 0-.342-.001-.527-.013-.187-.012-.49.072-.747.359-.257.288-.98.967-.98 2.358 0 1.391 1.011 2.736 1.155 2.928.144.192 1.984 3.144 4.848 4.395.677.292 1.205.466 1.616.597.679.215 1.297.183 1.785.111.544-.082 1.676-.683 1.913-1.342.236-.659.236-1.226.165-1.342-.07-.117-.26-.184-.547-.32m-5.04 6.838h-.004a9.87 9.87 0 01-5.031-1.378l-.36-.214-3.742.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.002-5.45 4.436-9.884 9.889-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.992c-.002 5.45-4.434 9.886-9.886 9.886m8.413-18.297A11.815 11.815 0 0014.067 2.5C7.534 2.5 2.214 7.82 2.211 14.354c0 2.087.546 4.124 1.583 5.918L2.111 26.5l6.354-1.667a11.84 11.84 0 005.652 1.439h.005c6.532 0 11.853-5.32 11.856-11.854a11.793 11.793 0 00-3.473-8.39"/>
          </svg>
        </span>
        <span className="text-sm font-semibold tracking-tight leading-tight">
          Suporte
          <span className="block text-[10px] font-medium opacity-90">Fale conosco</span>
        </span>
      </a>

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
