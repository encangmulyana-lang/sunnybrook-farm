// All drawing: the farm, the crops at every growth stage, the farmer with
// his tool, the animals, the HUD and the shop. Nothing here changes state.
import { CROPS, CROP_ORDER, EXPANSION_COST, FIELD, SEASON_COLORS, TOOL_ORDER, TOOLS, VIEW } from './config.js';
import { dayInSeason, dayLabel, isUnlocked, seasonName } from './state.js';
import { expansionCost } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function skyGradient(ctx, state) {
  const t = state.timeOfDay;
  const dusk = t > 0.75 ? (t - 0.75) / 0.25 : 0;
  const top = dusk > 0 ? '#3a3f6e' : '#7ec8ee';
  const bottom = dusk > 0 ? '#e88a5a' : '#cfeefb';
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSun(ctx, state) {
  const x = 1000 - state.timeOfDay * 400;
  const y = 85 + state.timeOfDay * 35;
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 60, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 48, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const drift = (state.timeOfDay * 40) % 200;
  for (const [cx, cy, s] of [[180 - drift, 105, 1], [520 - drift, 140, 1.3], [900 - drift, 100, 0.9]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 6, 34 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.raining) {
    ctx.strokeStyle = 'rgba(120,160,220,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = (i * 97 + state.timeOfDay * 800) % VIEW.width;
      const ry = (i * 53 + state.timeOfDay * 1200) % VIEW.height;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
  }
}

function drawFarmhouse(ctx) {
  ctx.fillStyle = '#b5542c';
  ctx.fillRect(1020, 150, 180, 90);
  ctx.fillStyle = '#7a3a1e';
  ctx.beginPath();
  ctx.moveTo(1005, 152);
  ctx.lineTo(1110, 90);
  ctx.lineTo(1215, 152);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(1050, 180, 30, 30);
  ctx.fillRect(1140, 180, 30, 30);
  ctx.fillStyle = '#5a2c14';
  ctx.fillRect(1095, 195, 30, 45);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SUNNYBROOK', 1032, 262);
}

function drawPond(ctx) {
  ctx.fillStyle = '#5aa8d8';
  ctx.beginPath();
  ctx.ellipse(70, 668, 70, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(50, 660, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoop(ctx) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(990, 540, 130, 80);
  ctx.fillStyle = '#6b4420';
  ctx.beginPath();
  ctx.moveTo(985, 542);
  ctx.lineTo(1055, 500);
  ctx.lineTo(1125, 542);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.arc(1055, 580, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('COOP', 1032, 640);
}

function drawCrop(ctx, cropId, growth, ready, x, y, size) {
  const crop = CROPS[cropId];
  const stage = ready ? 3 : growth === 0 ? 0 : growth >= crop.growDays - 1 ? 2 : 1;
  const cx = x + size / 2;
  const base = y + size - 6;
  ctx.strokeStyle = '#3f7a2e';
  ctx.lineWidth = 3;
  if (stage === 0) {
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 6, base - 8, 6, 9, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 6, base - 8, 6, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 22);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const [lx, ly, a] of [[cx - 9, base - 12, -0.6], [cx + 9, base - 16, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 34);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const [lx, ly, a] of [[cx - 12, base - 18, -0.5], [cx + 12, base - 24, 0.5], [cx - 8, base - 30, -0.3]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 30);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const [lx, ly, a] of [[cx - 12, base - 16, -0.5], [cx + 12, base - 22, 0.5]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    if (cropId === 'wheat' || cropId === 'corn') {
      ctx.beginPath();
      ctx.ellipse(cx, base - 34, 7, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7e08a';
      ctx.beginPath();
      ctx.ellipse(cx - 3, base - 36, 3, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const [fx, fy, r] of [[cx - 9, base - 12, 8], [cx + 9, base - 18, 9], [cx, base - 8, 7]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx - 11, base - 15, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 7, base - 21, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ready) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('!', cx + 14, base - 26);
    }
  }
}

function drawField(ctx, state) {
  for (let r = 0; r < FIELD.rows; r += 1) {
    for (let c = 0; c < FIELD.cols; c += 1) {
      const tile = state.tiles[r][c];
      const x = FIELD.x + c * FIELD.tile;
      const y = FIELD.y + r * FIELD.tile;
      if (!isUnlocked(state, r)) {
        ctx.fillStyle = '#7a9a4a';
        ctx.fillRect(x + 2, y + 2, FIELD.tile - 4, FIELD.tile - 4);
        ctx.fillStyle = 'rgba(60,60,40,0.5)';
        ctx.fillRect(x + FIELD.tile / 2 - 8, y + FIELD.tile / 2 - 2, 16, 14);
        ctx.beginPath();
        ctx.arc(x + FIELD.tile / 2, y + FIELD.tile / 2 - 2, 7, Math.PI, 0);
        ctx.strokeStyle = 'rgba(60,60,40,0.5)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.textAlign = 'left';
        continue;
      }
      ctx.fillStyle = tile.tilled ? (tile.watered ? '#5a3a22' : '#7a5230') : '#8fbf5a';
      ctx.fillRect(x + 2, y + 2, FIELD.tile - 4, FIELD.tile - 4);
      if (tile.tilled) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 3; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 6, y + i * (FIELD.tile / 3));
          ctx.lineTo(x + FIELD.tile - 6, y + i * (FIELD.tile / 3));
          ctx.stroke();
        }
      }
      if (tile.crop) drawCrop(ctx, tile.crop, tile.growth, tile.ready, x + 6, y + 4, FIELD.tile - 12);
    }
  }
}

function drawToolInHand(ctx, tool, x, y, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5a2b';
  if (tool === 'hoe' || tool === 'sickle') {
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(26, -18);
    ctx.stroke();
    ctx.strokeStyle = tool === 'hoe' ? '#9aa0a8' : '#d8d8d8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (tool === 'hoe') { ctx.moveTo(26, -18); ctx.lineTo(38, -14); }
    else { ctx.arc(30, -16, 9, -1.2, 1.6); }
    ctx.stroke();
  } else if (tool === 'water') {
    ctx.fillStyle = '#5a9bd4';
    ctx.fillRect(10, -14, 22, 16);
    ctx.strokeStyle = '#3a6a94';
    ctx.beginPath();
    ctx.moveTo(32, -8);
    ctx.lineTo(44, -14);
    ctx.stroke();
    ctx.fillStyle = '#7ec8ee';
    for (const [dx, dy] of [[46, -8], [50, -4], [44, -2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'feed') {
    ctx.fillStyle = '#c8a24a';
    ctx.fillRect(8, -16, 24, 18);
    ctx.fillStyle = '#8a6a20';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('FEED', 11, -4);
  } else {
    ctx.fillStyle = '#e8c33c';
    ctx.beginPath();
    ctx.arc(20, -8, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFarmer(ctx, state) {
  const f = state.farmer;
  const bob = f.moving ? Math.sin(Date.now() / 90) * 2 : 0;
  const x = f.x;
  const y = f.y + bob;
  ctx.fillStyle = '#3a6ea8';
  ctx.fillRect(x - 9, y - 8, 18, 22);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 18, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c33c';
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 6, y - 34, 12, 10);
  ctx.fillStyle = '#5a3a1e';
  ctx.beginPath();
  ctx.arc(x - 4, y - 19, 1.5, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 19, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a6b';
  ctx.fillRect(x - 9, y + 14, 7, 12);
  ctx.fillRect(x + 2, y + 14, 7, 12);
  const swing = f.swing > 0 ? Math.sin((f.swing / 12) * Math.PI) * 10 : 0;
  drawToolInHand(ctx, state.tool, x + f.dir * 10, y + 2 - swing, f.dir);
}

function drawAnimals(ctx, state) {
  for (const hen of state.chickens) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(hen.x, hen.y, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hen.x + hen.dir * 10, hen.y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e87a2e';
    ctx.beginPath();
    ctx.moveTo(hen.x + hen.dir * 15, hen.y - 8);
    ctx.lineTo(hen.x + hen.dir * 20, hen.y - 6);
    ctx.lineTo(hen.x + hen.dir * 15, hen.y - 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d93a2e';
    ctx.fillRect(hen.x + hen.dir * 8 - 2, hen.y - 16, 4, 4);
    if (hen.hungry) {
      ctx.fillStyle = '#333';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('hungry', hen.x - 16, hen.y - 20);
    }
  }
  const cow = state.cow;
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.ellipse(cow.x, cow.y, 34, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.ellipse(cow.x - 12, cow.y - 6, 10, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(cow.x + 14, cow.y + 8, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.arc(cow.x + 36, cow.y - 10, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a8b8';
  ctx.beginPath();
  ctx.ellipse(cow.x + 44, cow.y - 4, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(cow.x + 40, cow.y - 12, 2, 0, Math.PI * 2);
  ctx.fill();
  if (cow.hungry) {
    ctx.fillStyle = '#333';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('hungry', cow.x - 18, cow.y - 30);
  }
  if (!cow.milked && !cow.hungry) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('milk ready', cow.x - 24, cow.y - 30);
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(40, 30, 18, 0.88)';
  roundRect(ctx, 12, 10, VIEW.width - 24, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd93c';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Sunnybrook Farm', 26, 38);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(dayLabel(state), 330, 38);
  ctx.fillText(`Gold: ${state.gold}`, 640, 38);
  const energyColor = state.energy > 40 ? '#8fce5a' : state.energy > 15 ? '#e8b64c' : '#d93a2e';
  ctx.fillStyle = '#555';
  roundRect(ctx, 800, 24, 150, 18, 9);
  ctx.fill();
  ctx.fillStyle = energyColor;
  roundRect(ctx, 800, 24, 150 * (state.energy / 100), 18, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Energy ${state.energy}`, 960, 38);
  ctx.fillStyle = state.raining ? '#7ec8ee' : '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(state.raining ? 'Rainy' : 'Sunny', 1120, 38);
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText(state.message, 26, 66);
  drawToolbar(ctx, state);
  drawInventory(ctx, state);
}

function drawToolbar(ctx, state) {
  const y = VIEW.height - 92;
  ctx.fillStyle = 'rgba(40, 30, 18, 0.88)';
  roundRect(ctx, 12, y, 560, 80, 12);
  ctx.fill();
  TOOL_ORDER.forEach((toolId, i) => {
    const x = 24 + i * 108;
    const selected = state.tool === toolId;
    ctx.fillStyle = selected ? '#ffd93c' : '#5a4632';
    roundRect(ctx, x, y + 10, 100, 60, 8);
    ctx.fill();
    ctx.fillStyle = selected ? '#333' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${i + 1} ${TOOLS[toolId].name}`, x + 8, y + 32);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = selected ? '#555' : '#ccc';
    ctx.fillText(TOOLS[toolId].verb, x + 8, y + 52);
  });
  ctx.fillStyle = 'rgba(40, 30, 18, 0.88)';
  roundRect(ctx, 584, y, 250, 80, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Seed: ${CROPS[state.crop].name}  [C]`, 598, y + 30);
  ctx.font = '13px sans-serif';
  ctx.fillText('Shop [B] · Sleep [Enter] · Help [H]', 598, y + 54);
}

function drawInventory(ctx, state) {
  const y = VIEW.height - 92;
  const x = 846;
  const width = VIEW.width - x - 12;
  ctx.fillStyle = 'rgba(40, 30, 18, 0.88)';
  roundRect(ctx, x, y, width, 80, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd93c';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('INVENTORY', x + 12, y + 16);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  const fitLine = (label, parts) => {
    let line = `${label}: ${parts.join('  ')}`;
    while (parts.length > 1 && ctx.measureText(line).width > width - 24) {
      parts.pop();
      line = `${label}: ${parts.join('  ')}  +more`;
    }
    return line;
  };
  const seeds = CROP_ORDER.filter((id) => state.seeds[id] > 0).map((id) => `${CROPS[id].name} x${state.seeds[id]}`);
  const harvest = CROP_ORDER.filter((id) => state.harvest[id] > 0).map((id) => `${CROPS[id].name} x${state.harvest[id]}`);
  ctx.fillText(fitLine('Seeds', seeds.length ? seeds : ['none']), x + 12, y + 34);
  ctx.fillText(fitLine('Harvest', harvest.length ? harvest : ['none']), x + 12, y + 52);
  ctx.fillText(`Eggs x${state.eggs}   Milk x${state.milk}   Feed x${state.feed}`, x + 12, y + 70);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 720;
  const h = 560;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#5a3a1e';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Sunnybrook Market', x + 28, y + 44);
  ctx.fillStyle = '#333';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`Your gold: ${state.gold}`, x + 28, y + 74);
  ctx.font = '16px sans-serif';
  let rowY = y + 108;
  ctx.fillStyle = '#5a3a1e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Seeds (click a row to buy 5)', x + 28, rowY);
  rowY += 26;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const inSeason = crop.seasons.includes(state.season);
    ctx.fillStyle = inSeason ? '#333' : '#999';
    ctx.font = '16px sans-serif';
    ctx.fillText(`${crop.name} — ${crop.seedCost}g each · grows ${crop.growDays}d · sells ${crop.sell}g${inSeason ? '' : ' (out of season)'} · owned ${state.seeds[id]}`, x + 28, rowY);
    rowY += 26;
  }
  rowY += 8;
  ctx.fillStyle = '#5a3a1e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Feed — ${5}g each · owned ${state.feed}   (click to buy 5)`, x + 28, rowY);
  rowY += 34;
  const cost = expansionCost(state);
  ctx.fillText(cost === null ? 'All field rows unlocked!' : `Expand field: next row ${cost}g  (click to buy)`, x + 28, rowY);
  rowY += 40;
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 18px sans-serif';
  const earned = CROP_ORDER.reduce((s, id) => s + state.harvest[id] * CROPS[id].sell, 0) + state.eggs * 8 + state.milk * 15;
  ctx.fillText(`Sell everything now: ${earned}g  (click to sell)`, x + 28, rowY);
  rowY += 44;
  ctx.fillStyle = '#777';
  ctx.font = '14px sans-serif';
  ctx.fillText('Press B or Esc to close the market.', x + 28, rowY);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 10, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, 290, 150, 700, 420, 20);
  ctx.fill();
  ctx.fillStyle = '#5a3a1e';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunnybrook Farm', 640, 230);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#333';
  ctx.fillText('Till the soil. Plant the seeds. Water, harvest, sell —', 640, 280);
  ctx.fillText('and grow the cosiest farm in the valley.', 640, 310);
  ctx.font = '17px sans-serif';
  ctx.fillText('Move: WASD / Arrows · Use tool: Space or Click', 640, 360);
  ctx.fillText('Tools: 1 Hoe · 2 Seeds · 3 Water · 4 Sickle · 5 Feed', 640, 388);
  ctx.fillText('Change seed: C · Shop: B · Sleep (next day): Enter', 640, 416);
  ctx.fillText('Feed the hens and the cow — they pay you back in eggs and milk.', 640, 444);
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press Enter or Click to start', 640, 500);
  ctx.fillStyle = '#777';
  ctx.font = '15px sans-serif';
  const saved = (() => { try { return !!localStorage.getItem('sunnybrook-save'); } catch { return false; } })();
  if (saved) ctx.fillText('Press L to continue your saved farm', 640, 532);
  ctx.textAlign = 'left';
}

function drawGround(ctx, state) {
  ctx.fillStyle = SEASON_COLORS[state.season];
  ctx.fillRect(0, FIELD.y - 20, VIEW.width, FIELD.rows * FIELD.tile + 58);
  ctx.fillStyle = '#6b8f3e';
  ctx.fillRect(0, FIELD.y - 20, VIEW.width, 6);
}

export function render(ctx, state) {
  skyGradient(ctx, state);
  drawSun(ctx, state);
  drawClouds(ctx, state);
  drawGround(ctx, state);
  drawFarmhouse(ctx);
  drawPond(ctx);
  drawCoop(ctx);
  drawField(ctx, state);
  drawAnimals(ctx, state);
  drawFarmer(ctx, state);
  drawHud(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(20,30,10,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Season complete!', 640, 360);
    ctx.font = '20px sans-serif';
    ctx.fillText(`You earned ${state.stats.earned} gold in ${state.stats.daysPlayed} days.`, 640, 410);
    ctx.fillText('Press R to start a new farm.', 640, 450);
    ctx.textAlign = 'left';
  }
}
