import { Fragment, memo } from "react";
import { THREAT_CONFIG, type Threat } from "@/lib/threats";

const { bat, boss } = THREAT_CONFIG;
type BatThreat = Exclude<Threat, { type: "wasp" }>;

const Wasp = memo(function Wasp({ flap }: { flap: boolean }) {
  return (
    <svg width="52" height="40" viewBox="0 0 26 20" shapeRendering="crispEdges">
      {/* Antennae, legs and barbed tail */}
      <path fill="#130d27" d="M0 14h4v-3h5v3h3v4h-2v2H8v-3h2v-2H6v1H2v-1H0zM16 13h2v4h2v2h-4zM19 9V5h2V3h3v2h-2v4z" />
      <path fill="#ff5533" d="M0 14h5v1H0zM22 3h2v2h-2zM8 18h2v1H8zM18 17h2v1h-2z" />
      <g transform={flap ? "translate(0 5) scale(1 .55)" : undefined}>
        <path fill="#7863bd" d="M14 10V3h1V1h4v5h-1v3z" />
        <path fill="#bdaaff" d="M13 11H9V9H7V7H5V5H4V1h6v1h2v2h2v4h1v3z" />
        <path fill="#fff5ff" d="M5 2h5v1H6v2H5zM15 3h1V2h2v1h-2v2h-1z" />
        <path fill="#8573cf" d="M8 5h2v1h1v1h1v2h-2V7H9V6H8z" />
      </g>
      <path fill="#130d27" d="M3 15v-4h1V9h2V8h7v1h3V8h2V7h5v1h2v2h1v4h-2v2h-6v-1h-4v1H6v-1z" />
      <path fill="#f47625" d="M4 14v-3h1V9h3v2H7v4H5v-1zM9 15v-4h1V9h3v2h-1v4zM14 14v-3h1v-1h2v4z" />
      <path fill="#ffdf64" d="M5 10h3v1H6v2H5zM10 10h3v1h-2v2h-1zM18 8h5v1h1v1h-4V9h-2z" />
      <path fill="#ff3226" d="M19 10h2v1h4v2h-5v-1h-1z" />
      <path fill="#fffadd" d="M22 11h2v1h-2zM23 14h2v1h-1v1h-1z" />
    </svg>
  );
});

const Bat = memo(function Bat({ giant, flap }: { giant: boolean; flap: boolean }) {
  return (
    <svg width={giant ? 144 : 72} height={giant ? 88 : 44} viewBox="0 0 36 22" shapeRendering="crispEdges">
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? "translate(36 0) scale(-1 1)" : undefined}>
          <g transform={flap ? "translate(0 8) scale(1 .55)" : undefined}>
            <path fill="#120d28" d="M0 1h5v1h3v2h2v2h2v3h3v8h-3v-2H9v1H8v2H7v-3H6v-2H3v1H2v2H1V9h1V5H1V3H0z" />
            <path fill={giant ? "#a22a54" : "#684599"} d="M3 4h3v1h2v2h2v2h2v2h2v4h-2v-2H9v1H8v-2H6v-1H3V9h1V6H3z" />
            <path fill="#fc4c36" d="M0 1h5v1h3v2h2v2h2v3h-2V7H8V5H6V4H3V3H0zM3 7h2v1h2v1h1v2H6v-1H5V9H3z" />
            <path fill="#ffae59" d="M0 1h4v1H0zM5 2h2v1H5zM8 4h1v1H8z" />
            <path fill="#342047" d="M5 6h1v1h2v1h1v2h1v2h1v1H9v-2H8V9H7V8H5z" />
          </g>
          <path fill="#110c25" d="M11 4h2v1h2v2h3v13h-3v-2h-2v-2h-1v-6h-1z" />
          <path fill="#9875dc" d="M11 4h2v1h2v2h3v1h-4V6h-2v3h-1z" />
          <path fill="#d84069" d="M12 6h1v1h1v2h-1V8h-1z" />
          <path fill="#4b346c" d="M14 9h4v2h-2v-1h-2zM13 14h2v1h2v2h-2v-1h-2z" />
          <path fill="#ff241f" d="M13 10h2v1h2v3h-3v-1h-1z" />
          <path fill="#ff994a" d="M14 11h1v1h2v1h-3z" />
          <path fill="#fffce6" d="M15 12h1v1h-1zM16 15h1v2h-1z" />
          <path fill="#ff6b3c" d="M14 18h1v2h-2v-1h1z" />
        </g>
      ))}
      {giant && (
        <>
          <path fill="#501730" d="M13 2h2v1h2V1h2v2h2V2h2v4h-1v2h-8V6h-1z" />
          <path fill="#ff9b32" d="M13 1h1v1h1v2h2V2h2v2h2V2h1V1h1v3h-1v2h-8V4h-1zM15 7h6v1h-6z" />
          <path fill="#fff4a8" d="M17 0h2v2h-2zM13 1h1v2h-1zM22 1h1v2h-1z" />
          <path fill="#fa2b2b" d="M17 4h2v2h-2zM16 18h4v2h-1v1h-2v-1h-1z" />
          <path fill="#ffbc63" d="M17 18h2v1h-2z" />
        </>
      )}
    </svg>
  );
});

function Warning({ threat }: { threat: BatThreat }) {
  const { origin: a, target: p, destination: b, age } = threat;
  const path = `M${a.x} ${a.y} Q${(a.x + p.x) / 2} ${p.y} ${p.x} ${p.y} Q${(b.x + p.x) / 2} ${p.y} ${b.x} ${b.y}`;
  const radius = THREAT_CONFIG[threat.type].radius + 10 * (1 - age / bat.warning);
  return (
    <svg className="absolute inset-0 size-full" fill="none" aria-hidden="true">
      <path d={path} stroke="#1c0d23" strokeWidth="5" opacity=".6" />
      <path d={path} stroke="#ff713e" strokeWidth="3" strokeDasharray="10 8" strokeDashoffset={-age} />
      <g transform={`translate(${p.x} ${p.y})`}>
        <circle r={radius} stroke="#ff492a" strokeWidth="3" strokeDasharray="6 4" />
        <g transform={`translate(0 ${p.y < 75 ? 54 : -54})`} shapeRendering="crispEdges">
          <path fill="#270e25" stroke="#ff582c" strokeWidth="2" d="M-10 -13h20v26h-20z" />
          <path fill="#ffec9c" d="M-2 -9h4V2h-4zM-2 5h4v4h-4z" />
        </g>
      </g>
    </svg>
  );
}

export default function Threats({ threats }: { threats: Threat[] }) {
  if (!threats.length) return null;
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 950 }}>
      {threats.map((threat) => {
        const { x, y } = threat.position;
        const giant = threat.type === "boss";
        const flash = giant && threat.flash > 0;
        return (
          <Fragment key={threat.id}>
            {threat.type !== "wasp" && threat.age < bat.warning && <Warning threat={threat} />}
            <div
              className="absolute"
              style={{
                left: x,
                top: y,
                transform: `translate(-50%, -50%) scaleX(${threat.type === "wasp" && threat.facingLeft ? -1 : 1})`,
                filter: flash ? "brightness(2.5)" : "drop-shadow(0 0 5px #ff402677)",
              }}
            >
              {threat.type === "wasp"
                ? <Wasp flap={threat.age % 6 < 3} />
                : <Bat giant={giant} flap={threat.age % 20 < 10} />}
            </div>
            {giant && (
              <div
                className="absolute whitespace-nowrap border-2 px-2 py-1 text-[9px] font-bold"
                style={{
                  left: `clamp(76px, ${x}px, 100% - 76px)`,
                  top: y < 85 ? y + 46 : y - 69,
                  transform: "translateX(-50%)",
                  fontFamily: '"Press Start 2P", monospace',
                  borderColor: "#ff6037",
                  backgroundColor: flash ? "#8e293b" : "#180e2a",
                  color: "#ffedba",
                }}
              >
                <span style={{ color: "#ff8055" }}>BOSS</span> WEB ×{boss.hits - threat.hitWebIds.length}
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
