import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { supabase } from "@/integrations/supabase/client";

const SEEN_KEY = "congrats_popup_seen_v1";
const DURATION = 5000;

const CongratsPopup = () => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const confettiIntervalRef = useRef<number | null>(null);

  const runConfetti = () => {
    const end = Date.now() + DURATION;
    const colors = ["#ff1a1a", "#ffd700", "#ffffff", "#ff6b6b", "#000000"];

    // Rajada inicial
    confetti({
      particleCount: 120,
      spread: 90,
      origin: { y: 0.6 },
      colors,
      zIndex: 10000,
    });

    // Rajadas laterais em loop
    confettiIntervalRef.current = window.setInterval(() => {
      if (Date.now() > end) {
        if (confettiIntervalRef.current) {
          clearInterval(confettiIntervalRef.current);
          confettiIntervalRef.current = null;
        }
        return;
      }
      confetti({
        particleCount: 30,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
        zIndex: 10000,
      });
      confetti({
        particleCount: 30,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
        zIndex: 10000,
      });
    }, 350);
  };

  const trigger = () => {
    setLeaving(false);
    setVisible(true);
    runConfetti();
    window.setTimeout(() => setLeaving(true), DURATION - 400);
    window.setTimeout(() => setVisible(false), DURATION);
  };

  useEffect(() => {
    // Primeira visita: dispara automaticamente
    const seen = localStorage.getItem(SEEN_KEY);
    if (!seen) {
      const t = window.setTimeout(() => {
        trigger();
        localStorage.setItem(SEEN_KEY, "1");
      }, 800);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    // Escuta broadcast do painel admin para ativar manualmente
    const channel = supabase
      .channel("congrats-popup")
      .on("broadcast", { event: "trigger" }, () => trigger())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      if (confettiIntervalRef.current) clearInterval(confettiIntervalRef.current);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none ${leaving ? "animate-fade-out" : "animate-fade-in"}`}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

      <div className="relative flex flex-col items-center gap-4 px-6">
        {/* Balão de fala */}
        <div className="relative bg-white border-4 border-primary rounded-3xl px-6 py-4 shadow-[0_0_40px_rgba(255,26,26,0.6)] max-w-xs text-center animate-scale-in">
          <p className="text-lg sm:text-xl font-extrabold text-black leading-tight">
            🎉 Parabéns! <br />
            <span className="text-primary">Ganhou 15 Dias</span> <br />
            Totalmente Grátis!
          </p>
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 w-6 h-6 bg-white border-r-4 border-b-4 border-primary rotate-45" />
        </div>

        {/* Personagem com loop de animação */}
        <div className="character-loop text-7xl sm:text-8xl drop-shadow-[0_8px_20px_rgba(255,26,26,0.7)]">
          🥳
        </div>
      </div>

      <style>{`
        @keyframes characterDance {
          0%   { transform: translateY(0) rotate(-8deg) scale(1); }
          25%  { transform: translateY(-18px) rotate(6deg) scale(1.1); }
          50%  { transform: translateY(0) rotate(-6deg) scale(1); }
          75%  { transform: translateY(-12px) rotate(8deg) scale(1.08); }
          100% { transform: translateY(0) rotate(-8deg) scale(1); }
        }
        .character-loop {
          animation: characterDance 1.1s ease-in-out infinite;
          transform-origin: center bottom;
        }
      `}</style>
    </div>
  );
};

export default CongratsPopup;
