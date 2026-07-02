import { useEffect, useState } from "react";

const CongratsPopup = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 800);
    const hideTimer = setTimeout(() => setVisible(false), 800 + 3000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none animate-fade-in"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />

      <div className="relative flex flex-col items-center gap-4 px-6">
        {/* Balão de fala */}
        <div className="relative bg-white border-4 border-primary rounded-3xl px-6 py-4 shadow-[0_0_40px_rgba(255,26,26,0.6)] max-w-xs text-center animate-scale-in">
          <p className="text-lg sm:text-xl font-extrabold text-black leading-tight">
            🎉 Parabéns! <br />
            <span className="text-primary">Ganhou 15 Dias</span> <br />
            Totalmente Grátis!
          </p>
          {/* Ponta do balão */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 w-6 h-6 bg-white border-r-4 border-b-4 border-primary rotate-45" />
        </div>

        {/* Personagem */}
        <div className="text-7xl sm:text-8xl animate-bounce drop-shadow-[0_8px_20px_rgba(255,26,26,0.7)]">
          🥳
        </div>
      </div>
    </div>
  );
};

export default CongratsPopup;
