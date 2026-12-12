import { useGameStore } from "@/stores/gameStore";
import { distance } from "@/lib/silk";

export default function Webs() {
  const webs = useGameStore((s) => s.webs);
  const game = useGameStore((s) => s.gameState);
  const prey = useGameStore((s) => s.preyList);
  const time = useGameStore((s) => s.frameTime);
  const mouse = useGameStore((s) => s.mousePosition);
  const to = game.swing?.anchor ?? game.zipTarget ?? mouse;
  const tether = !!game.swing || game.isZipping;
  return (
    <svg width="100%" height="100%" className="absolute inset-0 z-[900] pointer-events-none" aria-hidden>
      {(tether || (mouse.x > 0 && game.gamePhase === "playing")) && (
        <line
          x1={game.position.x}
          y1={game.position.y}
          x2={to.x}
          y2={to.y}
          stroke="white"
          strokeWidth={tether ? 2 : 1.5}
          opacity={tether ? 1 : 0.48}
          strokeDasharray={tether ? undefined : "4 8"}
        />
      )}
      {webs.map((w) => {
        const { startPos: a, endPos: b } = w;
        const life = 1 - (time - w.createdAt) / w.lifetime;
        const occupied = prey.some((p) => p.webId === w.id);
        const color = occupied ? "#ffe59a" : game.silk;
        const sag = Math.min(12, distance(a, b) * 0.04) + Math.sin((time - w.createdAt) / 230) * 3;
        const path = `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + sag} ${b.x} ${b.y}`;
        return (
          <g key={w.id} opacity={Math.min(1, life * 3)} fill="none">
            <path d={path} stroke={color} strokeWidth={7} opacity={0.18} />
            <path d={path} stroke={color} strokeWidth={occupied ? 2.5 : 1.5} />
            <path
              d={path}
              stroke="white"
              strokeWidth={4}
              strokeDasharray="3 56"
              strokeDashoffset={-time / 80}
            />
            <circle cx={a.x} cy={a.y} r={3} fill={color} />
            <circle cx={b.x} cy={b.y} r={5} stroke="white" strokeWidth={2} fill={color} />
          </g>
        );
      })}
      {prey.map((p) => {
        const { x, y } = p.position;
        if (p.reeling)
          return (
            <line
              key={p.id}
              x1={x}
              y1={y}
              x2={game.position.x}
              y2={game.position.y}
              stroke="#ffea9e"
              strokeWidth={2}
            />
          );
        if (!p.isTrapped) return null;
        const radius = 24 + Math.sin(time / 140) * 2;
        return (
          <g key={p.id} fill="none" stroke="#ffeb84" strokeWidth="2.5">
            <circle cx={x} cy={y} r={radius} strokeDasharray="6 4" strokeDashoffset={time / 60} />
            <circle cx={x} cy={y} r={radius - 5} strokeWidth={1} />
          </g>
        );
      })}
    </svg>
  );
}
