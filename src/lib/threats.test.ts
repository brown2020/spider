import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hunt, waveTicks } from "./hunt";
import { stepThreats, THREAT_CONFIG, type Threat } from "./threats";
import type { Vector2D, Web } from "./types/game";

const arena = { width: 800, height: 600 };
const player = { x: 400, y: 520 };
const { wasp, bat, boss } = THREAT_CONFIG;

function step(
  threats: Threat[],
  wave: number,
  tick: number,
  spider = player,
  webs: Web[] = [],
  immune = false,
) {
  return stepThreats(threats, wave, (tick * 1000) / hunt.fps, arena, spider, webs, immune);
}

function strand(id: string, endPos: Vector2D): Web {
  return {
    id,
    startPos: { x: endPos.x + 40, y: endPos.y },
    endPos,
    createdAt: 0,
    lifetime: 6000,
    strength: 1,
  };
}

describe("night threats", () => {
  it("uses repeatable spawns, gives a ten-second opening and keeps undefeated bosses through dawn", () => {
    for (let wave = 1; wave <= 6; wave++) {
      let threats: Threat[] = [];
      const seen = new Set<string>();
      for (let tick = 0; tick < waveTicks; tick++) {
        const result = step(threats, wave, tick);
        if (wave === 1 && tick < 600) assert.equal(result.threats.length, 0);
        if (wave === 1 && tick === 600) assert.equal(result.threats[0].type, "wasp");
        if (result.threats.some((t) => t.age === 0)) assert.deepEqual(step(threats, wave, tick), result);
        threats = result.threats;
        for (const t of threats) seen.add(t.type);
      }
      assert.ok(seen.has("wasp"));
      assert.equal(seen.has("bat"), wave >= 2);
      assert.equal(seen.has("boss"), wave === 3 || wave === 6);
      assert.equal(threats.filter((t) => t.type === "boss").length, seen.has("boss") ? 1 : 0);
    }
  });

  it("pursues with a wasp and resolves web interception before contact or immunity", () => {
    const spawn = step([], 1, wasp.first);
    assert.equal(spawn.damage, 0);
    const initial = spawn.threats[0].position;
    const closing = step(spawn.threats, 1, wasp.first + 1);
    assert.ok(closing.threats[0].position.x > initial.x);
    assert.ok(closing.threats[0].position.y > initial.y);
    const touching = [{ ...spawn.threats[0], position: player, age: wasp.grace }];
    const tick = wasp.first + wasp.grace + 1;
    assert.equal(step(touching, 1, tick).damage, wasp.damage);
    assert.equal(step(touching, 1, tick, player, [], true).damage, 0);
    const blocked = step(touching, 1, tick, player, [strand("net", player)]);
    assert.equal(blocked.damage, 0);
    assert.deepEqual(blocked.threats, []);
  });

  it("locks the bat's marked route, gives time to dodge and clears it after the pass", () => {
    const spawn = step([], 2, bat.first).threats.find((t) => t.type === "bat");
    assert.ok(spawn && spawn.type === "bat");
    let threats = [spawn] as Threat[];
    const safe = { x: 100, y: player.y };
    for (let age = 1; age <= bat.warning + bat.dive * 2; age++) {
      const tick = bat.first + age;
      if (age <= bat.warning) assert.equal(step(threats, 2, tick, spawn.origin).damage, 0);
      if (age === bat.warning + bat.dive) {
        assert.equal(step(threats, 2, tick).damage, bat.damage);
        assert.equal(step(threats, 2, tick, player, [], true).damage, 0);
      }
      const result = step(threats, 2, tick, safe);
      assert.equal(result.damage, 0);
      threats = result.threats;
    }
    assert.deepEqual(threats, []);
  });

  it("counts web IDs once across repeated boss dives and awards exactly one defeat", () => {
    const spawn = step([], 3, boss.first).threats[0];
    assert.equal(spawn.type, "boss");
    const a = strand("a", spawn.position);
    const first = step([spawn], 3, boss.first + 1, player, [a, { ...a }]);
    assert.deepEqual(spawn.hitWebIds, []);
    let threats = first.threats;
    let tick = boss.first + 1;
    let passes = 0;
    while (tick < boss.first + boss.cycle * 2) {
      const result = step(threats, 3, ++tick, player, [a]);
      assert.equal(result.bossDefeated, false);
      if (result.damage === boss.damage && tick % boss.cycle === boss.first + bat.warning + bat.dive)
        passes++;
      threats = result.threats;
    }
    assert.equal(passes, 2);
    const b = strand("b", spawn.position);
    const c = strand("c", spawn.position);
    const second = step(threats, 3, ++tick, player, [a, b]);
    assert.equal(second.bossDefeated, false);
    const defeat = step(second.threats, 3, ++tick, player, [b, c], true);
    assert.equal(defeat.bossDefeated, true);
    threats = defeat.threats;
    while (tick < waveTicks - 1) {
      const result = step(threats, 3, ++tick);
      assert.equal(result.bossDefeated, false);
      assert.ok(!result.threats.some((t) => t.type === "boss"));
      threats = result.threats;
    }
  });
});
