// EMBER VALE — quest season state: coins, gear, the twelve-quest chain, the
// festival clock, wolves on the mill road and the Ember Wraith at the end.

import { VALE, QUESTS, GEAR, npcById, districtById, districtCentre } from './emberValeWorld.js';

export function newValeSeason(seed) {
  return {
    seed,
    mode: 'town', // town | dialog | chronicle
    day: 1,
    dayClock: 0,
    coins: VALE.startCoins,
    hero: { x: 0, z: 260, heading: -Math.PI / 2, speed: 0, step: 0 },
    cameraYaw: -Math.PI / 2,
    questIndex: 0,
    activeQuest: null,
    questProgress: 0,
    ledger: [],
    gear: {},
    talkNpc: null,
    wolves: null,
    wraith: null,
    festivalNight: false,
    seasonOver: false,
    message: '',
    messageTimer: 0,
    questsDone: 0,
    wolvesDriven: 0,
  };
}

export function nextQuest(state) {
  return state.questIndex < QUESTS.length ? QUESTS[state.questIndex] : null;
}

export function acceptQuest(state) {
  const q = nextQuest(state);
  if (!q) return 'No quests left on the board.';
  if (state.activeQuest) return 'Finish the current quest first.';
  state.activeQuest = { ...q, acceptedDay: state.day, deadlineDay: state.day + q.days };
  state.questProgress = 0;
  return null;
}

// Quest progress is made by reaching the destination district and pressing E;
// each press does one unit of the task (goats found, braziers lit...).
export function questTargetCount(q) {
  const m = q.task.match(/\d+/);
  return m ? Number(m[0]) : 1;
}

export function heroDistrict(state) {
  let best = null, bestD = Infinity;
  for (const id of ['market', 'forge', 'mill', 'chapel', 'gate']) {
    const c = districtCentre(districtById(id));
    const d = Math.hypot(c.x - state.hero.x, c.z - state.hero.z);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}

export function workOnQuest(state) {
  const q = state.activeQuest;
  if (!q) return 'No active quest — check the board in Market Square.';
  if (heroDistrict(state) !== q.to) {
    return `The task waits in ${districtById(q.to).name}. Follow the lantern trail.`;
  }
  state.questProgress += 1;
  const need = questTargetCount(q);
  if (state.questProgress < need) {
    return `${q.task}: ${state.questProgress} of ${need} done.`;
  }
  const onTime = state.day <= q.deadlineDay;
  const pay = onTime ? q.pay : Math.floor(q.pay / 2);
  state.coins += pay;
  state.ledger.push({
    n: q.n, from: q.from, to: q.to, task: q.task, pay, onTime,
    day: state.day, stamp: npcById(q.from).stamp,
  });
  state.questIndex += 1;
  state.activeQuest = null;
  state.questsDone += 1;
  if (state.questIndex >= QUESTS.length) state.seasonOver = true;
  return `Quest ${q.n} complete: +${pay} coins${onTime ? '' : ' (late, half pay)'}.`;
}

export function buyGear(state, gearId) {
  const g = GEAR.find((x) => x.id === gearId);
  if (!g) return 'No such gear.';
  if (state.gear[gearId]) return `${g.name} already fitted.`;
  if (state.coins < g.cost) return `${g.name} costs ${g.cost} coins — you have ${state.coins}.`;
  state.coins -= g.cost;
  state.gear[gearId] = true;
  return null;
}

export function advanceValeClock(state, dt) {
  state.dayClock += dt;
  if (state.dayClock >= VALE.daySeconds) {
    state.dayClock -= VALE.daySeconds;
    state.day += 1;
    if (state.day > VALE.festivalDays) {
      state.day = VALE.festivalDays;
      state.seasonOver = true;
    }
  }
  state.festivalNight = state.day >= VALE.festivalDays - 1;
}

export function maybeSpawnWolves(state, rand) {
  if (state.wolves || state.day < 5 || rand() > 0.0006) return;
  const a = rand() * Math.PI * 2;
  state.wolves = {
    x: state.hero.x + Math.cos(a) * 700,
    z: state.hero.z + Math.sin(a) * 700,
    count: 3, age: 0,
  };
}

export function updateWolves(state, dt) {
  const w = state.wolves;
  if (!w) return null;
  w.age += dt;
  const dx = state.hero.x - w.x, dz = state.hero.z - w.z;
  const d = Math.hypot(dx, dz) || 1;
  const speed = state.gear.cloak ? 95 : 150;
  w.x += (dx / d) * speed * dt;
  w.z += (dz / d) * speed * dt;
  if (d < 70) {
    state.wolves = null;
    const taken = Math.min(state.coins, 35);
    state.coins -= taken;
    return taken;
  }
  if (w.age > 45) { state.wolves = null; state.wolvesDriven += 1; }
  return null;
}

export function chronicleTotals(state) {
  const earned = state.ledger.reduce((s, r) => s + r.pay, 0);
  const onTime = state.ledger.filter((r) => r.onTime).length;
  let title = 'Stranger of the Vale';
  if (state.ledger.length >= 12) title = 'Bellringer of Ember Vale';
  else if (state.ledger.length >= 9) title = 'Warden of the Five Districts';
  else if (state.ledger.length >= 6) title = 'Friend of the Festival';
  else if (state.ledger.length >= 3) title = 'Known in the Square';
  return { earned, onTime, title };
}
