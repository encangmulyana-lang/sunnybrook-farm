// The farm's rules: tilling, planting, watering, growth, harvest,
// animals, seasons, the day loop and the shop. No drawing lives here.
import {
  CROPS, CROP_ORDER, EGG_PRICE, ENERGY_PER_ACTION, EXPANSION_COST,
  FEED_COST, FIELD, MILK_PRICE, SEASON_DAYS, START,
} from './config.js';
import { dayInSeason, isUnlocked, tileAt } from './state.js';

export function spendEnergy(state, amount) {
  state.energy = Math.max(0, state.energy - amount);
  return state.energy > 0;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 5;
}

/** Use the selected tool on one tile. Returns true when the action landed. */
export function useToolOnTile(state, col, row) {
  const tile = tileAt(state, col, row);
  if (!tile) return false;
  if (!isUnlocked(state, row)) {
    setMessage(state, `That row is locked — buy the expansion in the Shop (B).`);
    return false;
  }
  if (state.energy <= 0) {
    setMessage(state, 'Exhausted! Sleep (Enter) to end the day and rest.');
    return false;
  }
  if (state.tool === 'hoe') {
    if (tile.tilled) return false;
    tile.tilled = true;
    spendEnergy(state, ENERGY_PER_ACTION);
    return true;
  }
  if (state.tool === 'seeds') {
    if (!tile.tilled || tile.crop) return false;
    if (state.seeds[state.crop] <= 0) {
      setMessage(state, `Out of ${CROPS[state.crop].name} seeds — buy more in the Shop (B).`);
      return false;
    }
    if (!CROPS[state.crop].seasons.includes(state.season)) {
      setMessage(state, `${CROPS[state.crop].name} will not grow in this season.`);
      return false;
    }
    tile.crop = state.crop;
    tile.growth = 0;
    tile.ready = false;
    state.seeds[state.crop] -= 1;
    state.stats.planted += 1;
    spendEnergy(state, ENERGY_PER_ACTION);
    return true;
  }
  if (state.tool === 'water') {
    if (!tile.tilled || tile.watered) return false;
    tile.watered = true;
    spendEnergy(state, ENERGY_PER_ACTION);
    return true;
  }
  if (state.tool === 'sickle') {
    if (!tile.ready) return false;
    const crop = tile.crop;
    state.harvest[crop] += 1;
    state.stats.harvested += 1;
    state.gold += 0;
    tile.crop = null;
    tile.growth = 0;
    tile.ready = false;
    tile.tilled = true;
    spendEnergy(state, ENERGY_PER_ACTION);
    setMessage(state, `Harvested a ${CROPS[crop].name}! Sell it in the Shop (B).`);
    return true;
  }
  return false;
}

/** One day of growth for every watered crop; rain waters everything. */
export function growCrops(state) {
  for (let r = 0; r < FIELD.rows; r += 1) {
    for (let c = 0; c < FIELD.cols; c += 1) {
      const tile = state.tiles[r][c];
      if (!tile.crop) continue;
      if (tile.watered || state.raining) {
        tile.growth += 1;
        tile.watered = false;
        if (tile.growth >= CROPS[tile.crop].growDays) tile.ready = true;
      }
    }
  }
}

/** Chickens lay eggs and the cow gives milk overnight when fed. */
export function overnightAnimals(state) {
  let eggs = 0;
  for (const hen of state.chickens) {
    if (!hen.hungry) eggs += 1;
    hen.hungry = true;
  }
  state.eggs += eggs;
  if (!state.cow.hungry && !state.cow.milked) {
    state.milk += 1;
    state.cow.milked = true;
  }
  state.cow.hungry = true;
}

export function feedAnimal(state, kind) {
  if (state.feed <= 0) {
    setMessage(state, 'Out of feed — buy some in the Shop (B).');
    return false;
  }
  if (kind === 'chicken') {
    const hungry = state.chickens.find((h) => h.hungry);
    if (!hungry) { setMessage(state, 'The hens are full already.'); return false; }
    hungry.hungry = false;
  } else {
    if (!state.cow.hungry) { setMessage(state, 'The cow is full already.'); return false; }
    state.cow.hungry = false;
    state.cow.milked = false;
  }
  state.feed -= 1;
  return true;
}

/** End the day: grow crops, tend animals, roll weather, advance the season. */
export function endDay(state, rand) {
  growCrops(state);
  overnightAnimals(state);
  state.day += 1;
  state.stats.daysPlayed += 1;
  if ((state.day - 1) % SEASON_DAYS === 0) {
    state.season = (state.season + 1) % 4;
    setMessage(state, `A new season begins: ${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]}! Crops change with it.`);
  } else {
    setMessage(state, `Day ${state.day} — the farm wakes up.`);
  }
  state.raining = rand() < 0.25;
  state.energy = 100;
  state.timeOfDay = 0.25;
  if (state.raining) setMessage(state, `Day ${state.day} — rain! Every crop is watered for free.`);
}

export function expansionCost(state) {
  if (state.unlockedRows >= FIELD.rows) return null;
  return EXPANSION_COST[state.unlockedRows];
}

export function buyExpansion(state) {
  const cost = expansionCost(state);
  if (cost === null) return false;
  if (state.gold < cost) { setMessage(state, `Need ${cost} gold for that row.`); return false; }
  state.gold -= cost;
  state.unlockedRows += 1;
  setMessage(state, `New field row unlocked! ${FIELD.rows - state.unlockedRows} rows left to clear.`);
  return true;
}

export function buySeeds(state, cropId, count) {
  const cost = CROPS[cropId].seedCost * count;
  if (state.gold < cost) { setMessage(state, `Need ${cost} gold for ${count} ${CROPS[cropId].name} seeds.`); return false; }
  state.gold -= cost;
  state.seeds[cropId] += count;
  return true;
}

export function buyFeed(state, count) {
  const cost = FEED_COST * count;
  if (state.gold < cost) { setMessage(state, `Need ${cost} gold for feed.`); return false; }
  state.gold -= cost;
  state.feed += count;
  return true;
}

export function sellAll(state) {
  let earned = 0;
  for (const id of CROP_ORDER) {
    earned += state.harvest[id] * CROPS[id].sell;
    state.harvest[id] = 0;
  }
  earned += state.eggs * EGG_PRICE + state.milk * MILK_PRICE;
  state.eggs = 0;
  state.milk = 0;
  state.gold += earned;
  state.stats.earned += earned;
  if (earned > 0) setMessage(state, `Sold the harvest for ${earned} gold!`);
  return earned;
}
