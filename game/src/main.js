// EMBER VALE — main loop. Walk a living valley town in third person: five
// named districts, six named townsfolk, twelve quests, three gear upgrades,
// one lantern festival — and the Ember Wraith waiting for the bell.
//
// Controls: WASD walk, Shift run, mouse drag to look, E work on quest / talk,
// C accept quest, U fit next gear, Enter new season at the chronicle.

import { NPCS, VALE, npcById } from './emberValeWorld.js';
import {
  newValeSeason, nextQuest, acceptQuest, workOnQuest, buyGear,
  advanceValeClock, maybeSpawnWolves, updateWolves,
} from './questSeasonEconomy.js';
import { GEAR } from './emberValeWorld.js';
import { initValeRenderer, renderVale3d } from './emberValeTown3d.js';
import { drawValeHud, drawChronicle } from './valeQuestHud.js';

const canvas = document.getElementById('hud');
const ctx = canvas.getContext('2d');
initValeRenderer(document.getElementById('world3d'));
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261224) >>> 0;
const shot = params.get('shot') || '';

let randState = seed || 1;
function rand() {
  randState = (randState * 1664525 + 1013904223) >>> 0;
  return randState / 4294967296;
}

let state = newValeSeason(seed);
const keys = {};
let dragYaw = null;

function say(message) {
  state.message = message;
  state.messageTimer = 4;
}

function startSeason() {
  state = newValeSeason(seed);
  say('Pip the Lantern Boy has quest 1 — find him by the quest board, press C.');
}

function fakeLedger(count) {
  const rows = [
    [1, 'pip', 'mill', 'Find 3 lost goats', 40], [2, 'wren', 'market', 'Deliver 6 sacks of flour', 55],
    [3, 'tomas', 'gate', 'Carry 4 horseshoes to Rook', 70], [4, 'sister', 'mill', 'Gather 8 ember herbs', 90],
    [5, 'captain', 'chapel', 'Escort the herb cart', 120], [6, 'mira', 'forge', 'Reforge the bell clapper', 140],
    [7, 'tomas', 'chapel', 'Deliver 2 iron lantern frames', 160], [8, 'wren', 'gate', 'Drive wolves from the mill road', 200],
    [9, 'captain', 'market', 'Light the 9 square braziers', 230], [10, 'sister', 'gate', 'Bless the gate stones', 270],
    [11, 'mira', 'market', 'Raise the festival lantern arch', 320], [12, 'pip', 'market', 'Face the Ember Wraith', 600],
  ];
  return rows.slice(0, count).map(([n, from, to, task, pay], i) => ({
    n, from, to, task, pay, onTime: n !== 8, day: 2 + i, stamp: npcById(from).stamp,
  }));
}

// Deterministic screenshot setups: real game states, late-season rich.
function setupShot(name) {
  state = newValeSeason(seed);
  if (name === 'town') {
    state.day = 10; state.coins = 486;
    state.gear = { lantern: true, cloak: true };
    state.questIndex = 8;
    state.activeQuest = { n: 9, from: 'captain', to: 'market', task: 'Light the 9 square braziers', pay: 230, days: 3, acceptedDay: 9, deadlineDay: 12 };
    state.questProgress = 5;
    state.ledger = fakeLedger(8);
    state.hero = { x: 60, z: 430, heading: -Math.PI / 2 + 0.25, speed: 0, step: 2.2 };
    state.cameraYaw = state.hero.heading;
  } else if (name === 'dialog') {
    state.day = 6; state.coins = 264;
    state.gear = { lantern: true };
    state.questIndex = 5;
    state.ledger = fakeLedger(5);
    state.mode = 'dialog';
    state.talkNpc = 'mira';
    state.hero = { x: 40, z: 60, heading: -2.2, speed: 0, step: 1.1 };
    state.cameraYaw = -2.0;
  } else if (name === 'wraith') {
    state.day = 14; state.coins = 912;
    state.gear = { lantern: true, cloak: true, sword: true };
    state.questIndex = 11;
    state.activeQuest = { n: 12, from: 'pip', to: 'market', task: 'Face the Ember Wraith', pay: 600, days: 4, acceptedDay: 12, deadlineDay: 16 };
    state.questProgress = 0;
    state.ledger = fakeLedger(11);
    state.festivalNight = true;
    state.hero = { x: -40, z: 380, heading: -Math.PI / 2, speed: 0, step: 3.4 };
    state.cameraYaw = state.hero.heading;
    state.wraith = { x: 340, z: -40 };
    state.wolves = { x: -520, z: 60, count: 3, age: 5 };
    state.wolvesDriven = 2;
  } else if (name === 'chronicle') {
    state.mode = 'chronicle';
    state.day = 14; state.coins = 1184;
    state.gear = { lantern: true, cloak: true, sword: true };
    state.questIndex = 12;
    state.ledger = fakeLedger(12);
    state.wolvesDriven = 3;
    state.seasonOver = true;
    state.festivalNight = true;
  }
}

function nearestNpc() {
  let best = null, bestD = Infinity;
  for (const npc of NPCS) {
    const d = Math.hypot(npc.x - state.hero.x, npc.z - state.hero.z);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return { npc: best, dist: bestD };
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (state.mode === 'chronicle' && k === 'enter') { startSeason(); return; }
  if (k === 'e') {
    if (state.mode === 'dialog') { state.mode = 'town'; state.talkNpc = null; return; }
    const { npc, dist } = nearestNpc();
    if (dist < 190 && (!state.activeQuest || state.activeQuest.n === 12)) {
      state.mode = 'dialog';
      state.talkNpc = npc.id;
      return;
    }
    say(workOnQuest(state));
    if (state.seasonOver) state.mode = 'chronicle';
    blip(520);
  }
  if (k === 'c') {
    const next = nextQuest(state);
    const { npc, dist } = nearestNpc();
    if (next && dist < 260 && npc.id === next.from) {
      const err = acceptQuest(state);
      say(err || `Quest ${state.activeQuest.n} accepted: ${state.activeQuest.task}.`);
      state.mode = 'town'; state.talkNpc = null;
      blip(err ? 180 : 660);
    } else if (next) {
      say(`Quest ${next.n} comes from ${npcById(next.from).name} — find them first.`);
    }
  }
  if (k === 'u') {
    const next = GEAR.find((g) => !state.gear[g.id]);
    if (!next) say('All three gear upgrades fitted.');
    else {
      const err = buyGear(state, next.id);
      say(err || `${next.name} fitted — look at your hero.`);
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
  advanceValeClock(state, dt);
  if (state.seasonOver && state.questIndex >= 12) { state.mode = 'chronicle'; return; }
  if (state.mode === 'dialog') return;
  const fwd = (keys['w'] || keys['arrowup'] ? 1 : 0) + (keys['s'] || keys['arrowdown'] ? -1 : 0);
  const strafe = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
  if (fwd || strafe) {
    const moveAngle = state.cameraYaw + Math.atan2(strafe, fwd);
    state.hero.heading = moveAngle;
    const speed = (keys['shift'] ? VALE.runSpeed : VALE.walkSpeed) * (state.gear.cloak ? 1.18 : 1);
    state.hero.x += Math.cos(moveAngle) * speed * dt;
    state.hero.z += Math.sin(moveAngle) * speed * dt;
    state.hero.step += dt * (keys['shift'] ? 13 : 9);
    const rr = Math.hypot(state.hero.x, state.hero.z);
    if (rr > VALE.townHalf) {
      state.hero.x *= VALE.townHalf / rr;
      state.hero.z *= VALE.townHalf / rr;
    }
  }
  maybeSpawnWolves(state, rand);
  const taken = updateWolves(state, dt);
  if (taken) say(`Wolves scattered your purse: -${taken} coins!`);
  if (state.activeQuest && state.activeQuest.n === 12 && !state.wraith) {
    state.wraith = { x: 340, z: -40 };
    say('The Ember Wraith comes for the bell!');
  }
}

function render(t) {
  ctx.clearRect(0, 0, 1280, 720);
  renderVale3d(state, t);
  if (state.mode === 'chronicle') drawChronicle(ctx, state, t);
  else drawValeHud(ctx, state, t);
}

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) update(1 / 60);
  render(performance.now() / 1000);
};
window.render_game_to_text = () => JSON.stringify({
  mode: state.mode,
  day: state.day, coins: state.coins,
  hero: { x: Math.round(state.hero.x), z: Math.round(state.hero.z) },
  quest: state.activeQuest
    ? { n: state.activeQuest.n, task: state.activeQuest.task, to: state.activeQuest.to, progress: state.questProgress }
    : null,
  questsClosed: state.ledger.length,
  gear: Object.keys(state.gear),
  wolves: !!state.wolves, wraith: !!state.wraith,
  note: 'x east, z south; WASD walk, E work/talk, C accept, U gear',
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
