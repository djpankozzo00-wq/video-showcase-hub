import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { supabase } from "@/integrations/supabase/client";

const SEEN_KEY = "congrats_popup_seen_v1";
const DURATION = 5000;

const CongratsPopup = () => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearInterval(id));
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  const playCelebrationSound = () => {
    try {
      const AudioCtx =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Fanfarra "tá-dá" — notas ascendentes
      const notes = [
        { f: 523.25, t: 0.0 }, // C5
        { f: 659.25, t: 0.15 }, // E5
        { f: 783.99, t: 0.3 }, // G5
        { f: 1046.5, t: 0.45 }, // C6
      ];
      notes.forEach(({ f, t }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.45);
      });

      // Estouros de fogos ao longo dos 5s
      const bangTimes = [0.2, 1.0, 1.9, 2.8, 3.6, 4.4];
      bangTimes.forEach((t) => {
        // Ruído branco curto = explosão
        const bufferSize = ctx.sampleRate * 0.4;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1200;
        const gain = ctx.createGain();
        gain.gain.value = 0.3;
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(ctx.currentTime + t);

        // Assobio do foguete subindo antes da explosão
        const whistle = ctx.createOscillator();
        const whistleGain = ctx.createGain();
        whistle.type = "sine";
        whistle.frequency.setValueAtTime(400, ctx.currentTime + t - 0.35);
        whistle.frequency.exponentialRampToValueAtTime(
          1800,
          ctx.currentTime + t
        );
        whistleGain.gain.setValueAtTime(0.0001, ctx.currentTime + t - 0.35);
        whistleGain.gain.exponentialRampToValueAtTime(
          0.15,
          ctx.currentTime + t - 0.05
        );
        whistleGain.gain.exponentialRampToValueAtTime(
          0.0001,
          ctx.currentTime + t
        );
        whistle.connect(whistleGain);
        whistleGain.connect(ctx.destination);
        whistle.start(ctx.currentTime + Math.max(0, t - 0.35));
        whistle.stop(ctx.currentTime + t + 0.05);
      });
    } catch (e) {
      // Silencioso: alguns navegadores bloqueiam áudio sem interação
    }
  };

  const runVisualEffects = () => {
    const end = Date.now() + DURATION;
    const colors = ["#ff1a1a", "#ffd700", "#ffffff", "#ff6b6b", "#00e5ff", "#9d4dff"];

    // Rajada inicial de confete
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
      colors,
      zIndex: 10000,
    });

    // Confete lateral contínuo
    const confettiInterval = window.setInterval(() => {
      if (Date.now() > end) {
        clearInterval(confettiInterval);
        return;
      }
      confetti({
        particleCount: 25,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
        zIndex: 10000,
      });
      confetti({
        particleCount: 25,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
        zIndex: 10000,
      });
    }, 350);
    timersRef.current.push(confettiInterval);

    // Fogos de artifício — explosões circulares em pontos aleatórios
    const fireworksInterval = window.setInterval(() => {
      if (Date.now() > end) {
        clearInterval(fireworksInterval);
        return;
      }
      const x = 0.15 + Math.random() * 0.7;
      const y = 0.15 + Math.random() * 0.35;
      const firework = ["#ff1a1a", "#ffd700", "#00e5ff", "#9d4dff", "#39ff14"][
        Math.floor(Math.random() * 5)
      ];
      confetti({
        particleCount: 80,
        startVelocity: 35,
        spread: 360,
        ticks: 60,
        origin: { x, y },
        colors: [firework, "#ffffff"],
        shapes: ["circle"],
        scalar: 1.1,
        zIndex: 10000,
        gravity: 0.6,
      });
    }, 750);
    timersRef.current.push(fireworksInterval);
  };

  const trigger = () => {
    clearTimers();
    setLeaving(false);
    setVisible(true);
    playCelebrationSound();
    runVisualEffects();
    const t1 = window.setTimeout(() => setLeaving(true), DURATION - 400);
    const t2 = window.setTimeout(() => {
      setVisible(false);
      clearTimers();
    }, DURATION);
    timersRef.current.push(t1, t2);
  };

  useEffect(() => {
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
    const channel = supabase
      .channel("congrats-popup")
      .on("broadcast", { event: "trigger" }, () => trigger())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      clearTimers();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none ${leaving ? "animate-fade-out" : "animate-fade-in"}`}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      <div className="relative flex flex-col items-center gap-4 px-6">
        <div className="relative bg-white border-4 border-primary rounded-3xl px-6 py-4 shadow-[0_0_40px_rgba(255,26,26,0.6)] max-w-xs text-center animate-scale-in">
          <p className="text-lg sm:text-xl font-extrabold text-black leading-tight">
            🎉 Parabéns! <br />
            <span className="text-primary">Ganhou 15 Dias</span> <br />
            Totalmente Grátis!
          </p>
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 w-6 h-6 bg-white border-r-4 border-b-4 border-primary rotate-45" />
        </div>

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
