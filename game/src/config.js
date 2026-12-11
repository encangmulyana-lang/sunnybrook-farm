// Sunnybrook Farm — configuration: crops, tools, seasons, prices.
// Every number the game balances on lives here, so tuning never touches logic.
export const VIEW = { width: 1280, height: 800 };
export const FIELD = { cols: 10, rows: 7, tile: 72, x: 96, y: 150 };
export const DAY_LENGTH_SECONDS = 150;
export const SEASON_DAYS = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#e8b64c', '#d97b2f', '#9fc3e8'];

/** Crop catalogue: cost to buy one seed, days to mature, sell price, seasons it grows in. */
export const CROPS = {
  wheat: { name: 'Wheat', seedCost: 4, growDays: 2, sell: 12, seasons: [0, 1, 2, 3], color: '#e8c33c', sprout: '#8fce5a' },
  carrot: { name: 'Carrot', seedCost: 6, growDays: 3, sell: 18, seasons: [0, 1, 2], color: '#e87a2e', sprout: '#5da83c' },
  tomato: { name: 'Tomato', seedCost: 10, growDays: 4, sell: 32, seasons: [1, 2], color: '#d93a2e', sprout: '#4c9a3a' },
  corn: { name: 'Corn', seedCost: 12, growDays: 5, sell: 40, seasons: [1], color: '#f2d13c', sprout: '#6db33f' },
  pumpkin: { name: 'Pumpkin', seedCost: 16, growDays: 6, sell: 58, seasons: [2], color: '#e8721c', sprout: '#4f8f33' },
  strawberry: { name: 'Strawberry', seedCost: 14, growDays: 4, sell: 36, seasons: [0, 1], color: '#e83a5c', sprout: '#5da83c' },
};
export const CROP_ORDER = ['wheat', 'carrot', 'tomato', 'corn', 'pumpkin', 'strawberry'];

/** Tools the farmer carries; keys 1-5 select them, Q/E cycle. */
export const TOOLS = {
  hoe: { name: 'Hoe', key: '1', cost: 0, verb: 'Till' },
  seeds: { name: 'Seeds', key: '2', cost: 0, verb: 'Plant' },
  water: { name: 'Watering Can', key: '3', cost: 0, verb: 'Water' },
  sickle: { name: 'Sickle', key: '4', cost: 0, verb: 'Harvest' },
  feed: { name: 'Feed', key: '5', cost: 0, verb: 'Feed' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'water', 'sickle', 'feed'];

export const START = {
  gold: 40,
  energy: 100,
  day: 1,
  season: 0,
  seeds: { wheat: 6, carrot: 4, tomato: 0, corn: 0, pumpkin: 0, strawberry: 2 },
  harvest: { wheat: 0, carrot: 0, tomato: 0, corn: 0, pumpkin: 0, strawberry: 0 },
  eggs: 0,
  milk: 0,
  unlockedRows: 3,
};

export const EXPANSION_COST = [0, 0, 0, 60, 120, 220, 380];
export const EGG_PRICE = 8;
export const MILK_PRICE = 15;
export const FEED_COST = 5;
export const ENERGY_PER_ACTION = 2;
export const ENERGY_PER_DAY = 100;
