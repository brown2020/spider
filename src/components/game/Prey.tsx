import { memo } from "react";
import { PREY_TYPES } from "@/lib/constants/gameConfig";
import type { Prey, PreyType } from "@/lib/types/game";
import { preyName } from "@/lib/hunt";

const wing = {
  moth: "M9 8H7V6H5V5H1V10H3V13H6V14H9Z",
  butterfly: "M9 8H7V5H5V3H1V8H2V10H5V11H3V15H7V14H9Z",
  dragonfly: "M9 8H6V6H1V8H3V9H7V10H3V11H1V13H5V12H8V11H9Z",
  firefly: "M9 8H7V5H3V8H4V10H7V11H9Z",
  beetle: "M10 6H7V7H5V9H4V13H6V15H10Z",
};

export const Bug = memo(function Bug({
  type,
  size,
  flap,
}: {
  type: PreyType;
  size: number;
  flap?: boolean;
}) {
  const kind = type === "goldenMoth" ? "moth" : type;
  const color = type === "beetle" ? "#ff764e" : PREY_TYPES[type].color;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden>
      <path
        fill="#231433"
        d="M6 2h2v2h1v1h2V4h1V2h2v2h-1v2h-1v1h1v3h-1v4h-1v3H9v-3H8v-4H7V7h1V6H7V4H6Z"
      />
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? "translate(20 0) scale(-1 1)" : undefined}>
          <g transform={flap && kind !== "beetle" ? "translate(3 3) scale(.7 .7)" : undefined}>
            <path d={wing[kind]} fill={color} stroke="#281344" strokeWidth={1.6} paintOrder="stroke" />
            {kind === "beetle" ? (
              <path fill="#351535" d="M6 9h2v2H6zM7 12h2v1H7z" />
            ) : (
              <path d={wing[kind]} fill="none" stroke="#ffffff96" strokeWidth=".7" />
            )}
            {kind === "butterfly" && <path fill="#802686" d="M3 5h2v3H3zM5 12h2v2H5z" />}
            {kind === "moth" && <path fill="#c17d56" d="M3 7h2v2H3zM6 11h2v1H6z" />}
          </g>
          <path fill="white" d="M8 7h1v2H8z" />
        </g>
      ))}
      {kind === "firefly" && <path fill="#cbff7c" d="M8 10h4v1h1v4h-1v1H8v-1H7v-4h1z" />}
      {kind === "dragonfly" && <path fill="#70fff9" d="M9 10h2v8H9z" />}
      {type === "goldenMoth" && <path fill="#ffec71" d="M6 1h2v2h1V0h2v3h1V1h2v4H6Z" />}
    </svg>
  );
});

export default function PreySprites({ preyList }: { preyList: Prey[] }) {
  return preyList.map((p) => {
    const config = PREY_TYPES[p.type];
    return (
      <div
        key={p.id}
        className="absolute z-[920]"
        role="img"
        aria-label={`${p.isTrapped ? "Trapped " : ""}${preyName(p.type)}`}
        style={{
          left: p.position.x,
          top: p.position.y,
          transform: `translate(-50%,-50%) rotate(${p.isTrapped ? 0 : p.velocity.x * 2}deg)`,
          filter: `drop-shadow(0 0 ${p.type === "goldenMoth" ? 10 : 5}px ${config.glowColor})`,
        }}
      >
        <Bug
          type={p.type}
          size={24 + config.size}
          flap={Math.sin(p.wingPhase) < -0.45 && !p.isTrapped}
        />
      </div>
    );
  });
}
