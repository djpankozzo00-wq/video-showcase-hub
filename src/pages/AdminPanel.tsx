import { useState, useEffect } from "react";
import { Lock, Save, ExternalLink, ArrowLeft, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ADMIN_PASSWORD = "031";
const STORAGE_KEY = "comandafacil_video_url";
const REDIRECT_URL = "https://comandafacilx.netlify.app/";

const AdminPanel = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setVideoUrl(stored);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEY, videoUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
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
            Gerencie o vídeo exibido na página principal.
          </p>
        </div>

        {/* Video URL */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <label className="text-sm font-medium text-foreground block">
            URL do vídeo (YouTube Embed)
          </label>
          <p className="text-xs text-muted-foreground">
            Cole a URL de embed do YouTube. Ex: https://www.youtube.com/embed/XXXXX
          </p>
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/embed/..."
            className="w-full px-4 py-3 rounded-lg bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground text-sm"
          />

          <button
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:brightness-110 transition-all text-sm"
          >
            {saved ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Salvo!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Salvar vídeo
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
        {videoUrl && (
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-foreground">Preview do vídeo</h2>
            <div className="aspect-video rounded-xl overflow-hidden border border-border">
              <iframe
                src={videoUrl}
                title="Preview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
