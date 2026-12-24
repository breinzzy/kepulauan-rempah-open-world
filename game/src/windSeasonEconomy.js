// The wind-season economy: one boat, one hold, one purse, twelve contracts and
// thirty days. Every coin in the ledger is earned by reading the price gradient
// between islands and deciding what risk a crate is worth — storm water, pirate
// water, or the safe long way around while the season clock runs.

import { WORLD, ISLANDS, CONTRACTS, UPGRADES, islandById, merchantById, marketPrice, windForDay } from './spiceArchipelagoWorld.js';

export function newSeason(seed) {
  return {
    seed,
    mode: 'sail',            // sail | dock | ledger
    day: 1,
    dayClock: 0,             // seconds into the current day
    coins: WORLD.startCoins,
    cargo: {},               // spiceId -> crates aboard (free trade)
    contractCargo: 0,        // crates sealed for the active contract
    contractIndex: 0,        // next contract to offer
    activeContract: null,    // { ...CONTRACTS[i], acceptedDay, deadlineDay }
    ledger: [],              // closed contracts: {n, from, to, spice, crates, pay, onTime, stamp}
    upgrades: {},            // id -> true
    boat: { x: -760, z: 300, heading: -0.5, speed: 0 },
    cameraYaw: -0.5,
    dockIsland: null,
    walker: { x: 0, facing: 1, step: 0 },
    storm: null,             // {x, z, radius, drift}
    pirate: null,            // {x, z, heading, boardTimer}
    message: '',
    messageTimer: 0,
    trades: 0,
    stormsRidden: 0,
    piratesEscaped: 0,
    seasonOver: false,
  };
}

export function cargoCap(state) {
  return state.upgrades.hold ? 40 : WORLD.startCargoCap;
}

export function cargoUsed(state) {
  let used = state.contractCargo;
  for (const id in state.cargo) used += state.cargo[id];
  return used;
}

export function boatTopSpeed(state) {
  return WORLD.baseBoatSpeed * (state.upgrades.sail ? 1.35 : 1);
}

// Sailing with the prevailing wind is free speed; beating against it is the tax
// every route pays. Returns a multiplier on top speed for a heading.
export function windFactor(state, heading) {
  const wind = windForDay(state.day, state.seed);
  const align = Math.cos(heading - wind.angle); // 1 = running with the wind
  return 1 + align * 0.38 * wind.strength;
}

export function priceAt(state, islandId, spiceId) {
  return marketPrice(islandById(islandId), spiceId, state.day, state.seed);
}

// Buy one crate of free-trade cargo at the docked island. Returns a reason
// string when the trade cannot happen, so the HUD can say why in plain words.
export function buyCrate(state, spiceId) {
  if (!state.dockIsland) return 'Dock first.';
  if (cargoUsed(state) >= cargoCap(state)) return 'Hold is full.';
  const price = priceAt(state, state.dockIsland, spiceId);
  if (state.coins < price) return 'Not enough coins.';
  state.coins -= price;
  state.cargo[spiceId] = (state.cargo[spiceId] || 0) + 1;
  state.trades++;
  return '';
}

export function sellCrate(state, spiceId) {
  if (!state.dockIsland) return 'Dock first.';
  if (!state.cargo[spiceId]) return 'None aboard.';
  const price = priceAt(state, state.dockIsland, spiceId);
  state.coins += price;
  state.cargo[spiceId]--;
  state.trades++;
  return '';
}

// The merchant who offers the next contract, or null when the arc is done.
export function nextContract(state) {
  if (state.activeContract || state.contractIndex >= CONTRACTS.length) return null;
  return CONTRACTS[state.contractIndex];
}

export function acceptContract(state) {
  const offer = nextContract(state);
  if (!offer) return 'No contract on offer.';
  const giver = merchantById(offer.from);
  if (state.dockIsland !== giver.island) return `See ${giver.name} on ${islandById(giver.island).name}.`;
  if (cargoUsed(state) + offer.crates > cargoCap(state)) return 'Hold too small — sell cargo or buy the Deckhouse Hold.';
  state.activeContract = {
    ...offer,
    acceptedDay: state.day,
    deadlineDay: Math.min(WORLD.seasonDays, state.day + offer.days),
  };
  state.contractCargo = offer.crates;
  state.contractIndex++;
  return '';
}

// Delivering is automatic on docking at the destination with the sealed crates;
// late delivery pays half and the ledger says so, because the season is honest.
export function tryDeliverContract(state) {
  const c = state.activeContract;
  if (!c || state.dockIsland !== c.to) return null;
  const onTime = state.day <= c.deadlineDay;
  const pay = onTime ? c.pay : Math.floor(c.pay / 2);
  state.coins += pay;
  state.contractCargo = 0;
  state.activeContract = null;
  const entry = {
    n: c.n, from: c.from, to: c.to, spice: c.spice, crates: c.crates,
    pay, onTime, day: state.day, stamp: merchantById(c.from).stamp,
  };
  state.ledger.push(entry);
  return entry;
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return 'No such upgrade.';
  if (state.upgrades[upgradeId]) return 'Already fitted.';
  if (!state.dockIsland) return 'Dock first — shipwrights need a pier.';
  if (state.coins < up.cost) return `Needs ${up.cost} coins.`;
  state.coins -= up.cost;
  state.upgrades[upgradeId] = true;
  return '';
}

// One tick of season time. Days roll the market and the wind; the season ends
// when day 30 closes or the twelfth contract lands, whichever comes first.
export function advanceSeasonClock(state, dt) {
  state.dayClock += dt;
  if (state.dayClock >= WORLD.daySeconds) {
    state.dayClock -= WORLD.daySeconds;
    state.day++;
    if (state.day > WORLD.seasonDays) {
      state.day = WORLD.seasonDays;
      state.seasonOver = true;
    }
  }
  if (state.ledger.length >= CONTRACTS.length) state.seasonOver = true;
}

// Storms breed on the long crossings, more often late in the season. A storm is
// a visible cell of bad water: inside it the boat slows, cargo can wash over
// (free-trade crates only — sealed contract crates are lashed down), and the
// decision is always the same: ride it out, or run around and lose the day.
export function maybeSpawnStorm(state, rand) {
  if (state.storm || state.mode !== 'sail') return;
  const lateSeason = state.day / WORLD.seasonDays;
  if (rand() > 0.0016 + lateSeason * 0.0022) return;
  const a = rand() * Math.PI * 2;
  const d = 900 + rand() * 700;
  state.storm = {
    x: state.boat.x + Math.cos(a) * d,
    z: state.boat.z + Math.sin(a) * d,
    radius: 420 + rand() * 260,
    drift: a + Math.PI / 2,
    age: 0,
  };
}

export function updateStorm(state, dt, rand) {
  const s = state.storm;
  if (!s) return;
  s.age += dt;
  s.x += Math.cos(s.drift) * 14 * dt;
  s.z += Math.sin(s.drift) * 14 * dt;
  if (s.age > 150) { state.storm = null; return; }
  const dx = state.boat.x - s.x, dz = state.boat.z - s.z;
  const inside = dx * dx + dz * dz < s.radius * s.radius;
  state.inStorm = inside;
  if (inside && rand() < dt * 0.05) {
    // A crate washes over the side. The hold upgrade's deckhouse prevents it.
    if (!state.upgrades.hold) {
      const ids = Object.keys(state.cargo).filter((id) => state.cargo[id] > 0);
      if (ids.length) {
        const id = ids[Math.floor(rand() * ids.length)];
        state.cargo[id]--;
        state.message = 'A crate of ' + id + ' washed overboard!';
        state.messageTimer = 3;
      }
    }
  }
  if (!inside && state.wasInStorm) state.stormsRidden++;
  state.wasInStorm = inside;
}

// Pirates work the middle water between the fort and the market. They chase,
// and if they stay alongside long enough they take a cut of the purse — the
// ironwood hull band doubles the time you have to shake them off.
export function maybeSpawnPirate(state, rand) {
  if (state.pirate || state.mode !== 'sail' || state.contractIndex < 4) return;
  if (rand() > 0.0011) return;
  const a = rand() * Math.PI * 2;
  state.pirate = {
    x: state.boat.x + Math.cos(a) * 1100,
    z: state.boat.z + Math.sin(a) * 1100,
    heading: a + Math.PI,
    boardTimer: 0,
    age: 0,
  };
}

export function updatePirate(state, dt) {
  const p = state.pirate;
  if (!p) return null;
  p.age += dt;
  const dx = state.boat.x - p.x, dz = state.boat.z - p.z;
  const dist = Math.hypot(dx, dz);
  const want = Math.atan2(dz, dx);
  let turn = want - p.heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  p.heading += Math.max(-0.7 * dt, Math.min(0.7 * dt, turn));
  const speed = boatTopSpeed(state) * 0.94;
  p.x += Math.cos(p.heading) * speed * dt;
  p.z += Math.sin(p.heading) * speed * dt;
  if (dist < 150) {
    p.boardTimer += dt;
    const needed = state.upgrades.hull ? 14 : 7;
    if (p.boardTimer >= needed) {
      const taken = Math.min(state.coins, 60 + state.contractIndex * 12);
      state.coins -= taken;
      state.pirate = null;
      return taken;
    }
  } else {
    p.boardTimer = Math.max(0, p.boardTimer - dt * 0.5);
  }
  if (p.age > 100 || dist > 2600) {
    state.pirate = null;
    state.piratesEscaped++;
  }
  return null;
}

// The final title in the ledger, from contracts closed and coins kept. The top
// title is the one Joko names in the twelfth contract.
export function seasonTitle(state) {
  const done = state.ledger.length;
  const onTime = state.ledger.filter((e) => e.onTime).length;
  if (done >= 12 && state.coins >= 900) return 'Saudagar Angin Timur';
  if (done >= 10) return 'Master of the Spice Roads';
  if (done >= 7) return 'Seasoned Island Trader';
  if (done >= 4) return 'Harbour Runner';
  if (onTime >= 1) return 'Deckhand of the Monsoon';
  return 'Still Learning the Reefs';
}

export function ledgerTotals(state) {
  return {
    contractsDone: state.ledger.length,
    contractsTotal: CONTRACTS.length,
    earned: state.ledger.reduce((sum, e) => sum + e.pay, 0),
    onTime: state.ledger.filter((e) => e.onTime).length,
    coins: state.coins,
    trades: state.trades,
    stormsRidden: state.stormsRidden,
    piratesEscaped: state.piratesEscaped,
    title: seasonTitle(state),
  };
}

export { ISLANDS };
