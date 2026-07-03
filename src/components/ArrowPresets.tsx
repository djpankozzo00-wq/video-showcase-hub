import { ReactNode } from "react";

// 6 formas × 9 animações = 54 presets
type ShapeKey = "line" | "chevron" | "double" | "triangle" | "circle" | "fat";
type AnimKey =
  | "bounce"
  | "pulse"
  | "wiggle"
  | "neon"
  | "shake"
  | "slide"
  | "rubber"
  | "spin"
  | "rainbow";

const SHAPE_LABELS: Record<ShapeKey, string> = {
  line: "Linha",
  chevron: "Chevron",
  double: "Chevron 2x",
  triangle: "Triângulo",
  circle: "Círculo",
  fat: "Cheia",
};

const ANIM_LABELS: Record<AnimKey, string> = {
  bounce: "Pular",
  pulse: "Pulsar",
  wiggle: "Balançar",
  neon: "Neon",
  shake: "Tremer",
  slide: "Deslizar",
  rubber: "Elástico",
  spin: "Girar",
  rainbow: "Arco-íris",
};

const SHAPES: ShapeKey[] = ["line", "chevron", "double", "triangle", "circle", "fat"];
const ANIMS: AnimKey[] = [
  "bounce",
  "pulse",
  "wiggle",
  "neon",
  "shake",
  "slide",
  "rubber",
  "spin",
  "rainbow",
];

export const ARROW_PRESETS: { id: string; label: string; shape: ShapeKey; anim: AnimKey }[] =
  SHAPES.flatMap((s) =>
    ANIMS.map((a) => ({
      id: `${s}-${a}`,
      label: `${SHAPE_LABELS[s]} • ${ANIM_LABELS[a]}`,
      shape: s,
      anim: a,
    }))
  );

export const DEFAULT_ARROW_ID = "line-bounce";

const renderShape = (shape: ShapeKey, color: string): ReactNode => {
  const stroke = { stroke: color, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  switch (shape) {
    case "line":
      return <path d="M12 3v16m0 0l-7-7m7 7l7-7" {...stroke} strokeWidth={3.2} />;
    case "chevron":
      return <path d="M4 9l8 8l8-8" {...stroke} strokeWidth={3.5} />;
    case "double":
      return (
        <>
          <path d="M4 6l8 7l8-7" {...stroke} strokeWidth={3} />
          <path d="M4 13l8 7l8-7" {...stroke} strokeWidth={3} />
        </>
      );
    case "triangle":
      return <path d="M3 6h18L12 21z" fill={color} />;
    case "circle":
      return (
        <>
          <circle cx="12" cy="12" r="10.5" fill="none" stroke={color} strokeWidth={2} />
          <path d="M12 6.5v8.5m0 0l-4-4m4 4l4-4" {...stroke} strokeWidth={2.5} />
        </>
      );
    case "fat":
      return <path d="M9 3h6v9h4.5l-7.5 9l-7.5-9H9z" fill={color} />;
  }
};

export const AnimatedArrow = ({
  id = DEFAULT_ARROW_ID,
  size = 96,
  color = "#000000",
}: {
  id?: string;
  size?: number;
  color?: string;
}) => {
  const preset = ARROW_PRESETS.find((p) => p.id === id) ?? ARROW_PRESETS[0];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`arrow-preset arrow-anim-${preset.anim}`}
      style={{ width: size, height: size, color }}
    >
      {renderShape(preset.shape, color)}
    </svg>
  );
};

// Injeta as animações uma única vez no <head>
let injected = false;
export const ensureArrowStyles = () => {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const css = `
    .arrow-preset { transform-origin: center; display: block; }
    @keyframes arrBounce { 0%,100%{ transform: translateY(0) } 50%{ transform: translateY(18px) } }
    .arrow-anim-bounce { animation: arrBounce 0.9s ease-in-out infinite; }

    @keyframes arrPulse { 0%,100%{ transform: scale(1); filter: drop-shadow(0 0 4px rgba(0,0,0,.35)) } 50%{ transform: scale(1.25); filter: drop-shadow(0 0 14px rgba(255,26,26,.7)) } }
    .arrow-anim-pulse { animation: arrPulse 1s ease-in-out infinite; }

    @keyframes arrWiggle { 0%,100%{ transform: rotate(-8deg) } 50%{ transform: rotate(8deg) } }
    .arrow-anim-wiggle { animation: arrWiggle 0.6s ease-in-out infinite; }

    @keyframes arrNeon { 0%,100%{ filter: drop-shadow(0 0 4px #ff1a1a) drop-shadow(0 0 10px #ff1a1a) } 50%{ filter: drop-shadow(0 0 14px #ff1a1a) drop-shadow(0 0 28px #ff1a1a) } }
    .arrow-anim-neon { animation: arrNeon 0.9s ease-in-out infinite; }

    @keyframes arrShake { 0%,100%{ transform: translate(0,0) rotate(0) } 20%{ transform: translate(-3px,2px) rotate(-4deg) } 40%{ transform: translate(3px,-2px) rotate(4deg) } 60%{ transform: translate(-2px,3px) rotate(-3deg) } 80%{ transform: translate(2px,-3px) rotate(3deg) } }
    .arrow-anim-shake { animation: arrShake 0.5s linear infinite; }

    @keyframes arrSlide { 0%{ transform: translateY(-14px); opacity: 0 } 30%{ opacity: 1 } 100%{ transform: translateY(22px); opacity: 0 } }
    .arrow-anim-slide { animation: arrSlide 1.2s ease-in-out infinite; }

    @keyframes arrRubber { 0%,100%{ transform: scale(1,1) } 30%{ transform: scale(1.25,0.75) } 60%{ transform: scale(0.85,1.2) } 80%{ transform: scale(1.05,0.95) } }
    .arrow-anim-rubber { animation: arrRubber 1s ease-in-out infinite; }

    @keyframes arrSpin { 0%{ transform: rotateY(0) } 100%{ transform: rotateY(360deg) } }
    .arrow-anim-spin { animation: arrSpin 1.4s linear infinite; }

    @keyframes arrRainbow { 0%{ filter: hue-rotate(0deg) drop-shadow(0 0 8px currentColor) } 100%{ filter: hue-rotate(360deg) drop-shadow(0 0 8px currentColor) } }
    .arrow-anim-rainbow { animation: arrRainbow 2s linear infinite; }
  `;
  const style = document.createElement("style");
  style.setAttribute("data-arrow-presets", "true");
  style.textContent = css;
  document.head.appendChild(style);
};
