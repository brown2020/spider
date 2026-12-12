import { GAME_CONFIG, POWER_UP_CONFIG } from "@/lib/constants/gameConfig";
import { clock, comboTitle, hunt, waveTicks } from "@/lib/hunt";
import { useGameStore } from "@/stores/gameStore";
import { Icon, SoundButton } from "./GameIcons";

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.ceil(value)}
    >
      <span>{label}</span>
      <div>
        <i style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

export default function HUD() {
  const g = useGameStore((s) => s.gameState);
  const frameTime = useGameStore((s) => s.frameTime);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const trapped = useGameStore((s) => s.preyList.some((p) => p.isTrapped && !p.reeling));
  const zen = g.mode === "zen";
  const free = g.rampageUntil > frameTime;
  const remaining = hunt.waveSeconds - Math.floor((g.ticks % waveTicks) / hunt.fps);
  const timeLeft =
    (g.lastCatchTime + GAME_CONFIG.combo.duration - frameTime) / GAME_CONFIG.combo.duration;
  const first = !g.catches && g.ticks < hunt.fps * 10;
  const hints = [
    "",
    "Web the wasps!",
    "Dodge the red flight paths",
    "Boss! Land three webs",
    "Rain wears down your webs",
    "Stay fed • Keep moving",
    "Final wave • Hold on until dawn",
  ];
  const message =
    g.notice && frameTime < g.notice.until
      ? g.notice.text
      : first
        ? trapped
          ? "Tap the trapped bug again to pluck!"
          : "Click or tap a bug to web it!"
        : free
          ? `Free silk • ${Math.ceil((g.rampageUntil - frameTime) / 1000)}s`
          : g.webEnergy < GAME_CONFIG.web.energy.shootCost
            ? "Silk recharging…"
            : g.hunger < 25
              ? "Hungry! Catch a bug"
              : !zen && g.wave > 1 && remaining > hunt.waveSeconds - 3
                ? hints[g.wave]
                : !zen && g.wave === 1 && remaining <= 20 && remaining > 17
                  ? hints[1]
                  : !zen && remaining <= 3
                    ? `${remaining}…`
                    : "";
  return (
    <div className="hud">
      <div className="meters">
        {!zen && <Meter label="Hunger" color={g.hunger < 25 ? "#ff6173" : "#ffb452"} value={g.hunger} />}
        <Meter label="Silk" color={free ? "#ffcc56" : g.silk} value={g.webEnergy} />
      </div>
      <div className="wave">
        {zen ? "Zen" : `Wave ${g.wave}/${hunt.waves}`}
        <strong>{zen ? clock(g.ticks / hunt.fps) : clock(remaining)}</strong>
      </div>
      <div className="live-score">
        <span>Score</span>
        <strong>{g.score.toLocaleString()}</strong>
      </div>
      <SoundButton />
      <button className="square" aria-label="Pause and show controls" onClick={pauseGame}>
        <Icon name="pause" />
      </button>
      <div className="power-timers">
        {g.activePowerUps.map((p) => (
          <span key={p.type}>
            {POWER_UP_CONFIG[p.type].name} · {Math.ceil((p.expiresAt - frameTime) / 1000)}s
          </span>
        ))}
      </div>
      <div className="feedback">
        {g.combo > 0 && (
          <div className="combo-clock">
            ×{g.combo} {comboTitle(g.combo)}
            <i style={{ transform: `scaleX(${Math.max(0, timeLeft)})` }} />
          </div>
        )}
        {message && (
          <span key={message} className="toast">
            {message}
          </span>
        )}
      </div>
    </div>
  );
}
