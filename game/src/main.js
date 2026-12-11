// Sunnybrook Farm — the game loop: screens, movement, tool use, the shop,
// the day clock and the deterministic screenshot mode (?shot=...&seed=...).
import { CROPS, CROP_ORDER, DAY_LENGTH_SECONDS, FIELD, VIEW } from './config.js';
import { createState, loadState, saveState } from './state.js';
import { attachInput, createInput, cycleTool, moveVector, selectToolByKey, tileUnderMouse } from './input.js';
import { buyExpansion, buyFeed, buySeeds, endDay, feedAnimal, sellAll, setMessage, useToolOnTile } from './world.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { mulberry32 } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const state = createState(seed);
const rand = mulberry32(seed);
const input = createInput();
attachInput(input, canvas, onKey);
let lastTime = performance.now();
let shopRow = null;

function setStatus(text) {
  statusEl.textContent = text;
}

function onKey(key) {
  ensureAudio();
  if (state.screen === SCREEN_TITLE) {
    if (key === 'enter' || key === ' ') {
      state.screen = SCREEN_PLAY;
      setStatus('Playing Sunnybrook Farm');
    } else if (key === 'l') {
      const saved = loadState(seed);
      if (saved) {
        Object.assign(state, saved);
        setMessage(state, 'Welcome back to your farm!');
      }
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (key === 'r') Object.assign(state, createState(seed), { screen: SCREEN_PLAY });
    return;
  }
  if (key === 'b' || key === 'escape') {
    state.shopOpen = !state.shopOpen;
    return;
  }
  if (state.shopOpen) return;
  if (key === 'enter') {
    endDay(state, rand);
    sfx.sleep();
    saveState(state);
    return;
  }
  if (key === 'q') cycleTool(state, -1);
  if (key === 'e') cycleTool(state, 1);
  if (key === 'c') {
    const i = CROP_ORDER.indexOf(state.crop);
    state.crop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    setMessage(state, `Seed selected: ${CROPS[state.crop].name} (${CROPS[state.crop].seedCost}g, ${CROPS[state.crop].growDays} days).`);
  }
  if (key === 'm') toggleMute();
  if (key === ' ') useToolAtFarmer();
  selectToolByKey(state, key);
}

function useToolAtFarmer() {
  const f = state.farmer;
  const col = Math.floor((f.x - FIELD.x) / FIELD.tile);
  const row = Math.floor((f.y - FIELD.y) / FIELD.tile);
  const targetCol = Math.min(FIELD.cols - 1, Math.max(0, col + f.dir));
  const targetRow = Math.min(FIELD.rows - 1, Math.max(0, row));
  if (useToolOnTile(state, targetCol, targetRow)) {
    state.farmer.swing = 12;
    if (state.tool === 'hoe') sfx.till();
    else if (state.tool === 'seeds') sfx.plant();
    else if (state.tool === 'water') sfx.water();
    else if (state.tool === 'sickle') sfx.harvest();
  } else {
    sfx.error();
  }
}

function handleClick() {
  ensureAudio();
  if (state.screen === SCREEN_TITLE) {
    state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen === SCREEN_OVER) return;
  const { x, y } = input.mouse;
  if (state.shopOpen) {
    handleShopClick(x, y);
    return;
  }
  if (y > VIEW.height - 92) {
    handleToolbarClick(x, y);
    return;
  }
  const tile = tileUnderMouse(input);
  if (tile) {
    const before = state.tiles[tile.row][tile.col];
    if (useToolOnTile(state, tile.col, tile.row)) {
      state.farmer.swing = 12;
      state.farmer.x = FIELD.x + tile.col * FIELD.tile + FIELD.tile / 2;
      state.farmer.y = FIELD.y + tile.row * FIELD.tile + FIELD.tile / 2;
      if (state.tool === 'hoe') sfx.till();
      else if (state.tool === 'seeds') sfx.plant();
      else if (state.tool === 'water') sfx.water();
      else if (state.tool === 'sickle') sfx.harvest();
    } else if (before.crop && state.tool !== 'sickle') {
      sfx.error();
    }
    return;
  }
  const hen = state.chickens.find((h) => Math.hypot(h.x - x, h.y - y) < 24);
  if (hen && state.tool === 'feed') {
    if (feedAnimal(state, 'chicken')) sfx.chicken();
    return;
  }
  if (Math.hypot(state.cow.x - x, state.cow.y - y) < 44 && state.tool === 'feed') {
    if (feedAnimal(state, 'cow')) sfx.chicken();
  }
}

function handleToolbarClick(x, y) {
  if (y < VIEW.height - 82 || y > VIEW.height - 22) return;
  const index = Math.floor((x - 24) / 108);
  if (x >= 24 && x < 24 + 5 * 108 && index >= 0 && index < 5) {
    state.tool = ['hoe', 'seeds', 'water', 'sickle', 'feed'][index];
    return;
  }
  if (x >= 584 && x < 834) {
    const i = CROP_ORDER.indexOf(state.crop);
    state.crop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    setMessage(state, `Seed selected: ${CROPS[state.crop].name}.`);
  }
}

function handleShopClick(x, y) {
  const shopX = (VIEW.width - 720) / 2;
  const shopY = (VIEW.height - 560) / 2;
  const rowY = shopY + 108 + 26;
  const relY = y - rowY;
  const seedIndex = Math.floor(relY / 26);
  if (x > shopX + 28 && x < shopX + 692 && seedIndex >= 0 && seedIndex < CROP_ORDER.length) {
    if (buySeeds(state, CROP_ORDER[seedIndex], 5)) sfx.coin();
    else sfx.error();
    return;
  }
  const feedY = rowY + CROP_ORDER.length * 26 + 8;
  if (y >= feedY - 13 && y < feedY + 13 && x > shopX + 28 && x < shopX + 692) {
    if (buyFeed(state, 5)) sfx.coin();
    else sfx.error();
    return;
  }
  const expandY = feedY + 34;
  if (y >= expandY - 13 && y < expandY + 13 && x > shopX + 28 && x < shopX + 692) {
    if (buyExpansion(state)) sfx.coin();
    else sfx.error();
    return;
  }
  const sellY = expandY + 40;
  if (y >= sellY - 13 && y < sellY + 13 && x > shopX + 28 && x < shopX + 692) {
    if (sellAll(state) > 0) sfx.coin();
    else sfx.error();
  }
}

function moveFarmer(dt) {
  const { dx, dy } = moveVector(input);
  const speed = 260;
  const f = state.farmer;
  if (dx !== 0 || dy !== 0) {
    f.moving = true;
    if (dx !== 0) f.dir = dx > 0 ? 1 : -1;
    f.x = Math.min(VIEW.width - 20, Math.max(20, f.x + dx * speed * dt));
    f.y = Math.min(VIEW.height - 110, Math.max(110, f.y + dy * speed * dt));
  } else {
    f.moving = false;
  }
  if (f.swing > 0) f.swing -= 1;
}

function wanderAnimals(dt) {
  for (const hen of state.chickens) {
    hen.x += hen.dir * 14 * dt;
    if (hen.x < 990) hen.dir = 1;
    if (hen.x > 1140) hen.dir = -1;
  }
  state.cow.x += state.cow.dir * 8 * dt;
  if (state.cow.x < 1000) state.cow.dir = 1;
  if (state.cow.x > 1180) state.cow.dir = -1;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.screen === SCREEN_PLAY && !state.shopOpen && !state.paused) {
    state.timeOfDay += dt / DAY_LENGTH_SECONDS;
    if (state.timeOfDay >= 1) {
      state.timeOfDay = 0.25;
      endDay(state, rand);
      sfx.sleep();
      saveState(state);
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    moveFarmer(dt);
    wanderAnimals(dt);
    if (input.mouse.clicked) {
      input.mouse.clicked = false;
      handleClick();
    }
    if (input.pressed.has(' ')) {
      input.pressed.delete(' ');
      useToolAtFarmer();
    }
  } else if (state.screen === SCREEN_TITLE) {
    if (input.mouse.clicked) {
      input.mouse.clicked = false;
      state.screen = SCREEN_PLAY;
    }
  } else {
    input.mouse.clicked = false;
  }
  render(ctx, state);
  if (!shotName) requestAnimationFrame(frame);
}

if (shotName) {
  const staged = stageShot(shotName, state, rand);
  state.screen = staged.screen;
  state.shopOpen = staged.shopOpen || false;
  state.paused = true;
  state.energy = 100;
  render(ctx, state);
  document.title = `Sunnybrook Farm — ${shotName}`;
  window.__shotReady = true;
} else {
  setStatus('Sunnybrook Farm — press Enter to start');
  requestAnimationFrame(frame);
}
