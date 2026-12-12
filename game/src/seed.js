// seed.js — one seed string decides the whole pass: quest, regions, foes, gear.
// A fixed string hash (never Math.random) keeps every seed reproducible.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function makeRng(seedInt) {
  let a = seedInt >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(seedText, stream) {
  return makeRng(hashSeed(seedText + "::" + stream));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function intBetween(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// Exactly one quest per seed. The clue is always TRUE: it names a mechanic
// that really works in foes.js / state.js, and the shrine in region 2 tells it.
export const QUESTS = [
  {
    id: "curse",
    title: "BREAK THE HOLLOW BELL CURSE",
    goal: "Reach region 9, strike the Hollow Bell on the silence, then return to region 1.",
    clue: "Wraiths lunge in a straight line. Bait one onto scree ^ and it crashes. At the bell: toll, toll, SILENCE — strike on the silence (E).",
    objectiveGlyph: "B",
    objectiveName: "Hollow Bell",
    doneText: "The bell is silent. The curse is broken — now get home.",
  },
  {
    id: "beast",
    title: "DRIVE OUT THE TOLL BEAST",
    goal: "Reach region 9 and drive the Toll Beast from its ledge, then return to region 1.",
    clue: "The beast charges straight and fears salt. Bait its charge onto scree ^ or blind it with a flare, then strike while it staggers.",
    objectiveGlyph: "T",
    objectiveName: "Toll Beast's ledge",
    doneText: "The beast is gone from the pass — now get home.",
  },
  {
    id: "relic",
    title: "RECOVER THE EMBER RELIC",
    goal: "Take the Ember Relic in region 9 and carry it back to region 1.",
    clue: "Guardians wake when the relic lifts. Ember vents * burn them, and shrine stone + stops a lunge cold when you brace on it.",
    objectiveGlyph: "R",
    objectiveName: "Ember Relic",
    doneText: "Relic in hand, guardians waking — now get home.",
  },
];

export function questForSeed(seedText) {
  return QUESTS[hashSeed(seedText) % QUESTS.length];
}

export const DEFAULT_SEED = "BELL-417";
