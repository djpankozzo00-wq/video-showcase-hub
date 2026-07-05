import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { markFakeNotifShown, reserveNextSlot } from "./fakeNotifQueue";
import { useNotifPosition, useNotifSlot, notifSlotStyle } from "@/hooks/useNotifPosition";

const ESTABELECIMENTOS = [
  "Bar do Tonho", "Restaurante Sabor Mineiro", "Pizzaria Nápoli Real", "Lanchonete do Pedro",
  "Churrascaria Brasa Viva", "Café da Manhã Dourado", "Hamburgueria Big Burger", "Boteco do Marcão",
  "Pastelaria Sabor Único", "Sushi Express", "Padaria Trigo Real", "Espetinho do Carlinhos",
  "Açaí do Norte", "Sorveteria Frio Bom", "Cantina Romana", "Tapiocaria Nordestina",
  "Pizzaria Roma Antiga", "Restaurante Vovó Maria", "Bar do Esquinão", "Cervejaria Lúpulo Real",
  "Bistrô Charme", "Cantinho Goiano", "Esquina do Sabor", "Pub Old House",
  "Espaço Sabor & Cia", "Marmitaria Caseira", "Burger King do Bairro", "Cafeteria Aroma Forte",
  "Self Service da Praça", "Pizzaria Italiana Vera", "Lanches do Centro", "Pastel da Feira",
  "Restaurante Brasa & Lenha", "Bar do Galo", "Casa do Açaí Tropical", "Hamburgueria Smash House",
  "Pizzaria Forno Real", "Comida da Mamãe", "Restaurante Maré Alta", "Bar Boêmio",
  "Esfiharia Líbano", "Choperia Centro Sul", "Pizzaria Don Carlo", "Bistrô Mediterrâneo",
  "Comidaria do Povo", "Restaurante Verde Folha", "Bar do Português Velho", "Lanchonete Rápida",
  "Pizzaria La Famiglia", "Espaço Brasa Forte", "Restaurante Vila Bela", "Cervejaria Marítima",
  "Cantina Italiana Doce", "Sabor da Fazenda", "Pizzaria Estrela", "Bar Recanto Feliz",
  "Burger Spot", "Tasca Lusitana", "Empório Sabor Real", "Restaurante Olívia Doce",
  "Bar Coração Brasileiro", "Pizza Rápida Express", "Sushi Bar Sakura", "Lanchonete Cantinho",
  "Pastelaria Fritura Boa", "Churrascaria Tradição Gaúcha", "Café Aroma Suave", "Hamburgueria Western",
];

const CIDADES = [
  "São Paulo, SP", "Rio de Janeiro, RJ", "Belo Horizonte, MG", "Salvador, BA",
  "Fortaleza, CE", "Brasília, DF", "Curitiba, PR", "Porto Alegre, RS",
  "Recife, PE", "Manaus, AM", "Goiânia, GO", "Belém, PA", "Vitória, ES",
  "Florianópolis, SC", "Natal, RN", "João Pessoa, PB", "Maceió, AL", "Teresina, PI",
  "Campo Grande, MS", "Cuiabá, MT", "São Luís, MA", "Aracaju, SE", "Palmas, TO",
  "Vitória da Conquista, BA", "Feira de Santana, BA", "Ilhéus, BA", "Juazeiro, BA",
  "Caruaru, PE", "Petrolina, PE", "Sobral, CE", "Mossoró, RN", "Campina Grande, PB",
  "Uberlândia, MG", "Juiz de Fora, MG", "Ribeirão Preto, SP", "Campinas, SP",
  "Santos, SP", "São José dos Campos, SP", "Sorocaba, SP", "Niterói, RJ",
];

type Notif = { id: number; estab: string; cidade: string; tempo: string };

const formatTempo = (minAtras: number) => {
  if (minAtras < 60) return `há ${minAtras} min`;
  const horas = Math.floor(minAtras / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} dia${dias > 1 ? "s" : ""}`;
};

const FakeTrialNotifications = () => {
  const [notif, setNotif] = useState<Notif | null>(null);
  const pos = useNotifPosition();
  const slot = useNotifSlot("fake-trial", !!notif);

  useEffect(() => {
    const usados = new Set<string>();
    let timeout: ReturnType<typeof setTimeout>;
    let hideTimeout: ReturnType<typeof setTimeout>;
    let primeira = true;

    const _mostrar = () => {
      const disponiveis = ESTABELECIMENTOS.filter((e) => !usados.has(e));
      if (disponiveis.length === 0) return;
      const estab = disponiveis[Math.floor(Math.random() * disponiveis.length)];
      usados.add(estab);
      const cidade = CIDADES[Math.floor(Math.random() * CIDADES.length)];
      const min = Math.floor(Math.random() * (3 * 24 * 60 - 1)) + 1;
      setNotif({ id: Date.now(), estab, cidade, tempo: formatTempo(min) });
      markFakeNotifShown();
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => setNotif(null), 12000);
    };

    const mostrar = () => _mostrar();

    const agendar = () => {
      const delay = primeira
        ? Math.floor(Math.random() * 5000) + 5000
        : Math.floor(Math.random() * (3600_000 - 3000)) + 3000;
      primeira = false;
      timeout = setTimeout(() => {
        const wait = reserveNextSlot();
        timeout = setTimeout(_mostrar, wait);
        agendar();
      }, delay);
    };

    agendar();

    const channel = supabase
      .channel("fake-trial-notifications")
      .on("broadcast", { event: "show" }, () => mostrar())
      .subscribe();

    return () => {
      clearTimeout(timeout);
      clearTimeout(hideTimeout);
      supabase.removeChannel(channel);
    };
  }, []);

  if (!notif) return null;

  return (
    <div
      key={notif.id}
      style={notifSlotStyle(pos, slot)}
      className="max-w-xs bg-card border border-border rounded-xl shadow-2xl p-3 flex items-start gap-3 notif-cross pointer-events-none"
    >
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
        <Gift className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{notif.estab}</p>
        <p className="text-xs text-muted-foreground truncate">{notif.cidade}</p>
        <p className="text-xs text-foreground mt-1">
          ativou o <span className="font-semibold text-primary">Plano 15 dias grátis</span>
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">{notif.tempo}</p>
      </div>
    </div>
  );
};

export default FakeTrialNotifications;
