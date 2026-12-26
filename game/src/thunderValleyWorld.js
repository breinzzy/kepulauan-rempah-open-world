// THUNDER VALLEY — a giant dinosaur valley you cross on the back of a
// sauropod. Five named watering holes, six named herders, twelve herd drives,
// three saddle upgrades you can see on your mount, and one great migration
// before the volcano wakes.
//
//   5 watering holes · 6 named herders · 12 drives · 3 saddle upgrades ·
//   1 great migration

export const VALLEY = {
  worldHalf: 1900,
  migrationDays: 12,
  daySeconds: 90,
  startAmber: 80,
  rideSpeed: 300,
  gallopSpeed: 470,
};

// Five watering holes around the valley floor, each with its own herd,
// landmark and banner colour.
export const HOLES = [
  { id: 'fern', name: 'Fern Hollow', short: 'FERN', angle: 0.0, dist: 0,
    herd: 'triceratops', landmark: 'the fern grove camp', color: 0x27ae60 },
  { id: 'bone', name: 'Bone Flats', short: 'BONE', angle: -0.95, dist: 1050,
    herd: 'stegosaurus', landmark: 'the ribcage arch', color: 0xd5c6a1 },
  { id: 'amber', name: 'Amber Falls', short: 'AMBER', angle: 0.9, dist: 1100,
    herd: 'sauropods', landmark: 'the waterfall cliff', color: 0xe67e22 },
  { id: 'ash', name: 'Ashen Slope', short: 'ASH', angle: 2.55, dist: 1080,
    herd: 'ankylosaurs', landmark: 'the smoking volcano', color: 0x616a6b },
  { id: 'reed', name: 'Reed Marsh', short: 'REED', angle: -2.5, dist: 1120,
    herd: 'hadrosaurs', landmark: 'the reed towers', color: 0x2471a3 },
];

export const HERDERS = [
  { id: 'kala', name: 'Kala Longneck', hole: 'fern', title: 'Sauropod rider of Fern Hollow',
    skin: '#a96f45', hair: '#241611', hairStyle: 'long', cloth: '#1e8449', accent: '#f7dc6f',
    stamp: 'KALA · FERN', x: 180, z: -200 },
  { id: 'boru', name: 'Boru Bonecarver', hole: 'bone', title: 'Keeper of the ribcage arch',
    skin: '#d9a06b', hair: '#3a2415', hairStyle: 'band', cloth: '#7e5109', accent: '#fdf6e3',
    stamp: 'BORU · BONE', x: -760, z: -700 },
  { id: 'sena', name: 'Sena Amberfall', hole: 'amber', title: 'Waterfall scout',
    skin: '#c98a5e', hair: '#171310', hairStyle: 'bun', cloth: '#b9770e', accent: '#aed6f1',
    stamp: 'SENA · AMBER', x: 800, z: -720 },
  { id: 'turo', name: 'Turo Ashwalker', hole: 'ash', title: 'Volcano watcher',
    skin: '#9c6640', hair: '#2b1a12', hairStyle: 'cap', cloth: '#515a5a', accent: '#ff8c42',
    stamp: 'TURO · ASH', x: -860, z: 620 },
  { id: 'miri', name: 'Miri Reedwhistler', hole: 'reed', title: 'Hadrosaur caller',
    skin: '#e0aa72', hair: '#7e5109', hairStyle: 'long', cloth: '#1a5276', accent: '#d5f5e3',
    stamp: 'MIRI · REED', x: 840, z: 680 },
  { id: 'palu', name: 'Palu the Egg Runner', hole: 'fern', title: 'Fastest feet in the valley',
    skin: '#b87a4e', hair: '#241611', hairStyle: 'cap', cloth: '#922b21', accent: '#fdebd0',
    stamp: 'PALU · EGGS', x: -220, z: 240 },
];

// Twelve drives: errands, then the valley's troubles, then the migration.
export const DRIVES = [
  { n: 1, from: 'palu', to: 'reed', task: 'Carry 3 eggs to Reed Marsh', pay: 50, days: 2,
    line: 'Warm eggs, fast feet! The marsh nests are waiting!' },
  { n: 2, from: 'miri', to: 'fern', task: 'Lead 5 hadrosaurs to Fern Hollow', pay: 70, days: 2,
    line: 'Whistle low, ride slow. They follow a calm mount.' },
  { n: 3, from: 'kala', to: 'amber', task: 'Water the sauropod herd', pay: 90, days: 2,
    line: 'The longnecks thirst. Amber Falls runs sweet today.' },
  { n: 4, from: 'sena', to: 'bone', task: 'Scout 4 raptor tracks', pay: 110, days: 3,
    line: 'Tracks by the ribcage. Count them, do not chase them.' },
  { n: 5, from: 'boru', to: 'ash', task: 'Carry 6 bone charms uphill', pay: 140, days: 3,
    line: 'Charms for Turo. The mountain listens to old bone.' },
  { n: 6, from: 'turo', to: 'fern', task: 'Warn Fern Hollow of ashfall', pay: 170, days: 3,
    line: 'The volcano coughs. Every camp must hear it.' },
  { n: 7, from: 'kala', to: 'reed', task: 'Move 8 triceratops calves', pay: 200, days: 3,
    line: 'Calves first, always. Their mothers watch your mount.' },
  { n: 8, from: 'miri', to: 'amber', task: 'Drive raptors from the falls', pay: 240, days: 3,
    line: 'Raptors at the drinking edge. Ride tall, shout louder.' },
  { n: 9, from: 'sena', to: 'ash', task: 'Gather 9 amber shards', pay: 280, days: 3,
    line: 'Amber from the ash slope buys saddles and safety.' },
  { n: 10, from: 'boru', to: 'reed', task: 'Raise the migration totems', pay: 330, days: 3,
    line: 'Totems at every hole, so the herds know the road.' },
  { n: 11, from: 'turo', to: 'amber', task: 'Open the falls gate', pay: 400, days: 4,
    line: 'When the gate opens, the valley can move as one.' },
  { n: 12, from: 'kala', to: 'fern', task: 'Lead the great migration', pay: 700, days: 4,
    line: 'The volcano wakes and the T-rex hunts. Ride, herder!' },
];

export const SADDLE = [
  { id: 'howdah', name: 'Howdah Saddle', cost: 140, blurb: 'A tower seat on your sauropod' },
  { id: 'banners', name: 'Herd Banners', cost: 200, blurb: 'Herds follow farther, raptors hesitate' },
  { id: 'horn', name: 'Thunder Horn', cost: 300, blurb: 'One blast turns the T-rex aside' },
];

export function holeById(id) { return HOLES.find((h) => h.id === id); }
export function herderById(id) { return HERDERS.find((h) => h.id === id); }
export function holeCentre(h) {
  return { x: Math.cos(h.angle) * h.dist, z: Math.sin(h.angle) * h.dist };
}
