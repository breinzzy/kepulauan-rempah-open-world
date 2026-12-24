// KEPULAUAN REMPAH — the world itself: five named spice islands scattered over one
// open sea, six named merchants who remember what you did for them, and the twelve
// trade contracts that carry a single wind season from first cargo to final ledger.
//
// The map is deliberately small and dense. Every island is visible from the next
// one on a clear morning, every landmark answers the question "where am I?" before
// the minimap does, and every route crosses water that can turn on you: the wind
// season is a clock, not a backdrop.

export const WORLD = {
  // Sea plane in world units. The boat sails freely inside it; the reef ring at
  // the edge is scenery and a soft wall, never an invisible one.
  seaHalf: 2400,
  seasonDays: 30,          // one wind season, then the ledger closes
  daySeconds: 75,          // a full day of sailing at cruising speed
  startCoins: 140,
  startCargoCap: 24,       // crates; the hold upgrade raises this
  baseBoatSpeed: 118,      // world units per second with a fair wind
  walkSpeed: 150,          // dockside, pixels per second in dock space
};

export const SPICES = [
  { id: 'nutmeg',   name: 'Nutmeg',   color: '#b5651d', sack: '#8a4b16' },
  { id: 'clove',    name: 'Clove',    color: '#7a3b2e', sack: '#5d2c21' },
  { id: 'pepper',   name: 'Pepper',   color: '#3d3d4d', sack: '#2b2b38' },
  { id: 'cinnamon', name: 'Cinnamon', color: '#c98a3d', sack: '#a06a2c' },
  { id: 'salt',     name: 'Salt',     color: '#f2ead8', sack: '#d8cdb2' },
];

// x/z on the sea plane (z grows south), radius of the island body, the landmark a
// sailor steers by, and the spice the island grows cheap. Prices are base coins
// per crate before the daily market swing; the home spice is always the bargain
// and the farthest island always pays for it — that gradient IS the game.
export const ISLANDS = [
  {
    id: 'pala', name: 'Pulau Pala', short: 'PALA', x: -1180, z: 620, radius: 330,
    landmark: 'lighthouse', landmarkName: 'the striped lighthouse',
    homeSpice: 'nutmeg', hill: '#3f9e57', hillDark: '#2c7a42', sand: '#f4d98c',
    roof: '#c0392b', motto: 'Nutmeg groves, honest scales.',
    prices: { nutmeg: 6, clove: 21, pepper: 19, cinnamon: 24, salt: 9 },
  },
  {
    id: 'cengkeh', name: 'Pulau Cengkeh', short: 'CENGKEH', x: 240, z: 1080, radius: 300,
    landmark: 'volcano', landmarkName: 'the smoking volcano',
    homeSpice: 'clove', hill: '#57a047', hillDark: '#3d7a33', sand: '#efd08a',
    roof: '#8e44ad', motto: 'Cloves dry on every roof.',
    prices: { nutmeg: 20, clove: 5, pepper: 22, cinnamon: 18, salt: 11 },
  },
  {
    id: 'lada', name: 'Pulau Lada', short: 'LADA', x: 1240, z: 240, radius: 320,
    landmark: 'fort', landmarkName: 'the old stone fort',
    homeSpice: 'pepper', hill: '#2e8b6e', hillDark: '#1f6b53', sand: '#f6dd9a',
    roof: '#2471a3', motto: 'Pepper vines, fort guns, fair winds.',
    prices: { nutmeg: 23, clove: 19, pepper: 6, cinnamon: 21, salt: 12 },
  },
  {
    id: 'kayumanis', name: 'Pulau Kayu Manis', short: 'KAYU MANIS', x: 760, z: -980, radius: 310,
    landmark: 'market', landmarkName: 'the floating market',
    homeSpice: 'cinnamon', hill: '#6aa84f', hillDark: '#4c7f38', sand: '#f2d492',
    roof: '#d4820a', motto: 'Cinnamon bark, market bells.',
    prices: { nutmeg: 25, clove: 23, pepper: 20, cinnamon: 6, salt: 14 },
  },
  {
    id: 'garam', name: 'Pulau Garam', short: 'GARAM', x: -860, z: -900, radius: 340,
    landmark: 'saltflats', landmarkName: 'the white salt flats',
    homeSpice: 'salt', hill: '#8fbf6f', hillDark: '#6d9c50', sand: '#faf3df',
    roof: '#148f77', motto: 'Salt white as morning paper.',
    prices: { nutmeg: 18, clove: 25, pepper: 24, cinnamon: 27, salt: 3 },
  },
];

// Six merchants, each with a face the portrait painter can draw from these few
// numbers, a temperament that colours their contract lines, and a stamp that ends
// up in the ledger when their contract closes.
export const MERCHANTS = [
  { id: 'sari',   name: 'Sari Wulandari', island: 'pala',      title: 'Nutmeg factor',
    skin: '#c98a5e', hair: '#2b1a12', hairStyle: 'bun',   cloth: '#c0392b', accent: '#f7dc6f',
    stamp: 'SARI · PALA', temperament: 'warm' },
  { id: 'bimo',   name: 'Bimo Prasetyo',  island: 'cengkeh',   title: 'Clove broker',
    skin: '#a96f45', hair: '#171310', hairStyle: 'cap',   cloth: '#6c3483', accent: '#f5b041',
    stamp: 'BIMO · CENGKEH', temperament: 'blunt' },
  { id: 'ratna',  name: 'Ratna Kusuma',   island: 'lada',      title: 'Pepper guildmaster',
    skin: '#d9a06b', hair: '#3a2415', hairStyle: 'long',  cloth: '#1a5276', accent: '#aed6f1',
    stamp: 'RATNA · LADA', temperament: 'exact' },
  { id: 'dimas',  name: 'Dimas Anggara',  island: 'kayumanis', title: 'Cinnamon factor',
    skin: '#b87a4e', hair: '#241611', hairStyle: 'band',  cloth: '#b9770e', accent: '#fdebd0',
    stamp: 'DIMAS · KAYU MANIS', temperament: 'jolly' },
  { id: 'laras',  name: 'Laras Maheswari', island: 'garam',    title: 'Salt warden',
    skin: '#e0aa72', hair: '#4a2c14', hairStyle: 'bun',   cloth: '#117864', accent: '#d5f5e3',
    stamp: 'LARAS · GARAM', temperament: 'calm' },
  { id: 'joko',   name: 'Joko Santoso',   island: 'pala',      title: 'Harbourmaster',
    skin: '#9c6640', hair: '#5d4037', hairStyle: 'cap',   cloth: '#4d5656', accent: '#f9e79f',
    stamp: 'JOKO · HARBOUR', temperament: 'wry' },
];

// The campaign: twelve contracts in a fixed arc. Early legs teach the price
// gradient on short hops; the middle opens the long diagonal crossings where
// storms and pirates live; the last three chain the whole archipelago together
// against the closing season. `crates` is cargo you must carry, `pay` the coins
// on delivery, `days` the deadline in season days from acceptance.
export const CONTRACTS = [
  { n: 1,  from: 'sari',  to: 'cengkeh',   spice: 'nutmeg',   crates: 8,  pay: 95,  days: 4,
    line: 'Eight crates of Pala nutmeg for Bimo, before the clove boats leave.' },
  { n: 2,  from: 'bimo',  to: 'lada',      spice: 'clove',    crates: 10, pay: 130, days: 4,
    line: 'Ratna pays fort prices for clove. Ten crates, no excuses.' },
  { n: 3,  from: 'ratna', to: 'kayumanis', spice: 'pepper',   crates: 10, pay: 150, days: 4,
    line: 'Pepper for the floating market. The guild watches your wake.' },
  { n: 4,  from: 'dimas', to: 'garam',     spice: 'cinnamon', crates: 12, pay: 210, days: 5,
    line: 'Cinnamon to the salt flats! Long water, good money, ha!' },
  { n: 5,  from: 'laras', to: 'pala',      spice: 'salt',     crates: 16, pay: 190, days: 5,
    line: 'Salt keeps nutmeg crews alive. Sixteen crates to Pala, steady now.' },
  { n: 6,  from: 'joko',  to: 'lada',      spice: 'nutmeg',   crates: 14, pay: 260, days: 5,
    line: 'Harbourmaster business: nutmeg to the fort, and mind the pirates.' },
  { n: 7,  from: 'ratna', to: 'garam',     spice: 'pepper',   crates: 14, pay: 300, days: 5,
    line: 'Pepper across the long diagonal. The guild doubles late fees.' },
  { n: 8,  from: 'laras', to: 'kayumanis', spice: 'salt',     crates: 18, pay: 320, days: 5,
    line: 'The market bell rings for salt. Eighteen crates, if your hold allows.' },
  { n: 9,  from: 'dimas', to: 'pala',      spice: 'cinnamon', crates: 16, pay: 360, days: 5,
    line: 'Cinnamon home to Pala! Sari will pretend not to smile.' },
  { n: 10, from: 'sari',  to: 'kayumanis', spice: 'nutmeg',   crates: 18, pay: 430, days: 5,
    line: 'The season turns. Eighteen crates, and the wind owes you nothing.' },
  { n: 11, from: 'bimo',  to: 'garam',     spice: 'clove',    crates: 18, pay: 470, days: 5,
    line: 'Clove to the salt warden. Storm season. Earn it.' },
  { n: 12, from: 'joko',  to: 'pala',      spice: 'cinnamon', crates: 20, pay: 650, days: 6,
    line: 'Last contract of the season: bring the cinnamon home, Saudagar.' },
];

// Three upgrades, each one visible on the boat the moment it is bought: a taller
// striped sail, a reinforced hull band with a figurehead, and a deckhouse hold.
export const UPGRADES = [
  { id: 'sail', name: 'Striped Monsoon Sail', cost: 220, blurb: '+35% speed, storms push you less' },
  { id: 'hull', name: 'Ironwood Hull Band',   cost: 300, blurb: 'Pirates need twice as long to board' },
  { id: 'hold', name: 'Deckhouse Hold',       cost: 260, blurb: 'Cargo cap 24 → 40 crates' },
];

export function islandById(id) { return ISLANDS.find((i) => i.id === id); }
export function merchantById(id) { return MERCHANTS.find((m) => m.id === id); }
export function spiceById(id) { return SPICES.find((s) => s.id === id); }
export function merchantsOn(islandId) { return MERCHANTS.filter((m) => m.island === islandId); }

// Deterministic daily market swing: same seed, same prices, every run. The swing
// moves each island/spice pair by -25%..+35% so yesterday's perfect route is only
// today's good idea.
export function marketPrice(island, spiceId, day, seed) {
  const base = island.prices[spiceId];
  let h = seed ^ (day * 2654435761) ^ (spiceId.length * 40503);
  for (const ch of island.id + spiceId) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  const swing = ((h % 61) - 25) / 100; // -0.25 .. +0.35
  return Math.max(1, Math.round(base * (1 + swing)));
}

// The wind season turns like a slow compass: each day has a prevailing direction
// (radians, 0 = east) that speeds a boat sailing with it and fights one sailing
// against it. Late season winds swing harder and storms breed more often.
export function windForDay(day, seed) {
  let h = (seed ^ (day * 2246822519)) >>> 0;
  h = (h ^ (h >> 13)) * 3266489917 >>> 0;
  const angle = ((h % 628) / 100) - Math.PI;
  const strength = 0.55 + Math.min(0.45, day / WORLD.seasonDays * 0.5);
  return { angle, strength };
}

export const WIND_NAMES = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export function windName(angle) {
  const idx = Math.round(((angle + Math.PI) / (Math.PI * 2)) * 8) % 8;
  return WIND_NAMES[(idx + 6) % 8];
}
