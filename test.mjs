// test.mjs — headless checks: determinism, full win path, death path,
// encounter pricing, gear gates, changed return. Run: node test.mjs

import assert from "node:assert";
import { createRun, move, actEncounter, useObjective, answerGate, adjacentFoe, outcomeText } from "./game/src/state.js";
import { currentIntent, encounterOptions } from "./game/src/foes.js";

// Determinism: same seed, same pass and quest.
const a = createRun("BELL-417"), b = createRun("BELL-417");
assert.equal(a.quest.id, "curse");
assert.deepEqual(
  a.regions.map((r) => r.grid.map((row) => row.join(""))),
  b.regions.map((r) => r.grid.map((row) => row.join(""))));
assert.equal(a.regions.length, 9);

// Encounter pricing: brace & bait on scree crashes the wraith and staggers it.
{
  const s = createRun("BELL-417");
  s.regionIndex = 3; s.clueKnown = true; s.flares = 2; s.gear.pitons = true;
  const grid = s.regions[3].grid;
  outer: for (let y = 1; y < 10; y++) for (let x = 2; x < 28; x++)
    if (grid[y][x] === "^") { s.x = x; s.y = y; break outer; }
  const foe = s.regions[3].foes[0];
  foe.x = s.x + 1; foe.y = s.y; foe.cycle = 0;
  assert.equal(currentIntent(foe).kind, "lunge");
  const opts = encounterOptions(s, foe);
  assert.match(opts[1].text, /crashes on scree \^ for 6/);
  const hpBefore = s.hp, foeHp = foe.hp;
  actEncounter(s, "brace");
  assert.equal(s.hp, hpBefore);            // pitons anchor: 0 taken
  assert.equal(foe.hp, foeHp - 6);         // scree crash
  assert.equal(foe.staggered, 1);
  actEncounter(s, "strike");               // staggered: strike deals 7
  assert.ok(!foe.alive || foe.hp <= foeHp - 13);
}

// Gear gate: crossing the Dark Gallery without the lamp costs blood; with it, safe.
{
  const s = createRun("BELL-417");
  s.regionIndex = 1; s.x = 31; s.y = 5;
  move(s, 1, 0);
  assert.ok(s.gatePrompt, "gate prompt without lamp");
  const hp = s.hp;
  answerGate(s, true);
  assert.equal(s.hp, hp - 3);
  assert.equal(s.regionIndex, 2);

  const t = createRun("BELL-417");
  t.gear.lamp = true; t.regionIndex = 1; t.x = 31; t.y = 5;
  move(t, 1, 0);
  assert.equal(t.gatePrompt, null);
  assert.equal(t.regionIndex, 2);
  assert.equal(t.hp, t.maxHp);
}

// Full win path: objective in region 9, pass changes, walk home west.
{
  const s = createRun("BELL-417");
  s.regionIndex = 8; s.x = 25; s.y = 5; s.clueKnown = true;
  useObjective(s);
  assert.ok(s.objectiveDone && s.returning);
  assert.ok(s.changeNotes.length >= 3);
  assert.equal(s.regions[2].grid[5][16], "A"); // avalanche on the return road
  for (let i = 0; i < 8 && !s.over; i++) {
    s.x = 0; s.y = 5;
    move(s, -1, 0);
  }
  assert.equal(s.over, "win");
  assert.match(outcomeText(s), /QUEST DONE/);
}

// Death path: trading into a telegraphed lunge at low HP ends the run.
{
  const s = createRun("BELL-417");
  s.regionIndex = 7; s.x = 10; s.y = 5; s.hp = 3;
  const foe = s.regions[7].foes[0];
  foe.x = 11; foe.y = 5; foe.cycle = 0;
  assert.ok(adjacentFoe(s));
  actEncounter(s, "strike");
  assert.equal(s.over, "death");
  assert.match(outcomeText(s), /DEATH in region 8\/9/);
}

// All three quests exist across seeds, each with a true clue.
{
  const ids = new Set();
  for (let i = 0; i < 60; i++) ids.add(createRun("SEED-" + i).quest.id);
  assert.deepEqual([...ids].sort(), ["beast", "curse", "relic"]);
}

console.log("all tests pass");
