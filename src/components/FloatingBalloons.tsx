import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const MESSAGES = [
  "Não precisa de cartão!!",
  "Só se cadastrar e começar o teste de 15 dias free!!",
  "Temos planos mínimos de R$50!!",
  "Planos que cabem no seu bolso!!",
  "Pagamento pix ou dinheiro!!",
  "15 dias grátis — não será cobrado nada depois do vencimento!!",
  "Temos semanalmente cupons premiados!!",
];

const COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#06b6d4", "#3b82f6", "#a855f7", "#ec4899",
];

type Balloon = {
  id: number;
  text: string;
  color: string;
  top: number;      // vh
  duration: number; // seconds
  size: number;     // px width
  fromLeft: boolean;
};

const makeBalloon = (forcedText?: string): Balloon => {
  const text = forcedText ?? MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  return {
    id: Date.now() + Math.random(),
    text,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    top: 20 + Math.random() * 55,          // 20vh - 75vh
    duration: 14 + Math.random() * 8,      // 14-22s
    size: 180 + Math.random() * 60,        // 180-240px
    fromLeft: Math.random() < 0.5,
  };
};

const FloatingBalloons = () => {
  const [balloons, setBalloons] = useState<Balloon[]>([]);

  useEffect(() => {
    const spawn = (text?: string) => {
      const b = makeBalloon(text);
      setBalloons((prev) => [...prev, b]);
      setTimeout(() => {
        setBalloons((prev) => prev.filter((x) => x.id !== b.id));
      }, b.duration * 1000 + 500);
    };

    // First balloon after 8s, then every ~2 min
    const first = setTimeout(() => spawn(), 8000);
    const interval = setInterval(() => spawn(), 120000);

    const ch = supabase
      .channel("balloons-broadcast")
      .on("broadcast", { event: "show" }, (payload: any) => {
        spawn(payload?.payload?.text);
      })
      .subscribe();

    return () => {
      clearTimeout(first);
      clearInterval(interval);
      supabase.removeChannel(ch);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {balloons.map((b) => (
        <div
          key={b.id}
          className={b.fromLeft ? "balloon-float-lr" : "balloon-float-rl"}
          style={{
            position: "absolute",
            top: `${b.top}vh`,
            animationDuration: `${b.duration}s`,
            width: b.size,
          }}
        >
          <div
            className="relative rounded-full px-4 py-3 text-white text-sm font-bold text-center shadow-2xl balloon-bob"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${b.color}ee, ${b.color})`,
              boxShadow: `0 10px 30px ${b.color}80, inset -6px -8px 20px rgba(0,0,0,0.15), inset 6px 8px 20px rgba(255,255,255,0.25)`,
              textShadow: "0 1px 2px rgba(0,0,0,0.35)",
            }}
          >
            {b.text}
            {/* balloon string */}
            <span
              aria-hidden
              style={{
                position: "absolute",
                left: "50%",
                top: "100%",
                width: 2,
                height: 40,
                background: "rgba(0,0,0,0.35)",
                transform: "translateX(-50%)",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default FloatingBalloons;
