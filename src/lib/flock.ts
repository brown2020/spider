import { GAME_CONFIG, PREY_TYPES } from "./constants/gameConfig";
import { bounds, hunt } from "./hunt";
import { distance, touchesWeb } from "./silk";
import type { GameState, Prey, Web } from "./types/game";

export function stepFlock(
  preyList: Prey[],
  webs: Web[],
  game: GameState,
  dimensions: { width: number; height: number },
  frameTime: number,
  random: () => number,
) {
  const { left, right, top, bottom } = bounds(dimensions);
  const magnet = game.activePowerUps.some((p) => p.type === "magnet");
  const slow = game.slowUntil > frameTime || game.activePowerUps.some((p) => p.type === "slowTime");
  const scale = slow ? GAME_CONFIG.powerUp.effects.slowTime : 1;
  const venom = game.upgrades.includes("venom");
  const hits: Prey[] = [];
  const flock = preyList.map((prey): Prey => {
    const { position, type } = prey;
    const gap = distance(game.position, position) || 1;
    const dx = (game.position.x - position.x) / gap;
    const dy = (game.position.y - position.y) / gap;
    if (
      prey.reeling ||
      (venom && prey.isTrapped && frameTime - (prey.trapTime ?? frameTime) >= hunt.venomDelay)
    ) {
      const step = Math.min(gap, hunt.reelSpeed);
      return {
        ...prey,
        reeling: true,
        position: { x: position.x + dx * step, y: position.y + dy * step },
      };
    }
    if (prey.isTrapped && webs.some((w) => w.id === prey.webId)) return prey;

    const config = PREY_TYPES[type];
    const speed = config.baseSpeed * (1 + (game.difficulty - 1) * GAME_CONFIG.difficulty.preySpeedBonus);
    let heading = Math.atan2(prey.velocity.y, prey.velocity.x);
    if (config.behavior === "erratic" && random() < 0.08) heading = random() * 2 * Math.PI;
    if (config.behavior === "wander") heading += (random() - 0.5) * 0.14;
    let vx = Math.cos(heading) * speed;
    let vy = Math.sin(heading) * speed;
    if (config.behavior === "hovering") vy = Math.sin(prey.wingPhase / 3) * speed;
    const learning = !game.catches && game.ticks < hunt.fps * 5;
    if (magnet && gap < GAME_CONFIG.powerUp.effects.magnet) {
      vx = dx * speed * 2;
      vy = dy * speed * 2;
    } else if (
      gap < (learning ? GAME_CONFIG.prey.fleeRadiusWhenLearning : GAME_CONFIG.prey.fleeRadius)
    ) {
      vx = -dx * speed * 1.8;
      vy = -dy * speed * 1.8;
    } else if (learning && type === "moth") {
      vx *= 0.24;
      vy *= 0.24;
    }

    const x = position.x + vx * scale;
    const y = position.y + vy * scale;
    const next = { x: Math.max(left, Math.min(right, x)), y: Math.max(top, Math.min(bottom, y)) };
    const web = webs.find((w) => touchesWeb(next, w) || touchesWeb(position, w));
    const moved: Prey = {
      ...prey,
      position: next,
      isTrapped: !!web,
      webId: web?.id,
      trapTime: web ? frameTime : undefined,
      velocity: { x: x === next.x ? vx : -vx, y: y === next.y ? vy : -vy },
      angle: prey.angle + 0.1,
      wingPhase: prey.wingPhase + 0.2,
    };
    if (web) hits.push(moved);
    return moved;
  });

  const links: Web[] = [];
  if (game.upgrades.includes("chain")) {
    for (const hit of hits) {
      const target = flock.find(
        (p) => !p.isTrapped && !p.reeling && distance(hit.position, p.position) < hunt.chainRange,
      );
      const source = webs.find((w) => w.id === hit.webId);
      if (!target || !source) continue;
      const id = `${source.id}-${target.id}`;
      links.push({ ...source, id, startPos: hit.position, endPos: target.position });
      const index = flock.indexOf(target);
      flock[index] = { ...target, webId: id, isTrapped: true, trapTime: frameTime };
    }
  }
  return { flock, links, hit: hits[0] };
}
