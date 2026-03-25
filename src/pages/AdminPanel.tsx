import { useState, useEffect, useRef } from "react";
import { Lock, Upload, ExternalLink, ArrowLeft, CheckCircle, Loader2, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_PASSWORD = "031";
const REDIRECT_URL = "https://comandafacilx.netlify.app/";

const AdminPanel = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const fetchCurrentVideo = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "video_url")
      .maybeSingle();
    if (data) setCurrentVideoUrl(data.value);
  };

  useEffect(() => {
    if (authenticated) fetchCurrentVideo();
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadSuccess(false);

    try {
      const fileName = `video-${Date.now()}.${file.name.split(".").pop()}`;

      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("videos")
        .getPublicUrl(fileName);

      const publicUrl = urlData.publicUrl;

      await supabase
        .from("site_settings")
        .upsert({ key: "video_url", value: publicUrl }, { onConflict: "key" });

      setCurrentVideoUrl(publicUrl);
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
