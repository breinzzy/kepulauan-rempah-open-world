// EMBER VALE HUD: quest tracker with the giver's face, town chart of the five
// districts, purse and gear, festival clock — plus NPC dialog and the season
// chronicle debrief with townsfolk stamps.

import { DISTRICTS, GEAR, VALE, districtById, districtCentre, npcById } from './emberValeWorld.js';
import { nextQuest, questTargetCount, heroDistrict, chronicleTotals } from './questSeasonEconomy.js';
import { drawMerchantPortrait } from './merchantPortraits.js';

const W = 1280, H = 720;
const INK = '#2b180a';
const PAPER = 'rgba(253,246,227,.96)';
const GOLD = '#f7b731';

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

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || PAPER;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(43,24,10,.85)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || INK;
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

export function drawValeHud(ctx, state, t) {
  drawTopBar(ctx, state);
  drawQuestTracker(ctx, state);
  drawTownChart(ctx, state);
  drawPurseGear(ctx, state);
  drawControls(ctx, state);
  if (state.wolves) drawWarning(ctx, 'WOLVES ON THE ROAD', 'ember eyes in the dusk — outrun them or lose 35 coins');
  if (state.wraith) drawWarning(ctx, 'THE EMBER WRAITH', 'ring the Ember Bell — press E at the tower');
  if (state.messageTimer > 0) drawToast(ctx, state.message);
  if (state.mode === 'dialog' && state.talkNpc) drawDialog(ctx, state);
}

function drawTopBar(ctx, state) {
  panel(ctx, 330, 12, 620, 64, 'rgba(43,24,10,.92)');
  text(ctx, 'EMBER VALE', 640, 42, 30, '#ffe9a8', 900, 'center');
  text(ctx,
    `Day ${state.day} of ${VALE.festivalDays} · lantern festival ${state.festivalNight ? 'TONIGHT' : 'approaches'} · ` +
    `${state.coins} coins · quests ${state.ledger.length}/12`,
    640, 66, 18, '#ffd9b0', 700, 'center');
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  roundRect(ctx, 370, 82, 540, 7, 4); ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, 370, 82, 540 * ((state.day - 1 + state.dayClock / VALE.daySeconds) / VALE.festivalDays), 7, 4);
  ctx.fill();
}

function drawQuestTracker(ctx, state) {
  const q = state.activeQuest;
  panel(ctx, 14, 12, 310, q ? 186 : 132);
  if (q) {
    const giver = npcById(q.from);
    drawMerchantPortrait(ctx, 58, 62, 76, giver);
    text(ctx, `QUEST ${q.n} OF 12`, 104, 40, 17, '#922b21', 900);
    text(ctx, giver.name, 104, 64, 18, INK, 800);
    text(ctx, q.task, 28, 118, 19, INK, 800);
    text(ctx, `→ ${districtById(q.to).name} · ${state.questProgress}/${questTargetCount(q)} done`,
      28, 144, 17, '#935116', 800);
    const daysLeft = q.deadlineDay - state.day;
    text(ctx, `reward ${q.pay} coins · due day ${q.deadlineDay} (${daysLeft} left)`,
      28, 170, 16, daysLeft <= 0 ? '#c0392b' : INK, 700);
  } else {
    const next = nextQuest(state);
    text(ctx, next ? 'QUEST BOARD' : 'ALL 12 QUESTS DONE', 28, 42, 18, '#922b21', 900);
    if (next) {
      const giver = npcById(next.from);
      drawMerchantPortrait(ctx, 58, 96, 68, giver);
      text(ctx, `Quest ${next.n}: ${next.task}`, 104, 84, 17, INK, 800);
      text(ctx, `ask ${giver.name}`, 104, 108, 16, '#935116', 700);
      text(ctx, 'press C near them to accept', 28, 148 - 24, 15, '#5d6d7e', 700);
    } else {
      text(ctx, 'The chronicle is ready.', 28, 74, 17, INK, 700);
    }
  }
}

function drawTownChart(ctx, state) {
  const x = W - 244, y = 12, size = 230;
  panel(ctx, x, y, size, size + 34, 'rgba(43,24,10,.92)');
  text(ctx, 'CHART OF THE FIVE DISTRICTS', x + size / 2, y + 26, 15, '#ffe9a8', 900, 'center');
  const mapY = y + 34, mapH = size - 8;
  ctx.save();
  roundRect(ctx, x + 8, mapY, size - 16, mapH, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, mapY, 0, mapY + mapH);
  grad.addColorStop(0, '#7a5a34'); grad.addColorStop(1, '#543d22');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 8, mapY, size - 16, mapH);
  const scale = (size - 36) / 2500;
  const cx = x + size / 2, cy = mapY + mapH / 2;
  const px = (wx) => cx + wx * scale;
  const py = (wz) => cy + wz * scale;
  ctx.strokeStyle = 'rgba(255,233,168,.5)';
  ctx.lineWidth = 3;
  for (const d of DISTRICTS.slice(1)) {
    const c = districtCentre(d);
    ctx.beginPath(); ctx.moveTo(px(0), py(0)); ctx.lineTo(px(c.x), py(c.z)); ctx.stroke();
  }
  const q = state.activeQuest;
  if (q) {
    const c = districtCentre(districtById(q.to));
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(px(state.hero.x), py(state.hero.z));
    ctx.lineTo(px(c.x), py(c.z));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const d of DISTRICTS) {
    const c = districtCentre(d);
    ctx.fillStyle = q && q.to === d.id ? GOLD : '#fdf6e3';
    ctx.beginPath(); ctx.arc(px(c.x), py(c.z), q && q.to === d.id ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b180a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, d.short, px(c.x), py(c.z) - 14, 12, '#ffe9a8', 900, 'center');
  }
  // Hero arrow.
  ctx.save();
  ctx.translate(px(state.hero.x), py(state.hero.z));
  ctx.rotate(state.hero.heading + Math.PI / 2);
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(8, 9); ctx.lineTo(-8, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawPurseGear(ctx, state) {
  panel(ctx, 14, 212, 310, 150);
  text(ctx, 'PURSE & GEAR', 28, 242, 18, '#922b21', 900);
  text(ctx, `${state.coins} coins`, 310, 242, 19, INK, 900, 'right');
  GEAR.forEach((g, i) => {
    const y = 272 + i * 30;
    const owned = !!state.gear[g.id];
    text(ctx, owned ? '✓' : '·', 30, y, 18, owned ? '#1e8449' : INK, 900);
    text(ctx, g.name, 52, y, 17, INK, 700);
    text(ctx, owned ? 'fitted' : `${g.cost}c`, 310, y, 16, owned ? '#1e8449' : '#935116', 800, 'right');
  });
  text(ctx, `standing in ${districtById(heroDistrict(state)).name}`, 28, 352, 15, '#5d6d7e', 700);
}

function drawControls(ctx, state) {
  panel(ctx, 330, H - 52, 620, 40, 'rgba(43,24,10,.88)');
  text(ctx, 'WASD walk · Shift run · mouse drag look · E work/talk · C accept quest · U fit gear',
    640, H - 26, 16, '#ffd9b0', 700, 'center');
}

function drawWarning(ctx, title, sub) {
  panel(ctx, 390, 196, 500, 76, 'rgba(120,20,10,.94)');
  text(ctx, `⚠ ${title}`, 640, 228, 24, '#ffe9a8', 900, 'center');
  text(ctx, sub, 640, 256, 16, '#ffd9b0', 700, 'center');
}

function drawToast(ctx, message) {
  panel(ctx, 290, H - 112, 700, 46, 'rgba(43,24,10,.92)');
  text(ctx, message, 640, H - 83, 18, '#ffe9a8', 700, 'center');
}

function drawDialog(ctx, state) {
  const npc = npcById(state.talkNpc);
  const q = nextQuest(state);
  panel(ctx, 240, 452, 800, 196);
  drawMerchantPortrait(ctx, 330, 550, 130, npc);
  text(ctx, npc.name, 420, 508, 27, INK, 900);
  text(ctx, `${npc.title} · ${districtById(npc.district).name}`, 420, 536, 17, '#935116', 700);
  if (q && q.from === npc.id && !state.activeQuest) {
    text(ctx, `“${q.line}”`, 420, 576, 19, INK, 700);
    text(ctx, `Quest ${q.n}: ${q.task} → ${districtById(q.to).name} · reward ${q.pay} coins`,
      420, 606, 17, '#922b21', 800);
    text(ctx, 'C accept · E close', 420, 634, 16, '#5d6d7e', 700);
  } else if (state.activeQuest) {
    text(ctx, `“${state.activeQuest.task} — ${districtById(state.activeQuest.to).name} is waiting.”`,
      420, 576, 19, INK, 700);
    text(ctx, 'E close', 420, 634, 16, '#5d6d7e', 700);
  } else {
    text(ctx, '“The festival lamps are lit because of you.”', 420, 576, 19, INK, 700);
    text(ctx, 'E close', 420, 634, 16, '#5d6d7e', 700);
  }
}

export function drawChronicle(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2c3550');
  grad.addColorStop(0.6, '#7a4a3a');
  grad.addColorStop(1, '#c97b4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 120, 36, 1040, 648);
  text(ctx, 'THE VALE CHRONICLE', 640, 96, 40, INK, 900, 'center');
  text(ctx, 'One lantern festival · five districts · twelve quests', 640, 128, 19, '#935116', 700, 'center');
  text(ctx, 'QUESTS CLOSED', 180, 176, 20, '#922b21', 900);
  state.ledger.forEach((r, i) => {
    const y = 208 + i * 36;
    text(ctx, `${r.n}. ${r.task}`, 180, y, 18, INK, 700);
    text(ctx, `${r.pay}c${r.onTime ? '' : ' late'}`, 560, y, 18, r.onTime ? '#1e8449' : '#c0392b', 800, 'right');
    const giver = npcById(r.from);
    ctx.strokeStyle = giver.cloth;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 590, y - 22, 168, 30, 6); ctx.stroke();
    text(ctx, r.stamp, 674, y - 2, 14, giver.cloth, 900, 'center');
  });
  const totals = chronicleTotals(state);
  const rx = 820;
  text(ctx, 'SEASON TOTALS', rx, 176, 20, '#922b21', 900);
  const rows = [
    ['Quests closed', `${state.ledger.length} of 12`],
    ['Delivered on time', `${totals.onTime}`],
    ['Quest earnings', `${totals.earned} coins`],
    ['Coins in purse', `${state.coins} coins`],
    ['Wolves driven off', `${state.wolvesDriven}`],
    ['Gear fitted', `${Object.keys(state.gear).length} of 3`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 216 + i * 40;
    text(ctx, label, rx, y, 19, INK, 700);
    text(ctx, value, 1100, y, 19, INK, 900, 'right');
  });
  text(ctx, 'TITLE EARNED', 960, 478, 17, '#922b21', 900, 'center');
  ctx.fillStyle = '#922b21';
  ctx.beginPath(); ctx.arc(960, 562, 82, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(960, 562, 82, 0, Math.PI * 2); ctx.stroke();
  const words = totals.title.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 14) { lines.push(line.trim()); line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  lines.forEach((l, i) => {
    text(ctx, l, 960, 562 + (i - (lines.length - 1) / 2) * 30 + 8, 24, '#ffe9a8', 900, 'center');
  });
  text(ctx, 'Press Enter to walk a new season', 640, 662, 17, '#5d6d7e', 700, 'center');
}
