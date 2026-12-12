# When the Mountain Calls — ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mardanyxyz/mountain-calls-ascii-roguelike-v2/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mardanyxyz/mountain-calls-ascii-roguelike-v2/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Built for the [make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

![ASCII](https://img.shields.io/badge/ASCII-roguelike-ffd166)
![Seeded](https://img.shields.io/badge/seeded-9%20regions-3d5a80)
![No dependencies](https://img.shields.io/badge/dependencies-none-2d6a4f)
![make.fun](https://img.shields.io/badge/make.fun-bounty-ff3355)

An original desktop-browser roguelike drawn in ASCII, built for the make.fun
bounty [When the Mountain Calls: The ASCII Roguelike](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

## The game

One seed generates a mountain pass of **nine connected regions** and exactly
one quest — recover a relic, break a curse, or drive out a beast. A shrine in
region 2 tells a **true clue**. Gear found in the pass (Ember Lamp, Iron
Pitons, Storm Sail, Bell Rope, Ash Boots, Salt Flares) **gates danger**: each
east gate is safe with the right gear and costs blood without it. After the
objective, the pass **changes on the way back** — avalanche, risen meltwater,
woken vents, unbound foes. Death ends the run and the outcome is reported.

Ordinary encounters are the heart of it. Every foe telegraphs its **intent
with numbers** (lunge / graze-heal / howl-buff), and you answer with a real
tactical choice priced for the ground you stand on:

- **[J] STRIKE** — deal damage, but trade into a telegraphed lunge.
- **[K] BRACE & BAIT** — take less (0 anchored by pitons or shrine stone);
  the foe crashes into your terrain (scree `^` 6, vent `*` 5, ice `~` 4)
  and is staggered.
- **[L] SALT FLARE / BRIBE** — spend a consumable to blind it or send it away.
- **Move** — step off the marked tile and the lunge misses, but it closes in.

## Play

```sh
node serve.ts
# open http://localhost:8080/?seed=BELL-417
```

Keys: arrows/WASD move · J/K/L encounter answers · E objective · F ration ·
R retry seed · N new seed. Any `?seed=` string works; the default seed
`BELL-417` is the break-the-curse quest shown in the screenshots
(`&shot=1..4` reproduces the four screenshot states).

## Structure

- `game/src/seed.js` — seed hashing, RNG, the three quests and true clues
- `game/src/pass.js` — 9-region pass generation, gear gates, changed return
- `game/src/foes.js` — foe intents and the three priced encounter answers
- `game/src/state.js` — run state: turns, gates, quest, death/win outcome
- `game/src/render.js` — ASCII map + seed/region/quest/clue/gear panel
- `game/src/input.js` — keyboard turns and option clicks
- `game/src/main.js` — boot and screenshot states
- `main.ts` — hand-in program: writes `game/`, `screenshots/`, `dossier.json`
- `test.mjs` — headless checks (`node test.mjs`): determinism, win, death

Original ASCII art and code; no external assets, no libraries, no network.
