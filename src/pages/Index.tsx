import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-comandafacil.jpg";

const REDIRECT_URL = "https://comandafacilx.netlify.app/";

const Index = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchVideo = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "video_url")
        .maybeSingle();
      if (data) setVideoUrl(data.value);
    };
    fetchVideo();
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-6 md:px-12 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-3">
          <img src={logo} alt="ComandaFácil" className="h-10 rounded-lg" />
        </div>
        <a
          href={REDIRECT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          Saiba mais
        </a>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 md:py-24">
        <div className="max-w-4xl w-full space-y-10">
          {/* Title */}
          <div className="text-center space-y-4">
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-foreground">
              Conheça o <span className="text-primary">ComandaFácil</span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Assista ao vídeo e descubra como simplificar a gestão de comandas do seu restaurante.
            </p>
          </div>

          {/* Video */}
          {videoUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-border animate-pulse-glow">
              <div className="aspect-video">
                <video
                  src={videoUrl}
                  controls
                  className="w-full h-full object-contain bg-background"
                />
              </div>
            </div>
          ) : (
            <div className="aspect-video rounded-xl border border-border flex items-center justify-center bg-card">
              <p className="text-muted-foreground text-sm">Nenhum vídeo disponível ainda.</p>
            </div>
          )}

          {/* CTA */}
          <div className="flex justify-center">
            <a
              href={REDIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-8 py-4 rounded-lg font-semibold text-base md:text-lg hover:brightness-110 transition-all glow-primary hover:glow-primary-intense"
            >
              <Play className="w-5 h-5" />
              Acessar o site
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 px-6 text-center text-muted-foreground text-sm border-t border-border relative">
        © {new Date().getFullYear()} ComandaFácil. Todos os direitos reservados.
        <button
          onClick={() => navigate("/admin")}
          className="absolute bottom-2 right-3 w-3 h-3 rounded-full opacity-[0.08] hover:opacity-20 bg-muted-foreground transition-opacity cursor-default"
          aria-hidden="true"
        />
      </footer>
    </div>
  );
};

export default Index;
