// EMBER VALE — a living valley town you explore on foot. Five named districts
// around one market square, six named townsfolk with faces and grudges, twelve
// quests that chain from lost goats to the Ember Wraith, three gear upgrades
// you can see on your back, and one lantern festival closing the season.
//
//   5 districts · 6 named townsfolk · 12 quests · 3 gear upgrades ·
//   1 lantern festival

export const VALE = {
  townHalf: 1500,
  festivalDays: 14,
  daySeconds: 90,
  startCoins: 60,
  walkSpeed: 210,
  runSpeed: 340,
};

// Five districts, each a ring of buildings around the square with its own
// roofs, trade and landmark. x/z in world units, angle = where it sits.
export const DISTRICTS = [
  { id: 'market', name: 'Market Square', short: 'MARKET', angle: 0.0, dist: 0,
    roof: 0xc0392b, trade: 'stalls & the quest board', landmark: 'the Ember Bell tower' },
  { id: 'forge', name: 'Forge Row', short: 'FORGE', angle: -0.9, dist: 780,
    roof: 0x6e2c00, trade: 'smiths & gear upgrades', landmark: 'the great chimney' },
  { id: 'mill', name: 'Millbrook', short: 'MILL', angle: 0.85, dist: 820,
    roof: 0x2471a3, trade: 'grain, goats & the river', landmark: 'the waterwheel' },
  { id: 'chapel', name: 'Chapel Hill', short: 'CHAPEL', angle: 2.5, dist: 800,
    roof: 0x7d3c98, trade: 'herbs, bells & healing', landmark: 'the white chapel' },
  { id: 'gate', name: 'Gatewatch', short: 'GATE', angle: -2.45, dist: 840,
    roof: 0x1e8449, trade: 'guards, road & the wilds', landmark: 'the stone gate' },
];

export const NPCS = [
  { id: 'mira', name: 'Mira the Bellkeeper', district: 'market', title: 'Keeper of the Ember Bell',
    skin: '#d9a06b', hair: '#3a2415', hairStyle: 'bun', cloth: '#922b21', accent: '#f7dc6f',
    stamp: 'MIRA · BELL', x: 120, z: -140 },
  { id: 'tomas', name: 'Tomas Ironhand', district: 'forge', title: 'Master smith',
    skin: '#a96f45', hair: '#171310', hairStyle: 'cap', cloth: '#6e2c00', accent: '#f5b041',
    stamp: 'TOMAS · FORGE', x: -560, z: -520 },
  { id: 'wren', name: 'Wren Millbrook', district: 'mill', title: 'Miller & goat herder',
    skin: '#e0aa72', hair: '#7e5109', hairStyle: 'long', cloth: '#1a5276', accent: '#aed6f1',
    stamp: 'WREN · MILL', x: 590, z: -540 },
  { id: 'sister', name: 'Sister Anselm', district: 'chapel', title: 'Herbalist of Chapel Hill',
    skin: '#c98a5e', hair: '#4a2c14', hairStyle: 'bun', cloth: '#6c3483', accent: '#d5f5e3',
    stamp: 'ANSELM · CHAPEL', x: -640, z: 470 },
  { id: 'captain', name: 'Captain Rook', district: 'gate', title: 'Gatewatch captain',
    skin: '#9c6640', hair: '#2b1a12', hairStyle: 'band', cloth: '#145a32', accent: '#f9e79f',
    stamp: 'ROOK · GATE', x: 620, z: 520 },
  { id: 'pip', name: 'Pip the Lantern Boy', district: 'market', title: 'Festival runner',
    skin: '#b87a4e', hair: '#241611', hairStyle: 'cap', cloth: '#b9770e', accent: '#fdebd0',
    stamp: 'PIP · LANTERNS', x: -150, z: 170 },
];

// Twelve quests: errands first, then the valley's troubles, then the Wraith.
export const QUESTS = [
  { n: 1, from: 'pip', to: 'mill', task: 'Find 3 lost goats', pay: 40, days: 2,
    line: 'Wren\'s goats escaped again! Three of them, by the river!' },
  { n: 2, from: 'wren', to: 'market', task: 'Deliver 6 sacks of flour', pay: 55, days: 2,
    line: 'Flour for the festival stalls. Mind the square pigeons.' },
  { n: 3, from: 'tomas', to: 'gate', task: 'Carry 4 horseshoes to Rook', pay: 70, days: 2,
    line: 'Gatewatch horses go barefoot. Not on my watch.' },
  { n: 4, from: 'sister', to: 'mill', task: 'Gather 8 ember herbs', pay: 90, days: 3,
    line: 'Ember herb glows at dusk. The festival lamps need it.' },
  { n: 5, from: 'captain', to: 'chapel', task: 'Escort the herb cart', pay: 120, days: 3,
    line: 'Road\'s been strange at night. Walk with the cart, hero.' },
  { n: 6, from: 'mira', to: 'forge', task: 'Reforge the bell clapper', pay: 140, days: 3,
    line: 'The Ember Bell must ring true on festival night.' },
  { n: 7, from: 'tomas', to: 'chapel', task: 'Deliver 2 iron lantern frames', pay: 160, days: 3,
    line: 'Anselm\'s frames. Heavy, honest iron.' },
  { n: 8, from: 'wren', to: 'gate', task: 'Drive wolves from the mill road', pay: 200, days: 3,
    line: 'Wolves again — but their eyes burn orange this year.' },
  { n: 9, from: 'captain', to: 'market', task: 'Light the 9 square braziers', pay: 230, days: 3,
    line: 'If the braziers burn, the Wraith keeps its distance.' },
  { n: 10, from: 'sister', to: 'gate', task: 'Bless the gate stones', pay: 270, days: 3,
    line: 'Old stones, older prayers. Walk me there at dusk.' },
  { n: 11, from: 'mira', to: 'market', task: 'Raise the festival lantern arch', pay: 320, days: 4,
    line: 'Every district lends a lantern. Yours goes in the middle.' },
  { n: 12, from: 'pip', to: 'market', task: 'Face the Ember Wraith', pay: 600, days: 4,
    line: 'It\'s coming for the bell! Ring it, hero — ring it loud!' },
];

export const GEAR = [
  { id: 'lantern', name: 'Ember Lantern', cost: 120, blurb: 'Light radius doubled, wraiths keep back' },
  { id: 'cloak', name: 'Warden Cloak', cost: 180, blurb: 'Run faster, wolves hesitate' },
  { id: 'sword', name: 'Bellmetal Sword', cost: 260, blurb: 'The Wraith can be driven off' },
];

export function districtById(id) { return DISTRICTS.find((d) => d.id === id); }
export function npcById(id) { return NPCS.find((n) => n.id === id); }
export function districtCentre(d) {
  return { x: Math.cos(d.angle) * d.dist, z: Math.sin(d.angle) * d.dist };
}
