// pass.js — generates the seeded pass: 9 connected regions, gear that gates
// danger, and how the pass changes on the way back.

import { rngFor, pick, intBetween } from "./seed.js";

export const MAP_W = 32;
export const MAP_H = 11;
export const MID_Y = 5;

export const GEAR = {
  flare:  { name: "Salt Flares",  glyph: "!", note: "L in a fight: blind a foe, take no hit" },
  lamp:   { name: "Ember Lamp",   glyph: "i", note: "dark gates are safe; foes lose +2 dmg" },
  pitons: { name: "Iron Pitons",  glyph: "p", note: "icefall safe; brace anchored = 0 dmg" },
  sail:   { name: "Storm Sail",   glyph: "s", note: "wind col cannot throw you back" },
  rope:   { name: "Bell Rope",    glyph: "r", note: "flooded cut and final gate are safe" },
  boots:  { name: "Ash Boots",    glyph: "b", note: "scree chute and vents cannot hurt you" },
  ration: { name: "Trail Ration", glyph: "%", note: "eat with F for +5 HP, or bribe a foe" },
};

// The gate on the east edge of each region (index 0..7), and the gear that
// makes it safe. Without the gear you may still cross — it costs blood.
export const GATES = [
  null,
  { kind: "Dark Gallery", needs: "lamp",   cost: 3, danger: "foes in the dark hit +2" },
  { kind: "Icefall",      needs: "pitons", cost: 4, danger: "a bare-handed climb" },
  { kind: "Wind Col",     needs: "sail",   cost: 3, danger: "gusts throw you on the rocks" },
  { kind: "Flooded Cut",  needs: "rope",   cost: 3, danger: "black water, no footing" },
  { kind: "Scree Chute",  needs: "boots",  cost: 3, danger: "the slope slides under you" },
  { kind: "Tolling Dark", needs: "lamp",   cost: 3, danger: "something tolls in the black" },
  { kind: "Bell Gate",    needs: "rope",   cost: 4, danger: "a sheer drop, hand over hand" },
];

// Gear is always found BEFORE the gate it opens, so reading the pass pays.
const GEAR_PLACEMENT = ["flare", "lamp", "pitons", "sail", "rope", "boots", "flare", "ration", null];

const NAME_POOLS = [
  ["Trailhead Pines", "First Cairn", "Goat Gate"],
  ["Shrine Hollow", "Candle Steps", "The Listening Shrine"],
  ["Icefall Steps", "Blue Teeth", "The Frozen Stair"],
  ["Scree Bowl", "Wraith's Apron", "The Loose Field"],
  ["Wind Col", "Kite Ridge", "The Howling Saddle"],
  ["Flooded Cut", "Blackwater Narrows", "The Drowned Path"],
  ["Ember Vents", "Ash Gardens", "The Warm Stones"],
  ["Tolling Dark", "Hound Gallery", "The Long Black"],
  ["The Hollow Summit", "Bell Crown", "The Last Ledge"],
];

const FOE_BY_REGION = [
  ["goat"],
  ["goat", "moth"],
  ["moth", "wraith"],
  ["wraith", "goat"],
  ["hound", "moth"],
  ["wraith", "hound"],
  ["goat", "wraith"],
  ["hound", "wraith"],
  ["wraith"],
];

function blankGrid() {
  const rows = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      row.push(border ? "#" : ".");
    }
    rows.push(row);
  }
  rows[MID_Y][0] = "<";            // west door
  rows[MID_Y][MAP_W - 1] = ">";    // east door
  return rows;
}

function scatter(rng, grid, glyph, count) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 200) {
    const x = intBetween(rng, 2, MAP_W - 3);
    const y = intBetween(rng, 1, MAP_H - 2);
    if (y === MID_Y || grid[y][x] !== ".") continue;
    grid[y][x] = glyph;
    placed++;
  }
}

function wallClusters(rng, grid, clusters) {
  for (let c = 0; c < clusters; c++) {
    let x = intBetween(rng, 4, MAP_W - 5);
    let y = pick(rng, [1, 2, 3, 7, 8, 9]);
    const len = intBetween(rng, 2, 5);
    for (let i = 0; i < len; i++) {
      if (y !== MID_Y && x > 1 && x < MAP_W - 2) grid[y][x] = "#";
      x += pick(rng, [-1, 0, 1]);
      y += pick(rng, [-1, 0, 1]);
      y = Math.max(1, Math.min(MAP_H - 2, y));
    }
  }
}

export function generatePass(seedText, quest) {
  const rng = rngFor(seedText, "pass");
  const regions = [];
  for (let i = 0; i < 9; i++) {
    const grid = blankGrid();
    wallClusters(rng, grid, 4);
    scatter(rng, grid, "^", i === 3 ? 22 : 11);  // scree: bait crashes here
    scatter(rng, grid, "~", i === 2 || i === 5 ? 14 : 6); // ice / meltwater
    scatter(rng, grid, "*", i === 6 ? 12 : 5);   // ember vents
    scatter(rng, grid, "+", 3);                  // shrine stone: brace = 0 dmg
    const region = {
      index: i,
      name: pick(rng, NAME_POOLS[i]),
      grid,
      gateEast: GATES[i],
      shrine: i === 1,
      gear: GEAR_PLACEMENT[i],
      gearTaken: false,
      gearPos: { x: 6 + (i % 4) * 5, y: i % 2 ? 2 : 8 },
      foes: FOE_BY_REGION[i].map((kind, k) => ({
        kind,
        x: 20 + k * 6,
        y: k % 2 ? 3 : 7,
        alive: true,
      })),
      changed: false,
      changeNote: "",
    };
    if (region.shrine) { grid[2][8] = "+"; grid[2][9] = "+"; }
    if (i === 8) {
      region.objective = { x: 26, y: MID_Y, glyph: quest.objectiveGlyph, name: quest.objectiveName };
      grid[MID_Y][26] = quest.objectiveGlyph;
      grid[MID_Y][MAP_W - 1] = "#"; // the pass ends at the summit
    }
    regions.push(region);
  }
  return regions;
}

// After the objective, the pass is NOT the same road home.
export function changePassForReturn(regions, quest) {
  const notes = [];
  const avalanche = regions[2];
  for (let y = 3; y <= 7; y++) avalanche.grid[y][16] = "A";
  avalanche.grid[8][16] = "="; // a crack shortcut under the slide
  avalanche.changed = true;
  avalanche.changeNote = "Avalanche A blocks the old corridor; a crack = slips under it.";
  notes.push("BEFORE region 3 corridor open → AFTER avalanche A blocks it, crack = below.");

  const flood = regions[5];
  for (let x = 10; x < 22; x++) { flood.grid[4][x] = "~"; flood.grid[6][x] = "~"; }
  flood.changed = true;
  flood.changeNote = "Meltwater ~ has risen: the dry line is gone, wade or detour.";
  notes.push("BEFORE region 6 dry line → AFTER meltwater ~ covers it.");

  const vents = regions[6];
  scatter(rngFor("return", "vents"), vents.grid, "*", 6);
  vents.changed = true;
  vents.changeNote = "The vents * woke up: more burning ground than before.";
  notes.push("Region 7: ember vents woke, more burning ground.");

  for (const region of regions) {
    for (const foe of region.foes) {
      if (foe.alive) { foe.unbound = true; }
    }
  }
  notes.push(quest.id === "curse"
    ? "The bell is silent, but its wraiths are UNBOUND: intents hit +1."
    : "Whatever guarded the pass is UNBOUND now: intents hit +1.");
  return notes;
}
