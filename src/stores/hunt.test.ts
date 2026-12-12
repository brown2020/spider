import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hunt, waveTicks } from "../lib/hunt";
import { touchesWeb } from "../lib/silk";
import type { Vector2D, Web } from "../lib/types/game";
import { useGameStore as store } from "./gameStore";

const current = store.getState;
const point = (x: number, y = 300) => ({ x, y });
const web = (id: string, a: Vector2D, b: Vector2D): Web => ({
  id, startPos: a, endPos: b, createdAt: 0, lifetime: 6000, strength: 1,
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
    store.setState({ webs, preyList: webs.map((w, i) => ({
      ...current().preyList[i], position: w.endPos, isTrapped: true, webId: w.id,
    })) });
    current().pluck(point(400));
    assert.equal(current().gameState.biggestHaul, 2);
    assert.deepEqual(current().webs.map(w => w.id), ["c"]);
    assert.equal(current().preyList.filter(p => p.reeling).length, 2);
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

  it("freezes the simulation between waves, allows one choice, and ends at dawn", () => {
    current().startGame();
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
      return current().preyList.map(p => [p.type, p.position]);
    }
    assert.deepEqual(play(), play());
  });
});
