// input.js — keyboard turns (and clicks on the encounter options).

import { move, actEncounter, useObjective, eatRation, answerGate } from "./state.js";

const MOVES = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
  h: [-1, 0], l: null, k: null, j: null, // j/k/l are encounter keys, not vi-move
};

export function bindInput(getState, redraw, restart) {
  window.addEventListener("keydown", (event) => {
    const state = getState();
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (state.gatePrompt) {
      if (key === "y") answerGate(state, true);
      else if (key === "n") answerGate(state, false);
      redraw();
      return;
    }
    if (key === "r") { restart(state.seed); return; }
    if (key === "n") { restart("SEED-" + Math.floor(100 + Math.random() * 900)); return; }
    if (key === "j") actEncounter(state, "strike");
    else if (key === "k") actEncounter(state, "brace");
    else if (key === "l") {
      const foeOptions = ["flare", "bribe"];
      actEncounter(state, state.flares > 0 ? foeOptions[0] : foeOptions[1]);
    }
    else if (key === "e") useObjective(state);
    else if (key === "f") eatRation(state);
    else if (MOVES[key]) { move(state, MOVES[key][0], MOVES[key][1]); event.preventDefault(); }
    else return;
    redraw();
  });
  document.addEventListener("click", (event) => {
    const state = getState();
    const text = event.target.textContent || "";
    if (text.includes("[J]")) actEncounter(state, "strike");
    else if (text.includes("[K]")) actEncounter(state, "brace");
    else if (text.includes("[L]")) actEncounter(state, state.flares > 0 ? "flare" : "bribe");
    else return;
    redraw();
  });
}
