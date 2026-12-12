import { GAME_CONFIG, PREY_TYPES } from "./constants/gameConfig";
import type { Prey, PreyType } from "./types/game";
import { bestScore, readStorageItem, writeStorageItem } from "./storage";

export const hunt = GAME_CONFIG.hunt;
export const waveTicks = hunt.fps * hunt.waveSeconds;
export const modes = { survival: "Survival", daily: "Daily hunt", zen: "Zen mode" };
export type Mode = keyof typeof modes;
export const today = () => new Date().toISOString().slice(0, 10);
export function scoreKey(mode: Mode, day = today()) {
  if (mode === "daily") return `spiderDaily:${day}`;
  return mode === "zen" ? "spiderZen" : "spiderHighScore";
}
export const upgrades = {
  chain: ["Chain silk", "Each web hit snares a nearby bug too."],
  venom: ["Venom", "Silk digests trapped bugs after 1.8 seconds."],
  dash: ["Lightning dash", "Each catch restores an extra zip's worth of silk."],
  helpers: ["Spiderlings", "A tiny hunter fetches a bug every 4.5 seconds."],
  time: ["Time weaver", "Web catches slow prey for 1.2 seconds."],
  widow: ["Black widow", "Double points below 35 hunger."],
  reserve: ["Deep reserves", "Lose 25% less hunger over time."],
  sticky: ["Sticky silk", "Your webs last twice as long, even in rain."],
} as const;
export type Upgrade = keyof typeof upgrades;
export const spiders = [
  {
    name: "Moon jumper",
    accent: "#b7abff",
    silk: "#a1eeff",
    need: 0,
    perk: "Classic",
    jump: 1,
    regen: 1,
  },
  {
    name: "Ember",
    accent: "#ff966c",
    silk: "#ffb55b",
    need: 40,
    perk: "Higher jumps",
    jump: 1.25,
    regen: 1,
  },
  {
    name: "Dewdrop",
    accent: "#58ffce",
    silk: "#65ffbd",
    need: 200,
    perk: "Faster silk refill",
    jump: 1,
    regen: 1.35,
  },
];
export const forests = [
  { name: "Moonveil", hue: 0, need: 0 },
  { name: "Glasshouse", hue: -70, need: 20 },
  { name: "Neon city", hue: 76, need: 100 },
  { name: "Graveyard", hue: 135, need: 350 },
];
export const preyTypes = Object.keys(PREY_TYPES) as PreyType[];
export const preyName = (type: PreyType) => (type === "goldenMoth" ? "Golden moth" : type);

export interface Journal {
  catches: number;
  streak: number;
  haul: number;
  survived: number;
  bosses: number;
  dawns: number;
  seen: PreyType[];
  spider: number;
  forest: number;
}

export function readJournal(): Journal {
  const book: Journal = {
    catches: 0,
    streak: 0,
    haul: 0,
    survived: 0,
    bosses: 0,
    dawns: 0,
    seen: [],
    spider: 0,
    forest: 0,
  };
  try {
    const data = JSON.parse(readStorageItem("spiderJournal") ?? "{}");
    for (const key of Object.keys(book) as (keyof Journal)[]) {
      if (key === "seen")
        book.seen = preyTypes.filter((t) => Array.isArray(data?.seen) && data.seen.includes(t));
      else book[key] = bestScore(0, data?.[key]);
    }
    if (!(spiders[book.spider]?.need <= book.catches)) book.spider = 0;
    if (!(forests[book.forest]?.need <= book.catches)) book.forest = 0;
  } catch {
    /* A corrupt book never blocks a run. */
  }
  return book;
}

export function saveJournal(book: Journal) {
  writeStorageItem("spiderJournal", JSON.stringify(book));
  return book;
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function comboTitle(count: number) {
  if (count >= 20) return "Night terror";
  if (count >= 10) return "Rampage";
  if (count >= 5) return "Predator";
  if (count >= 3) return "Feeding frenzy";
  return "Combo";
}

// Gameplay uses a private random stream. Particle counts and decorative effects
// must never change the daily hunt's spawn sequence.
export function randomStream(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function draft(owned: Upgrade[], random: () => number) {
  const pool = (Object.keys(upgrades) as Upgrade[]).filter((key) => !owned.includes(key));
  return Array.from({ length: 3 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

export interface ArenaSize {
  width: number;
  height: number;
  touch?: boolean;
}

export function bounds({ width, height, touch }: ArenaSize) {
  const bottom =
    height - (touch ? Math.min(hunt.touchBottom, height * 0.35) : GAME_CONFIG.physics.groundHeight);
  const top = Math.min(touch ? hunt.touchCeiling : hunt.ceiling, bottom / 2);
  return { left: hunt.edge, right: width - hunt.edge, top, bottom };
}

const pool = Object.values(PREY_TYPES).flatMap((p) => Array<PreyType>(p.spawnWeight).fill(p.type));

export function makePrey(
  id: string,
  dimensions: ArenaSize,
  random: () => number,
  speedScale: number,
  openingIndex?: number,
): Prey {
  const { left, right, top, bottom } = bounds(dimensions);
  const width = right - left;
  const height = bottom - top;
  const type = openingIndex === 0 ? "moth" : pool[Math.floor(random() * pool.length)];
  const speed = PREY_TYPES[type].baseSpeed * speedScale;
  const fromLeft = random() < 0.5;
  const angle = (random() - 0.5) * Math.PI * 0.7;
  const opening = openingIndex !== undefined;
  const position = opening
    ? {
        x: left + width * (openingIndex % 2 ? 0.2 : 0.8),
        y: top + height * [0.54, 0.32, 0.18, 0.74, 0.82][openingIndex],
      }
    : { x: fromLeft ? left : right, y: top + random() * height };
  return {
    id,
    type,
    position,
    angle: 0,
    wingPhase: random() * Math.PI * 2,
    isTrapped: false,
    velocity: { x: (fromLeft ? 1 : -1) * Math.cos(angle) * speed, y: Math.sin(angle) * speed },
  };
}
