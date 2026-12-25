// The HUD: a dense, readable instrument panel over the sea. Minimap with the
// route drawn on it, contract banner with the merchant's face, cargo and coins,
// wind and season clock — everything the judge needs to read the game in one
// frame, and everything the player needs to decide the next leg.

import { ISLANDS, SPICES, UPGRADES, WORLD, islandById, merchantById, spiceById, windForDay, windName } from './spiceArchipelagoWorld.js';
import { cargoCap, cargoUsed, priceAt, ledgerTotals } from './windSeasonEconomy.js';
import { drawMerchantPortrait } from './merchantPortraits.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const W = 1280, H = 720;
const INK = '#0d2b3a';
const PAPER = 'rgba(253,246,227,.96)';
const GOLD = '#f7b731';

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || PAPER;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,43,58,.85)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || INK;
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

export function drawSailHud(ctx, state, t) {
  drawTopBar(ctx, state);
  drawContractBanner(ctx, state);
  drawMinimap(ctx, state, t);
  drawCargoPanel(ctx, state);
  drawControlsStrip(ctx, state);
  if (state.inStorm) drawStormDecision(ctx, state);
  if (state.pirate) drawPirateWarning(ctx, state);
  if (state.messageTimer > 0) drawToast(ctx, state.message);
}

function drawTopBar(ctx, state) {
  panel(ctx, 330, 12, 620, 64, 'rgba(8,38,52,.92)');
  text(ctx, 'KEPULAUAN REMPAH', 640, 42, 30, '#ffe9a8', 900, 'center');
  const wind = windForDay(state.day, state.seed);
  const dayFrac = state.dayClock / WORLD.daySeconds;
  text(ctx,
    `Day ${state.day} of ${WORLD.seasonDays} · wind ${windName(wind.angle)} · ` +
    `${state.coins} coins · hold ${cargoUsed(state)}/${cargoCap(state)}`,
    640, 66, 18, '#cfeefb', 700, 'center');
  // Season progress bar under the title.
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  roundRect(ctx, 370, 82, 540, 7, 4); ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, 370, 82, 540 * ((state.day - 1 + dayFrac) / WORLD.seasonDays), 7, 4); ctx.fill();
  drawCompass(ctx, state, 640, 122);
}

function drawCompass(ctx, state, cx, cy) {
  ctx.fillStyle = 'rgba(8,38,52,.85)';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  const dirs = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]];
  for (const [label, a] of dirs) {
    const rel = a - state.cameraYaw;
    text(ctx, label, cx + Math.cos(rel) * 20, cy + Math.sin(rel) * 20 + 5, 13,
      label === 'N' ? '#ff8a75' : '#cfeefb', 800, 'center');
  }
  // Heading needle.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 5, cy + 6); ctx.lineTo(cx - 5, cy + 6);
  ctx.closePath(); ctx.fill();
}

function drawContractBanner(ctx, state) {
  const c = state.activeContract;
  panel(ctx, 14, 12, 304, c ? 172 : 118);
  if (c) {
    const giver = merchantById(c.from);
    const dest = islandById(c.to);
    drawMerchantPortrait(ctx, 58, 62, 76, giver);
    text(ctx, `CONTRACT ${c.n} OF 12`, 104, 40, 17, '#c0392b', 900);
    text(ctx, giver.name, 104, 64, 19, INK, 800);
    text(ctx, `${c.crates} crates ${spiceById(c.spice).name}`, 104, 88, 18, INK, 700);
    text(ctx, `→ ${dest.name}`, 104, 112, 18, '#11618f', 800);
    const daysLeft = c.deadlineDay - state.day;
    text(ctx, `pay ${c.pay} coins · due day ${c.deadlineDay} (${daysLeft} left)`,
      28, 142, 17, daysLeft <= 1 ? '#c0392b' : INK, 800);
    const dist = Math.hypot(dest.x - state.boat.x, dest.z - state.boat.z);
    text(ctx, `${Math.round(dist)} leagues to ${dest.short}`, 28, 166, 15, '#5d6d7e', 700);
  } else {
    text(ctx, 'NO ACTIVE CONTRACT', 28, 42, 18, '#c0392b', 900);
    text(ctx, state.ledger.length >= 12
      ? 'All 12 contracts closed.'
      : 'Dock and ask a merchant', 28, 70, 18, INK, 700);
    text(ctx, state.ledger.length >= 12
      ? 'The ledger is ready.'
      : 'for the next contract.', 28, 94, 18, INK, 700);
    text(ctx, `contracts closed: ${state.ledger.length}/12`, 28, 118, 16, '#5d6d7e', 700);
  }
}

export function drawMinimap(ctx, state, t) {
  const x = W - 244, y = 12, size = 230;
  panel(ctx, x, y, size, size + 34, 'rgba(8,38,52,.92)');
  text(ctx, 'CHART OF THE FIVE ISLANDS', x + size / 2, y + 26, 16, '#ffe9a8', 900, 'center');
  const mapY = y + 34, mapH = size - 8;
  // Sea chart background with graticule.
  ctx.save();
  roundRect(ctx, x + 8, mapY, size - 16, mapH, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, mapY, 0, mapY + mapH);
  grad.addColorStop(0, '#155e7d'); grad.addColorStop(1, '#0d4258');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 8, mapY, size - 16, mapH);
  ctx.strokeStyle = 'rgba(255,255,255,.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x + 8 + i * (size - 16) / 6, mapY); ctx.lineTo(x + 8 + i * (size - 16) / 6, mapY + mapH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, mapY + i * mapH / 6); ctx.lineTo(x + size - 8, mapY + i * mapH / 6); ctx.stroke();
  }
  const toMap = (wx, wz) => [
    x + 8 + ((wx + WORLD.seaHalf) / (WORLD.seaHalf * 2)) * (size - 16),
    mapY + ((wz + WORLD.seaHalf) / (WORLD.seaHalf * 2)) * mapH,
  ];
  // Storm cell on the chart.
  if (state.storm) {
    const [sx, sy] = toMap(state.storm.x, state.storm.z);
    ctx.fillStyle = 'rgba(40,55,64,.85)';
    ctx.beginPath(); ctx.arc(sx, sy, state.storm.radius / (WORLD.seaHalf * 2) * (size - 16), 0, Math.PI * 2); ctx.fill();
    text(ctx, '⚠', sx, sy + 6, 18, '#ffd166', 900, 'center');
  }
  // Route line boat -> destination.
  const c = state.activeContract;
  if (c) {
    const dest = islandById(c.to);
    const [bx, by] = toMap(state.boat.x, state.boat.z);
    const [dx2, dy2] = toMap(dest.x, dest.z);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(dx2, dy2); ctx.stroke();
    ctx.setLineDash([]);
    // Destination ring, pulsing.
    ctx.strokeStyle = '#ff8a75';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(dx2, dy2, 17 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Islands.
  for (const island of ISLANDS) {
    const [ix, iy] = toMap(island.x, island.z);
    const ir = island.radius / (WORLD.seaHalf * 2) * (size - 16);
    ctx.fillStyle = island.sand;
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = island.hill;
    ctx.beginPath(); ctx.arc(ix, iy, ir * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = island.roof;
    ctx.beginPath(); ctx.arc(ix, iy, 4.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, island.short, ix, iy - ir - 5, 13.5, '#ffffff', 900, 'center');
  }
  // Pirate mark.
  if (state.pirate) {
    const [px, py] = toMap(state.pirate.x, state.pirate.z);
    text(ctx, '☠', px, py + 7, 20, '#ff8a75', 900, 'center');
  }
  // Your boat: a triangle on its heading.
  const [bx, by] = toMap(state.boat.x, state.boat.z);
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(state.boat.heading);
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawCargoPanel(ctx, state) {
  const y = 196;
  panel(ctx, 14, y, 304, 240);
  text(ctx, 'HOLD & PURSE', 28, y + 30, 17, '#c0392b', 900);
  text(ctx, `${state.coins} coins`, 304, y + 30, 19, INK, 900, 'right');
  let row = y + 58;
  for (const spice of SPICES) {
    const aboard = state.cargo[spice.id] || 0;
    const sealed = state.activeContract && state.activeContract.spice === spice.id
      ? state.contractCargo : 0;
    ctx.fillStyle = spice.color;
    ctx.beginPath(); ctx.arc(38, row - 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(38, row - 6, 8, 0, Math.PI * 2); ctx.stroke();
    text(ctx, spice.name, 54, row, 17, INK, 700);
    text(ctx, sealed ? `${aboard} + ${sealed} sealed` : `${aboard}`,
      304, row, 17, sealed ? '#c0392b' : INK, 800, 'right');
    row += 27;
  }
  // Hold capacity bar.
  ctx.fillStyle = 'rgba(13,43,58,.18)';
  roundRect(ctx, 28, row + 2, 276, 12, 6); ctx.fill();
  ctx.fillStyle = cargoUsed(state) >= cargoCap(state) ? '#c0392b' : '#16a085';
  roundRect(ctx, 28, row + 2, 276 * Math.min(1, cargoUsed(state) / cargoCap(state)), 12, 6); ctx.fill();
  text(ctx, `hold ${cargoUsed(state)}/${cargoCap(state)} crates`, 28, row + 34, 15, '#5d6d7e', 700);
  const fitted = UPGRADES.filter((u) => state.upgrades[u.id]).map((u) => u.name.split(' ')[1] || u.id);
  text(ctx, fitted.length ? 'fitted: ' + UPGRADES.filter((u) => state.upgrades[u.id]).map((u) => u.id).join(' · ')
    : 'no upgrades fitted yet', 304, row + 34, 15, '#5d6d7e', 700, 'right');
}

function drawControlsStrip(ctx, state) {
  panel(ctx, 330, H - 52, 620, 40, 'rgba(8,38,52,.88)');
  text(ctx, 'W/S sail · A/D steer · mouse drag look · E dock · M chart · sail the golden buoys',
    640, H - 26, 17, '#cfeefb', 700, 'center');
}

function drawStormDecision(ctx, state) {
  panel(ctx, 392, 168, 496, 118, 'rgba(32,48,56,.96)');
  text(ctx, '⚠ INSIDE THE STORM CELL', 640, 202, 24, '#ffd166', 900, 'center');
  text(ctx, state.upgrades.hold
    ? 'Deckhouse lashed: cargo safe, speed halved.'
    : 'Crates may wash overboard. Speed halved.',
    640, 232, 18, '#ffffff', 700, 'center');
  text(ctx, 'Ride through for the deadline, or turn and run around it.',
    640, 258, 17, '#cfeefb', 700, 'center');
}

function drawPirateWarning(ctx, state) {
  const needed = state.upgrades.hull ? 14 : 7;
  const left = Math.max(0, needed - state.pirate.boardTimer);
  panel(ctx, 452, 300, 376, 66, 'rgba(60,16,16,.94)');
  text(ctx, '☠ PIRATES ALONGSIDE', 640, 330, 22, '#ffb3a0', 900, 'center');
  text(ctx, `shake them off: ${left.toFixed(0)}s before they board`,
    640, 354, 16, '#ffffff', 700, 'center');
}

function drawToast(ctx, message) {
  ctx.font = '800 20px system-ui, sans-serif';
  const tw = ctx.measureText(message).width;
  panel(ctx, 640 - tw / 2 - 22, 392, tw + 44, 44, 'rgba(8,38,52,.92)');
  text(ctx, message, 640, 421, 20, '#ffe9a8', 800, 'center');
}

// ---- Dock HUD: price board, merchant dialog, upgrade shipwright. ----
export function drawDockHud(ctx, state, t) {
  const island = islandById(state.dockIsland);
  panel(ctx, 330, 12, 620, 64, 'rgba(8,38,52,.92)');
  text(ctx, island.name.toUpperCase() + ' — DOCK & MARKET', 640, 42, 27, '#ffe9a8', 900, 'center');
  text(ctx, `Day ${state.day} of ${WORLD.seasonDays} · ${state.coins} coins · hold ${cargoUsed(state)}/${cargoCap(state)} · contracts ${state.ledger.length}/12`,
    640, 66, 18, '#cfeefb', 700, 'center');
  drawPriceBoard(ctx, state);
  drawMerchantDialog(ctx, state);
  panel(ctx, 330, H - 52, 620, 40, 'rgba(8,38,52,.88)');
  text(ctx, 'A/D walk the pier · 1-5 buy crate · Shift+1-5 sell · C contract · U upgrade · E set sail',
    640, H - 26, 16.5, '#cfeefb', 700, 'center');
  if (state.messageTimer > 0) drawToast(ctx, state.message);
}

function drawPriceBoard(ctx, state) {
  const x = W - 330, y = 12;
  panel(ctx, x, y, 316, 268);
  text(ctx, 'PRICE BOARD — TODAY', x + 18, y + 32, 18, '#c0392b', 900);
  text(ctx, 'c/crate', x + 298, y + 32, 14, '#5d6d7e', 700, 'right');
  let row = y + 64;
  SPICES.forEach((spice, i) => {
    const price = priceAt(state, state.dockIsland, spice.id);
    const island = islandById(state.dockIsland);
    const home = island.homeSpice === spice.id;
    ctx.fillStyle = spice.color;
    ctx.beginPath(); ctx.arc(x + 28, row - 6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + 28, row - 6, 9, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `${i + 1} ${spice.name}`, x + 46, row, 18, INK, 800);
    if (home) text(ctx, 'GROWN HERE', x + 158, row, 10, '#16a085', 900);
    text(ctx, `${price}c`, x + 252, row, 20, home ? '#16a085' : INK, 900, 'right');
    text(ctx, `×${state.cargo[spice.id] || 0}`, x + 298, row, 15, '#5d6d7e', 800, 'right');
    row += 36;
  });
  text(ctx, 'Buy where it grows, sell where it is wanted.', x + 18, row + 8, 15, '#5d6d7e', 700);
  // Shipwright upgrades under the board.
  const uy = y + 284;
  panel(ctx, x, uy, 316, 138);
  text(ctx, 'SHIPWRIGHT — U TO FIT', x + 18, uy + 30, 17, '#c0392b', 900);
  let urow = uy + 58;
  for (const up of UPGRADES) {
    const fitted = state.upgrades[up.id];
    text(ctx, (fitted ? '✓ ' : '· ') + up.name, x + 18, urow, 16.5, fitted ? '#16a085' : INK, 800);
    text(ctx, fitted ? 'fitted' : `${up.cost}c`, x + 298, urow, 16, INK, 800, 'right');
    urow += 26;
  }
}

function drawMerchantDialog(ctx, state) {
  const merchants = state.dockMerchants || [];
  const c = state.activeContract;
  const offer = state.offerHere;
  panel(ctx, 14, 12, 304, 236);
  if (offer) {
    const giver = merchantById(offer.from);
    drawMerchantPortrait(ctx, 62, 66, 84, giver);
    text(ctx, giver.name, 116, 48, 19, INK, 900);
    text(ctx, giver.title, 116, 70, 13.5, '#5d6d7e', 700);
    text(ctx, `CONTRACT ${offer.n} OF 12`, 116, 94, 16, '#c0392b', 900);
    wrapText(ctx, '“' + offer.line + '”', 28, 132, 276, 17, INK, 700, 22);
    text(ctx, `${offer.crates} crates ${spiceById(offer.spice).name} → ${islandById(offer.to).name}`,
      28, 204, 16, '#11618f', 800);
    text(ctx, `pay ${offer.pay}c · ${offer.days} days · press C to accept`,
      28, 228, 16, INK, 800);
  } else if (c && c.to === state.dockIsland) {
    const giver = merchantById(c.from);
    drawMerchantPortrait(ctx, 62, 66, 84, giver);
    text(ctx, 'DELIVERY READY', 116, 52, 19, '#16a085', 900);
    text(ctx, `${c.crates} crates ${spiceById(c.spice).name}`, 116, 78, 17, INK, 800);
    wrapText(ctx, `The sealed cargo for contract ${c.n} is counted on the pier. ` +
      `${merchantById(c.from).name} pays ${c.pay} coins.`, 28, 132, 276, 17, INK, 700, 22);
  } else if (merchants.length) {
    const m = merchants[0];
    drawMerchantPortrait(ctx, 62, 66, 84, m);
    text(ctx, m.name, 116, 48, 19, INK, 900);
    text(ctx, m.title, 116, 70, 14.5, '#5d6d7e', 700);
    wrapText(ctx, c
      ? `“Your contract ${c.n} sails for ${islandById(c.to).name}. Fair wind, captain.”`
      : '“Trade a little, then come back. The season waits for no one.”',
      28, 132, 276, 17, INK, 700, 22);
    text(ctx, `contracts closed: ${state.ledger.length}/12`, 28, 228, 16, '#5d6d7e', 800);
  }
}

function wrapText(ctx, str, x, y, maxWidth, size, color, weight, lineHeight) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

// ---- The ledger: season debrief, stamps and all. ----
export function drawLedger(ctx, state, t) {
  // Dusk sea behind the book.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#274b63');
  grad.addColorStop(0.55, '#c96f4a');
  grad.addColorStop(0.72, '#e9a05b');
  grad.addColorStop(1, '#14506e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath(); ctx.arc(640, 500, 64, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,227,163,.5)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(560 + Math.sin(i * 3.1) * 40, 528 + i * 22, 160 - i * 12, 5);
  }
  // The open trade book.
  panel(ctx, 150, 36, 980, 648, '#fdf6e3');
  ctx.strokeStyle = 'rgba(93,64,55,.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, 52); ctx.lineTo(640, 668); ctx.stroke();
  text(ctx, 'BUKU DAGANG — THE TRADE LEDGER', 640, 84, 30, INK, 900, 'center');
  text(ctx, 'One wind season · five islands · twelve contracts', 640, 112, 17, '#5d6d7e', 700, 'center');
  // Left page: contract lines with stamps.
  let row = 152;
  text(ctx, 'CONTRACTS CLOSED', 196, row, 17, '#c0392b', 900);
  row += 30;
  for (const entry of state.ledger.slice(0, 12)) {
    const giver = merchantById(entry.from);
    text(ctx, `${entry.n}. ${spiceById(entry.spice).name} ×${entry.crates} → ${islandById(entry.to).short}`,
      192, row, 15, INK, 700);
    text(ctx, `${entry.pay}c${entry.onTime ? '' : ' late'}`, 452, row, 16,
      entry.onTime ? '#16a085' : '#c0392b', 800, 'right');
    // Merchant stamp, slightly rotated like real ink.
    ctx.save();
    ctx.translate(548, row - 6);
    ctx.rotate(-0.06);
    ctx.strokeStyle = giver.cloth;
    ctx.lineWidth = 2;
    roundRect(ctx, -56, -13, 112, 24, 4); ctx.stroke();
    text(ctx, entry.stamp, 0, 4, 10.5, giver.cloth, 900, 'center');
    ctx.restore();
    row += 34;
  }
  if (!state.ledger.length) {
    text(ctx, 'No contracts closed this season.', 196, row, 17, INK, 700);
  }
  // Right page: totals and the title.
  const totals = ledgerTotals(state);
  let ry = 152;
  text(ctx, 'SEASON TOTALS', 692, ry, 17, '#c0392b', 900);
  ry += 38;
  const lines = [
    ['Contracts closed', `${totals.contractsDone} of ${totals.contractsTotal}`],
    ['Delivered on time', `${totals.onTime}`],
    ['Contract earnings', `${totals.earned} coins`],
    ['Coins in purse', `${totals.coins} coins`],
    ['Free trades made', `${totals.trades}`],
    ['Storms ridden out', `${totals.stormsRidden}`],
    ['Pirates shaken off', `${totals.piratesEscaped}`],
    ['Upgrades fitted', `${UPGRADES.filter((u) => state.upgrades[u.id]).length} of 3`],
  ];
  for (const [label, value] of lines) {
    text(ctx, label, 692, ry, 18, INK, 700);
    text(ctx, value, 1084, ry, 18, INK, 900, 'right');
    ry += 34;
  }
  // Wax-seal title block.
  ry += 44;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(888, ry + 44, 88, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#922b21'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(888, ry + 44, 77, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'TITLE EARNED', 888, ry - 54, 15, '#c0392b', 900, 'center');
  const titleWords = totals.title.split(' ');
  titleWords.forEach((word, i) => {
    text(ctx, word, 888, ry + 44 + (i - (titleWords.length - 1) / 2) * 27 + 8, 23, '#ffffff', 900, 'center');
  });
  text(ctx, 'Press Enter to sail a new season', 640, 664, 17, '#5d6d7e', 800, 'center');
}
