// render.js — ASCII map + a panel that always names seed, region x/9, quest,
// true clue and gear, so the game reads at a glance even shrunk.

import { GEAR, MAP_W, MAP_H } from "./pass.js";
import { currentIntent, encounterOptions, terrainAt } from "./foes.js";
import { region, adjacentFoe, outcomeText } from "./state.js";

const GLYPH_CLASS = {
  "@": "player", "#": "wall", ".": "floor", "^": "scree", "~": "ice",
  "*": "vent", "+": "shrine", "<": "door", ">": "door", "A": "avalanche",
  "=": "crack", "X": "lunge", "B": "objective", "T": "objective", "R": "objective",
  "W": "foe", "g": "foe", "h": "foe", "m": "foe",
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function mapHtml(state) {
  const r = region(state);
  const foe = adjacentFoe(state);
  const lungeTile = foe && currentIntent(foe).kind === "lunge" ? { x: state.x, y: state.y } : null;
  let html = "";
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let g = r.grid[y][x];
      let cls = GLYPH_CLASS[g] || "floor";
      if (r.gear && !r.gearTaken && x === r.gearPos.x && y === r.gearPos.y) {
        g = GEAR[r.gear].glyph; cls = "gear";
      }
      for (const f of r.foes) if (f.alive && f.x === x && f.y === y) { g = f.glyph; cls = "foe"; }
      if (lungeTile && x === lungeTile.x && y === lungeTile.y && !(x === state.x && y === state.y)) { g = "X"; cls = "lunge"; }
      if (x === state.x && y === state.y) { g = "@"; cls = "player"; }
      html += `<span class="${cls}">${esc(g)}</span>`;
    }
    html += "\n";
  }
  return html;
}

function trailHtml(state) {
  const cells = state.regions.map((r, i) => {
    const mark = i === state.regionIndex ? "@" : i === 8 ? state.quest.objectiveGlyph : String(i + 1);
    const cls = i === state.regionIndex ? "trail-here" : r.changed ? "trail-changed" : "trail";
    return `<span class="${cls}">[${mark}]</span>`;
  });
  const arrow = state.returning ? " &lt;== RETURN WEST, pass changed" : " ==&gt; east to the objective";
  return cells.join("-") + `<span class="trail-note">${arrow}</span>`;
}

function gearLine(state) {
  const owned = Object.keys(state.gear).map((k) => GEAR[k].name);
  const parts = [...owned, `Salt Flares x${state.flares}`, `Rations x${state.rations}`];
  return parts.join(" · ");
}

function encounterHtml(state) {
  const foe = adjacentFoe(state);
  if (!foe || state.over) return "";
  const intent = currentIntent(foe);
  const ground = terrainAt(region(state), state.x, state.y);
  const options = encounterOptions(state, foe)
    .map((o) => `<div class="option${o.disabled ? " disabled" : ""}"><b>[${o.key}] ${o.name}</b> — ${esc(o.text)}</div>`)
    .join("");
  return `<div class="encounter">
    <div class="enc-title">⚔ ${esc(foe.name)} ${foe.glyph} · HP ${foe.hp}/${foe.maxHp}${foe.unbound ? " · UNBOUND" : ""}</div>
    <div class="intent">INTENT: ${esc(intent.label)}</div>
    <div class="ground">You stand on ${ground.name} ${ground.glyph} (crash ${ground.crash}). Ordinary fight, real choice:</div>
    ${options}
    <div class="option move"><b>[←↑↓→] MOVE</b> — step off the X: lunge misses, but it closes in</div>
  </div>`;
}

function gateHtml(state) {
  const r = region(state);
  if (state.returning && !state.gatePrompt) return "";
  if (state.gatePrompt) {
    const g = state.gatePrompt;
    return `<div class="gate danger">GATE: ${esc(g.kind)} — no ${esc(GEAR[g.needs].name)}.
      <b>[Y]</b> cross anyway, -${g.cost} HP (${esc(g.danger)}) · <b>[N]</b> turn back for gear</div>`;
  }
  if (r.gateEast && state.regionIndex < 8) {
    const g = r.gateEast;
    const has = Boolean(state.gear[g.needs]);
    return `<div class="gate ${has ? "safe" : "danger"}">East gate: ${esc(g.kind)} needs ${esc(GEAR[g.needs].name)} — ${has ? "you carry it: SAFE" : `MISSING: cross for -${g.cost} HP or go back`}</div>`;
  }
  return "";
}

function endHtml(state) {
  if (!state.over) return "";
  const title = state.over === "win" ? "🏔 QUEST DONE — YOU ARE HOME" : "☠ RUN ENDED — DEATH";
  return `<div class="end ${state.over}">
    <div class="end-title">${title}</div>
    <div>${esc(outcomeText(state))}</div>
    <div>Seed ${esc(state.seed)} · Region ${state.regionIndex + 1}/9 ${esc(region(state).name)} · Turns ${state.turns} · Gear carried: ${esc(gearLine(state))}</div>
    <div><b>[R]</b> retry this seed · <b>[N]</b> new seed · death always ends the run</div>
  </div>`;
}

export function render(state, mount) {
  const r = region(state);
  const hearts = "♥".repeat(Math.max(0, state.hp)) + "·".repeat(Math.max(0, state.maxHp - state.hp));
  const clue = state.clueKnown ? state.quest.clue : "not found yet — the shrine in region 2 tells a TRUE clue";
  const objective = state.objectiveDone
    ? "DONE — return west to region 1"
    : `reach region 9: ${state.quest.objectiveName} ${state.quest.objectiveGlyph}, press E beside it`;
  const changed = r.changed
    ? `<div class="changed">CHANGED ON RETURN: ${esc(r.changeNote)}</div>` : "";
  const notes = state.returning && state.changeNotes.length
    ? `<div class="notes">${state.changeNotes.slice(0, 3).map((n) => `• ${esc(n)}`).join("<br>")}</div>` : "";
  mount.innerHTML = `
  <header>
    <div class="title">WHEN THE MOUNTAIN CALLS</div>
    <div class="sub">Seed <b>${esc(state.seed)}</b> · Region <b>${state.regionIndex + 1}/9 ${esc(r.name)}</b> · HP <span class="hp">${state.hp}/${state.maxHp}</span> ${hearts} · Turn ${state.turns}</div>
    <div class="trail">${trailHtml(state)}</div>
  </header>
  <main>
    <pre class="map">${mapHtml(state)}</pre>
    <section class="panel">
      <div class="quest">QUEST: ${esc(state.quest.title)}</div>
      <div class="clue"><b>TRUE CLUE:</b> ${esc(clue)}</div>
      <div class="objective"><b>Objective:</b> ${esc(objective)}</div>
      <div class="gear"><b>GEAR:</b> ${esc(gearLine(state))}</div>
      ${gateHtml(state)}
      ${changed}
      ${encounterHtml(state)}
      ${endHtml(state)}
      ${notes}
      ${adjacentFoe(state) && !state.over ? "" : `<div class="log">${state.log.slice(-2).map((l) => `› ${esc(l)}`).join("<br>")}</div>`}
    </section>
  </main>
  <footer>Arrows/WASD move · J strike · K brace &amp; bait · L flare · E objective · F ration · R retry · N new seed | Original ASCII, no external assets — credits: make.fun bounty entry.</footer>`;
}
