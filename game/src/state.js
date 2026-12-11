// Game state: one plain object the whole game reads and writes.
// Nothing here draws or listens; it is the farm's memory.
import { CROPS, CROP_ORDER, FIELD, SEASON_DAYS, START } from './config.js';

export function emptyTile() {
  return { tilled: false, watered: false, crop: null, growth: 0, ready: false };
}

export function createState(seed) {
  const tiles = [];
  for (let r = 0; r < FIELD.rows; r += 1) {
    const row = [];
    for (let c = 0; c < FIELD.cols; c += 1) row.push(emptyTile());
    tiles.push(row);
  }
  return {
    seed,
    day: START.day,
    season: START.season,
    gold: START.gold,
    energy: START.energy,
    timeOfDay: 0.25,
    rain: false,
    raining: false,
    tool: 'hoe',
    crop: 'wheat',
    tiles,
    unlockedRows: START.unlockedRows,
    seeds: { ...START.seeds },
    harvest: { ...START.harvest },
    eggs: START.eggs,
    milk: START.milk,
    feed: 3,
    chickens: [
      { x: 1020, y: 645, dir: 1, hungry: false },
      { x: 1080, y: 665, dir: -1, hungry: false },
      { x: 1130, y: 680, dir: 1, hungry: true },
    ],
    cow: { x: 1080, y: 340, dir: -1, hungry: false, milked: false },
    farmer: { x: FIELD.x + 3 * FIELD.tile, y: FIELD.y + 2 * FIELD.tile, dir: 1, moving: false, swing: 0 },
    stats: { harvested: 0, planted: 0, earned: 0, daysPlayed: 0 },
    message: 'Welcome to Sunnybrook Farm! Till soil with the Hoe (1).',
    messageTimer: 6,
    shopOpen: false,
    screen: 'title',
    paused: false,
  };
}

export function seasonName(state) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][state.season];
}

export function dayInSeason(state) {
  return ((state.day - 1) % SEASON_DAYS) + 1;
}export function tileAt(state, col, row) {
  if (col < 0 || col >= FIELD.cols || row < 0 || row >= FIELD.rows) return null;
  return state.tiles[row][col];
}

export function isUnlocked(state, row) {
  return row < state.unlockedRows;
}

export function cropGrowsHere(state, cropId) {
  return CROPS[cropId].seasons.includes(state.season);
}

export function totalHarvest(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.harvest[id], 0);
}

export function dayLabel(state) {
  return `Day ${state.day} · ${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]} ${dayInSeason(state)}/${SEASON_DAYS}`;
}

export function saveState(state) {
  try {
    const { farmer, chickens, cow, ...rest } = state;
    localStorage.setItem('sunnybrook-save', JSON.stringify({ ...rest, farmer: { x: farmer.x, y: farmer.y } }));
    return true;
  } catch {
    return false;
  }
}

export function loadState(seed) {
  try {
    const raw = localStorage.getItem('sunnybrook-save');
    if (!raw) return null;
    const data = JSON.parse(raw);
    const state = createState(seed);
    Object.assign(state, data);
    state.screen = 'play';
    state.shopOpen = false;
    state.paused = false;
    return state;
  } catch {
    return null;
  }
}
