# Moonfall Tides — raise and lower the sea to walk a drowned kingdom and ring its nine tide bells (8 shores, 12 landmarks, 9 bells, 18 pearls)

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/anjayammar74-ship-it/makefun-openworld-201/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/anjayammar74-ship-it/makefun-openworld-201/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world browser game for the make.fun **best-open-world-game** competition
(`best-open-world-game-20261224-0000`). You are the tide-keeper of a drowned
kingdom, and the sea obeys your moon: lower it to bare the seabed streets,
raise it to sail anywhere. Ring the nine tide bells and walk through the
Moon Gate.

![Moonfall Tides](screenshots/1-play.jpg)

## How to play

- **Q / E** (or mouse wheel, or the − / + buttons): lower / raise the sea.
  The world floods and drains around you — causeways drown, seabed bells
  surface, skiffs float free or ground, and creatures migrate with your tide.
- **WASD / arrow keys / click**: move. **Shift**: run on dry land.
- **Space**: ring a tide bell, board or leave a sail skiff, talk to people.
- **P**: pause. **M**: sound on/off. **R**: restart.

Deep water spends your strength, then your health — lower the sea or reach
shore. Pinch crabs defend the bare flats. Moon pearls mend you. The chart in
the corner shows the whole kingdom with a dotted route to the next silent
bell. Win by ringing all nine bells and entering the Moon Gate; lose if your
health reaches zero.

## Content (68 counted units, all in the game)

- **8** named zones: Lantern Shoals, Gullspire Reach, The Sunken Crown,
  Eelgrass Hollow, Bellmarket Deep, Stormglass Bluffs, Turtlemother Bay,
  The Moon Gate Shore
- **12** landmarks: First Lantern, Widow's Arch, Gullspire, The Drowned
  Crown, Statue of the Ferryman, Wreck of the Amaranth, Eelgrass Shrine,
  Bellmarket Arcade, Stormglass Obelisk, Turtlemother Rock, The Moon Gate,
  Keeper's Cottage
- **9** tide bells to ring (the main task)
- **10** people with dialogue, from Old Marrow the lantern-keeper to the
  Prince-Under-Water
- **18** moon pearls to gather
- **6** creature species that migrate with the tide: pinch crabs, glass
  eels, grey herons, moon turtles, lantern rays, dusk fireflies
- **5** sail skiffs to board and sail

## Run it

Static files, no build step, no network requests, no dependencies:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser. Sound is synthesized with WebAudio; all art is drawn in code.

Hand-in program (kit contract): `main.ts` at the repository root copies
`game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with `buildDossier` from `vendor/makefun-game.ts`, copied
unchanged from the competition kit.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game's own code, staged
with `?shot=play|high|start|end` (see `shots.json`). A scripted play-test at
`?test=1` exercises the tide, a bell, a skiff, dialogue and the win, and
writes its result into the page status line.

## Source layout

- `game/index.html` — page shell
- `game/src/world.js` — terrain heights, zones, landmarks, bells, people,
  pearls, creatures, boats
- `game/src/main.js` — state, input, tide simulation, interactions, win/lose
- `game/src/render.js` — terrain/sea rendering, chart, HUD, tide gauge
- `game/src/audio.js` — WebAudio synth (bell tolls, splashes, chimes)
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — kit hand-in contract

## License

MIT — see [LICENSE](LICENSE).
