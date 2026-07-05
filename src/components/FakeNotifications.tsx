import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { markFakeNotifShown, reserveNextSlot } from "./fakeNotifQueue";
import { useNotifPosition, useNotifSlot, notifSlotStyle } from "@/hooks/useNotifPosition";

const ESTABELECIMENTOS = [
  "Bar do Zé", "Restaurante Sabor & Arte", "Pizzaria Bella Napoli", "Lanchonete Tio João",
  "Churrascaria Boi Dourado", "Café Central", "Hamburgueria Black Beef", "Boteco do Chico",
  "Pastelaria Crocante", "Sushi House", "Padaria Pão Quente", "Espetinho do Léo",
  "Açaí Tropical", "Sorveteria Gelato", "Cantina Italiana", "Tapiocaria da Praça",
  "Pizzaria Forno a Lenha", "Restaurante Sabor Caseiro", "Bar e Petiscos do Beto",
  "Cervejaria Hop House", "Bistrô Madame", "Cantinho Mineiro", "Esquina Gourmet",
  "Pub The Lion", "Espaço Gastronômico Vila", "Marmitaria Bom Gosto", "Burger Station",
  "Cafeteria Grão Nobre", "Self Service Sabor Real", "Pizzaria Mamma Mia",
  "Lanches do Parque", "Pastel & Cia", "Restaurante Fogão de Lenha", "Bar do Português",
  "Casa do Açaí", "Hamburgueria Smash Truck", "Pizzaria Massa Boa", "Comida Caseira da Tia",
  "Restaurante Mar Azul", "Bar Maracanã", "Esfiharia Árabe", "Choperia do Centro",
  "Pizzaria Don Pepe", "Bistrô Harmonia", "Comidaria do Bairro", "Restaurante Bambu",
  "Bar do Galego", "Lanchonete Express", "Pizzaria La Bella", "Espaço Brasa",
  "Restaurante Casa Verde", "Cervejaria do Porto", "Cantina do Nono", "Sabor da Roça",
  "Pizzaria Stella", "Bar Recanto", "Burger Place", "Tasca do João", "Empório Gourmet",
  "Restaurante Olivia", "Bar Coração", "Pizza Express", "Sushi Bar Tokyo",
  "Lanchonete da Esquina", "Pastelaria Bom Sabor", "Churrascaria Tradição", "Café Aroma",
  "Hamburgueria Texas", "Bar Estação", "Restaurante Sabores do Sertão", "Pizzaria Vesúvio",
  "Bistrô Provence", "Cantinho do Sabor", "Boteco da Vila", "Espetinho Brasa Viva",
  "Açaí da Praia", "Sorveteria Doce Mel", "Padaria Trigo de Ouro", "Cafeteria Expresso",
  "Restaurante Rota 66", "Bar do Marreco",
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
  "Petrópolis, RJ", "Londrina, PR", "Maringá, PR", "Joinville, SC", "Blumenau, SC",
  "Caxias do Sul, RS", "Pelotas, RS",
];

const PLANOS = ["Plano Mensal", "Plano Trimestral", "Plano Semestral", "Plano Anual"];

type Notif = { id: number; estab: string; cidade: string; plano: string; tempo: string };

const formatTempo = (diasAtras: number) => {
  if (diasAtras < 30) return `há ${diasAtras} dia${diasAtras > 1 ? "s" : ""}`;
  const meses = Math.floor(diasAtras / 30);
  return `há ${meses} ${meses > 1 ? "meses" : "mês"}`;
};

const FakeNotifications = () => {
  const [notif, setNotif] = useState<Notif | null>(null);
  const pos = useNotifPosition();
  const slot = useNotifSlot("fake-sales", !!notif);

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
      const plano = PLANOS[Math.floor(Math.random() * PLANOS.length)];
      const dias = Math.floor(Math.random() * (90 - 15 + 1)) + 15;
      setNotif({ id: Date.now(), estab, cidade, plano, tempo: formatTempo(dias) });
      markFakeNotifShown();
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => setNotif(null), 12000);
    };

    const mostrar = () => _mostrar();

    const agendar = () => {
      const delay = primeira
        ? Math.floor(Math.random() * 5000) + 3000
        : Math.floor(Math.random() * (3600_000 - 3000)) + 3000;
      primeira = false;
      timeout = setTimeout(() => {
        const wait = reserveNextSlot();
        timeout = setTimeout(_mostrar, wait);
        agendar();
      }, delay);
    };

    agendar();

    // Canal realtime: admin pode disparar manualmente
    const channel = supabase
      .channel("fake-notifications")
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
        <CheckCircle2 className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{notif.estab}</p>
        <p className="text-xs text-muted-foreground truncate">{notif.cidade}</p>
        <p className="text-xs text-foreground mt-1">
          adquiriu o <span className="font-semibold text-primary">{notif.plano}</span>
        </p>
        <p className="text-[10px] text-muted-foreground mt-0.5">{notif.tempo}</p>
      </div>
    </div>
  );
};

export default FakeNotifications;
