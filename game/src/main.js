// KEPULAUAN REMPAH — main loop. Sail an open sea between five named spice
// islands, walk their docks, carry twelve contracts for six named merchants
// through one thirty-day wind season, and close the trade ledger with a title.
//
//   5 islands · 6 named merchants · 12 trade contracts · 3 boat upgrades ·
//   1 wind season
//
// Controls: W/S sail, A/D steer, mouse drag to look, E dock / set sail,
// A/D walk the pier, 1-5 buy a crate, Shift+1-5 sell, C accept contract,
// U fit the next upgrade, M toggles the chart, Enter new season at the ledger.

import { ISLANDS, SPICES, UPGRADES, WORLD, islandById, merchantById, merchantsOn } from './spiceArchipelagoWorld.js';
import {
  newSeason, cargoUsed, cargoCap, boatTopSpeed, windFactor, buyCrate, sellCrate,
  nextContract, acceptContract, tryDeliverContract, buyUpgrade, advanceSeasonClock,
  maybeSpawnStorm, updateStorm, maybeSpawnPirate, updatePirate,
} from './windSeasonEconomy.js';
import { initRenderer, renderWorld3d } from './archipelago3dRenderer.js';
import { drawSailHud, drawDockHud, drawLedger, drawMinimap } from './minimapRouteHud.js';

const canvas = document.getElementById('hud');
const ctx = canvas.getContext('2d');
initRenderer(document.getElementById('world3d'));
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261224) >>> 0;
const shot = params.get('shot') || '';

let randState = seed || 1;
function rand() {
  randState = (randState * 1664525 + 1013904223) >>> 0;
  return randState / 4294967296;
}

let state = newSeason(seed);
let chartBig = false;
const keys = {};
let dragYaw = null;

// A fresh season starts on the Pala dock, Sari's first contract on offer:
// the game teaches itself in the first minute — read, accept, sail the buoys.
function startSeason() {
  state = newSeason(seed);
  state.mode = 'dock';
  state.dockIsland = 'pala';
  state.boat.x = islandById('pala').x + 430;
  state.boat.z = islandById('pala').z - 120;
  state.walker.x = 470;
  refreshDockContext();
  say('Sari Wulandari has contract 1 for you — press C, then E to sail.');
}

function refreshDockContext() {
  state.dockMerchants = state.dockIsland ? merchantsOn(state.dockIsland) : [];
  const offer = nextContract(state);
  state.offerHere = offer && merchantById(offer.from).island === state.dockIsland ? offer : null;
}

function say(message) {
  state.message = message;
  state.messageTimer = 4;
}

// ---- Deterministic screenshot setups: real game states, late-season rich. ----
function setupShot(name) {
  state = newSeason(seed);
  if (name === 'sail') {
    state.mode = 'sail';
    state.day = 14; state.coins = 612;
    state.upgrades = { sail: true, hold: true };
    state.cargo = { nutmeg: 4, clove: 3, salt: 5 };
    state.contractIndex = 6;
    state.activeContract = { n: 6, from: 'joko', to: 'lada', spice: 'nutmeg', crates: 14, pay: 260, days: 5, acceptedDay: 12, deadlineDay: 17 };
    state.contractCargo = 14;
    state.ledger = fakeLedger(5);
    state.boat = { x: -640, z: 620, heading: -0.20, speed: 92 };
    state.cameraYaw = -0.34;
    state.trades = 21;
  } else if (name === 'dock') {
    state.mode = 'dock';
    state.dockIsland = 'kayumanis';
    state.day = 9; state.coins = 438;
    state.upgrades = { sail: true };
    state.cargo = { pepper: 2, cinnamon: 6 };
    state.contractIndex = 3;
    state.ledger = fakeLedger(3);
    state.walker.x = 512;
    state.walker.facing = 1;
    state.trades = 14;
    refreshDockContext();
  } else if (name === 'storm') {
    state.mode = 'sail';
    state.day = 24; state.coins = 905;
    state.upgrades = { sail: true, hull: true, hold: true };
    state.cargo = { clove: 5, salt: 4 };
    state.contractIndex = 11;
    state.activeContract = { n: 11, from: 'bimo', to: 'garam', spice: 'clove', crates: 18, pay: 470, days: 5, acceptedDay: 22, deadlineDay: 27 };
    state.contractCargo = 18;
    state.ledger = fakeLedger(10);
    state.boat = { x: -60, z: -240, heading: Math.atan2(-660, -800), speed: 70 };
    state.cameraYaw = state.boat.heading;
    state.storm = { x: state.boat.x + Math.cos(state.boat.heading - 0.35) * 700, z: state.boat.z + Math.sin(state.boat.heading - 0.35) * 700, radius: 620, drift: 1.2, age: 40 };
    state.inStorm = true;
    state.wasInStorm = true;
    state.pirate = { x: state.boat.x + Math.cos(state.boat.heading - 0.62) * 560, z: state.boat.z + Math.sin(state.boat.heading - 0.62) * 560, heading: state.boat.heading, boardTimer: 2.5, age: 30 };
    state.trades = 38; state.stormsRidden = 3; state.piratesEscaped = 2;
  } else if (name === 'ledger') {
    state.mode = 'ledger';
    state.day = 29; state.coins = 1284;
    state.upgrades = { sail: true, hull: true, hold: true };
    state.contractIndex = 12;
    state.ledger = fakeLedger(12);
    state.trades = 47; state.stormsRidden = 4; state.piratesEscaped = 3;
    state.seasonOver = true;
  }
}

function fakeLedger(count) {
  const rows = [
    [1, 'sari', 'cengkeh', 'nutmeg', 8, 95], [2, 'bimo', 'lada', 'clove', 10, 130],
    [3, 'ratna', 'kayumanis', 'pepper', 10, 150], [4, 'dimas', 'garam', 'cinnamon', 12, 210],
    [5, 'laras', 'pala', 'salt', 16, 190], [6, 'joko', 'lada', 'nutmeg', 14, 260],
    [7, 'ratna', 'garam', 'pepper', 14, 300], [8, 'laras', 'kayumanis', 'salt', 18, 320],
    [9, 'dimas', 'pala', 'cinnamon', 16, 360], [10, 'sari', 'kayumanis', 'nutmeg', 18, 430],
    [11, 'bimo', 'garam', 'clove', 18, 470], [12, 'joko', 'pala', 'cinnamon', 20, 650],
  ];
  return rows.slice(0, count).map(([n, from, to, spice, crates, pay], i) => ({
    n, from, to, spice, crates, pay, onTime: n !== 7, day: 3 + i * 2,
    stamp: merchantById(from).stamp,
  }));
}

// ---- Input. ----
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (state.mode === 'ledger' && k === 'enter') { startSeason(); return; }
  if (k === 'm') chartBig = !chartBig;
  if (k === 'e') {
    if (state.mode === 'sail') tryDock();
    else if (state.mode === 'dock') setSail();
  }
  if (state.mode === 'dock') {
    if (k === 'c') {
      const err = acceptContract(state);
      say(err || `Contract ${state.activeContract.n} sealed aboard. E to set sail.`);
      refreshDockContext();
      blip(err ? 180 : 660);
    }
    if (k === 'u') {
      const next = UPGRADES.find((u) => !state.upgrades[u.id]);
      if (!next) say('All three upgrades fitted.');
      else {
        const err = buyUpgrade(state, next.id);
        say(err || `${next.name} fitted — look at your boat.`);
        blip(err ? 180 : 520);
      }
    }
    const num = ['1', '2', '3', '4', '5'].indexOf(k);
    if (num >= 0) {
      const spice = SPICES[num];
      const err = e.shiftKey ? sellCrate(state, spice.id) : buyCrate(state, spice.id);
      say(err || `${e.shiftKey ? 'Sold' : 'Bought'} 1 crate of ${spice.name}.`);
      blip(err ? 180 : 440);
    }
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => { dragYaw = { x: e.clientX, yaw: state.cameraYaw }; });
addEventListener('pointermove', (e) => {
  if (dragYaw) state.cameraYaw = dragYaw.yaw + (e.clientX - dragYaw.x) * 0.004;
});
addEventListener('pointerup', () => { dragYaw = null; });

// Tiny WebAudio harbour bell / trade blip; created on first key so no autoplay.
let audio = null;
function blip(freq) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + 0.24);
  } catch { /* silent seas are fine */ }
}

function nearestIsland() {
  let best = null, bestD = Infinity;
  for (const island of ISLANDS) {
    const d = Math.hypot(island.x - state.boat.x, island.z - state.boat.z) - island.radius;
    if (d < bestD) { bestD = d; best = island; }
  }
  return { island: best, shoreDist: bestD };
}

function tryDock() {
  const { island, shoreDist } = nearestIsland();
  if (shoreDist > 300) {
    say(`Too far from shore — sail closer to ${island.name}.`);
    return;
  }
  state.mode = 'dock';
  state.dockIsland = island.id;
  state.boat.speed = 0;
  state.walker.x = 430;
  refreshDockContext();
  const delivered = tryDeliverContract(state);
  if (delivered) {
    say(`Contract ${delivered.n} delivered: +${delivered.pay} coins${delivered.onTime ? '' : ' (late, half pay)'}.`);
    blip(880);
    refreshDockContext();
  } else {
    say(`Docked at ${island.name}. ${island.motto}`);
  }
  if (state.seasonOver) state.mode = 'ledger';
}

function setSail() {
  const island = islandById(state.dockIsland);
  const a = Math.atan2(state.boat.z - island.z, state.boat.x - island.x);
  state.boat.x = island.x + Math.cos(a) * (island.radius + 300);
  state.boat.z = island.z + Math.sin(a) * (island.radius + 300);
  state.boat.heading = a;
  state.cameraYaw = a;
  state.mode = 'sail';
  state.dockIsland = null;
  say(state.activeContract
    ? `Sailing for ${islandById(state.activeContract.to).name} — follow the golden buoys.`
    : 'Open water. Dock anywhere to trade.');
}

// ---- Simulation. ----
function update(dt) {
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.mode === 'ledger') return;
  advanceSeasonClock(state, dt);
  if (state.seasonOver && state.mode !== 'dock') { state.mode = 'ledger'; return; }

  if (state.mode === 'sail') {
    const steer = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
    state.boat.heading += steer * 0.85 * dt * (0.4 + Math.min(1, state.boat.speed / 60));
    const throttle = (keys['w'] || keys['arrowup'] ? 1 : 0) + (keys['s'] || keys['arrowdown'] ? -0.45 : 0);
    const top = boatTopSpeed(state) * windFactor(state, state.boat.heading) *
      (state.inStorm ? 0.5 : 1);
    const target = throttle > 0 ? top : throttle * top * 0.5;
    state.boat.speed += (target - state.boat.speed) * Math.min(1, dt * (throttle ? 0.7 : 0.35));
    state.boat.x += Math.cos(state.boat.heading) * state.boat.speed * dt;
    state.boat.z += Math.sin(state.boat.heading) * state.boat.speed * dt;
    // Reef ring and island shores are soft walls.
    const rr = Math.hypot(state.boat.x, state.boat.z);
    if (rr > WORLD.seaHalf) {
      state.boat.x *= WORLD.seaHalf / rr;
      state.boat.z *= WORLD.seaHalf / rr;
    }
    for (const island of ISLANDS) {
      const dx = state.boat.x - island.x, dz = state.boat.z - island.z;
      const d = Math.hypot(dx, dz), min = island.radius * 0.94;
      if (d < min && d > 0.01) {
        state.boat.x = island.x + dx / d * min;
        state.boat.z = island.z + dz / d * min;
        state.boat.speed *= 0.55;
      }
    }
    if (!dragYaw) {
      let diff = state.boat.heading - state.cameraYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.cameraYaw += diff * Math.min(1, dt * 2.2);
    }
    maybeSpawnStorm(state, rand);
    updateStorm(state, dt, rand);
    maybeSpawnPirate(state, rand);
    const taken = updatePirate(state, dt);
    if (taken) say(`Pirates boarded and took ${taken} coins!`);
    const { island, shoreDist } = nearestIsland();
    if (shoreDist < 300 && state.messageTimer <= 0) {
      say(`Press E to dock at ${island.name}.`);
      state.messageTimer = 1.2;
    }
  } else if (state.mode === 'dock') {
    const move = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
    if (move) {
      state.walker.x = Math.max(60, Math.min(1220, state.walker.x + move * WORLD.walkSpeed * dt));
      state.walker.facing = move;
      state.walker.step += dt * 11;
    }
    refreshDockContext();
  }
}

function render(t) {
  ctx.clearRect(0, 0, 1280, 720);
  if (state.mode === 'ledger') {
    renderWorld3d(state, t);
    drawLedger(ctx, state, t);
    return;
  }
  if (state.mode === 'dock') {
    renderWorld3d(state, t);
    drawDockHud(ctx, state, t);
  } else {
    renderWorld3d(state, t);
    drawSailHud(ctx, state, t);
    if (chartBig) {
      ctx.fillStyle = 'rgba(8,38,52,.55)';
      ctx.fillRect(0, 0, 1280, 720);
      drawMinimap(ctx, state, t);
    }
  }
}

// Test hooks: deterministic stepping and a text view of the visible state.
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) update(1 / 60);
  render(performance.now() / 1000);
};
window.render_game_to_text = () => JSON.stringify({
  mode: state.mode,
  day: state.day, coins: state.coins,
  hold: `${cargoUsed(state)}/${cargoCap(state)}`,
  boat: { x: Math.round(state.boat.x), z: Math.round(state.boat.z), heading: +state.boat.heading.toFixed(2) },
  dockIsland: state.dockIsland,
  contract: state.activeContract
    ? { n: state.activeContract.n, to: state.activeContract.to, spice: state.activeContract.spice, crates: state.contractCargo }
    : null,
  contractsClosed: state.ledger.length,
  upgrades: Object.keys(state.upgrades),
  storm: !!state.storm, pirate: !!state.pirate,
  note: 'x east, z south, heading radians from east; sail W/S, steer A/D, E dock',
});

if (shot) setupShot(shot);
else startSeason();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}
if (shot) {
  // Screenshot mode: a few deterministic frames, then hold still.
  render(12.5);
  render(12.6);
  render(12.7);
} else {
  requestAnimationFrame(frame);
}
