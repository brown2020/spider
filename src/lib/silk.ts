import { GAME_CONFIG } from "./constants/gameConfig";
import { hunt } from "./hunt";
import type { Vector2D, Web } from "./types/game";

export const distance = (a: Vector2D, b: Vector2D) => Math.hypot(a.x - b.x, a.y - b.y);

/** Include both round end caps, so a click on a fleeing bug still lands. */
export function touchesWeb(point: Vector2D, web: Web, radius: number = GAME_CONFIG.web.collisionRadius) {
  const { startPos: a, endPos: b } = web;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return false;
  const projection = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
  const t = Math.max(0, Math.min(1, projection));
  return (point.x - a.x - dx * t) ** 2 + (point.y - a.y - dy * t) ** 2 <= radius ** 2;
}

function side({ startPos: a, endPos: b }: Web, p: Vector2D) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

function linked(a: Web, b: Web) {
  return (
    touchesWeb(a.startPos, b) ||
    touchesWeb(a.endPos, b) ||
    touchesWeb(b.startPos, a) ||
    touchesWeb(b.endPos, a) ||
    (side(a, b.startPos) * side(a, b.endPos) < 0 && side(b, a.startPos) * side(b, a.endPos) < 0)
  );
}

/** A pluck travels through every junction, but never jumps across empty air. */
export function network(webs: Web[], root: Web) {
  const connected = new Set([root]);
  for (const strand of connected) {
    for (const web of webs) {
      if (!connected.has(web) && linked(web, strand)) connected.add(web);
    }
  }
  return new Set(Array.from(connected, (w) => w.id));
}

export function swingStep(
  position: Vector2D,
  velocity: Vector2D,
  anchor: Vector2D,
  length: number,
  steer: number,
) {
  const vx = velocity.x + steer * hunt.swingPull;
  const vy = velocity.y + GAME_CONFIG.physics.gravity;
  const dx = position.x + vx - anchor.x;
  const dy = position.y + vy - anchor.y;
  const r = Math.hypot(dx, dy) || 1;
  // Retract a little at a time so a cast from the ground lifts the spider.
  // Constrain the predicted point to the rope, retaining tangential velocity.
  const radius = Math.max(length * hunt.swingLength, distance(position, anchor) - hunt.swingReel);
  const fraction = Math.min(1, radius / r);
  const x = anchor.x + dx * fraction - position.x;
  const y = anchor.y + dy * fraction - position.y;
  const scale = Math.min(1, hunt.swingSpeed / (Math.hypot(x, y) || 1));
  return { x: x * scale, y: y * scale };
}
