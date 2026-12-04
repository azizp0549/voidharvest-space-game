[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/azizp0549/voidharvest-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/azizp0549/voidharvest-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

[Play VOIDHARVEST on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# VOIDHARVEST

**chart 6 worlds, mine 3 ores, outrun the solar storm.**

You are the survey ship **KESTREL**. Chart all six worlds of the star chart,
mine 60 crystal, and dock at Harborlight Station before the solar storm — or
the voidmites — end you.

## The game

- **6 original worlds** (12 mining sites): EMBERREACH (lava), GLACIARA (ice),
  VERDANT HOLLOW (forest), RUSTMIRE (desert), STORMVEIL (gas giant),
  THE PALE (dead moon).
- **3 ores**: crystal, alloy, fuel — plus relics sold for credits.
- **9 hazards**: 3 asteroid belts (Shatter Belt, Gravel Reach, Debris Ring),
  3 named voidmites (Gnasher, Longjaw, Hollowteeth), the solar storm, and
  2 gravity wells (The Maw, Dark Eddy).
- **4 ship systems** (hotbar 1–4): SCANNER, SHIELD, BOOSTER, REPAIR.
- **Win**: 6/6 worlds charted + 60 crystal + dock at Harborlight Station.
  **Lose**: hull 0, or out of fuel far from home.

## Controls

- **WASD / arrow keys** — thrust and steer
- **Click** — autopilot: fly to that point on the chart
- **1–4** — SCANNER / SHIELD / BOOSTER / REPAIR
- **Enter** — launch / finish the survey when docked
- **M** — mute

## Play

Open `game/index.html` in a desktop browser. No build step, no network
request — all art is drawn by code on canvas, all sound is WebAudio synth.

## Screenshots

Deterministic staging via `?shot=cover|mine|storm|end&seed=1`:

- `1-cover.jpg` — mid-game action between Emberreach and the Shatter Belt
- `2-mine.jpg` — mining at Frost Shelf, Glaciara
- `3-storm.jpg` — solar storm with hull at 23 and Longjaw striking
- `4-end.jpg` — SURVEY COMPLETE, 6/6 worlds, rank S-RANK PROSPECTOR

## Entry

Competition: **best-space-exploration-game-20261204-1200** ($175, 50 paid
places, free entry). Deadline 7 December 2026, 19:00 WIB.

`main.ts` copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts` (kit file, copied unchanged).

## License

MIT — see LICENSE.
