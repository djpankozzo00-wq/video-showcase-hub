import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, ArrowRight, Zap, ShieldCheck, BarChart3, Smartphone } from "lucide-react";
import logo from "@/assets/logo-comandafacil.jpg";

const REDIRECT_URL = "https://comandafacilx.netlify.app/";

const features = [
  {
    icon: Zap,
    title: "Agilidade no atendimento",
    description: "Registre pedidos em segundos e reduza o tempo de espera dos seus clientes.",
  },
  {
    icon: ShieldCheck,
    title: "Sem erros de comanda",
    description: "Pedidos digitais eliminam retrabalho e confusões na cozinha.",
  },
  {
    icon: BarChart3,
    title: "Relatórios em tempo real",
    description: "Acompanhe faturamento, produtos mais vendidos e mesas abertas na palma da mão.",
  },
  {
    icon: Smartphone,
    title: "Funciona no celular",
    description: "Garçons usam o próprio smartphone. Sem hardware caro para comprar.",
  },
];

const Index = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/settings/video_url")
      .then((r) => r.json())
      .then((data) => {
        if (data.value) setVideoUrl(data.value);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="ComandaFácil" className="h-9 w-9 rounded-lg object-cover" />
            <span className="font-bold text-foreground text-lg tracking-tight">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </div>
          <a
            href={REDIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:brightness-110 transition-all"
          >
            Acessar plataforma
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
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
            Sistema para restaurantes
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground leading-tight mb-6">
            Gerencie seu restaurante<br />
            com <span className="text-primary">muito mais facilidade</span>
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            O ComandaFácil transforma a gestão de comandas do seu estabelecimento — mais agilidade, menos erro e controle total na palma da mão.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={REDIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-8 py-4 rounded-xl font-bold text-base hover:brightness-110 transition-all glow-primary hover:glow-primary-intense shadow-lg"
            >
              Começar agora
              <ArrowRight className="w-5 h-5" />
            </a>
            <a
              href="#video"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
            >
              Ver demonstração ↓
            </a>
          </div>
        </div>
      </section>

      {/* Video Section */}
      <section id="video" className="max-w-5xl mx-auto w-full px-6 md:px-10 pb-20">
        <div className="relative">
          <div className="absolute -inset-1 bg-primary/20 rounded-2xl blur-xl" />
          {videoUrl ? (
            <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl bg-card">
              <div className="aspect-video">
                <video
                  src={videoUrl}
                  controls
                  className="w-full h-full object-contain bg-background"
                />
              </div>
            </div>
          ) : (
            <div className="relative aspect-video rounded-2xl border border-border flex flex-col items-center justify-center bg-card gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[20px] border-l-primary border-y-[13px] border-y-transparent ml-1" />
              </div>
              <p className="text-muted-foreground text-sm">Vídeo em breve</p>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="bg-card border-t border-b border-border py-20">
        <div className="max-w-6xl mx-auto px-6 md:px-10">
          <div className="text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              Por que escolher o ComandaFácil?
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Tudo o que seu restaurante precisa em uma única solução simples e acessível.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-background border border-border rounded-xl p-6 space-y-4 hover:border-primary/40 transition-colors group"
              >
                <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-primary/10 rounded-full blur-[100px]" />
        </div>
        <div className="relative max-w-3xl mx-auto px-6 md:px-10 text-center space-y-6">
          <h2 className="text-2xl md:text-4xl font-bold text-foreground">
            Pronto para transformar seu restaurante?
          </h2>
          <p className="text-muted-foreground text-lg">
            Acesse agora e comece a usar o ComandaFácil gratuitamente.
          </p>
          <a
            href={REDIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-10 py-4 rounded-xl font-bold text-lg hover:brightness-110 transition-all glow-primary shadow-lg"
          >
            Acessar o site
            <ExternalLink className="w-5 h-5" />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 relative">
        <div className="max-w-6xl mx-auto px-6 md:px-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="ComandaFácil" className="h-7 w-7 rounded-md object-cover" />
            <span className="font-semibold text-sm text-foreground">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </div>
          <p className="text-muted-foreground text-sm text-center">
            © {new Date().getFullYear()} ComandaFácil. Todos os direitos reservados.
          </p>
          <a
            href={REDIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            Acessar plataforma →
          </a>
        </div>
        <button
          onClick={() => navigate("/admin")}
          className="absolute bottom-3 right-4 w-3 h-3 rounded-full opacity-[0.06] hover:opacity-15 bg-muted-foreground transition-opacity cursor-default"
          aria-hidden="true"
        />
      </footer>
    </div>
  );
};

export default Index;
