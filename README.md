[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/aoling-15/roguelike-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/aoling-15/roguelike-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# EMBERDECK — Ashes of the Fallen Spire

A complete roguelike deckbuilder in zero-dependency vanilla JS. You are the
last ash-witch. Climb the burning spire floor by floor, draft a deck of ember
and ash, read every enemy's intent, and dethrone the Cinder Sovereign.

**Play:** open `game/index.html` in any browser (works from `file://`), or run
`deno run --allow-net --allow-read serve.ts` and visit http://localhost:8080

## How to play

- **Map:** click a glowing room to enter it — ⚔ battle, 💀 elite (drops a
  relic), 🏕 rest, 🛒 shop, ? event, 💰 treasure. Twelve floors, branching
  paths, the boss at the crown. Every run is seeded: same seed, same spire.
- **Combat:** 3 Energy, draw 5 cards a turn. Click a card, then click an enemy
  to target it (self/all-enemy cards play instantly). The icon above each
  enemy is its **intent** — exactly what it will do next turn. Plan Block and
  kills around it, then End Turn.
- **Statuses:** 🔥 Burn ticks damage every turn · 💔 Vulnerable takes +50%
  attack damage · ⬇ Weak deals −25% · 🛡 Block absorbs damage and resets each
  turn · 💪 Strength adds attack damage.
- **Deckbuilding:** after each fight, pick 1 of 3 cards (or skip — a lean deck
  draws its best cards more often). Rest to heal or upgrade a card. Buy cards,
  relics and card removal at shops. Events offer risky bargains.
- **Combos:** stack Burn, then **Detonate** it for triple. Gain Block, then
  **Bulwark Bash**. **Expose Weakness**, then **Executioner**. Powers like
  **Phoenix Form** and **Heart of the Pyre** snowball long fights.

## Features

- 37 cards (attacks / skills / powers, common → rare, all upgradeable)
- 11 enemies with distinct silhouettes and intent patterns, 2 elites, and a
  two-phase boss that enrages at half health and summons minions
- 14 relics with real mechanical hooks, 4 branching text events
- Branching 12-floor map, shops, rest sites, treasure, seeded runs
- Damage numbers, hit flashes, screen shake, ember particles, synthesised
  WebAudio SFX + ambient drone (M to mute) — no external assets at all
- Keyboard, mouse and touch share one action layer; playable on mobile

## Controls

| Input | Action |
|---|---|
| Click / tap card, then enemy | Play targeted card |
| 1–9 | Select / play card |
| E or Space | End turn |
| D | View deck |
| H | Help |
| M | Mute |
| Esc | Cancel targeting / close panel |

## Structure

One job per file under `game/src/`: `state.js` (run state), `cards.js`,
`enemies.js`, `relics.js`, `map.js` (branching map), `combat.js` (turn
engine), `render.js` (DOM screens + procedural SVG art), `input.js` (action
layer), `audio.js` (synth SFX), `fx.js` (juice), `random.js` (seeded RNG),
`shots.js` (screenshot staging), `main.js` (boot + routing).

A full run takes about 15–25 minutes. Good luck, witch. 🔥
