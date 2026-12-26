// THUNDER VALLEY — migration season state: amber, saddle gear, the twelve
// drives, the volcano clock, raptors on the herd road and the T-rex at the end.

import { VALLEY, DRIVES, SADDLE, herderById, holeById, holeCentre } from './thunderValleyWorld.js';

export function newValleySeason(seed) {
  return {
    seed,
    mode: 'town', // town | dialog | chronicle
    day: 1,
    dayClock: 0,
    amber: VALLEY.startAmber,
    rider: { x: 0, z: 340, heading: -Math.PI / 2, speed: 0, step: 0 },
    cameraYaw: -Math.PI / 2,
    driveIndex: 0,
    activeDrive: null,
    driveProgress: 0,
    ledger: [],
    saddle: {},
    talkHerder: null,
    raptors: null,
    trex: null,
    migrationNight: false,
    seasonOver: false,
    message: '',
    messageTimer: 0,
    drivesDone: 0,
    raptorsDriven: 0,
  };
}

export function nextDrive(state) {
  return state.driveIndex < DRIVES.length ? DRIVES[state.driveIndex] : null;
}

export function acceptDrive(state) {
  const q = nextDrive(state);
  if (!q) return 'No drives left on the totem.';
  if (state.activeDrive) return 'Finish the current drive first.';
  state.activeDrive = { ...q, acceptedDay: state.day, deadlineDay: state.day + q.days };
  state.driveProgress = 0;
  return null;
}

// Quest progress is made by reaching the destination district and pressing E;
// each press does one unit of the task (goats found, braziers lit...).
export function driveTargetCount(q) {
  const m = q.task.match(/\d+/);
  return m ? Number(m[0]) : 1;
}

export function riderHole(state) {
  let best = null, bestD = Infinity;
  for (const id of ['fern', 'bone', 'amber', 'ash', 'reed']) {
    const c = holeCentre(holeById(id));
    const d = Math.hypot(c.x - state.rider.x, c.z - state.rider.z);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}

export function workOnDrive(state) {
  const q = state.activeDrive;
  if (!q) return 'No active drive — check the totem at Fern Hollow.';
  if (riderHole(state) !== q.to) {
    return `The herd waits at ${holeById(q.to).name}. Follow the banner trail.`;
  }
  state.driveProgress += 1;
  const need = driveTargetCount(q);
  if (state.driveProgress < need) {
    return `${q.task}: ${state.driveProgress} of ${need} done.`;
  }
  const onTime = state.day <= q.deadlineDay;
  const pay = onTime ? q.pay : Math.floor(q.pay / 2);
  state.amber += pay;
  state.ledger.push({
    n: q.n, from: q.from, to: q.to, task: q.task, pay, onTime,
    day: state.day, stamp: herderById(q.from).stamp,
  });
  state.driveIndex += 1;
  state.activeDrive = null;
  state.drivesDone += 1;
  if (state.driveIndex >= DRIVES.length) state.seasonOver = true;
  return `Drive ${q.n} complete: +${pay} amber${onTime ? '' : ' (late, half pay)'}.`;
}

export function buySaddle(state, gearId) {
  const g = SADDLE.find((x) => x.id === gearId);
  if (!g) return 'No such saddle gear.';
  if (state.saddle[gearId]) return `${g.name} already fitted on your mount.`;
  if (state.amber < g.cost) return `${g.name} costs ${g.cost} amber — you have ${state.amber}.`;
  state.amber -= g.cost;
  state.saddle[gearId] = true;
  return null;
}

export function advanceValleyClock(state, dt) {
  state.dayClock += dt;
  if (state.dayClock >= VALLEY.daySeconds) {
    state.dayClock -= VALLEY.daySeconds;
    state.day += 1;
    if (state.day > VALLEY.migrationDays) {
      state.day = VALLEY.migrationDays;
      state.seasonOver = true;
    }
  }
  state.migrationNight = state.day >= VALLEY.migrationDays - 1;
}

export function maybeSpawnRaptors(state, rand) {
  if (state.raptors || state.day < 5 || rand() > 0.0006) return;
  const a = rand() * Math.PI * 2;
  state.raptors = {
    x: state.rider.x + Math.cos(a) * 700,
    z: state.rider.z + Math.sin(a) * 700,
    count: 3, age: 0,
  };
}

export function updateRaptors(state, dt) {
  const w = state.raptors;
  if (!w) return null;
  w.age += dt;
  const dx = state.rider.x - w.x, dz = state.rider.z - w.z;
  const d = Math.hypot(dx, dz) || 1;
  const speed = state.saddle.banners ? 95 : 150;
  w.x += (dx / d) * speed * dt;
  w.z += (dz / d) * speed * dt;
  if (d < 70) {
    state.raptors = null;
    const taken = Math.min(state.amber, 35);
    state.amber -= taken;
    return taken;
  }
  if (w.age > 45) { state.raptors = null; state.raptorsDriven += 1; }
  return null;
}

export function migrationTotals(state) {
  const earned = state.ledger.reduce((s, r) => s + r.pay, 0);
  const onTime = state.ledger.filter((r) => r.onTime).length;
  let title = 'Stranger of the Valley';
  if (state.ledger.length >= 12) title = 'Thunder Herder of the Valley';
  else if (state.ledger.length >= 9) title = 'Warden of the Five Holes';
  else if (state.ledger.length >= 6) title = 'Friend of the Herds';
  else if (state.ledger.length >= 3) title = 'Known at Fern Hollow';
  return { earned, onTime, title };
}
