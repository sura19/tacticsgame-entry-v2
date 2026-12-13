# Lantern Tide II — Keepers of the Causeway

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry-v2/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry-v2/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game that runs offline in a desktop
browser from its own files: **6 keepers, 12 abilities, 10 storm-thing kinds,
3 bosses, 6 campaign missions, 4 modes and 9 draftable relics.** No library,
no build step, no network request — open `game/index.html` (or serve the
folder) and play with keyboard and mouse.

## How to play

- Click a keeper: **blue tiles** are movement (terrain costs apply),
  **red rings** are attack targets. Each keeper moves **and** acts once per
  round, in any order. Hover any enemy for a damage preview — damage, hit
  chance, crit, cover/mark reasons and the counter-attack are all shown
  before you commit, and every miss explains itself in the battle log.
- **END TURN** hands over to the enemy AI, which plays by the same rules:
  hounds hunt your weakest keeper, spitters and ash archers keep their
  range, cinder imps explode on death, glass eels hit harder in water,
  brutes shove, and the three bosses use signatures — the Tempest Herald
  calls hounds, the Bellmother shields her flock, the Cinder King's hits
  set keepers burning.
- Keys: `1–6` select keeper · `E` end turn · `Space` wait · `Esc` cancel ·
  `H` help · `M` mute. Undo takes back a move before you act.

## Depth: combos, terrain, relics, modes

Six keeper classes with distinct silhouettes and **two abilities each**,
designed to combine: **Scout** marks (+20% hit, +2 damage for all allies)
or dashes → **Harpooner** drags targets out of cover or nets them rooted →
**Tidecaller** surges a cluster toward deep water or whirlpools it together
→ **Alchemist** burns the cluster or veils an ally in smoke → **Warden**
shields and slams → **Mender** heals and cleanses. Abilities cool down, so
timing matters.

Terrain is rules, not paint: reed cover (−25% to be hit), lantern posts
(+10% aim, +1 damage), shallow tide (2 movement to enter, exposed +10% to
be hit), plank-bridge chokepoints, and deep water / ember shoals / barnacle
rock that punish anything pushed into them (6 / 3+burn / +2 damage).

After each cleared mission you **draft 1 of 3 relics** from a pool of nine
(Bright Lantern Oil, Barbed Hooks, Undertow Charm, Second Bell, …); every
relic is a real rule the combat code checks, and your build rides in the
left panel. Four modes share one engine: **Campaign** (6 missions: rout,
bridge chokepoints, three boss fights, a 5-round beacon defence),
**Skirmish** (seeded endless waves with score), **Boss Rush** (the three
bosses back to back) and **Puzzles** (three one-round lethals). Star rating
by keepers standing; synthesized WebAudio cues, mutable.

Deterministic states for screenshots: `?shot=cover|draft|boss|surge&seed=20261213`;
`?autotest=1` runs a DOM-click self-test (select, move, undo, ability arm,
enemy phase, help, mode switching).

## Structure (one job per file)

- `main.ts` — entry program: copies `game/` + `screenshots/` to the output
  and writes `dossier.json` via the vendored make.fun library.
- `vendor/makefun-game.ts` — kit library, copied unchanged.
- `game/index.html`, `game/style.css` — page shell and bright causeway theme.
- `game/src/main.js` — state, turn flow, input, modes, relic draft.
- `game/src/render.js` — board, overlays, turn order, preview, log, HUD.
- `game/src/data-heroes.js` — the six keepers and their twelve abilities.
- `game/src/data-enemies.js` — ten storm-thing kinds, three of them bosses.
- `game/src/data-missions.js` — six campaign maps, boss rush, puzzles, skirmish generator.
- `game/src/data-relics.js` — the nine draftable relics.
- `game/src/terrain.js` — tile kinds and their rules.
- `game/src/board.js` — movement flood-fill, ranges, push resolution.
- `game/src/combat.js` — hit maths with named reasons, previews, counters.
- `game/src/abilities.js` — resolving the twelve abilities.
- `game/src/enemy-ai.js` — enemy move/target scoring, same rules as player.
- `game/src/audio.js` — synthesized sound cues.
- `game/src/shots.js` — screenshot states and the self-test.
- `screenshots/` — four real renders of the game (cover first by name).

Run the entry program with Node 22: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
MIT licensed.
