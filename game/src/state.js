// state.js — the run: keyboard turns, gear gates, quest, changed return,
// death ends the run and the outcome is reported.

import { questForSeed, rngFor } from "./seed.js";
import { generatePass, changePassForReturn, GEAR, MAP_W, MAP_H, MID_Y } from "./pass.js";
import { spawnFoe, currentIntent, encounterOptions, terrainAt } from "./foes.js";

export function createRun(seedText) {
  const quest = questForSeed(seedText);
  const regions = generatePass(seedText, quest);
  for (const region of regions) {
    region.foes = region.foes.map((spec) => spawnFoe(spec, region.index));
  }
  return {
    seed: seedText, quest, regions,
    regionIndex: 0, x: 2, y: MID_Y,
    hp: 14, maxHp: 14, turns: 0,
    gear: {}, flares: 0, rations: 1,
    clueKnown: false, objectiveDone: false, returning: false,
    changeNotes: [], log: [`Seed ${seedText}. ${quest.title}.`],
    over: null, cause: "", gatePrompt: null,
    rng: rngFor(seedText, "run"),
  };
}

export function region(state) { return state.regions[state.regionIndex]; }

export function adjacentFoe(state) {
  return region(state).foes.find((f) =>
    f.alive && Math.abs(f.x - state.x) + Math.abs(f.y - state.y) === 1) || null;
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

function hurt(state, dmg, cause) {
  if (dmg <= 0 || state.over) return;
  state.hp -= dmg;
  if (state.hp <= 0) {
    state.hp = 0;
    state.over = "death";
    state.cause = cause;
    say(state, `You die: ${cause}. The mountain keeps the pass.`);
  }
}

function foeTurns(state, except) {
  for (const foe of region(state).foes) {
    if (!foe.alive || foe === except || state.over) continue;
    const dist = Math.abs(foe.x - state.x) + Math.abs(foe.y - state.y);
    if (dist === 1) continue; // handled as an encounter, not a free hit
    if (dist <= 7 && foe.blinded === 0 && foe.staggered === 0) {
      const dx = Math.sign(state.x - foe.x), dy = Math.sign(state.y - foe.y);
      const nx = foe.x + (Math.abs(state.x - foe.x) >= Math.abs(state.y - foe.y) ? dx : 0);
      const ny = foe.y + (nx === foe.x ? dy : 0);
      if (walkable(state, nx, ny) && !(nx === state.x && ny === state.y)) { foe.x = nx; foe.y = ny; }
    }
    if (foe.blinded > 0) foe.blinded--;
    if (foe.staggered > 0) foe.staggered--;
  }
}

export function walkable(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
  const g = region(state).grid[y][x];
  return g !== "#" && g !== "A";
}

function endTurn(state, exceptFoe) {
  state.turns++;
  foeTurns(state, exceptFoe);
  const g = region(state).grid[state.y][state.x];
  if (g === "*" && !state.gear.boots && !state.over) {
    hurt(state, 2, "standing in an ember vent");
    say(state, "The vent burns you for 2. Ash Boots would prevent this.");
  }
}

function pickupCheck(state) {
  const r = region(state);
  if (r.gear && !r.gearTaken && state.x === r.gearPos.x && state.y === r.gearPos.y) {
    r.gearTaken = true;
    if (r.gear === "flare") { state.flares += 2; say(state, "Picked up Salt Flares x2. L blinds a foe in a fight."); }
    else if (r.gear === "ration") { state.rations += 1; say(state, "Picked up a Trail Ration. F eats it (+5 HP)."); }
    else { state.gear[r.gear] = true; say(state, `Picked up ${GEAR[r.gear].name}: ${GEAR[r.gear].note}.`); }
  }
  if (r.shrine && !state.clueKnown && Math.abs(state.x - 8) + Math.abs(state.y - 2) <= 2) {
    state.clueKnown = true;
    say(state, "The shrine carving is a true clue. It is in your panel now.");
  }
}

function crossGate(state, dir) {
  const r = region(state);
  if (dir > 0 && r.gateEast && !state.gear[r.gateEast.needs]) {
    state.gatePrompt = r.gateEast;
    say(state, `${r.gateEast.kind}: no ${GEAR[r.gateEast.needs].name}. Cross anyway for ${r.gateEast.cost} HP (Y), or turn back (N).`);
    return;
  }
  if (dir > 0 && r.gateEast) say(state, `${r.gateEast.kind}: your ${GEAR[r.gateEast.needs].name} makes it safe.`);
  state.regionIndex += dir;
  state.x = dir > 0 ? 1 : MAP_W - 2;
  state.y = MID_Y;
  say(state, `Region ${state.regionIndex + 1}/9: ${region(state).name}.`);
  if (state.returning && state.regionIndex === 0 && state.objectiveDone) {
    state.over = "win";
    say(state, "You are home. The quest is done and the pass lets you go.");
  }
}

export function answerGate(state, yes) {
  const gate = state.gatePrompt;
  state.gatePrompt = null;
  if (!gate) return;
  if (!yes) { say(state, "You turn back to find the right gear first."); return; }
  hurt(state, gate.cost, `crossing the ${gate.kind} without ${GEAR[gate.needs].name}`);
  if (state.over) return;
  say(state, `You cross the ${gate.kind} the hard way: -${gate.cost} HP.`);
  state.regionIndex += 1;
  state.x = 1; state.y = MID_Y;
  say(state, `Region ${state.regionIndex + 1}/9: ${region(state).name}.`);
}

export function move(state, dx, dy) {
  if (state.over || state.gatePrompt) return;
  const foe = adjacentFoe(state);
  const nx = state.x + dx, ny = state.y + dy;
  if (foe && nx === foe.x && ny === foe.y) { actEncounter(state, "strike"); return; }
  if (nx < 0) { if (state.regionIndex > 0) { crossGate(state, -1); endTurn(state, null); } return; }
  if (nx >= MAP_W) { if (state.regionIndex < 8) { crossGate(state, 1); if (!state.gatePrompt) endTurn(state, null); } return; }
  if (!walkable(state, nx, ny)) { say(state, "Rock. The pass does not go that way."); return; }
  if (region(state).foes.some((f) => f.alive && f.x === nx && f.y === ny)) return;
  const wasLungeTile = foe && currentIntent(foe).kind === "lunge";
  state.x = nx; state.y = ny;
  if (wasLungeTile) {
    say(state, `You step off the X: the ${foe.name}'s lunge misses, but it closes in.`);
    foe.cycle++; foe.buff = 0;
  }
  pickupCheck(state);
  endTurn(state, foe);
}

export function actEncounter(state, optionId) {
  if (state.over) return;
  const foe = adjacentFoe(state);
  if (!foe) return;
  const intent = currentIntent(foe);
  const ground = terrainAt(region(state), state.x, state.y);
  const options = encounterOptions(state, foe);
  const chosen = options.find((o) => o.id === optionId);
  if (!chosen || chosen.disabled) { say(state, "You have nothing to spend. Strike, brace, or move."); return; }

  if (optionId === "strike") {
    const dmg = 4 + (foe.staggered > 0 ? 3 : 0);
    foe.hp -= dmg;
    say(state, `STRIKE: ${dmg} dmg to the ${foe.name} (${Math.max(0, foe.hp)} HP left).`);
    if (foe.hp <= 0) { foe.alive = false; say(state, `The ${foe.name} breaks apart on the ${ground.name}.`); }
    else if (intent.kind === "lunge") { hurt(state, intent.dmg, `a ${foe.name} lunge you chose to trade with`); say(state, `Its lunge lands for ${intent.dmg}.`); }
    else if (intent.kind === "graze") say(state, "Interrupted: no heal.");
    else if (intent.kind === "howl") { foe.buff = 2; say(state, "It howls anyway: next lunge +2."); }
  } else if (optionId === "brace") {
    const anchored = ground.glyph === "+" || state.gear.pitons;
    const taken = intent.kind === "lunge" ? (anchored ? 0 : Math.ceil(intent.dmg / 2)) : 0;
    hurt(state, taken, `bracing against a ${foe.name} lunge`);
    foe.hp -= ground.crash;
    foe.staggered = 1; foe.buff = 0;
    say(state, `BRACE & BAIT: you take ${taken}, it crashes on ${ground.name} ${ground.glyph} for ${ground.crash} and is STAGGERED.`);
    if (foe.hp <= 0) { foe.alive = false; say(state, `The ${foe.name} does not get up.`); }
  } else if (optionId === "flare") {
    state.flares--;
    foe.blinded = 2; foe.buff = 0;
    say(state, `SALT FLARE: the ${foe.name} is blinded for 2 turns. You take 0. Walk away or strike.`);
  } else if (optionId === "bribe") {
    state.rations--;
    foe.alive = false;
    say(state, `BRIBE: the ${foe.name} takes the ration and leaves the pass for good.`);
  }
  if (foe.alive && foe.blinded === 0 && foe.staggered === 0) foe.cycle++;
  else if (foe.alive && optionId === "strike") foe.cycle++;
  endTurn(state, foe);
}

export function useObjective(state) {
  if (state.over) return;
  const r = region(state);
  if (!r.objective || state.objectiveDone) { say(state, "Nothing to use here. E works at the quest objective."); return; }
  const near = Math.abs(state.x - r.objective.x) + Math.abs(state.y - r.objective.y) <= 1;
  if (!near) { say(state, `Get beside the ${r.objective.name} first, then press E.`); return; }
  state.objectiveDone = true;
  state.returning = true;
  state.changeNotes = changePassForReturn(state.regions, state.quest);
  for (const reg of state.regions) for (const f of reg.foes) if (f.unbound) { /* flag set in pass */ }
  say(state, state.quest.doneText);
  say(state, "The pass has changed behind you. Return west to region 1.");
  endTurn(state, null);
}

export function eatRation(state) {
  if (state.over || state.rations <= 0) { say(state, "No ration to eat."); return; }
  state.rations--;
  state.hp = Math.min(state.maxHp, state.hp + 5);
  say(state, `You eat a ration: HP ${state.hp}/${state.maxHp}.`);
  endTurn(state, null);
}

export function outcomeText(state) {
  if (state.over === "win") return `QUEST DONE — ${state.quest.title}, home in ${state.turns} turns, HP ${state.hp}/${state.maxHp}.`;
  if (state.over === "death") return `DEATH in region ${state.regionIndex + 1}/9 (${region(state).name}): ${state.cause}. Quest ${state.objectiveDone ? "done but never brought home" : "unfinished"} after ${state.turns} turns.`;
  return "Run still in progress.";
}
