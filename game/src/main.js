// main.js — boot, seed from the URL, and the four screenshot states.
// Each ?shot=N state is reached with the game's own state functions and
// placements, then rendered by render.js — no composited images.

import { DEFAULT_SEED } from "./seed.js";
import { createRun, actEncounter } from "./state.js";
import { changePassForReturn } from "./pass.js";
import { render } from "./render.js";
import { bindInput } from "./input.js";

const mount = document.getElementById("game");
const params = new URLSearchParams(location.search);
let state = createRun(params.get("seed") || DEFAULT_SEED);

function redraw() { render(state, mount); }
function restart(seed) { state = createRun(seed); redraw(); }

function placeOn(state, regionIndex, glyphWanted) {
  state.regionIndex = regionIndex;
  const grid = state.regions[regionIndex].grid;
  for (let y = 2; y < grid.length - 2; y++) {
    for (let x = 11; x < grid[y].length - 6; x++) {
      if (grid[y][x] === glyphWanted) { state.x = x; state.y = y; return true; }
    }
  }
  state.x = 10; state.y = 5;
  return false;
}

function putFoeBeside(state, kind, cycle, hp) {
  const r = state.regions[state.regionIndex];
  let foe = r.foes.find((f) => f.kind === kind) || r.foes[0];
  foe.x = state.x + 1; foe.y = state.y;
  foe.cycle = cycle; foe.hp = hp; foe.alive = true;
  foe.staggered = 0; foe.blinded = 0; foe.buff = 0;
  for (const other of r.foes) if (other !== foe) { other.x = 28; other.y = 2; }
  return foe;
}

function giveEarlyGear(state) {
  state.gear.lamp = true;
  state.gear.pitons = true;
  state.flares = 2;
  state.clueKnown = true;
  for (const i of [0, 1, 2]) state.regions[i].gearTaken = true;
}

function setupShot(n) {
  if (n === 1) {
    // Cover: an ordinary fight in region 4, intent telegraphed, three priced answers.
    giveEarlyGear(state);
    placeOn(state, 3, "^");
    const foe = putFoeBeside(state, "wraith", 0, 9);
    foe.unbound = false;
    state.hp = 11; state.turns = 64;
    state.log = [
      `Region 4/9: ${state.regions[3].name}. A wraith drifts off the loose field.`,
      "Strike, brace & bait onto the scree, or burn a salt flare?",
    ];
  } else if (n === 2) {
    // Gear gates danger: pitons make the icefall safe; a moth is about to howl.
    giveEarlyGear(state);
    placeOn(state, 2, "~");
    putFoeBeside(state, "moth", 2, 5);
    state.hp = 13; state.turns = 41;
    state.log = [
      `Region 3/9: ${state.regions[2].name}. The shrine clue is in your panel.`,
      "The Ice Moth is inhaling — a howl buffs its next lunge.",
    ];
  } else if (n === 3) {
    // The way back is not the way in: avalanche, crack, unbound wraith.
    giveEarlyGear(state);
    state.gear.sail = true; state.gear.rope = true; state.gear.boots = true;
    state.objectiveDone = true;
    state.returning = true;
    state.changeNotes = changePassForReturn(state.regions, state.quest);
    placeOn(state, 2, "=");
    const foe = putFoeBeside(state, "wraith", 0, 9);
    foe.unbound = true;
    state.hp = 9; state.turns = 188;
    state.log = [
      "BEFORE: region 3 corridor was open. AFTER: avalanche A blocks it.",
      "A crack = slips under the slide. The bell is silent behind you.",
      "Its wraith is UNBOUND now: the lunge hits harder. Get home.",
    ];
  } else if (n === 4) {
    // Death ends the run, with the outcome stated plainly.
    giveEarlyGear(state);
    state.gear.sail = true; state.gear.rope = true;
    placeOn(state, 7, ".");
    putFoeBeside(state, "hound", 0, 8);
    state.hp = 3; state.turns = 143;
    state.log = ["Region 8/9: the Tolling Dark. One bad trade is enough."];
    actEncounter(state, "strike"); // trades into the telegraphed lunge: death
  }
}

const shot = Number(params.get("shot") || 0);
if (shot >= 1 && shot <= 4) setupShot(shot);
bindInput(() => state, redraw, restart);
redraw();
