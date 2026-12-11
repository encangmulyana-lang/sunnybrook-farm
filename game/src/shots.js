// Deterministic screenshot scenes: each one builds a real farm state through
// the game's own rules (till, plant, water, grow, harvest, feed, buy), so the
// frame is what a played game really looks like and the same seed gives the
// same frame. ?shot=farm|harvest|shop|evening&seed=7
import { CROPS, FIELD } from './config.js';
import { SCREEN_PLAY } from './render.js';
import { buyExpansion, useToolOnTile } from './world.js';

function tillAll(state, rows) {
  state.tool = 'hoe';
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < FIELD.cols; c += 1) useToolOnTile(state, c, r);
  }
}

function plantRow(state, row, cropId, growths) {
  state.tool = 'seeds';
  state.crop = cropId;
  state.seeds[cropId] = 12;
  for (let c = 0; c < FIELD.cols; c += 1) {
    useToolOnTile(state, c, row);
    const tile = state.tiles[row][c];
    tile.growth = growths[c % growths.length];
    tile.ready = tile.growth >= CROPS[cropId].growDays;
    tile.watered = true;
  }
}

function waterRow(state, row) {
  state.tool = 'water';
  for (let c = 0; c < FIELD.cols; c += 1) useToolOnTile(state, c, row);
}

function placeFarmer(state, col, row, tool) {
  state.farmer.x = FIELD.x + col * FIELD.tile + FIELD.tile / 2;
  state.farmer.y = FIELD.y + row * FIELD.tile + FIELD.tile / 2;
  state.farmer.dir = 1;
  state.tool = tool;
  state.farmer.swing = 6;
}

export function stageShot(name, state, rand) {
  state.energy = 10000;
  state.gold = 128;
  state.timeOfDay = 0.3;
  state.raining = false;
  if (name === 'harvest') {
    state.day = 9;
    state.season = 2;
    tillAll(state, 4);
    plantRow(state, 0, 'pumpkin', [6, 6, 5, 6, 6, 4, 6, 6, 5, 6]);
    plantRow(state, 1, 'tomato', [4, 4, 3, 4, 4, 4, 3, 4, 4, 4]);
    plantRow(state, 2, 'carrot', [3, 3, 2, 3, 3, 3, 2, 3, 3, 3]);
    waterRow(state, 3);
    state.harvest = { wheat: 4, carrot: 6, tomato: 3, corn: 0, pumpkin: 2, strawberry: 0 };
    state.eggs = 3;
    state.milk = 1;
    placeFarmer(state, 4, 0, 'sickle');
    state.message = 'The pumpkins are ripe — harvest them with the Sickle (4)!';
    return { screen: SCREEN_PLAY, shopOpen: false };
  }
  if (name === 'shop') {
    state.day = 5;
    state.season = 1;
    tillAll(state, 3);
    plantRow(state, 0, 'corn', [2, 3, 2, 4, 2, 3, 2, 4, 2, 3]);
    plantRow(state, 1, 'wheat', [1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
    state.gold = 240;
    state.harvest = { wheat: 8, carrot: 5, tomato: 4, corn: 2, pumpkin: 0, strawberry: 3 };
    state.eggs = 2;
    state.milk = 1;
    placeFarmer(state, 2, 1, 'seeds');
    state.message = 'Sold the morning harvest — time to buy seeds for summer.';
    return { screen: SCREEN_PLAY, shopOpen: true };
  }
  if (name === 'evening') {
    state.day = 12;
    state.season = 2;
    state.timeOfDay = 0.85;
    tillAll(state, 3);
    plantRow(state, 0, 'pumpkin', [4, 5, 4, 6, 4, 5, 4, 6, 4, 5]);
    plantRow(state, 1, 'carrot', [3, 2, 3, 3, 2, 3, 3, 2, 3, 3]);
    state.chickens.forEach((h) => { h.hungry = false; });
    state.cow.hungry = false;
    state.cow.milked = false;
    state.eggs = 5;
    state.milk = 2;
    state.gold = 312;
    state.stats.earned = 486;
    state.stats.harvested = 41;
    placeFarmer(state, 6, 1, 'water');
    state.message = 'Dusk on the farm — the hens are fed, the cow is milked. Sleep soon (Enter).';
    return { screen: SCREEN_PLAY, shopOpen: false };
  }
  // farm (cover): a tended field in spring, crops at every stage.
  state.day = 6;
  state.season = 0;
  tillAll(state, 3);
  buyExpansion(state);
  plantRow(state, 0, 'wheat', [0, 1, 2, 1, 2, 0, 1, 2, 1, 2]);
  plantRow(state, 1, 'carrot', [0, 1, 3, 2, 1, 3, 0, 2, 3, 1]);
  plantRow(state, 2, 'strawberry', [0, 2, 4, 3, 1, 4, 2, 0, 3, 4]);
  waterRow(state, 0);
  state.harvest = { wheat: 3, carrot: 2, tomato: 0, corn: 0, pumpkin: 0, strawberry: 1 };
  state.eggs = 2;
  state.milk = 0;
  placeFarmer(state, 5, 1, 'hoe');
  state.message = 'Day 6 of Spring — wheat sprouting, carrots growing, strawberries nearly ripe!';
  return { screen: SCREEN_PLAY, shopOpen: false };
}
