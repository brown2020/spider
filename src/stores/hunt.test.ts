import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hunt, waveTicks } from "../lib/hunt";
import { touchesWeb } from "../lib/silk";
import type { Vector2D, Web } from "../lib/types/game";
import { useGameStore as store } from "./gameStore";

const current = store.getState;
const point = (x: number, y = 300) => ({ x, y });
const web = (id: string, a: Vector2D, b: Vector2D): Web => ({
  id,
  startPos: a,
  endPos: b,
  createdAt: 0,
  lifetime: 6000,
  strength: 1,
});

describe("night hunt", () => {
  it("lands a shot at the cursor even if a moth flees past the end", () => {
    current().startGame();
    const position = point(350);
    store.setState({
      preyList: [{ ...current().preyList[0], position }],
      gameState: { ...current().gameState, position: point(200), catches: 1 },
    });
    current().shootWeb(position);
    current().tick();
    assert.equal(current().preyList[0].isTrapped, true);
    assert.ok(!touchesWeb(point(380), current().webs[0]));
    current().pluck();
    for (let i = 0; i < 8; i++) current().tick();
    assert.equal(current().gameState.score, 200);
  });

  it("plucks intersecting strands without harvesting disconnected webs", () => {
    current().startGame();
    const webs = [
      web("a", point(100), point(400)),
      web("b", point(250, 200), point(250, 400)),
      web("c", point(600), point(800)),
    ];
    store.setState({
      webs,
      preyList: webs.map((w, i) => ({
        ...current().preyList[i],
        position: w.endPos,
        isTrapped: true,
        webId: w.id,
      })),
    });
    current().pluck(point(400));
    assert.equal(current().gameState.biggestHaul, 2);
    assert.deepEqual(
      current().webs.map((w) => w.id),
      ["c"],
    );
    assert.equal(current().preyList.filter((p) => p.reeling).length, 2);
  });

  it("stops zips exactly at short and distant targets", () => {
    for (const x of [200, 400, 700]) {
      current().startGame();
      store.setState({ preyList: [], gameState: { ...current().gameState, position: point(100) } });
      current().zipTo(point(x));
      for (let i = 0; i < 30 && current().gameState.isZipping; i++) current().tick();
      assert.deepEqual(current().gameState.position, point(x));
    }
  });

  it("lifts a stationary spider into a swing and carries speed through release", () => {
    current().startGame("zen");
    const start = current().gameState.position;
    current().swing(point(start.x + 180, start.y - 280));
    for (let i = 0; i < 10; i++) current().tick();
    const mid = current().gameState.position;
    assert.ok(mid.y < start.y && mid.x > start.x);
    current().swing(null);
    current().tick();
    assert.ok(current().gameState.position.x > mid.x);
    assert.equal(current().gameState.swing, null);
  });

  it("freezes the simulation between waves, allows one choice, and ends at dawn", () => {
    current().startGame("survival");
    for (let wave = 1; wave <= hunt.waves; wave++) {
      store.setState({ gameState: { ...current().gameState, ticks: waveTicks * wave - 1 } });
      current().tick();
      const game = current().gameState;
      if (wave === hunt.waves) break;
      assert.equal(game.gamePhase, "upgrade");
      assert.equal(new Set(game.choices).size, 3);
      current().tick();
      current().resumeGame();
      assert.equal(current().gameState, game);
      current().chooseUpgrade(game.choices[0]);
      current().chooseUpgrade(game.choices[1]);
      assert.equal(new Set(current().gameState.upgrades).size, wave);
    }
    assert.equal(current().gameState.outcome, "dawn");
    assert.equal(current().gameState.gamePhase, "gameOver");
  });

  it("starves in survival, never in Zen, and resets perks and timers", () => {
    for (const mode of ["survival", "zen"] as const) {
      current().startGame(mode);
      assert.equal(current().gameState.upgrades.length, 0);
      assert.equal(current().frameTime, 0);
      store.setState({ preyList: [], gameState: { ...current().gameState, hunger: 0.01 } });
      current().pauseGame();
      current().tick();
      assert.equal(current().frameTime, 0);
      current().resumeGame();
      current().tick();
      if (mode === "survival") assert.equal(current().gameState.outcome, "starved");
      else assert.equal(current().gameState.gamePhase, "playing");
    }
  });

  it("replays daily spawns and prey movement independently of decorative randomness", () => {
    function play() {
      current().startGame("daily");
      for (let i = 0; i < 100; i++) current().tick();
      return current().preyList.map((p) => [p.type, p.position]);
    }
    assert.deepEqual(play(), play());
  });

  it("keeps daily upgrade choices independent of how many bugs have been caught", () => {
    const roll = (catchOne: boolean) => {
      current().startGame("daily");
      if (catchOne) current().catchPrey(current().preyList[0].id);
      store.setState({ gameState: { ...current().gameState, ticks: waveTicks - 1 } });
      current().tick();
      return current().gameState.choices;
    };
    assert.deepEqual(roll(true), roll(false));
  });

  it("makes rampage free, then reels the entire flock once at Night Terror", () => {
    current().startGame("survival");
    for (let i = 1; i <= 20; i++) {
      current().spawnPrey();
      current().catchPrey(current().preyList[0].id);
      if (i === 10) {
        assert.equal(current().gameState.rampageUntil, hunt.rampageMs);
        current().shootWeb(point(100));
        current().zipTo(point(200));
        assert.equal(current().gameState.webEnergy, 100);
      }
    }
    assert.ok(current().preyList.length && current().preyList.every((p) => p.reeling));
    current().spawnPrey();
    current().catchPrey(current().preyList[0].id);
    assert.ok(!current().preyList.at(-1)?.reeling);
  });

  it("chains to a bug off the original web and digests both with venom", () => {
    current().startGame("survival");
    store.setState({
      gameState: { ...current().gameState, upgrades: ["chain", "venom"], position: point(100) },
      preyList: current()
        .preyList.slice(0, 2)
        .map((p, i) => ({ ...p, position: point(400, 300 + i * 100) })),
    });
    current().shootWeb(point(400));
    current().tick();
    assert.equal(current().webs.length, 2);
    assert.ok(current().preyList.every((p) => p.isTrapped));
    for (let i = 0; i < 2.2 * hunt.fps; i++) current().tick();
    assert.ok(current().gameState.catches >= 2);
  });

  it("keeps touch targets clear of the action pad and resets on a new run", () => {
    current().setDimensions({ width: 390, height: 844, touch: true });
    current().startGame("zen");
    for (let i = 0; i < 4 * hunt.fps; i++) current().tick();
    assert.ok(current().preyList.every((p) => p.position.y <= 844 - hunt.touchBottom));
    assert.equal(current().gameState.hunger, hunt.full);
    assert.equal(current().threats.length, 0);
    current().startGame("survival");
    assert.equal(current().gameState.catches, 0);
    assert.equal(current().gameState.wave, 1);
    assert.equal(current().webs.length, 0);
  });
});
