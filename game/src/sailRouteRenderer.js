// The renderer: a hand-rolled perspective sea. The camera rides behind the
// boat, islands rise as layered hills with their landmark on top, the contract
// route is a ribbon of golden buoys on the water, and every screenshot is a
// real frame of this code — nothing is composited, nothing is borrowed.

import { ISLANDS, islandById, merchantById, spiceById } from './spiceArchipelagoWorld.js';
import { drawCaptainFigure, drawDockFigure } from './merchantPortraits.js';

const W = 1280, H = 720, HORIZON = 300, FOCAL = 760, CAM_H = 150;

function project(state, x, z, lift) {
  const dx = x - state.boat.x, dz = z - state.boat.z;
  const cy = Math.cos(state.cameraYaw), sy = Math.sin(state.cameraYaw);
  const forward = dx * cy + dz * sy;
  const right = -dx * sy + dz * cy;
  if (forward < 30) return null;
  const scale = FOCAL / forward;
  return {
    x: W / 2 + right * scale,
    y: HORIZON + (CAM_H - (lift || 0)) * scale,
    scale, forward,
  };
}

function hash(n) {
  let h = (n * 2654435761) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return (h % 10000) / 10000;
}

export function renderSailScene(ctx, state, t) {
  const stormy = state.inStorm;
  // Sky: bright morning, or the green-grey of storm water.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  if (stormy) { sky.addColorStop(0, '#39505e'); sky.addColorStop(1, '#7d929c'); }
  else { sky.addColorStop(0, '#3d9bd6'); sky.addColorStop(0.7, '#8fd0ee'); sky.addColorStop(1, '#d9f2fb'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 60);
  if (!stormy) {
    // Sun with a warm halo, high and oversized — morning in the archipelago.
    const sunX = W * 0.78, sunY = 92;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
    halo.addColorStop(0, 'rgba(255,236,170,.95)');
    halo.addColorStop(0.35, 'rgba(255,220,130,.45)');
    halo.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fill();
  }
  drawClouds(ctx, state, t, stormy);
  drawBirds(ctx, t, stormy);

  // Sea.
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  if (stormy) { sea.addColorStop(0, '#2c4a56'); sea.addColorStop(1, '#17323d'); }
  else { sea.addColorStop(0, '#2fa8c9'); sea.addColorStop(0.45, '#1d86b4'); sea.addColorStop(1, '#11618f'); }
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  drawWaveSparkle(ctx, state, t, stormy);
  drawRouteBuoys(ctx, state, t);
  drawStormCell(ctx, state, t);

  // Islands far to near so nearer land overlaps farther land.
  const sorted = [...ISLANDS].sort((a, b) =>
    dist2(state, b) - dist2(state, a));
  for (const island of sorted) drawIsland(ctx, state, island, t);

  if (state.pirate) drawPirateBoat(ctx, state, t);
  drawOwnBoat(ctx, state, t);
  if (stormy) drawRain(ctx, t);
}

function dist2(state, island) {
  const dx = island.x - state.boat.x, dz = island.z - state.boat.z;
  return dx * dx + dz * dz;
}

function drawClouds(ctx, state, t, stormy) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const drift = (hash(i * 7 + 1) * 1600 + t * (4 + i)) % 1700 - 200;
    const y = 34 + hash(i * 13 + 2) * 104;
    const s = 0.55 + hash(i * 17 + 3) * 0.8;
    ctx.fillStyle = stormy ? 'rgba(52,66,74,.92)' : 'rgba(255,255,255,.92)';
    puff(ctx, drift, y, 46 * s);
    puff(ctx, drift + 52 * s, y + 8 * s, 36 * s);
    puff(ctx, drift - 52 * s, y + 10 * s, 32 * s);
    if (stormy) {
      ctx.fillStyle = 'rgba(30,40,46,.9)';
      puff(ctx, drift + 10, y + 22 * s, 40 * s);
    }
  }
  ctx.restore();
}

function puff(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBirds(ctx, t, stormy) {
  if (stormy) return;
  ctx.strokeStyle = 'rgba(20,50,70,.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = ((hash(i * 31) * 1400 + t * 26) % 1500) - 100;
    const y = 90 + hash(i * 37) * 130 + Math.sin(t * 2 + i) * 6;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - flap);
    ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 13, y - flap);
    ctx.stroke();
  }
}

function drawWaveSparkle(ctx, state, t, stormy) {
  // A deterministic grid of wave caps on the sea plane, projected. The grid is
  // anchored to the world so waves stream past as the boat moves.
  const step = 150;
  const gx = Math.floor(state.boat.x / step), gz = Math.floor(state.boat.z / step);
  ctx.lineCap = 'round';
  for (let i = -14; i <= 14; i++) {
    for (let j = -2; j <= 16; j++) {
      const wx = (gx + i) * step + hash((gx + i) * 131 + (gz + j) * 17) * 90;
      const wz = (gz + j) * step + hash((gx + i) * 57 + (gz + j) * 91) * 90;
      const p = project(state, wx, wz, 0);
      if (!p || p.x < -60 || p.x > W + 60 || p.y > H + 20) continue;
      const w = Math.max(3, 34 * p.scale);
      const bob = Math.sin(t * 2.4 + wx * 0.01 + wz * 0.013) * 2.2 * p.scale * 10;
      ctx.strokeStyle = stormy ? 'rgba(190,220,228,.5)' : 'rgba(255,255,255,.55)';
      ctx.lineWidth = Math.max(1, 2.6 * p.scale);
      ctx.beginPath();
      ctx.moveTo(p.x - w / 2, p.y + bob);
      ctx.quadraticCurveTo(p.x, p.y - w * 0.16 + bob, p.x + w / 2, p.y + bob);
      ctx.stroke();
    }
  }
}

// The contract route as golden buoys: a dotted ribbon from the boat toward the
// destination island, so the task is readable in the water itself.
function drawRouteBuoys(ctx, state, t) {
  const c = state.activeContract;
  if (!c) return;
  const dest = islandById(c.to);
  const dx = dest.x - state.boat.x, dz = dest.z - state.boat.z;
  const dist = Math.hypot(dx, dz);
  const n = Math.min(26, Math.floor(dist / 170));
  for (let i = 1; i <= n; i++) {
    const f = i / (n + 1);
    const bx = state.boat.x + dx * f, bz = state.boat.z + dz * f;
    const p = project(state, bx, bz, 0);
    if (!p || p.x < -40 || p.x > W + 40) continue;
    const r = Math.max(2.5, 13 * p.scale);
    const bob = Math.sin(t * 3 + i * 1.3) * r * 0.35;
    ctx.fillStyle = '#f7b731';
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(p.x, p.y + bob - r * 0.55, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = Math.max(1, r * 0.22);
    ctx.beginPath(); ctx.ellipse(p.x, p.y + bob + r * 0.8, r * 1.5, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawStormCell(ctx, state, t) {
  const s = state.storm;
  if (!s) return;
  const p = project(state, s.x, s.z, 0);
  if (!p) return;
  const r = s.radius * p.scale;
  if (r < 8) return;
  // Dark water disc, towering cloud, rain shaft, whitecaps.
  ctx.fillStyle = 'rgba(24,44,54,.55)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  const top = p.y - r * 1.15;
  ctx.fillStyle = 'rgba(46,60,68,.96)';
  puff(ctx, p.x, top, r * 0.62);
  puff(ctx, p.x - r * 0.5, top + r * 0.16, r * 0.44);
  puff(ctx, p.x + r * 0.5, top + r * 0.14, r * 0.48);
  ctx.fillStyle = 'rgba(28,38,44,.96)';
  puff(ctx, p.x, top + r * 0.30, r * 0.55);
  // Rain shaft.
  ctx.strokeStyle = 'rgba(180,210,224,.5)';
  ctx.lineWidth = Math.max(1, r * 0.012);
  for (let i = 0; i < 26; i++) {
    const rx = p.x - r * 0.7 + hash(i * 43 + Math.floor(t * 3)) * r * 1.4;
    const ry = top + r * 0.45 + hash(i * 29) * r * 0.4;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - r * 0.06, ry + r * 0.34);
    ctx.stroke();
  }
  // Lightning flicker, brief and deliberate.
  if (Math.sin(t * 0.9) > 0.965) {
    ctx.strokeStyle = '#fdf6b8';
    ctx.lineWidth = Math.max(2, r * 0.02);
    ctx.beginPath();
    let lx = p.x + r * 0.1, ly = top + r * 0.4;
    ctx.moveTo(lx, ly);
    for (let i = 0; i < 4; i++) { lx += (hash(i * 7 + Math.floor(t)) - 0.5) * r * 0.2; ly += r * 0.16; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  if (r > 60) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.min(30, r * 0.13)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STORM CELL', p.x, top - r * 0.42);
  }
}

function drawIsland(ctx, state, island, t) {
  const p = project(state, island.x, island.z, 0);
  if (!p) return;
  const s = p.scale;
  const r = island.radius * s;
  if (r < 4 || p.x < -r * 2.2 || p.x > W + r * 2.2) return;
  const baseY = p.y;
  // Sand rim and shallow-water halo.
  ctx.fillStyle = 'rgba(120,220,225,.5)';
  ctx.beginPath(); ctx.ellipse(p.x, baseY, r * 1.22, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = island.sand;
  ctx.beginPath(); ctx.ellipse(p.x, baseY, r * 1.08, r * 0.27, 0, 0, Math.PI * 2); ctx.fill();
  // Hill body: two overlapping cones so no island is a plain triangle.
  const peakH = r * (island.landmark === 'volcano' ? 1.05 : 0.78);
  ctx.fillStyle = island.hillDark;
  ctx.beginPath();
  ctx.moveTo(p.x - r * 1.02, baseY);
  ctx.quadraticCurveTo(p.x - r * 0.55, baseY - peakH * 0.72, p.x - r * 0.08, baseY - peakH);
  ctx.quadraticCurveTo(p.x + r * 0.5, baseY - peakH * 0.66, p.x + r * 1.02, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = island.hill;
  ctx.beginPath();
  ctx.moveTo(p.x - r * 0.78, baseY);
  ctx.quadraticCurveTo(p.x - r * 0.34, baseY - peakH * 0.8, p.x + r * 0.06, baseY - peakH * 0.94);
  ctx.quadraticCurveTo(p.x + r * 0.55, baseY - peakH * 0.55, p.x + r * 0.82, baseY);
  ctx.closePath(); ctx.fill();
  // Sunlit slope facet.
  ctx.fillStyle = 'rgba(255,255,220,.20)';
  ctx.beginPath();
  ctx.moveTo(p.x + r * 0.06, baseY - peakH * 0.94);
  ctx.quadraticCurveTo(p.x + r * 0.55, baseY - peakH * 0.55, p.x + r * 0.82, baseY);
  ctx.lineTo(p.x + r * 0.2, baseY);
  ctx.closePath(); ctx.fill();

  drawIslandTrees(ctx, island, p.x, baseY, r, peakH);
  drawIslandHouses(ctx, island, p.x, baseY, r);
  drawLandmark(ctx, island, p.x, baseY, r, peakH, t);
  drawIslandDock(ctx, island, p.x, baseY, r);

  // Name banner: the map in the world, readable at thumbnail size.
  if (r > 26) {
    const label = island.name.toUpperCase();
    const fs = Math.max(13, Math.min(34, r * 0.17));
    ctx.font = `800 ${fs}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const ly = baseY - peakH - fs * 1.5;
    ctx.fillStyle = 'rgba(8,38,52,.82)';
    roundRect(ctx, p.x - tw / 2 - 12, ly - fs * 0.95, tw + 24, fs * 1.45, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, ly + fs * 0.12);
    // Home-spice tag under the name.
    const tag = spiceById(island.homeSpice).name + ' island · ' + island.landmarkName;
    ctx.font = `600 ${Math.max(10, fs * 0.52)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fillText(tag, p.x, ly + fs * 0.95);
  }
}

function drawIslandTrees(ctx, island, cx, baseY, r, peakH) {
  const n = 26;
  for (let i = 0; i < n; i++) {
    const fx = (hash(i * 101 + island.x) - 0.5) * 1.5;
    const fy = hash(i * 57 + island.z);
    const tx = cx + fx * r;
    const ty = baseY - fy * peakH * 0.62 - r * 0.03;
    const th = r * (0.10 + hash(i * 71) * 0.10);
    if (th < 3) continue;
    // Palm: curved trunk, frond star.
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = Math.max(1, th * 0.07);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + th * 0.16, ty - th * 0.6, tx + th * 0.30, ty - th);
    ctx.stroke();
    ctx.strokeStyle = '#2e7d46';
    ctx.lineWidth = Math.max(1, th * 0.06);
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI * 0.95 + k * (Math.PI * 0.95 / 4);
      ctx.beginPath();
      ctx.moveTo(tx + th * 0.30, ty - th);
      ctx.quadraticCurveTo(
        tx + th * 0.30 + Math.cos(a) * th * 0.4, ty - th + Math.sin(a) * th * 0.4 - th * 0.12,
        tx + th * 0.30 + Math.cos(a) * th * 0.62, ty - th + Math.sin(a) * th * 0.55 + th * 0.16);
      ctx.stroke();
    }
  }
}

function drawIslandHouses(ctx, island, cx, baseY, r) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const fx = (hash(i * 211 + island.z) - 0.5) * 1.35;
    const hx = cx + fx * r;
    const hy = baseY - r * 0.02 - hash(i * 97) * r * 0.10;
    const hw = r * (0.13 + hash(i * 61) * 0.07);
    const hh = hw * 0.78;
    if (hw < 4) continue;
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
    ctx.fillStyle = island.roof;
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, hy - hh);
    ctx.lineTo(hx, hy - hh - hw * 0.55);
    ctx.lineTo(hx + hw * 0.62, hy - hh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(hx - hw * 0.11, hy - hh * 0.55, hw * 0.22, hh * 0.55);
    ctx.fillStyle = '#f7dc6f';
    ctx.fillRect(hx - hw * 0.36, hy - hh * 0.78, hw * 0.18, hw * 0.18);
    ctx.fillRect(hx + hw * 0.18, hy - hh * 0.78, hw * 0.18, hw * 0.18);
  }
}

function drawLandmark(ctx, island, cx, baseY, r, peakH, t) {
  const topY = baseY - peakH;
  if (island.landmark === 'lighthouse') {
    const x = cx + r * 0.52, h = r * 0.85, wdt = r * 0.13;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e74c3c' : '#ffffff';
      const y0 = baseY - (h / 5) * (i + 1), y1 = baseY - (h / 5) * i;
      const w0 = wdt * (1 - i * 0.09), w1 = wdt * (1 - (i - 1) * 0.09);
      ctx.beginPath();
      ctx.moveTo(x - w1 / 2, y1); ctx.lineTo(x + w1 / 2, y1);
      ctx.lineTo(x + w0 / 2, y0); ctx.lineTo(x - w0 / 2, y0);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(x - wdt * 0.42, baseY - h - r * 0.09, wdt * 0.84, r * 0.09);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(x, baseY - h - r * 0.045, r * 0.035, 0, Math.PI * 2); ctx.fill();
    // Rotating beam.
    const beamA = Math.sin(t * 0.7) * 0.5;
    ctx.fillStyle = 'rgba(255,240,170,.35)';
    ctx.beginPath();
    ctx.moveTo(x, baseY - h - r * 0.045);
    ctx.lineTo(x + Math.cos(beamA) * r * 1.5, baseY - h - r * 0.045 + Math.sin(beamA) * r * 0.5 - r * 0.16);
    ctx.lineTo(x + Math.cos(beamA) * r * 1.5, baseY - h - r * 0.045 + Math.sin(beamA) * r * 0.5 + r * 0.16);
    ctx.closePath(); ctx.fill();
  } else if (island.landmark === 'volcano') {
    // Crater glow and a smoke plume that never quite disperses.
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.08, topY + r * 0.02, r * 0.16, r * 0.055, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e67e22';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.08, topY + r * 0.02, r * 0.10, r * 0.034, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const f = ((t * 0.05 + i / 5) % 1);
      ctx.fillStyle = `rgba(240,240,240,${0.75 - f * 0.6})`;
      puff(ctx, cx - r * 0.08 + f * r * 0.55, topY - f * r * 0.75, r * (0.09 + f * 0.15));
    }
    // Lava rivulet down the slope.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = Math.max(1.5, r * 0.022);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.08, topY + r * 0.05);
    ctx.quadraticCurveTo(cx + r * 0.08, topY + peakH * 0.4, cx - r * 0.02, baseY - r * 0.05);
    ctx.stroke();
  } else if (island.landmark === 'fort') {
    const x = cx - r * 0.05, wdt = r * 0.62, h = r * 0.34, y = topY + peakH * 0.30;
    ctx.fillStyle = '#9a8f7d';
    ctx.fillRect(x - wdt / 2, y - h, wdt, h);
    ctx.fillStyle = '#7d7261';
    for (let i = 0; i < 6; i++) ctx.fillRect(x - wdt / 2 + i * (wdt / 6), y - h - r * 0.05, wdt / 9, r * 0.05);
    // Corner towers with cone caps and a flag.
    for (const side of [-1, 1]) {
      const tx = x + side * wdt / 2;
      ctx.fillStyle = '#8a7f6c';
      ctx.fillRect(tx - r * 0.07, y - h - r * 0.16, r * 0.14, h + r * 0.16);
      ctx.fillStyle = '#2471a3';
      ctx.beginPath();
      ctx.moveTo(tx - r * 0.10, y - h - r * 0.16);
      ctx.lineTo(tx, y - h - r * 0.34);
      ctx.lineTo(tx + r * 0.10, y - h - r * 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = Math.max(1.5, r * 0.014);
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y - h - r * 0.30); ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x, y - h - r * 0.30);
    ctx.quadraticCurveTo(x + r * 0.16, y - h - r * 0.26 + Math.sin(t * 5) * r * 0.012, x + r * 0.24, y - h - r * 0.20);
    ctx.lineTo(x, y - h - r * 0.14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d3428';
    ctx.beginPath(); ctx.arc(x, y - r * 0.02, r * 0.075, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - r * 0.075, y - r * 0.02, r * 0.15, r * 0.02);
  } else if (island.landmark === 'market') {
    // Floating market: stilt stalls and little boats around the shore.
    for (let i = 0; i < 6; i++) {
      const fx = (i / 5 - 0.5) * 1.7;
      const mx = cx + fx * r, my = baseY + r * 0.10 + (i % 2) * r * 0.07;
      const mw = r * 0.20;
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = Math.max(1, r * 0.014);
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.4, my); ctx.lineTo(mx - mw * 0.4, my - mw * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + mw * 0.4, my); ctx.lineTo(mx + mw * 0.4, my - mw * 0.5); ctx.stroke();
      ctx.fillStyle = ['#e67e22', '#c0392b', '#16a085', '#8e44ad', '#d4ac0d', '#2471a3'][i];
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.62, my - mw * 0.5);
      ctx.lineTo(mx, my - mw * 0.95);
      ctx.lineTo(mx + mw * 0.62, my - mw * 0.5);
      ctx.closePath(); ctx.fill();
      // Market boat hull.
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.55, my + mw * 0.16);
      ctx.lineTo(mx + mw * 0.55, my + mw * 0.16);
      ctx.lineTo(mx + mw * 0.36, my + mw * 0.38);
      ctx.lineTo(mx - mw * 0.36, my + mw * 0.38);
      ctx.closePath(); ctx.fill();
    }
    // Market bell tower on the hill.
    const bx = cx + r * 0.30, by = topY + peakH * 0.34;
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(bx - r * 0.05, by - r * 0.34, r * 0.10, r * 0.34);
    ctx.fillStyle = '#d4820a';
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.09, by - r * 0.34); ctx.lineTo(bx, by - r * 0.52); ctx.lineTo(bx + r * 0.09, by - r * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7dc6f';
    ctx.beginPath(); ctx.arc(bx, by - r * 0.26, r * 0.032, 0, Math.PI * 2); ctx.fill();
  } else if (island.landmark === 'saltflats') {
    // White pan terraces stepping down the slope, with salt mounds.
    for (let i = 0; i < 4; i++) {
      const wdt = r * (0.55 + i * 0.28);
      const y = baseY - peakH * (0.52 - i * 0.13);
      ctx.fillStyle = i % 2 ? '#ffffff' : '#f4ecd8';
      ctx.beginPath(); ctx.ellipse(cx, y, wdt / 2, r * 0.055, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(170,160,130,.7)';
      ctx.lineWidth = Math.max(1, r * 0.008);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const mx = cx + (hash(i * 83) - 0.5) * r * 1.1;
      const my = baseY - r * 0.04 - hash(i * 41) * r * 0.12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(mx - r * 0.09, my); ctx.lineTo(mx, my - r * 0.13); ctx.lineTo(mx + r * 0.09, my);
      ctx.closePath(); ctx.fill();
    }
    // Windmill turning over the pans.
    const wx = cx - r * 0.48, wy = baseY - peakH * 0.42;
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(wx - r * 0.06, wy); ctx.lineTo(wx - r * 0.035, wy - r * 0.34);
    ctx.lineTo(wx + r * 0.035, wy - r * 0.34); ctx.lineTo(wx + r * 0.06, wy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = Math.max(1.5, r * 0.016);
    for (let k = 0; k < 4; k++) {
      const a = t * 0.8 + k * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy - r * 0.32);
      ctx.lineTo(wx + Math.cos(a) * r * 0.20, wy - r * 0.32 + Math.sin(a) * r * 0.20);
      ctx.stroke();
    }
  }
}

function drawIslandDock(ctx, island, cx, baseY, r) {
  if (r < 40) return;
  const dx = cx - r * 0.72, dy = baseY + r * 0.16;
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(dx, dy, r * 0.55, Math.max(2, r * 0.035));
  ctx.fillStyle = '#6e4525';
  for (let i = 0; i < 4; i++) ctx.fillRect(dx + i * r * 0.16, dy, Math.max(2, r * 0.03), r * 0.10);
  // Moored skiffs.
  for (let i = 0; i < 2; i++) {
    const bx = dx + r * (0.12 + i * 0.30), by = dy + r * 0.13;
    ctx.fillStyle = i ? '#2471a3' : '#c0392b';
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.11, by); ctx.lineTo(bx + r * 0.11, by);
    ctx.lineTo(bx + r * 0.07, by + r * 0.055); ctx.lineTo(bx - r * 0.07, by + r * 0.055);
    ctx.closePath(); ctx.fill();
  }
}

// Your boat, large in the foreground: hull, striped sail (taller with the
// upgrade), cargo crates you can count, the captain at the tiller.
function drawOwnBoat(ctx, state, t) {
  const bob = Math.sin(t * 1.8) * 5 + (state.inStorm ? Math.sin(t * 5.2) * 9 : 0);
  const roll = Math.sin(t * 1.4) * 0.02 + (state.inStorm ? Math.sin(t * 4.1) * 0.055 : 0);
  const cx = W / 2 - 40, cy = H - 112 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  // Wake.
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 66 + i * 22, 120 + i * 70 + Math.sin(t * 3 + i) * 8, 16 + i * 7, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // Hull.
  const hullGrad = ctx.createLinearGradient(0, -30, 0, 70);
  hullGrad.addColorStop(0, '#a9713f');
  hullGrad.addColorStop(1, '#6e4525');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-190, -26);
  ctx.quadraticCurveTo(-150, 52, -60, 66);
  ctx.lineTo(90, 66);
  ctx.quadraticCurveTo(175, 48, 205, -38);
  ctx.quadraticCurveTo(120, -14, 0, -12);
  ctx.quadraticCurveTo(-120, -14, -190, -26);
  ctx.closePath(); ctx.fill();
  // Plank lines.
  ctx.strokeStyle = 'rgba(60,35,15,.55)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-178 + i * 8, -6 + i * 20);
    ctx.quadraticCurveTo(0, 16 + i * 20, 192 - i * 10, -14 + i * 20);
    ctx.stroke();
  }
  // Ironwood hull band + figurehead, once bought.
  if (state.upgrades.hull) {
    ctx.fillStyle = '#3d2b1a';
    ctx.beginPath();
    ctx.moveTo(-186, -22); ctx.quadraticCurveTo(0, 2, 200, -34);
    ctx.lineTo(196, -16); ctx.quadraticCurveTo(0, 20, -180, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e9c46a';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.arc(-150 + i * 42, -8 + Math.sin(i) * 3, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // Figurehead: a golden bird at the bow.
    ctx.fillStyle = '#f0b429';
    ctx.beginPath(); ctx.ellipse(208, -52, 16, 10, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(222, -64, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(229, -66); ctx.lineTo(244, -60); ctx.lineTo(228, -56);
    ctx.closePath(); ctx.fill();
  }
  // Deckhouse hold, once bought.
  if (state.upgrades.hold) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-128, -78, 96, 58);
    ctx.fillStyle = '#6e4525';
    ctx.beginPath();
    ctx.moveTo(-136, -78); ctx.lineTo(-80, -104); ctx.lineTo(-24, -78);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7dc6f';
    ctx.fillRect(-112, -66, 20, 20);
    ctx.fillRect(-76, -66, 20, 20);
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3;
    ctx.strokeRect(-112, -66, 20, 20);
    ctx.strokeRect(-76, -66, 20, 20);
  }
  // Cargo crates on deck: one visible crate per four aboard, spice-coloured.
  const crates = Math.min(10, Math.ceil((state.contractCargo +
    Object.values(state.cargo).reduce((a, b) => a + b, 0)) / 4));
  const c = state.activeContract;
  for (let i = 0; i < crates; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 28 + col * 34, y = -44 - row * 32;
    ctx.fillStyle = c ? spiceById(c.spice).sack : '#a9713f';
    ctx.fillRect(x, y, 31, 29);
    ctx.strokeStyle = 'rgba(60,35,15,.8)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, 31, 29);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 31, y + 29);
    ctx.moveTo(x + 31, y); ctx.lineTo(x, y + 29);
    ctx.stroke();
  }
  // Mast and sail. The monsoon sail is taller and striped.
  const mastTop = state.upgrades.sail ? -368 : -306;
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(-6, mastTop); ctx.stroke();
  const belly = 46 + Math.sin(t * 2.2) * 7 + state.boat.speed * 0.12;
  ctx.beginPath();
  ctx.moveTo(-2, mastTop + 8);
  ctx.quadraticCurveTo(belly + 96, (mastTop - 40) / 2, 118, -52);
  ctx.lineTo(-2, -52);
  ctx.closePath();
  if (state.upgrades.sail) {
    ctx.save(); ctx.clip();
    const stripH = (-52 - mastTop) / 6;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fdf6e3' : '#c0392b';
      ctx.fillRect(-4, mastTop + i * stripH, 200, stripH + 2);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,50,25,.6)'; ctx.lineWidth = 3; ctx.stroke();
  } else {
    ctx.fillStyle = '#fdf3d8'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,25,.6)'; ctx.lineWidth = 3; ctx.stroke();
    // Spice-sack emblem on the plain sail.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(38, -178, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdf3d8';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('R', 38, -167);
  }
  // Fore sail.
  ctx.beginPath();
  ctx.moveTo(-12, mastTop + 30);
  ctx.quadraticCurveTo(-92, -170, -138, -40);
  ctx.lineTo(-12, -40);
  ctx.closePath();
  ctx.fillStyle = 'rgba(253,246,227,.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,25,.5)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Pennant.
  ctx.fillStyle = '#16a085';
  ctx.beginPath();
  ctx.moveTo(-6, mastTop);
  ctx.quadraticCurveTo(34, mastTop + 6 + Math.sin(t * 6) * 4, 58, mastTop + 12);
  ctx.lineTo(-6, mastTop + 18);
  ctx.closePath(); ctx.fill();
  // Captain at the tiller.
  drawCaptainFigure(ctx, -128, -16, 100, 1, 0, '#1a6b7a');
  ctx.restore();
}

function drawPirateBoat(ctx, state, t) {
  const p = project(state, state.pirate.x, state.pirate.z, 0);
  if (!p) return;
  const s = Math.min(2.2, p.scale * 2.4);
  if (s < 0.05) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);
  ctx.fillStyle = '#2b2b38';
  ctx.beginPath();
  ctx.moveTo(-70, -8); ctx.quadraticCurveTo(0, 26, 76, -14);
  ctx.quadraticCurveTo(0, 2, -70, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#17171f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -118); ctx.stroke();
  ctx.fillStyle = '#3d3d4d';
  ctx.beginPath();
  ctx.moveTo(3, -114); ctx.quadraticCurveTo(58, -70, 44, -22); ctx.lineTo(3, -22);
  ctx.closePath(); ctx.fill();
  // Skull mark.
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.arc(22, -72, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d3d4d';
  ctx.beginPath(); ctx.arc(18, -74, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, -74, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (s > 0.35) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☠ PIRATES', p.x, p.y - 128 * s);
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(200,228,240,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (hash(i * 131) * 1400 + t * 420) % 1400 - 60;
    const y = (hash(i * 57) * 760 + t * 760) % 760 - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 26);
  }
  ctx.stroke();
}

// ---- Dock scene: walk the pier, meet the merchant, read the price board. ----
export function renderDockScene(ctx, state, t) {
  const island = islandById(state.dockIsland);
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#3d9bd6'); sky.addColorStop(1, '#d9f2fb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 430);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(1120, 84, 36, 0, Math.PI * 2); ctx.fill();
  drawClouds(ctx, state, t, false);
  // The island hill behind the market, landmark on top.
  ctx.fillStyle = island.hillDark;
  ctx.beginPath();
  ctx.moveTo(-80, 430);
  ctx.quadraticCurveTo(330, 120, 640, 150);
  ctx.quadraticCurveTo(980, 180, 1360, 430);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = island.hill;
  ctx.beginPath();
  ctx.moveTo(60, 430);
  ctx.quadraticCurveTo(420, 190, 700, 205);
  ctx.quadraticCurveTo(1010, 230, 1280, 430);
  ctx.closePath(); ctx.fill();
  drawIslandTrees(ctx, island, 640, 438, 470, 230);
  drawIslandHouses(ctx, island, 640, 442, 330);
  drawLandmark(ctx, island, 640, 430, 300, 250, t);
  // Sea strip and pier.
  ctx.fillStyle = '#1d86b4';
  ctx.fillRect(0, 430, W, 90);
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = (i * 127 + Math.sin(t * 2 + i) * 14) % W;
    ctx.beginPath();
    ctx.moveTo(x, 452 + (i % 3) * 22);
    ctx.quadraticCurveTo(x + 26, 444 + (i % 3) * 22, x + 52, 452 + (i % 3) * 22);
    ctx.stroke();
  }
  // Moored boat at the left end of the pier.
  drawMooredBoat(ctx, state, t);
  // Pier planks.
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(0, 520, W, 200);
  ctx.strokeStyle = 'rgba(80,50,22,.65)';
  ctx.lineWidth = 3;
  for (let x = 0; x < W; x += 86) {
    ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - 26, H); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 556 + i * 44); ctx.lineTo(W, 556 + i * 44); ctx.stroke();
  }
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(0, 512, W, 12);
  // Market stalls with spice sacks.
  const stalls = [
    { x: 330, color: '#c0392b', spice: 'nutmeg' },
    { x: 560, color: '#6c3483', spice: 'clove' },
    { x: 790, color: '#2471a3', spice: 'pepper' },
    { x: 1020, color: '#b9770e', spice: 'cinnamon' },
  ];
  for (const stall of stalls) drawMarketStall(ctx, stall, t);
  // Bystanders and the merchant(s) of this island with name plates.
  drawDockFigure(ctx, 452, 640, 118, -1, t * 2.2, '#7d6608', '#a96f45');
  drawDockFigure(ctx, 905, 648, 124, 1, t * 1.7 + 2, '#1a5276', '#d9a06b');
  drawDockFigure(ctx, 1148, 636, 112, -1, t * 2.6 + 4, '#117864', '#c98a5e');
  const merchants = state.dockMerchants || [];
  merchants.forEach((m, i) => {
    const mx = 640 + (i - (merchants.length - 1) / 2) * 250;
    drawDockFigure(ctx, mx, 656, 148, state.walker.x < mx ? -1 : 1, 0, m.cloth, m.skin);
    namePlate(ctx, mx, 486, m.name, m.title);
  });
  // The captain, walking the pier.
  drawCaptainFigure(ctx, state.walker.x, 668, 152, state.walker.facing, state.walker.step, '#1a6b7a');
  // Island sign at the pier head.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(96, 372, 12, 150);
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, 18, 316, 320, 64, 10); ctx.fill();
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4;
  roundRect(ctx, 18, 316, 320, 64, 10); ctx.stroke();
  ctx.fillStyle = '#17323d';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(island.name.toUpperCase(), 178, 348);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#5d4037';
  ctx.fillText(island.motto, 178, 370);
}

function drawMooredBoat(ctx, state, t) {
  const bob = Math.sin(t * 1.7) * 4;
  ctx.save();
  ctx.translate(150, 492 + bob);
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(-120, -14); ctx.quadraticCurveTo(0, 34, 128, -20);
  ctx.quadraticCurveTo(0, 4, -120, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4, -168); ctx.stroke();
  ctx.fillStyle = state.upgrades.sail ? '#f6d8d8' : '#fdf3d8';
  ctx.beginPath();
  ctx.moveTo(0, -162); ctx.quadraticCurveTo(66, -96, 76, -28); ctx.lineTo(0, -28);
  ctx.closePath(); ctx.fill();
  if (state.upgrades.sail) {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(2, -132, 52, 16);
    ctx.fillRect(2, -84, 66, 16);
  }
  ctx.restore();
}

function drawMarketStall(ctx, stall, t) {
  const x = stall.x, y = 560;
  // Counter and posts.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - 92, y - 52, 184, 16);
  ctx.fillRect(x - 84, y - 36, 14, 62);
  ctx.fillRect(x + 70, y - 36, 14, 62);
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x - 88, y - 52); ctx.lineTo(x - 88, y - 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 88, y - 52); ctx.lineTo(x + 88, y - 150); ctx.stroke();
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fdf6e3' : stall.color;
    ctx.beginPath();
    ctx.moveTo(x - 104 + i * 35, y - 148);
    ctx.lineTo(x - 104 + (i + 1) * 35, y - 148);
    ctx.lineTo(x - 88 + (i + 1) * 30, y - 186);
    ctx.lineTo(x - 88 + i * 30, y - 186);
    ctx.closePath(); ctx.fill();
  }
  // Spice sacks on the counter, heaped and coloured.
  const spice = spiceById(stall.spice);
  for (let i = 0; i < 3; i++) {
    const sx = x - 56 + i * 56;
    ctx.fillStyle = spice.sack;
    ctx.beginPath();
    ctx.moveTo(sx - 24, y - 52);
    ctx.quadraticCurveTo(sx - 26, y - 92, sx - 10, y - 96);
    ctx.lineTo(sx + 10, y - 96);
    ctx.quadraticCurveTo(sx + 26, y - 92, sx + 24, y - 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = spice.color;
    ctx.beginPath(); ctx.ellipse(sx, y - 97, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Hanging sign with the spice name.
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x - 58, y - 140, 116, 30, 6); ctx.fill();
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3;
  roundRect(ctx, x - 58, y - 140, 116, 30, 6); ctx.stroke();
  ctx.fillStyle = '#17323d';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(spice.name.toUpperCase(), x, y - 118);
}

function namePlate(ctx, x, y, name, title) {
  ctx.font = '800 21px system-ui, sans-serif';
  const tw = Math.max(ctx.measureText(name).width, 150);
  ctx.fillStyle = 'rgba(8,38,52,.88)';
  roundRect(ctx, x - tw / 2 - 14, y - 30, tw + 28, 56, 9); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y - 4);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#cfeefb';
  ctx.fillText(title, x, y + 18);
}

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
