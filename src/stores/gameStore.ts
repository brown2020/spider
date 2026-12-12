// stores/gameStore.ts
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  GameState,
  Web,
  Prey,
  Particle,
  ScorePopup,
  PowerUp,
  Vector2D,
  PowerUpType,
} from "@/lib/types/game";
import { GAME_CONFIG, POWER_UP_CONFIG, PREY_TYPES } from "@/lib/constants/gameConfig";
import { stepFlock } from "@/lib/flock";
import { distance, network, swingStep, touchesWeb } from "@/lib/silk";
import { stepThreats, type Threat } from "@/lib/threats";
import {
  hunt,
  draft,
  makePrey,
  randomStream,
  readJournal,
  saveJournal,
  scoreKey,
  today,
  spiders,
  forests,
  waveTicks,
  bounds,
  type ArenaSize,
  type Journal,
  type Mode,
  type Upgrade,
} from "@/lib/hunt";
import { preyCatchPoints } from "@/lib/scoring";
import { bestScore, readStoredHighScore, writeStoredHighScore } from "@/lib/storage";
import { playSound, playSoundWithCombo } from "@/lib/utils/sound";
import {
  createParticles,
  createWebShootParticles,
  createTrailParticle,
  createConfettiParticles,
  createRingBurstParticles,
  createLandingParticles,
} from "@/lib/utils/particles";

// Utility function for unique IDs
const generateId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const effectTimers: {
  shake: ReturnType<typeof setTimeout> | null;
  flash: ReturnType<typeof setTimeout> | null;
} = { shake: null, flash: null };

function clearEffectTimers(): void {
  if (effectTimers.shake) clearTimeout(effectTimers.shake);
  if (effectTimers.flash) clearTimeout(effectTimers.flash);
  effectTimers.shake = null;
  effectTimers.flash = null;
}

function armEffectTimer(key: "shake" | "flash", delayMs: number, reset: () => void): void {
  if (effectTimers[key]) clearTimeout(effectTimers[key]);
  effectTimers[key] = setTimeout(() => {
    effectTimers[key] = null;
    reset();
  }, delayMs);
}

function preySpeedScale(difficulty: number): number {
  return 1 + (difficulty - 1) * GAME_CONFIG.difficulty.preySpeedBonus;
}

function slowMotionScale(active: { type: string }[]): number {
  const slow = active.some((powerUp) => powerUp.type === "slowTime");
  return slow ? GAME_CONFIG.powerUp.effects.slowTime : 1;
}

function regenerateWebEnergy(current: number, multiplier: number): number {
  const safe = Number.isFinite(current) ? current : 0;
  if (safe >= GAME_CONFIG.web.energy.max) return GAME_CONFIG.web.energy.max;
  return Math.min(safe + GAME_CONFIG.web.energy.regenRate * multiplier, GAME_CONFIG.web.energy.max);
}

function scoreSlot(game: GameState) {
  return scoreKey(game.mode, game.day);
}

interface GameStore {
  // Core game state
  gameState: GameState;
  webs: Web[];
  preyList: Prey[];
  particles: Particle[];
  scorePopups: ScorePopup[];
  powerUps: PowerUp[];
  mousePosition: Vector2D;

  // Centralized frame time (updated once per tick)
  frameTime: number;

  // Window dimensions (for responsive design)
  dimensions: ArenaSize;

  // Actions - Game Flow
  threats: Threat[];
  journal: Journal;
  random: () => number;
  spawnRandom: () => number;
  upgradeRandom: () => number;
  nextSpawn: number;
  startGame: (mode?: Mode) => void;
  chooseUpgrade: (choice: Upgrade) => void;
  equip: (item: "spider" | "forest", index: number) => void;
  pluck: (target?: Vector2D) => void;
  swing: (target: Vector2D | null) => void;
  stepHunt: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  endGame: (outcome?: GameState["outcome"]) => void;
  resetGame: () => void;

  // Actions - Movement
  updatePosition: (delta: Partial<Vector2D>) => void;
  setVelocity: (velocity: Partial<Vector2D>) => void;
  setDirection: (direction: GameState["direction"]) => void;
  setCrawling: (isCrawling: boolean) => void;
  jump: () => void;
  doubleJump: () => void;
  zipTo: (target: Vector2D) => void;

  // Actions - Web
  shootWeb: (target: Vector2D) => void;
  updateWebs: () => void;

  // Actions - Prey
  spawnPrey: () => void;
  updatePrey: () => void;
  catchPrey: (preyId: string) => void;

  // Actions - Particles & Effects
  addParticles: (particles: Omit<Particle, "id" | "createdAt">[]) => void;
  updateParticles: () => void;
  addScorePopup: (position: Vector2D, value: number, combo?: number) => void;
  updateScorePopups: () => void;
  triggerScreenShake: (intensity: number, direction?: Vector2D) => void;
  triggerScreenFlash: (color: string, intensity: number) => void;
  triggerFreezeFrame: (duration: number) => void;

  // Actions - Power-ups
  spawnPowerUp: (position: Vector2D) => void;
  collectPowerUp: (powerUpId: string) => void;
  updatePowerUps: () => void;

  // Actions - Combo
  updateCombo: () => void;

  // Actions - State Updates
  setMousePosition: (position: Vector2D) => void;
  setDimensions: (dimensions: ArenaSize) => void;
  /** Desired velocity from keyboard or the touch stick. Tick is the only writer of velocity. */
  inputAxes: Vector2D;
  setInputAxes: (axes: Vector2D) => void;
  /** Persist max(score, highScore) in memory and localStorage. */
  commitHighScore: () => number;
  tick: () => void; // Main game loop tick
}

const getInitialGameState = (mode: Mode = "survival"): GameState => ({
  mode,
  day: today(),
  skin: 0,
  accent: spiders[0].accent,
  silk: spiders[0].silk,
  ticks: 0,
  wave: 1,
  hunger: hunt.full,
  immuneUntil: 0,
  rampageUntil: 0,
  slowUntil: 0,
  catches: 0,
  bestCombo: 0,
  biggestHaul: 0,
  bosses: 0,
  previousBest: 0,
  outcome: "retired",
  upgrades: [],
  choices: [],
  zipTarget: null,
  swing: null,
  notice: null,
  position: { x: 500, y: 300 },
  velocity: { x: 0, y: 0 },
  direction: "right",
  isJumping: false,
  isRunning: false,
  isCrawling: false,
  isWebShooting: false,
  isZipping: false,
  isOnWall: false,
  canDoubleJump: true,
  score: 0,
  highScore: readStoredHighScore(scoreKey(mode)),
  webEnergy: GAME_CONFIG.web.energy.max,
  combo: 0,
  comboTimer: 0,
  lastCatchTime: 0,
  gamePhase: "menu",
  difficulty: 1,
  activePowerUps: [],
  screenShake: 0,
  screenShakeDirection: { x: 0, y: 0 },
  screenFlash: null,
  freezeFrame: 0,
  coyoteTime: 0,
  lastGroundedTime: 0,
});

export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => ({
    gameState: getInitialGameState(),
    webs: [],
    preyList: [],
    particles: [],
    scorePopups: [],
    powerUps: [],
    mousePosition: { x: 0, y: 0 },
    frameTime: 0,
    dimensions: { width: 1000, height: 600 },
    inputAxes: { x: 0, y: 0 },

    threats: [],
    journal: readJournal(),
    random: Math.random,
    spawnRandom: Math.random,
    upgradeRandom: Math.random,
    nextSpawn: GAME_CONFIG.prey.baseSpawnRate,

    startGame: (mode = get().gameState.mode) => {
      const { dimensions, journal, gameState: previous } = get();
      const game = getInitialGameState(mode);
      const daily = mode === "daily";
      const seed = daily ? Number(game.day.replaceAll("-", "")) : Math.random() * 2 ** 32;
      const random = randomStream(seed);
      const spawnRandom = randomStream(seed + 1);
      const upgradeRandom = randomStream(seed + 2);
      const skin = daily ? 0 : journal.spider;
      const best =
        previous.mode === mode && (!daily || previous.day === game.day)
          ? bestScore(previous.highScore, game.highScore)
          : game.highScore;
      clearEffectTimers();
      playSound("menuClick");
      set({
        gameState: {
          ...game,
          gamePhase: "playing",
          previousBest: best,
          highScore: best,
          skin,
          accent: spiders[skin].accent,
          silk: spiders[skin].silk,
          position: { x: dimensions.width / 2, y: bounds(dimensions).bottom },
        },
        inputAxes: { x: 0, y: 0 },
        frameTime: 0,
        random,
        nextSpawn: GAME_CONFIG.prey.baseSpawnRate,
        spawnRandom,
        upgradeRandom,
        preyList: Array.from({ length: hunt.openingPrey }, (_, i) =>
          makePrey(generateId(), dimensions, spawnRandom, 1, i),
        ),
        threats: [],
        webs: [],
        particles: [],
        scorePopups: [],
        powerUps: [],
      });
    },

    equip: (item, index) => {
      const { journal, gameState } = get();
      const option = (item === "spider" ? spiders : forests)[index];
      if (!option || journal.catches < option.need || gameState.gamePhase !== "menu") return;
      set({ journal: saveJournal({ ...journal, [item]: index }) });
    },

    chooseUpgrade: (choice) => {
      const { gameState: game, frameTime } = get();
      if (game.gamePhase !== "upgrade" || !game.choices.includes(choice)) return;
      playSound("powerUp");
      set({
        gameState: {
          ...game,
          choices: [],
          upgrades: [...game.upgrades, choice],
          wave: game.wave + 1,
          gamePhase: "playing",
          webEnergy: GAME_CONFIG.web.energy.max,
          immuneUntil: frameTime + hunt.hurtMs,
          notice: null,
        },
      });
      while (get().preyList.length < hunt.openingPrey) get().spawnPrey();
    },

    pauseGame: () => {
      const { gameState } = get();
      if (gameState.gamePhase !== "playing") return;
      set({ gameState: { ...gameState, gamePhase: "paused", swing: null } });
    },

    resumeGame: () => {
      const { gameState } = get();
      if (gameState.gamePhase === "paused") set({ gameState: { ...gameState, gamePhase: "playing" } });
    },

    endGame: (outcome = "retired") => {
      const { gameState: game, journal } = get();
      if (game.gamePhase === "gameOver" || game.gamePhase === "menu") return;
      const highScore = get().commitHighScore();
      clearEffectTimers();
      playSound(outcome === "dawn" ? "powerUp" : "gameOver");
      set({
        threats: [],
        journal: saveJournal({
          ...journal,
          dawns: journal.dawns + Number(outcome === "dawn"),
          survived: Math.max(
            journal.survived,
            game.mode === "zen" ? 0 : Math.floor(game.ticks / hunt.fps),
          ),
        }),
        gameState: {
          ...game,
          highScore,
          gamePhase: "gameOver",
          outcome,
          screenShake: 0,
          screenFlash: null,
        },
      });
    },

    resetGame: () => {
      clearEffectTimers();
      set({
        gameState: getInitialGameState(get().gameState.mode),
        frameTime: 0,
        threats: [],
        webs: [],
        preyList: [],
        particles: [],
        scorePopups: [],
        powerUps: [],
      });
    },

    // Movement Actions
    updatePosition: (delta) => {
      set((state) => ({
        gameState: {
          ...state.gameState,
          position: {
            x: state.gameState.position.x + (delta.x || 0),
            y: state.gameState.position.y + (delta.y || 0),
          },
        },
      }));
    },

    setVelocity: (velocity) => {
      set((state) => ({
        gameState: {
          ...state.gameState,
          velocity: {
            ...state.gameState.velocity,
            ...velocity,
          },
        },
      }));
    },

    setDirection: (direction) => {
      set((state) => ({
        gameState: { ...state.gameState, direction },
      }));
    },

    setCrawling: (isCrawling) => {
      set((state) => ({
        gameState: { ...state.gameState, isCrawling },
      }));
    },

    jump: () => {
      const { gameState } = get();
      if (gameState.gamePhase !== "playing" || gameState.isJumping) return;

      playSound("jump");

      set((state) => ({
        gameState: {
          ...state.gameState,
          velocity: {
            ...state.gameState.velocity,
            y: -GAME_CONFIG.spider.jumpForce * spiders[gameState.skin].jump,
          },
          isJumping: true,
          canDoubleJump: true,
        },
      }));
    },

    doubleJump: () => {
      const { gameState } = get();
      if (gameState.gamePhase !== "playing" || !gameState.isJumping || !gameState.canDoubleJump) return;
      const cost = gameState.rampageUntil > get().frameTime ? 0 : GAME_CONFIG.web.energy.shootCost * 0.5;
      if (gameState.webEnergy < cost) return;

      playSound("jump", { pitchMultiplier: 1.3 });

      // Add particles for double jump effect
      get().addParticles(
        createParticles("zip", gameState.position, 8, {
          velocityBias: { x: 0, y: 3 },
          color: "rgba(150, 200, 255, 0.8)",
        }),
      );

      set((state) => ({
        gameState: {
          ...state.gameState,
          velocity: {
            ...state.gameState.velocity,
            y: -GAME_CONFIG.movement.doubleJumpForce,
          },
          canDoubleJump: false,
          isZipping: false,
          zipTarget: null,
          swing: null,
          webEnergy: state.gameState.webEnergy - cost,
        },
      }));
    },

    zipTo: (target) => {
      const { gameState } = get();
      if (gameState.gamePhase !== "playing") return;
      const cost = gameState.rampageUntil > get().frameTime ? 0 : GAME_CONFIG.web.energy.zipCost;
      if (gameState.webEnergy < cost) return;

      const dx = target.x - gameState.position.x;
      const dy = target.y - gameState.position.y;
      const distance = Math.hypot(dx, dy);

      if (distance < GAME_CONFIG.physics.minZipDistance) return;

      playSound("zip");

      const speed = GAME_CONFIG.physics.zipSpeed;
      const velocity = {
        x: (dx / distance) * speed,
        y: (dy / distance) * speed,
      };

      // Add zip trail particles
      get().addParticles(createParticles("zip", gameState.position, GAME_CONFIG.particles.zipCount));

      set((state) => ({
        gameState: {
          ...state.gameState,
          velocity,
          isZipping: true,
          isJumping: true,
          zipTarget: target,
          swing: null,
          canDoubleJump: true,
          webEnergy: state.gameState.webEnergy - cost,
        },
      }));
    },

    swing: (anchor) => {
      const { gameState: game } = get();
      const length = anchor ? distance(game.position, anchor) : 0;
      const swing =
        anchor && length >= GAME_CONFIG.physics.minZipDistance && game.gamePhase === "playing"
          ? { anchor, length }
          : null;
      if (!swing && !game.swing) return;
      set({ gameState: { ...game, swing, isJumping: true, isZipping: false, zipTarget: null } });
    },

    pluck: (target) => {
      const { webs, preyList, gameState, frameTime } = get();
      if (gameState.gamePhase !== "playing") return;
      const occupied = webs.filter((w) => preyList.some((p) => p.webId === w.id && !p.reeling));
      const root = target ? occupied.find((w) => touchesWeb(target, w, hunt.edge)) : occupied.at(-1);
      if (!root) return;
      const ids = network(webs, root);
      const caught = preyList.filter((p) => p.webId && ids.has(p.webId) && !p.reeling);
      playSound("webHit", { pitchMultiplier: 1.5 });
      set({
        webs: webs.filter((w) => !ids.has(w.id)),
        preyList: preyList.map((p) => (caught.includes(p) ? { ...p, reeling: true } : p)),
        gameState: {
          ...gameState,
          biggestHaul: Math.max(gameState.biggestHaul, caught.length),
          notice:
            caught.length > 1
              ? { text: `Silk haul ×${caught.length}`, until: frameTime + 1300 }
              : gameState.notice,
        },
      });
    },

    // Web Actions
    shootWeb: (target) => {
      const { gameState, frameTime, preyList } = get();
      if (gameState.gamePhase !== "playing") return;
      const trapped = preyList.find(
        (p) => p.isTrapped && !p.reeling && distance(p.position, target) <= hunt.edge,
      );
      if (trapped) return get().pluck(trapped.position);
      const cost = gameState.rampageUntil > frameTime ? 0 : GAME_CONFIG.web.energy.shootCost;
      if (gameState.webEnergy < cost || distance(gameState.position, target) < 1) return;
      const lifetime =
        (gameState.wave === hunt.stormWave ? hunt.stormLifetime : GAME_CONFIG.web.duration) *
        (gameState.upgrades.includes("sticky") ? 2 : 1);

      playSound("webShoot");

      // Check for multiShot power-up
      const hasMultiShot = gameState.activePowerUps.some((p) => p.type === "multiShot");

      const newWebs: Web[] = [];

      if (hasMultiShot) {
        // Calculate angle to target
        const dx = target.x - gameState.position.x;
        const dy = target.y - gameState.position.y;
        const baseAngle = Math.atan2(dy, dx);
        const distance = Math.hypot(dx, dy);

        // Spread angle (15 degrees each side)
        const spreadAngle = Math.PI / 12;

        // Create 3 webs in a spread pattern
        for (let i = -1; i <= 1; i++) {
          const angle = baseAngle + i * spreadAngle;
          const endPos = {
            x: gameState.position.x + Math.cos(angle) * distance,
            y: gameState.position.y + Math.sin(angle) * distance,
          };

          newWebs.push({
            id: generateId(),
            startPos: { ...gameState.position },
            endPos,
            lifetime,
            createdAt: frameTime,
            strength: 1,
          });
        }
      } else {
        // Single web shot
        newWebs.push({
          id: generateId(),
          startPos: { ...gameState.position },
          endPos: { ...target },
          lifetime,
          createdAt: frameTime,
          strength: 1,
        });
      }

      // Add web shooting particles
      get().addParticles(
        createWebShootParticles(
          gameState.position,
          target,
          GAME_CONFIG.particles.webShootCount * (hasMultiShot ? 2 : 1),
        ),
      );

      set((state) => ({
        webs: [...state.webs, ...newWebs].slice(-GAME_CONFIG.web.maxActive),
        gameState: {
          ...state.gameState,
          isWebShooting: true,
          webEnergy: state.gameState.webEnergy - cost,
        },
      }));
    },

    updateWebs: () => {
      const { frameTime } = get();
      set((state) => ({
        webs: state.webs.filter((web) => frameTime - web.createdAt < web.lifetime),
      }));
    },

    // Prey Actions
    spawnPrey: () => {
      const { preyList, dimensions, gameState, spawnRandom } = get();
      if (preyList.length >= GAME_CONFIG.prey.maxOnScreen) return;
      const prey = makePrey(generateId(), dimensions, spawnRandom, preySpeedScale(gameState.difficulty));
      set({ preyList: [...preyList, prey] });
    },

    updatePrey: () => {
      const { gameState, preyList, webs, dimensions, frameTime, random } = get();
      const { flock, links, hit } = stepFlock(preyList, webs, gameState, dimensions, frameTime, random);
      set({
        preyList: flock,
        webs: links.length ? [...webs, ...links].slice(-GAME_CONFIG.web.maxActive) : webs,
      });
      if (hit) {
        playSound("webHit");
        get().addParticles(createRingBurstParticles(hit.position, gameState.silk, 2));
      }
    },

    catchPrey: (preyId) => {
      const { preyList, gameState, frameTime } = get();
      const prey = preyList.find((p) => p.id === preyId);
      if (!prey) return;

      const config = PREY_TYPES[prey.type];

      // Calculate combo
      const timeSinceLastCatch = frameTime - gameState.lastCatchTime;
      const newCombo =
        timeSinceLastCatch < GAME_CONFIG.combo.duration
          ? Math.min(gameState.combo + 1, GAME_CONFIG.combo.multiplierCap)
          : 1;

      // Play sound with pitch scaling based on combo
      if (newCombo > 1) {
        playSoundWithCombo("combo", newCombo);
      } else {
        playSound("catch");
      }

      const widow = gameState.upgrades.includes("widow") && gameState.hunger < hunt.widowThreshold;
      const points =
        (prey.isTrapped ? hunt.silkBonus : 1) *
        (widow ? 2 : 1) *
        preyCatchPoints(prey.type, newCombo, GAME_CONFIG.combo.bonusPerLevel);

      // Calculate direction from spider to prey for directional effects
      const catchDirection = {
        x: prey.position.x - gameState.position.x,
        y: prey.position.y - gameState.position.y,
      };

      // Add catch particles
      get().addParticles(
        createParticles("catch", prey.position, GAME_CONFIG.particles.catchCount, {
          color: config.glowColor,
        }),
      );

      // Add ring burst effect
      get().addParticles(createRingBurstParticles(prey.position, config.glowColor, 3));

      // Add combo particles if combo > 1
      if (newCombo > 1) {
        get().addParticles(
          createParticles("combo", prey.position, newCombo * 3, {
            color: `hsl(${50 + newCombo * 10}, 100%, 60%)`,
          }),
        );
      }

      // Big combo milestones (5x, 10x) get confetti and screen flash
      if (newCombo !== gameState.combo && [5, 10, 20].includes(newCombo)) {
        const intensity = newCombo >= 10 ? 1.5 : 1;
        get().addParticles(
          createConfettiParticles(prey.position, GAME_CONFIG.effects.confettiCount, intensity),
        );
        get().triggerScreenFlash(`hsl(${50 + newCombo * 5}, 100%, 70%)`, 0.3);
        get().triggerFreezeFrame(GAME_CONFIG.effects.freezeFrameDuration);
      }

      // Score popup
      get().addScorePopup(gameState.position, points, newCombo > 1 ? newCombo : undefined);

      // Directional screen shake - stronger for higher combos
      const shakeIntensity = newCombo > 5 ? 10 : newCombo > 3 ? 8 : 4;
      get().triggerScreenShake(shakeIntensity, catchDirection);

      // Maybe spawn power-up
      if (get().random() < GAME_CONFIG.powerUp.spawnChance * (1 + newCombo * 0.1)) {
        get().spawnPowerUp(prey.position);
      }

      // Update difficulty and persist a new best as soon as it happens.
      const safeScore = Number.isFinite(gameState.score) ? gameState.score : 0;
      const newScore = safeScore + points;
      const newHighScore = bestScore(gameState.highScore, newScore);
      if (newHighScore > gameState.highScore) writeStoredHighScore(newHighScore, scoreSlot(gameState));
      const newDifficulty = Math.min(
        1 + newScore * GAME_CONFIG.difficulty.scaleRate,
        GAME_CONFIG.difficulty.maxMultiplier,
      );

      const { journal } = get();
      const golden = prey.type === "goldenMoth";
      const terror = newCombo === 20 && gameState.combo < 20;
      const rampage = newCombo === 10 || terror;
      const refund =
        (prey.isTrapped ? hunt.silkRefund : 0) +
        (gameState.upgrades.includes("dash") ? GAME_CONFIG.web.energy.zipCost : 0);
      set((state) => ({
        journal: saveJournal({
          ...journal,
          catches: journal.catches + 1,
          streak: Math.max(newCombo, journal.streak),
          haul: Math.max(journal.haul, gameState.biggestHaul),
          seen: journal.seen.includes(prey.type) ? journal.seen : [...journal.seen, prey.type],
        }),
        preyList: state.preyList
          .filter((p) => p.id !== preyId)
          .map((p) => (terror ? { ...p, reeling: true } : p)),
        gameState: {
          ...state.gameState,
          score: newScore,
          catches: gameState.catches + 1,
          bestCombo: Math.max(newCombo, gameState.bestCombo),
          hunger: Math.min(hunt.full, gameState.hunger + (golden ? hunt.goldenMeal : hunt.meal)),
          webEnergy: rampage
            ? GAME_CONFIG.web.energy.max
            : Math.min(GAME_CONFIG.web.energy.max, gameState.webEnergy + refund),
          slowUntil:
            prey.isTrapped && gameState.upgrades.includes("time")
              ? frameTime + hunt.timeWeaverMs
              : gameState.slowUntil,
          rampageUntil: rampage ? frameTime + hunt.rampageMs : gameState.rampageUntil,
          notice: golden ? { text: "Golden feast +42", until: frameTime + 1500 } : gameState.notice,
          highScore: newHighScore,
          combo: newCombo,
          comboTimer: GAME_CONFIG.combo.duration,
          lastCatchTime: frameTime,
          difficulty: newDifficulty,
        },
      }));
    },

    // Particle Actions
    addParticles: (particles) => {
      const { frameTime } = get();
      const newParticles = particles.map((p) => ({
        ...p,
        id: generateId(),
        createdAt: frameTime,
      }));

      set((state) => ({
        particles: [...state.particles, ...newParticles].slice(-GAME_CONFIG.particles.maxCount),
      }));
    },

    updateParticles: () => {
      const { frameTime } = get();
      set((state) => ({
        particles: state.particles
          .filter((p) => frameTime - p.createdAt < p.lifetime)
          .map((p) => {
            // Apply gravity for confetti and particles with gravity property
            const gravity = p.gravity ?? (p.type === "confetti" ? 0.15 : p.type === "catch" ? 0.1 : 0);

            // Update rotation for confetti
            const newRotation =
              p.rotation !== undefined ? p.rotation + (p.rotationSpeed ?? 0) : undefined;

            return {
              ...p,
              position: {
                x: p.position.x + p.velocity.x,
                y: p.position.y + p.velocity.y,
              },
              velocity: {
                x: p.velocity.x * 0.98,
                y: p.velocity.y * 0.98 + gravity,
              },
              rotation: newRotation,
            };
          }),
      }));
    },

    addScorePopup: (position, value, combo) => {
      const { frameTime, scorePopups } = get();
      // A plucked net can deliver many bugs within a handful of frames.
      const last = scorePopups.at(-1);
      const combine = last && frameTime - last.createdAt < GAME_CONFIG.effects.groupCatchMs;
      const popup: ScorePopup = {
        id: generateId(),
        position: { ...position },
        value: combine ? last.value + value : value,
        combo,
        createdAt: frameTime,
      };

      set({ scorePopups: [...(combine ? scorePopups.slice(0, -1) : scorePopups), popup] });
    },

    updateScorePopups: () => {
      const { frameTime } = get();
      set((state) => ({
        scorePopups: state.scorePopups.filter(
          (p) => frameTime - p.createdAt < GAME_CONFIG.effects.scorePopupDuration,
        ),
      }));
    },

    triggerScreenShake: (intensity, direction?: Vector2D) => {
      // Calculate directional shake if direction provided
      const shakeDir = direction
        ? {
            x: direction.x / (Math.hypot(direction.x, direction.y) || 1),
            y: direction.y / (Math.hypot(direction.x, direction.y) || 1),
          }
        : { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 };

      set((state) => ({
        gameState: {
          ...state.gameState,
          screenShake: intensity,
          screenShakeDirection: shakeDir,
        },
      }));

      armEffectTimer("shake", GAME_CONFIG.effects.screenShakeDuration, () => {
        set((state) => ({
          gameState: { ...state.gameState, screenShake: 0, screenShakeDirection: { x: 0, y: 0 } },
        }));
      });
    },

    triggerScreenFlash: (color: string, intensity: number) => {
      set((state) => ({
        gameState: {
          ...state.gameState,
          screenFlash: { color, intensity },
        },
      }));

      armEffectTimer("flash", GAME_CONFIG.effects.screenFlashDuration, () => {
        set((state) => ({
          gameState: { ...state.gameState, screenFlash: null },
        }));
      });
    },

    triggerFreezeFrame: (duration: number) => {
      set((state) => ({
        gameState: {
          ...state.gameState,
          freezeFrame: duration,
        },
      }));
    },

    // Power-up Actions
    spawnPowerUp: (position) => {
      const { frameTime } = get();
      const types: PowerUpType[] = ["speed", "webEnergy", "magnet", "slowTime", "multiShot"];
      const type = types[Math.floor(get().random() * types.length)];

      const powerUp: PowerUp = {
        id: generateId(),
        type,
        position: { ...position },
        createdAt: frameTime,
        lifetime: 10000,
      };

      set((state) => ({
        powerUps: [...state.powerUps, powerUp],
      }));
    },

    collectPowerUp: (powerUpId) => {
      const { powerUps, frameTime } = get();
      const powerUp = powerUps.find((p) => p.id === powerUpId);
      if (!powerUp) return;

      playSound("powerUp");

      set((state) => ({
        gameState: {
          ...state.gameState,
          notice: {
            text: POWER_UP_CONFIG[powerUp.type].name,
            until: frameTime + 1500,
          },
        },
      }));
      // Apply power-up effect
      switch (powerUp.type) {
        case "webEnergy":
          set((state) => ({
            gameState: {
              ...state.gameState,
              webEnergy: Math.min(
                state.gameState.webEnergy + GAME_CONFIG.powerUp.effects.webEnergy,
                GAME_CONFIG.web.energy.max,
              ),
            },
            powerUps: state.powerUps.filter((p) => p.id !== powerUpId),
          }));
          break;
        default:
          set((state) => ({
            gameState: {
              ...state.gameState,
              activePowerUps: [
                ...state.gameState.activePowerUps.filter((p) => p.type !== powerUp.type),
                {
                  type: powerUp.type,
                  expiresAt: frameTime + POWER_UP_CONFIG[powerUp.type].duration,
                },
              ],
            },
            powerUps: state.powerUps.filter((p) => p.id !== powerUpId),
          }));
      }

      // Visual feedback
      get().addParticles(
        createParticles("powerUp", powerUp.position, GAME_CONFIG.particles.powerUpCount),
      );
    },

    updatePowerUps: () => {
      const { frameTime } = get();

      set((state) => ({
        powerUps: state.powerUps.filter((p) => frameTime - p.createdAt < p.lifetime),
        gameState: {
          ...state.gameState,
          activePowerUps: state.gameState.activePowerUps.filter((p) => p.expiresAt > frameTime),
        },
      }));
    },

    // Combo
    updateCombo: () => {
      const { gameState, frameTime } = get();

      if (gameState.combo > 0 && frameTime - gameState.lastCatchTime > GAME_CONFIG.combo.duration) {
        set((state) => ({
          gameState: {
            ...state.gameState,
            combo: 0,
            comboTimer: 0,
          },
        }));
      }
    },

    // State Updates
    setMousePosition: (position) => {
      set({ mousePosition: position });
    },

    setDimensions: (dimensions) => {
      set({ dimensions });
    },

    setInputAxes: (axes) => {
      set({ inputAxes: { x: axes.x, y: axes.y } });
    },

    commitHighScore: () => {
      const { gameState } = get();
      const high = bestScore(gameState.highScore, gameState.score);
      writeStoredHighScore(high, scoreSlot(gameState));
      if (high !== gameState.highScore) {
        set((state) => ({
          gameState: { ...state.gameState, highScore: high },
        }));
      }
      return high;
    },

    stepHunt: () => {
      const {
        gameState: game,
        dimensions,
        threats,
        webs,
        frameTime,
        nextSpawn,
        upgradeRandom,
        journal,
      } = get();
      const ticks = game.ticks + 1;
      const waveMs = (((ticks - 1) % waveTicks) * 1000) / hunt.fps;
      if (frameTime >= nextSpawn) {
        get().spawnPrey();
        const rate =
          GAME_CONFIG.prey.baseSpawnRate /
          (1 + (game.difficulty - 1) * GAME_CONFIG.difficulty.spawnRateBonus);
        set({
          nextSpawn:
            frameTime +
            Math.max(GAME_CONFIG.prey.minSpawnRate, rate) / slowMotionScale(game.activePowerUps),
        });
      }
      if (game.upgrades.includes("helpers") && ticks % ((hunt.helperInterval * hunt.fps) / 1000) === 0) {
        const helper = get().preyList.find((p) => !p.reeling);
        if (helper)
          set((state) => ({
            preyList: state.preyList.map((p) => (p === helper ? { ...p, reeling: true } : p)),
          }));
      }
      if (game.mode === "zen") {
        set({ gameState: { ...game, ticks } });
        return;
      }
      const result = stepThreats(
        threats,
        game.wave,
        waveMs,
        dimensions,
        game.position,
        webs,
        game.immuneUntil > frameTime,
      );
      const loss = (hunt.drainPerSecond + (game.wave - 1) * hunt.extraDrainPerWave) / hunt.fps;
      const hunger = Math.max(
        0,
        game.hunger - loss * (game.upgrades.includes("reserve") ? 0.75 : 1) - result.damage,
      );
      const score = game.score + (result.bossDefeated ? hunt.bossBonus : 0);
      set({
        threats: result.threats,
        gameState: {
          ...game,
          ticks,
          hunger,
          score,
          bosses: game.bosses + Number(result.bossDefeated),
          combo: result.damage ? 0 : game.combo,
          rampageUntil: result.damage ? 0 : game.rampageUntil,
          immuneUntil: result.damage ? frameTime + hunt.hurtMs : game.immuneUntil,
          notice: result.bossDefeated
            ? { text: `Boss defeated +${hunt.bossBonus}`, until: frameTime + 1800 }
            : result.damage
              ? { text: `Hit! −${result.damage} hunger`, until: frameTime + 900 }
              : game.notice,
        },
      });
      if (result.damage) {
        get().triggerScreenFlash("#ff4761", 0.25);
        playSound("webHit", { pitchMultiplier: 0.45 });
      }
      if (result.bossDefeated) {
        set({ journal: saveJournal({ ...journal, bosses: journal.bosses + 1 }) });
        get().commitHighScore();
        playSound("powerUp");
      }
      if (hunger <= 0) return get().endGame("starved");
      if (ticks >= waveTicks * hunt.waves) return get().endGame("dawn");
      if (ticks % waveTicks === 0) {
        playSound("powerUp");
        set((state) => ({
          threats: [],
          gameState: {
            ...state.gameState,
            gamePhase: "upgrade",
            swing: null,
            choices: draft(game.upgrades, upgradeRandom),
          },
        }));
      }
    },

    // All clocks advance in simulation time, never across a pause or a draft.
    tick: () => {
      const { gameState, dimensions, preyList } = get();
      if (gameState.gamePhase !== "playing") return;
      if (gameState.freezeFrame > 0) {
        set({
          gameState: { ...gameState, freezeFrame: Math.max(0, gameState.freezeFrame - 1000 / hunt.fps) },
        });
        return;
      }
      const now = ((gameState.ticks + 1) * 1000) / hunt.fps;
      set({ frameTime: now });
      // Speed boost is applied once, here, for every control source.
      const hasSpeedBoost = gameState.activePowerUps.some((p) => p.type === "speed");
      const speedMultiplier = hasSpeedBoost ? GAME_CONFIG.powerUp.effects.speed : 1;

      let newVelocity = { ...gameState.velocity };
      let isJumping = gameState.isJumping;
      let isZipping = gameState.isZipping;

      const ground = bounds(dimensions).bottom;
      // Walking can't redirect an active zip or overwrite swing momentum.
      if (!isZipping && !gameState.swing) {
        const { inputAxes } = get();
        const acceleration = GAME_CONFIG.movement.acceleration;
        const deceleration = GAME_CONFIG.movement.deceleration;
        const airControl = isJumping ? GAME_CONFIG.movement.airControl : 1;

        if (inputAxes.x !== 0) {
          newVelocity.x += (inputAxes.x - newVelocity.x) * acceleration * airControl;
        } else {
          newVelocity.x *= deceleration;
          if (Math.abs(newVelocity.x) < 0.1) newVelocity.x = 0;
        }

        if (inputAxes.y !== 0) {
          newVelocity.y += (inputAxes.y - newVelocity.y) * acceleration * airControl;
        } else if (!isJumping) {
          const onGround = gameState.position.y >= ground - 0.5;
          if (onGround) {
            newVelocity.y *= deceleration;
            if (Math.abs(newVelocity.y) < 0.1) newVelocity.y = 0;
          }
        }
      }

      const { swing, zipTarget, position } = gameState;
      if (swing) {
        newVelocity = swingStep(
          position,
          newVelocity,
          swing.anchor,
          swing.length,
          Math.sign(get().inputAxes.x),
        );
      }
      let newX = position.x + newVelocity.x * (isZipping || swing ? 1 : speedMultiplier);
      let newY = position.y + newVelocity.y;
      if (isZipping) {
        if (!zipTarget || distance(position, zipTarget) <= GAME_CONFIG.physics.zipSpeed) {
          if (zipTarget) {
            newX = zipTarget.x;
            newY = zipTarget.y;
            newVelocity = { x: 0, y: 0 };
          }
          isZipping = false;
        }
      } else if (!swing && (isJumping || newY < ground)) {
        newVelocity.y = Math.min(
          newVelocity.y + GAME_CONFIG.physics.gravity,
          GAME_CONFIG.physics.maxFallSpeed,
        );
      }

      // Bounds checking
      const spiderRadius = (GAME_CONFIG.spider.spriteSize * GAME_CONFIG.spider.scale) / 2;
      let hitWall = false;

      if (newX < spiderRadius) {
        newX = spiderRadius;
        hitWall = true;
      } else if (newX > dimensions.width - spiderRadius) {
        newX = dimensions.width - spiderRadius;
        hitWall = true;
      }

      if (newY < spiderRadius) {
        newY = spiderRadius;
        hitWall = true;
      } else if (newY > ground || (newY === ground && !isZipping)) {
        // Landing detection - create dust particles if falling fast
        const wasAirborne = gameState.isJumping || gameState.isZipping;
        const landingSpeed = Math.abs(gameState.velocity.y);
        if (wasAirborne && landingSpeed > 5) {
          get().addParticles(
            createLandingParticles(
              { x: newX, y: ground },
              gameState.velocity,
              Math.min(12, Math.floor(landingSpeed)),
            ),
          );
        }

        newY = ground;
        newVelocity.y = 0;
        isJumping = false;
        isZipping = false;
      }

      if (hitWall && isZipping) {
        isZipping = false;
        newVelocity = { x: 0, y: 0 };
      }

      // Check prey collision. Magnet pull is applied later in updatePrey.
      const catchRadius = GAME_CONFIG.spider.catchRadius;

      for (const prey of preyList) {
        const distance = Math.hypot(prey.position.x - newX, prey.position.y - newY);

        if (
          distance < catchRadius ||
          (prey.reeling &&
            Math.hypot(prey.position.x - position.x, prey.position.y - position.y) < catchRadius)
        ) {
          get().catchPrey(prey.id);
        }
      }

      // Check power-up collision
      const { powerUps } = get();
      for (const powerUp of powerUps) {
        const distance = Math.hypot(powerUp.position.x - newX, powerUp.position.y - newY);

        if (distance < GAME_CONFIG.powerUp.collectRadius) {
          get().collectPowerUp(powerUp.id);
        }
      }

      // Add trail particles when moving
      if (gameState.isCrawling || isJumping || isZipping) {
        const particleChance = isZipping
          ? 1
          : GAME_CONFIG.particles.trailChance * (gameState.combo >= 5 ? 3 : 1);
        if (Math.random() < particleChance) {
          get().addParticles([createTrailParticle({ x: newX, y: newY }, isZipping)]);
        }
      }

      set((state) => ({
        frameTime: now,
        gameState: {
          ...state.gameState,
          position: { x: newX, y: newY },
          velocity: newVelocity,
          isJumping,
          isZipping,
          zipTarget: isZipping ? zipTarget : null,
          // Regen from the latest energy so a pickup collected this tick is kept.
          webEnergy: regenerateWebEnergy(state.gameState.webEnergy, spiders[gameState.skin].regen),
        },
      }));

      // Update other systems
      get().updateWebs();
      get().updatePrey();
      get().updateParticles();
      get().updateScorePopups();
      get().updatePowerUps();
      get().updateCombo();
      get().stepHunt();
    },
  })),
);
