import { hunt, waveTicks } from "@/lib/hunt";
import { touchesWeb } from "@/lib/silk";
import type { Vector2D, Web } from "@/lib/types/game";

const FPS = hunt.fps;

// Durations are fixed simulation ticks. A complete swoop fits inside hit immunity.
export const THREAT_CONFIG = {
  wasp: {
    first: 10 * FPS,
    laterFirst: 3 * FPS,
    interval: 8 * FPS,
    laterInterval: 6 * FPS,
    lifetime: 11 * FPS,
    grace: FPS,
    speed: 1.85,
    speedPerWave: 0.16,
    radius: 24,
    damage: 12,
  },
  bat: {
    first: 5 * FPS,
    interval: 8 * FPS,
    bossWaveInterval: 12 * FPS,
    perchOffset: 80,
    warning: 72,
    dive: 45,
    radius: 27,
    damage: 16,
  },
  boss: {
    waves: [3, 6],
    first: 2 * FPS,
    cycle: 6 * FPS,
    hits: 3,
    flash: 12,
    radius: 38,
    damage: 20,
  },
};

const { wasp, bat, boss } = THREAT_CONFIG;
const swoopTicks = 2 * bat.dive;
type Dimensions = { width: number; height: number };

export type Threat = {
  id: string;
  position: Vector2D;
  age: number;
} & (
  | { type: "wasp"; facingLeft: boolean }
  | {
      type: "bat" | "boss";
      origin: Vector2D;
      target: Vector2D;
      destination: Vector2D;
      hitWebIds: string[];
      flash: number;
    }
);

function perch({ width, height }: Dimensions, right: boolean, offset = 0): Vector2D {
  const inset = Math.min(width / 4, 90);
  return {
    x: right ? width - inset : inset,
    y: Math.min(height * 0.4, Math.max(150, height * 0.22)) + offset,
  };
}

// Each half of the swoop is a quadratic curve with a horizontal tangent at
// the marked target. The warning draws these same curves, never tracking aim.
function swoop(from: Vector2D, target: Vector2D, t: number): Vector2D {
  return {
    x: from.x + (target.x - from.x) * t,
    y: target.y + (from.y - target.y) * (1 - t) ** 2,
  };
}

export function stepThreats(
  threats: Threat[],
  wave: number,
  waveMs: number,
  dimensions: Dimensions,
  spider: Vector2D,
  webs: Web[],
  immune: boolean,
): { threats: Threat[]; damage: number; bossDefeated: boolean } {
  const tick = Math.round(waveMs / (1000 / FPS));
  const next: Threat[] = [];
  let damage = 0;
  let bossDefeated = false;

  for (const threat of threats) {
    const age = threat.age + 1;
    const tuning = THREAT_CONFIG[threat.type];
    let updated: Threat;
    let dangerous: boolean;

    if (threat.type === "wasp") {
      if (age >= wasp.lifetime) continue;
      const dx = spider.x - threat.position.x;
      const dy = spider.y - threat.position.y;
      const speed = wasp.speed + (wave - 1) * wasp.speedPerWave;
      const step = Math.min(1, speed / Math.max(1, Math.hypot(dx, dy)));
      const position = {
        x: threat.position.x + dx * step,
        y: threat.position.y + dy * step,
      };
      if (webs.some((web) => touchesWeb(position, web, wasp.radius))) continue;
      updated = { ...threat, age, position, facingLeft: dx < 0 };
      dangerous = age >= wasp.grace;
    } else {
      const elapsed = age - bat.warning;
      if (threat.type === "bat" && elapsed >= swoopTicks) continue;

      const { origin, destination, target } = threat;
      dangerous = elapsed > 0 && elapsed < swoopTicks;
      let position = elapsed <= 0 ? origin : destination;
      if (dangerous) {
        position =
          elapsed <= bat.dive
            ? swoop(origin, target, elapsed / bat.dive)
            : swoop(destination, target, (swoopTicks - elapsed) / bat.dive);
      }
      updated = { ...threat, age, position };

      if (threat.type === "boss") {
        updated.flash = Math.max(0, threat.flash - 1);
        for (const web of webs) {
          if (updated.hitWebIds.includes(web.id)) continue;
          if (!touchesWeb(position, web, boss.radius)) continue;
          updated.hitWebIds = [...updated.hitWebIds, web.id];
          updated.flash = boss.flash;
          if (updated.hitWebIds.length === boss.hits) break;
        }
        if (updated.hitWebIds.length === boss.hits) {
          bossDefeated = true;
          continue;
        }
        if (age >= boss.cycle) {
          updated.age = 0;
          updated.origin = destination;
          updated.target = { ...spider };
          updated.destination = perch(dimensions, destination.x < dimensions.width / 2);
        }
      }
    }

    const { x, y } = updated.position;
    if (dangerous && Math.hypot(x - spider.x, y - spider.y) <= tuning.radius) {
      if (!immune) damage = Math.max(damage, tuning.damage);
      if (updated.type === "wasp") continue;
    }
    next.push(updated);
  }

  // Start on the far side of the arena; no spawn-frame damage.
  const right = spider.x < dimensions.width / 2;
  const first = wave === 1 ? wasp.first : wasp.laterFirst;
  const interval = wave === 1 ? wasp.interval : wasp.laterInterval;
  if (tick >= first && (tick - first) % interval === 0) {
    next.push({
      id: `wasp-${wave}-${tick}`,
      type: "wasp",
      age: 0,
      position: { x: right ? dimensions.width : 0, y: dimensions.height * 0.4 },
      facingLeft: right,
    });
  }

  const bossWave = boss.waves.includes(wave);
  const spawnBoss = bossWave && tick === boss.first;
  const batInterval = bossWave ? bat.bossWaveInterval : bat.interval;
  const spawnBat =
    wave >= 2 &&
    tick >= bat.first &&
    (tick - bat.first) % batInterval === 0 &&
    tick + bat.warning + swoopTicks <= waveTicks;
  if (spawnBoss || spawnBat) {
    const type = spawnBoss ? "boss" : "bat";
    // Keep the smaller bat visible even when the boss rests on the same side.
    const offset = spawnBat && bossWave ? Math.min(bat.perchOffset, dimensions.height / 4) : 0;
    const origin = perch(dimensions, right, offset);
    next.push({
      id: `${type}-${wave}-${tick}`,
      type,
      age: 0,
      position: origin,
      origin,
      target: { ...spider },
      destination: perch(dimensions, !right, offset),
      hitWebIds: [],
      flash: 0,
    });
  }

  return { threats: next, damage, bossDefeated };
}
