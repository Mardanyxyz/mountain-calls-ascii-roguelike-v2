// foes.js — ordinary encounters are the game: every foe telegraphs its intent
// with numbers, and the three answers cost different things on different ground.

export const FOE_TYPES = {
  wraith: { name: "Scree Wraith", glyph: "W", hp: 9,  lunge: 5 },
  goat:   { name: "Cinder Goat",  glyph: "g", hp: 7,  lunge: 3 },
  hound:  { name: "Toll Hound",   glyph: "h", hp: 8,  lunge: 4 },
  moth:   { name: "Ice Moth",     glyph: "m", hp: 5,  lunge: 3 },
};

// Intent cycle: lunge (telegraphed, straight line) -> graze (heals unless hit)
// -> howl (buffs the next lunge unless blinded/braced). Reading it is the skill.
const CYCLE = ["lunge", "graze", "howl"];

export function spawnFoe(spec, regionIndex) {
  const base = FOE_TYPES[spec.kind];
  return {
    kind: spec.kind, name: base.name, glyph: base.glyph,
    x: spec.x, y: spec.y, hp: base.hp, maxHp: base.hp,
    lungeDmg: base.lunge + (regionIndex >= 6 ? 1 : 0),
    cycle: regionIndex % CYCLE.length,
    staggered: 0, blinded: 0, buff: 0, alive: true, unbound: false,
  };
}

export function currentIntent(foe) {
  if (foe.blinded > 0) return { kind: "blinded", dmg: 0, label: "BLINDED by salt — it will flail and miss" };
  if (foe.staggered > 0) return { kind: "staggered", dmg: 0, label: "STAGGERED — it loses this turn, your strike +3" };
  const kind = CYCLE[foe.cycle % CYCLE.length];
  if (kind === "lunge") {
    const dmg = foe.lungeDmg + foe.buff + (foe.unbound ? 1 : 0);
    return { kind, dmg, label: `LUNGE for ${dmg} — straight at the X tile` };
  }
  if (kind === "graze") return { kind, dmg: 0, label: "GRAZE — heals 3 unless you strike it now" };
  return { kind, dmg: 0, label: "HOWL — next lunge +2 unless blinded or braced" };
}

export function terrainAt(region, x, y) {
  const g = region.grid[y] && region.grid[y][x];
  if (g === "^") return { glyph: "^", name: "scree", crash: 6 };
  if (g === "~") return { glyph: "~", name: "ice / meltwater", crash: 4 };
  if (g === "*") return { glyph: "*", name: "ember vent", crash: 5 };
  if (g === "+") return { glyph: "+", name: "shrine stone", crash: 3 };
  if (g === "=") return { glyph: "=", name: "crack", crash: 2 };
  return { glyph: ".", name: "bare rock", crash: 1 };
}

// The three named answers, priced exactly for THIS foe, THIS ground, THIS gear.
export function encounterOptions(state, foe) {
  const region = state.regions[state.regionIndex];
  const intent = currentIntent(foe);
  const ground = terrainAt(region, state.x, state.y);
  const strikeDmg = 4 + (foe.staggered > 0 ? 3 : 0);
  const strikeCost = intent.kind === "lunge" && foe.hp > strikeDmg
    ? `then take the ${intent.dmg} lunge`
    : intent.kind === "graze" ? "stops its heal" : "no hit taken";
  const anchored = ground.glyph === "+" || state.gear.pitons;
  const braceTaken = intent.kind === "lunge"
    ? (anchored ? 0 : Math.ceil(intent.dmg / 2)) : 0;
  const braceWhy = ground.glyph === "+" ? "shrine stone + holds you"
    : state.gear.pitons ? "pitons anchor you" : "you give ground";
  const flareReady = state.flares > 0;
  return [
    {
      key: "J", id: "strike", name: "STRIKE",
      text: `deal ${strikeDmg} dmg (${foe.hp} HP left) — ${strikeCost}`,
    },
    {
      key: "K", id: "brace", name: "BRACE & BAIT",
      text: `take ${braceTaken} (${braceWhy}); it crashes on ${ground.name} ${ground.glyph} for ${ground.crash} + STAGGERED`,
    },
    flareReady
      ? { key: "L", id: "flare", name: "SALT FLARE",
          text: `spend 1 of ${state.flares} flares: blinded 2 turns, take 0, walk away free` }
      : { key: "L", id: "bribe", name: "BRIBE",
          text: state.rations > 0
            ? `spend a ration: it eats and leaves the pass for good`
            : `no flares, no ration — nothing to spend (disabled)`,
          disabled: state.rations <= 0 },
  ];
}
