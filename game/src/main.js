// THUNDER VALLEY — main loop. Ride a giant sauropod across a dinosaur valley:
// five watering holes, six named herders, twelve drives, three saddle
// upgrades, one great migration — and a T-rex hunting the herd.
//
// Controls: WASD ride, Shift gallop, mouse drag to look, E drive / talk,
// C accept drive, U fit saddle gear, Enter new season at the chronicle.

import { HERDERS, VALLEY, SADDLE, herderById } from './thunderValleyWorld.js';
import {
  newValleySeason, nextDrive, acceptDrive, workOnDrive, buySaddle,
  advanceValleyClock, maybeSpawnRaptors, updateRaptors,
} from './migrationSeasonEconomy.js';
import { initValleyRenderer, renderValley3d } from './thunderValley3d.js';
import { drawValleyHud, drawMigrationChronicle } from './valleyDriveHud.js';

const canvas = document.getElementById('hud');
const ctx = canvas.getContext('2d');
initValleyRenderer(document.getElementById('world3d'));
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261224) >>> 0;
const shot = params.get('shot') || '';

let randState = seed || 1;
function rand() {
  randState = (randState * 1664525 + 1013904223) >>> 0;
  return randState / 4294967296;
}

let state = newValleySeason(seed);
const keys = {};
let dragYaw = null;

function say(message) {
  state.message = message;
  state.messageTimer = 4;
}

function startSeason() {
  state = newValleySeason(seed);
  say('Palu the Egg Runner has drive 1 — find him at Fern Hollow, press C.');
}

function fakeLedger(count) {
  const rows = [
    [1, 'palu', 'reed', 'Carry 3 eggs to Reed Marsh', 50], [2, 'miri', 'fern', 'Lead 5 hadrosaurs to Fern Hollow', 70],
    [3, 'kala', 'amber', 'Water the sauropod herd', 90], [4, 'sena', 'bone', 'Scout 4 raptor tracks', 110],
    [5, 'boru', 'ash', 'Carry 6 bone charms uphill', 140], [6, 'turo', 'fern', 'Warn Fern Hollow of ashfall', 170],
    [7, 'kala', 'reed', 'Move 8 triceratops calves', 200], [8, 'miri', 'amber', 'Drive raptors from the falls', 240],
    [9, 'sena', 'ash', 'Gather 9 amber shards', 280], [10, 'boru', 'reed', 'Raise the migration totems', 330],
    [11, 'turo', 'amber', 'Open the falls gate', 400], [12, 'kala', 'fern', 'Lead the great migration', 700],
  ];
  return rows.slice(0, count).map(([n, from, to, task, pay], i) => ({
    n, from, to, task, pay, onTime: n !== 8, day: 2 + i, stamp: herderById(from).stamp,
  }));
}

// Deterministic screenshot setups: real game states, late-season rich.
function setupShot(name) {
  state = newValleySeason(seed);
  if (name === 'valley') {
    state.day = 8; state.amber = 640;
    state.saddle = { howdah: true, banners: true };
    state.driveIndex = 8;
    state.activeDrive = { n: 9, from: 'sena', to: 'ash', task: 'Gather 9 amber shards', pay: 280, days: 3, acceptedDay: 7, deadlineDay: 10 };
    state.driveProgress = 5;
    state.ledger = fakeLedger(8);
    state.rider = { x: -120, z: 560, heading: -Math.PI / 2 + 0.3, speed: 0, step: 2.2 };
    state.cameraYaw = state.rider.heading;
  } else if (name === 'dialog') {
    state.day = 5; state.amber = 380;
    state.saddle = { howdah: true };
    state.driveIndex = 5;
    state.ledger = fakeLedger(5);
    state.mode = 'dialog';
    state.talkHerder = 'kala';
    state.rider = { x: 60, z: 160, heading: -2.1, speed: 0, step: 1.1 };
    state.cameraYaw = -1.95;
  } else if (name === 'trex') {
    state.day = 12; state.amber = 1240;
    state.saddle = { howdah: true, banners: true, horn: true };
    state.driveIndex = 11;
    state.activeDrive = { n: 12, from: 'kala', to: 'fern', task: 'Lead the great migration', pay: 700, days: 4, acceptedDay: 10, deadlineDay: 14 };
    state.driveProgress = 0;
    state.ledger = fakeLedger(11);
    state.migrationNight = true;
    state.rider = { x: -160, z: 620, heading: -Math.PI / 2 + 0.15, speed: 0, step: 3.4 };
    state.cameraYaw = state.rider.heading;
    state.trex = { x: 820, z: 300 };
    state.raptors = { x: -780, z: 120, count: 3, age: 5 };
    state.raptorsDriven = 2;
  } else if (name === 'chronicle') {
    state.mode = 'chronicle';
    state.day = 12; state.amber = 1690;
    state.saddle = { howdah: true, banners: true, horn: true };
    state.driveIndex = 12;
    state.ledger = fakeLedger(12);
    state.raptorsDriven = 3;
    state.seasonOver = true;
    state.migrationNight = true;
  }
}

function nearestHerder() {
  let best = null, bestD = Infinity;
  for (const herder of HERDERS) {
    const d = Math.hypot(herder.x - state.rider.x, herder.z - state.rider.z);
    if (d < bestD) { bestD = d; best = herder; }
  }
  return { herder: best, dist: bestD };
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (state.mode === 'chronicle' && k === 'enter') { startSeason(); return; }
  if (k === 'e') {
    if (state.mode === 'dialog') { state.mode = 'town'; state.talkHerder = null; return; }
    const { herder, dist } = nearestHerder();
    if (dist < 320 && (!state.activeDrive || state.activeDrive.n === 12)) {
      state.mode = 'dialog';
      state.talkHerder = herder.id;
      return;
    }
    say(workOnDrive(state));
    if (state.seasonOver) state.mode = 'chronicle';
    blip(520);
  }
  if (k === 'c') {
    const next = nextDrive(state);
    const { herder, dist } = nearestHerder();
    if (next && dist < 420 && herder.id === next.from) {
      const err = acceptDrive(state);
      say(err || `Drive ${state.activeDrive.n} accepted: ${state.activeDrive.task}.`);
      state.mode = 'town'; state.talkHerder = null;
      blip(err ? 180 : 660);
    } else if (next) {
      say(`Drive ${next.n} comes from ${herderById(next.from).name} — find them first.`);
    }
  }
  if (k === 'u') {
    const next = SADDLE.find((g) => !state.saddle[g.id]);
    if (!next) say('All three saddle upgrades fitted.');
    else {
      const err = buySaddle(state, next.id);
      say(err || `${next.name} fitted — look at your mount.`);
      blip(err ? 180 : 560);
    }
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => { dragYaw = { x: e.clientX, yaw: state.cameraYaw }; });
addEventListener('pointermove', (e) => {
  if (dragYaw) state.cameraYaw = dragYaw.yaw + (e.clientX - dragYaw.x) * 0.004;
});
addEventListener('pointerup', () => { dragYaw = null; });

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
  } catch { /* silent vale is fine */ }
}

function update(dt) {
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.mode === 'chronicle') return;
  advanceValleyClock(state, dt);
  if (state.seasonOver && state.driveIndex >= 12) { state.mode = 'chronicle'; return; }
  if (state.mode === 'dialog') return;
  const fwd = (keys['w'] || keys['arrowup'] ? 1 : 0) + (keys['s'] || keys['arrowdown'] ? -1 : 0);
  const strafe = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
  if (fwd || strafe) {
    const moveAngle = state.cameraYaw + Math.atan2(strafe, fwd);
    state.rider.heading = moveAngle;
    const speed = (keys['shift'] ? VALLEY.gallopSpeed : VALLEY.rideSpeed) * (state.saddle.banners ? 1.15 : 1);
    state.rider.x += Math.cos(moveAngle) * speed * dt;
    state.rider.z += Math.sin(moveAngle) * speed * dt;
    state.rider.step += dt * (keys['shift'] ? 13 : 9);
    const rr = Math.hypot(state.rider.x, state.rider.z);
    if (rr > VALLEY.worldHalf) {
      state.rider.x *= VALLEY.worldHalf / rr;
      state.rider.z *= VALLEY.worldHalf / rr;
    }
  }
  maybeSpawnRaptors(state, rand);
  const taken = updateRaptors(state, dt);
  if (taken) say(`Raptors scattered your amber pouch: -${taken}!`);
  if (state.activeDrive && state.activeDrive.n === 12 && !state.trex) {
    state.trex = { x: 520, z: -260 };
    say('The T-rex comes for the herd!');
  }
}

function render(t) {
  ctx.clearRect(0, 0, 1280, 720);
  renderValley3d(state, t);
  if (state.mode === 'chronicle') drawMigrationChronicle(ctx, state, t);
  else drawValleyHud(ctx, state, t);
}

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) update(1 / 60);
  render(performance.now() / 1000);
};
window.render_game_to_text = () => JSON.stringify({
  mode: state.mode,
  day: state.day, amber: state.amber,
  rider: { x: Math.round(state.rider.x), z: Math.round(state.rider.z) },
  drive: state.activeDrive
    ? { n: state.activeDrive.n, task: state.activeDrive.task, to: state.activeDrive.to, progress: state.driveProgress }
    : null,
  drivesClosed: state.ledger.length,
  saddle: Object.keys(state.saddle),
  raptors: !!state.raptors, trex: !!state.trex,
  note: 'x east, z south; WASD ride, E drive/talk, C accept, U saddle',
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
  render(12.5);
  render(12.6);
  render(12.7);
} else {
  requestAnimationFrame(frame);
}
