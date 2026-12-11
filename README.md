# Sunnybrook Farm — Make the best farming game

A complete, original 2D farming game that plays offline in a desktop browser
from its own files. Till soil, plant seeds, water crops, harvest, feed the hens
and the cow, sell at the market, expand the field, and plan around four seasons.

## Play

Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts   # then open http://localhost:8080
```

- Move: WASD / Arrow keys · Use tool: Space or Click
- Tools: 1 Hoe · 2 Seeds · 3 Watering Can · 4 Sickle · 5 Feed
- Change seed: C · Shop: B · Sleep (next day): Enter · Mute: M
- 6 crops (wheat, carrot, tomato, corn, pumpkin, strawberry), each with its
  own seasons, grow time and price; chickens lay eggs, the cow gives milk;
  rain waters everything; field rows unlock with gold.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library. It runs twice with
identical bytes.

Screenshots are real renders of the game's own code, staged deterministically
by `game/src/shots.js` (`?shot=farm|harvest|shop|evening&seed=7`); retake them
with `python3 take-shots.py` while `serve.ts` is running.

## License

MIT — see LICENSE.
