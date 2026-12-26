// THUNDER VALLEY in 3D: a giant dinosaur valley crossed on a sauropod's back.
// Five watering holes with their own herds and colossal landmarks — ribcage
// arch, waterfall cliff, smoking volcano, reed towers — named herders at
// their camps, raptor packs on the herd road and a T-rex over the migration.
// Saddle upgrades show on the mount: howdah tower, herd banners, thunder horn.

import { HOLES, HERDERS, holeById, holeCentre } from './thunderValleyWorld.js';

const THREE = window.THREE;
let renderer = null, scene = null, camera = null;
let mountGroup = null, howdahMesh = null, bannersMesh = null, hornMesh = null;
let trailGroup = null, raptorGroup = null, trexGroup = null;
let smokePuffs = [], fallMesh = null, builtForSeed = null;
let mountLegs = [], mountNeck = null, mountTail = null;

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function mat(color, opts) { return new THREE.MeshLambertMaterial({ color, ...(opts || {}) }); }

function textSprite(text, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(38,26,12,.9)';
  g.beginPath(); g.roundRect(6, 6, 500, 148, 26); g.fill();
  g.strokeStyle = color || '#f7b731'; g.lineWidth = 6; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.font = '900 50px system-ui, sans-serif';
  g.fillText(text, 256, 70);
  g.fillStyle = '#ffd9b0';
  g.font = '700 33px system-ui, sans-serif';
  g.fillText(sub || '', 256, 122);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), depthTest: false, transparent: true,
  }));
  sp.scale.set(360, 112, 1);
  sp.renderOrder = 5;
  return sp;
}

function personFigure(cloth, skin, hatColor, scale) {
  const p = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 30, 8), mat(0x4a3721));
  legs.position.y = 15; p.add(legs);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(12, 15, 40, 10), mat(cloth));
  torso.position.y = 50; p.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(13, 12, 10), mat(skin));
  head.position.y = 84; p.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(24, 18, 12), mat(hatColor || 0xe8c872));
  hat.position.y = 98; p.add(hat);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 36, 6), mat(cloth));
    arm.position.set(s * 18, 54, 0);
    arm.rotation.z = s * 0.45;
    p.add(arm);
  }
  p.scale.setScalar(scale || 1.5);
  return p;
}

// The mount: a giant sauropod, rider on its back, upgrades visible.
function buildSauropod(withRider) {
  const d = new THREE.Group();
  const hide = 0x7a9e57, belly = 0xa8c686;
  const body = new THREE.Mesh(new THREE.SphereGeometry(105, 18, 14), mat(hide));
  body.scale.set(1.75, 1.05, 1.0);
  body.position.y = 185;
  d.add(body);
  const bellyM = new THREE.Mesh(new THREE.SphereGeometry(96, 16, 12), mat(belly));
  bellyM.scale.set(1.7, 0.9, 0.92);
  bellyM.position.y = 165;
  d.add(bellyM);
  // Spots down the back.
  const rand = seededRand(7);
  for (let i = 0; i < 9; i++) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(13 + rand() * 12, 8, 6), mat(0x5d7f3e));
    spot.position.set(-130 + i * 34, 272 - Math.abs(i - 4) * 7, (rand() - 0.5) * 60);
    d.add(spot);
  }
  // Long neck: stacked segments rising to a small head.
  mountNeck = new THREE.Group();
  let nx = 150, ny = 230;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(30 - i * 3.4, 34 - i * 3.4, 78, 10), mat(hide));
    seg.position.set(nx, ny, 0);
    seg.rotation.z = -0.62;
    mountNeck.add(seg);
    nx += 44; ny += 58;
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(58, 30, 32), mat(hide));
  head.position.set(nx + 22, ny + 18, 0);
  mountNeck.add(head);
  for (const sz of [-17, 17]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(5.5, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x1c1c1c }));
    eye.position.set(nx + 34, ny + 30, sz);
    mountNeck.add(eye);
  }
  d.add(mountNeck);
  // Tail tapering behind.
  mountTail = new THREE.Group();
  let tx = -170, ty = 215;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(34 - i * 6, 40 - i * 6, 86, 10), mat(hide));
    seg.position.set(tx, ty, 0);
    seg.rotation.z = 1.15;
    mountTail.add(seg);
    tx -= 62; ty -= 26;
  }
  d.add(mountTail);
  // Four pillar legs.
  mountLegs = [];
  for (const lx of [105, -105]) for (const lz of [-58, 58]) {
    const leg = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(30, 24, 150, 10), mat(hide));
    upper.position.y = -75;
    leg.add(upper);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(30, 34, 26, 10), mat(0x5d7f3e));
    foot.position.y = -152;
    leg.add(foot);
    leg.position.set(lx, 165, lz);
    mountLegs.push(leg);
    d.add(leg);
  }
  if (withRider) {
    // Saddle blanket + rider.
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(120, 14, 130), mat(0x922b21));
    blanket.position.set(10, 288, 0);
    d.add(blanket);
    const rider = personFigure(0x922b21, 0xa96f45, 0xf7dc6f, 1.7);
    rider.position.set(10, 292, 0);
    rider.rotation.y = -Math.PI / 2;
    d.add(rider);
    // Howdah tower upgrade.
    howdahMesh = new THREE.Group();
    const platform = new THREE.Mesh(new THREE.BoxGeometry(150, 16, 150), mat(0x8a5a33));
    platform.position.y = 330;
    howdahMesh.add(platform);
    for (const px of [-66, 66]) for (const pz of [-66, 66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 120, 6), mat(0x6e4a26));
      post.position.set(px, 395, pz);
      howdahMesh.add(post);
    }
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(135, 70, 4), mat(0xc0392b));
    canopy.position.y = 490;
    canopy.rotation.y = Math.PI / 4;
    howdahMesh.add(canopy);
    howdahMesh.visible = false;
    d.add(howdahMesh);
    // Herd banners upgrade: two tall poles with pennants.
    bannersMesh = new THREE.Group();
    for (const pz of [-86, 86]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 300, 6), mat(0x5d3a1a));
      pole.position.set(-70, 400, pz);
      bannersMesh.add(pole);
      const pennant = new THREE.Mesh(new THREE.BoxGeometry(120, 44, 4), mat(pz < 0 ? 0xf7b731 : 0x27ae60));
      pennant.position.set(-130, 520, pz);
      bannersMesh.add(pennant);
    }
    bannersMesh.visible = false;
    d.add(bannersMesh);
    // Thunder horn upgrade: curved horn at the neck base.
    hornMesh = new THREE.Group();
    const horn = new THREE.Mesh(new THREE.ConeGeometry(26, 150, 10),
      new THREE.MeshLambertMaterial({ color: 0xf7dc6f, emissive: 0x6b4d00 }));
    horn.rotation.z = -1.9;
    hornMesh.add(horn);
    hornMesh.position.set(95, 330, 60);
    hornMesh.visible = false;
    d.add(hornMesh);
  }
  return d;
}

function buildTriceratops(scale, tint) {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(62, 14, 10), mat(tint || 0x9e7a57));
  body.scale.set(1.5, 1.0, 1.0);
  body.position.y = 88;
  d.add(body);
  const frill = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 10, 16), mat(0xb08968));
  frill.rotation.z = Math.PI / 2;
  frill.position.set(88, 112, 0);
  d.add(frill);
  const head = new THREE.Mesh(new THREE.BoxGeometry(52, 42, 42), mat(tint || 0x9e7a57));
  head.position.set(112, 92, 0);
  d.add(head);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(10, 62, 8), mat(0xfdf6e3));
  horn.rotation.z = -1.25;
  horn.position.set(142, 116, 0);
  d.add(horn);
  for (const sz of [-24, 24]) {
    const brow = new THREE.Mesh(new THREE.ConeGeometry(7, 40, 6), mat(0xfdf6e3));
    brow.rotation.z = -0.7;
    brow.position.set(118, 128, sz);
    d.add(brow);
  }
  for (const lx of [52, -52]) for (const lz of [-34, 34]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(17, 14, 82, 8), mat(tint || 0x9e7a57));
    leg.position.set(lx, 41, lz);
    d.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(20, 90, 8), mat(tint || 0x9e7a57));
  tail.rotation.z = 1.9;
  tail.position.set(-108, 82, 0);
  d.add(tail);
  d.scale.setScalar(scale || 1);
  return d;
}

function buildStegosaurus(scale) {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(60, 14, 10), mat(0x6b8e6b));
  body.scale.set(1.6, 1.0, 0.95);
  body.position.y = 92;
  d.add(body);
  for (let i = 0; i < 7; i++) {
    const plate = new THREE.Mesh(new THREE.ConeGeometry(30 - Math.abs(i - 3) * 4, 62, 4), mat(0xc0392b));
    plate.scale.z = 0.22;
    plate.position.set(-78 + i * 27, 158 - Math.abs(i - 3) * 6, 0);
    d.add(plate);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(44, 30, 30), mat(0x6b8e6b));
  head.position.set(108, 66, 0);
  d.add(head);
  for (const lx of [52, -52]) for (const lz of [-32, 32]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(16, 13, 86, 8), mat(0x6b8e6b));
    leg.position.set(lx, 43, lz);
    d.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(6, 22, 130, 8), mat(0x6b8e6b));
  tail.rotation.z = 1.35;
  tail.position.set(-128, 104, 0);
  d.add(tail);
  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(7, 52, 6), mat(0xfdf6e3));
    spike.position.set(-168, 128, (i - 1.5) * 18);
    spike.rotation.z = 2.4;
    d.add(spike);
  }
  d.scale.setScalar(scale || 1);
  return d;
}

function buildHadrosaur(scale, tint) {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(56, 14, 10), mat(tint || 0xc9a86a));
  body.scale.set(1.55, 1.0, 0.9);
  body.position.y = 96;
  d.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(20, 28, 76, 8), mat(tint || 0xc9a86a));
  neck.rotation.z = -0.7;
  neck.position.set(88, 140, 0);
  d.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(64, 28, 30), mat(tint || 0xc9a86a));
  head.position.set(132, 172, 0);
  d.add(head);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(16, 66, 8), mat(0xe67e22));
  crest.rotation.z = 2.2;
  crest.position.set(104, 198, 0);
  d.add(crest);
  for (const lx of [48, -52]) for (const lz of [-30, 30]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(15, 12, 92, 8), mat(tint || 0xc9a86a));
    leg.position.set(lx, 46, lz);
    d.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(24, 140, 8), mat(tint || 0xc9a86a));
  tail.rotation.z = 1.75;
  tail.position.set(-128, 92, 0);
  d.add(tail);
  d.scale.setScalar(scale || 1);
  return d;
}

function buildAnkylosaurus(scale) {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(62, 14, 10), mat(0x7d7461));
  body.scale.set(1.5, 0.85, 1.1);
  body.position.y = 74;
  d.add(body);
  const rand = seededRand(31);
  for (let i = 0; i < 16; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(11, 34, 6), mat(0x5d5648));
    spike.position.set(-76 + rand() * 152, 122, (rand() - 0.5) * 76);
    d.add(spike);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(46, 34, 44), mat(0x7d7461));
  head.position.set(102, 66, 0);
  d.add(head);
  for (const lx of [50, -50]) for (const lz of [-38, 38]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(17, 14, 66, 8), mat(0x7d7461));
    leg.position.set(lx, 33, lz);
    d.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(9, 20, 120, 8), mat(0x7d7461));
  tail.rotation.z = 1.45;
  tail.position.set(-122, 80, 0);
  d.add(tail);
  const club = new THREE.Mesh(new THREE.SphereGeometry(30, 10, 8), mat(0x5d5648));
  club.position.set(-182, 96, 0);
  d.add(club);
  d.scale.setScalar(scale || 1);
  return d;
}

function buildRaptor() {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(38, 12, 10), mat(0xb9770e));
  body.scale.set(1.5, 0.95, 0.8);
  body.position.y = 78;
  d.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(13, 18, 52, 8), mat(0xb9770e));
  neck.rotation.z = -0.8;
  neck.position.set(52, 108, 0);
  d.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(52, 24, 24), mat(0xca8a2e));
  head.position.set(88, 128, 0);
  d.add(head);
  for (const sz of [-13, 13]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(4.5, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xff6b35 }));
    eye.position.set(96, 136, sz);
    d.add(eye);
  }
  for (const lz of [-18, 18]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(10, 7, 78, 8), mat(0xa56a0d));
    leg.position.set(-6, 39, lz);
    d.add(leg);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(6, 30, 6), mat(0xfdf6e3));
    claw.rotation.z = -1.8;
    claw.position.set(16, 10, lz);
    d.add(claw);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(16, 130, 8), mat(0xb9770e));
  tail.rotation.z = 1.65;
  tail.position.set(-92, 88, 0);
  d.add(tail);
  return d;
}

function buildTrex() {
  const d = new THREE.Group();
  const hide = 0x8e5a3b;
  const body = new THREE.Mesh(new THREE.SphereGeometry(105, 16, 12), mat(hide));
  body.scale.set(1.7, 1.15, 0.95);
  body.position.y = 270;
  d.add(body);
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.BoxGeometry(190, 96, 88), mat(hide));
  head.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(170, 30, 72), mat(0x7a4a2e));
  jaw.position.set(8, -62, 0);
  jaw.rotation.z = -0.16;
  head.add(jaw);
  for (let i = 0; i < 9; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(9, 44, 6), mat(0xfdf6e3));
    tooth.rotation.x = Math.PI;
    tooth.position.set(-70 + i * 19, -58, (i % 2 ? 30 : -30));
    head.add(tooth);
  }
  for (const sz of [-46, 46]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(11, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff3b1a }));
    eye.position.set(28, 26, sz);
    head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(52, 18, 16), mat(0x6e4026));
    brow.position.set(28, 46, sz);
    head.add(brow);
  }
  head.position.set(235, 385, 0);
  head.rotation.z = -0.12;
  d.add(head);
  for (const lz of [-58, 58]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(48, 30, 190, 10), mat(hide));
    thigh.position.set(-30, 150, lz);
    d.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(26, 18, 130, 8), mat(hide));
    shin.position.set(-8, 62, lz);
    d.add(shin);
    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(11, 52, 6), mat(0xfdf6e3));
      claw.rotation.z = -1.7;
      claw.position.set(42, 14, lz + (c - 1) * 30);
      d.add(claw);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(13, 9, 86, 8), mat(hide));
    arm.position.set(128, 238, lz * 0.8);
    arm.rotation.z = 0.5;
    d.add(arm);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(52, 380, 10), mat(hide));
  tail.rotation.z = 1.85;
  tail.position.set(-300, 270, 0);
  d.add(tail);
  return d;
}

function buildValley(seed) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf7c98b);
  scene.fog = new THREE.Fog(0xf2c894, 3200, 9000);
  camera = new THREE.PerspectiveCamera(58, 1280 / 720, 1, 16000);
  const sun = new THREE.DirectionalLight(0xffe0b3, 1.55);
  sun.position.set(-1800, 2600, 1300);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x4a6b3a, 0.85));
  const rand = seededRand(seed ^ 0xd170 || 999);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(4600, 48), mat(0x7fa653));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  // Herd roads + watering holes.
  for (const h of HOLES) {
    const c = holeCentre(h);
    if (h.dist > 0) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(h.dist, 130), mat(0xc9a06a));
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -h.angle;
      road.position.set(c.x / 2, 1.2, c.z / 2);
      scene.add(road);
    }
    const sand = new THREE.Mesh(new THREE.CircleGeometry(430, 36), mat(0xd9b380));
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(c.x, 1.4, c.z);
    scene.add(sand);
    const water = new THREE.Mesh(new THREE.CircleGeometry(265, 36),
      new THREE.MeshLambertMaterial({ color: 0x2e86c1, transparent: true, opacity: 0.88 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(c.x, 3, c.z);
    scene.add(water);
    const banner = textSprite(h.name.toUpperCase(), h.landmark);
    banner.position.set(c.x, 780, c.z);
    scene.add(banner);
    buildHoleLandmark(h, c, rand);
    buildHerd(h, c, rand);
  }
  // Backdrop mesas + volcano far side + tree ferns everywhere.
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.14;
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(380 + rand() * 320, 560 + rand() * 420, 620 + rand() * 520, 9),
      mat(i % 2 ? 0xb06a3b : 0x9a5a33));
    mesa.position.set(Math.cos(a) * 4100, 240, Math.sin(a) * 4100);
    scene.add(mesa);
  }
  for (let i = 0; i < 95; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 950 + rand() * 2100;
    const fern = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(7, 10, 90 + rand() * 90, 6), mat(0x6e4a26));
    trunk.position.y = 60;
    fern.add(trunk);
    for (let k = 0; k < 6; k++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(10, 95, 5), mat(0x2e7d46));
      const fa = (k / 6) * Math.PI * 2;
      frond.position.set(Math.cos(fa) * 34, trunk.position.y + 48, Math.sin(fa) * 34);
      frond.rotation.z = Math.cos(fa) * 1.05;
      frond.rotation.x = -Math.sin(fa) * 1.05;
      fern.add(frond);
    }
    fern.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    fern.scale.setScalar(0.8 + rand() * 0.9);
    scene.add(fern);
  }
  // Pterosaurs circling.
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(13, 74, 8), mat(0x8e6b4a));
    body.rotation.z = -Math.PI / 2;
    p.add(body);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(34, 3, 120), mat(0xa87f57));
      wing.position.set(0, 4, s * 66);
      wing.rotation.x = s * 0.32;
      p.add(wing);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(8, 62, 6), mat(0xe67e22));
    beak.rotation.z = -Math.PI / 2;
    beak.position.x = 64;
    p.add(beak);
    const a = rand() * Math.PI * 2;
    p.position.set(Math.cos(a) * (700 + rand() * 1300), 780 + rand() * 320, Math.sin(a) * (700 + rand() * 1300));
    p.rotation.y = rand() * Math.PI * 2;
    scene.add(p);
  }
  // Herder camps: tents + named herders + banners.
  for (const herder of HERDERS) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(72, 96, 8), mat(0xd9b380));
    tent.position.set(herder.x + 90, 48, herder.z + 40);
    scene.add(tent);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(17, 46, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8c1a }));
    fire.position.set(herder.x + 40, 26, herder.z + 90);
    scene.add(fire);
    const fig = personFigure(herder.cloth, herder.skin, herder.accent, 1.6);
    fig.position.set(herder.x, 0, herder.z);
    fig.rotation.y = rand() * Math.PI * 2;
    scene.add(fig);
    const banner = textSprite(herder.name, herder.title, herder.accent);
    banner.scale.set(250, 78, 1);
    banner.position.set(herder.x, 300, herder.z);
    scene.add(banner);
  }
  // Migration totem at Fern Hollow.
  const totem = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(16, 20, 330, 8), mat(0x6e4a26));
  pole.position.y = 165;
  totem.add(pole);
  const totemColors = [0xc0392b, 0xf7b731, 0x27ae60, 0x2471a3, 0x7d3c98];
  for (let i = 0; i < 5; i++) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(74, 52, 74), mat(totemColors[i]));
    block.position.y = 60 + i * 56;
    block.rotation.y = i * 0.4;
    totem.add(block);
  }
  const skullTop = new THREE.Mesh(new THREE.BoxGeometry(90, 44, 52), mat(0xfdf6e3));
  skullTop.position.y = 362;
  totem.add(skullTop);
  totem.position.set(-320, 0, -60);
  scene.add(totem);

  mountGroup = buildSauropod(true);
  scene.add(mountGroup);
  trailGroup = new THREE.Group();
  scene.add(trailGroup);
  raptorGroup = new THREE.Group();
  raptorGroup.visible = false;
  scene.add(raptorGroup);
  trexGroup = buildTrex();
  trexGroup.visible = false;
  scene.add(trexGroup);
  builtForSeed = seed;
}

function buildHerd(h, c, rand) {
  const builders = {
    triceratops: () => buildTriceratops(1.15 + rand() * 0.5),
    stegosaurus: () => buildStegosaurus(1.1 + rand() * 0.5),
    sauropods: () => { const s = buildSauropod(false); s.scale.setScalar(0.82 + rand() * 0.3); return s; },
    ankylosaurs: () => buildAnkylosaurus(1.1 + rand() * 0.45),
    hadrosaurs: () => buildHadrosaur(1.1 + rand() * 0.5),
  };
  const n = h.id === 'fern' ? 7 : 6;
  for (let i = 0; i < n; i++) {
    const dino = builders[h.herd]();
    const a = rand() * Math.PI * 2;
    const rr = 330 + rand() * 330;
    dino.position.set(c.x + Math.cos(a) * rr, 0, c.z + Math.sin(a) * rr);
    dino.rotation.y = rand() * Math.PI * 2;
    scene.add(dino);
  }
  // Calves near the water.
  for (let i = 0; i < 3; i++) {
    const calf = builders[h.herd]();
    calf.scale.multiplyScalar(0.45);
    const a = rand() * Math.PI * 2;
    calf.position.set(c.x + Math.cos(a) * 300, 0, c.z + Math.sin(a) * 300);
    calf.rotation.y = rand() * Math.PI * 2;
    scene.add(calf);
  }
}

function buildHoleLandmark(h, c, rand) {
  if (h.id === 'bone') {
    // Ribcage arch: giant curved ribs over the road.
    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(300 - Math.abs(i - 3) * 22, 17, 8, 20, Math.PI),
        mat(0xf4ecd8));
      rib.position.set(c.x - 260 + i * 86, 0, c.z - 120);
      rib.rotation.y = 0.5;
      scene.add(rib);
    }
    const skull = new THREE.Mesh(new THREE.BoxGeometry(240, 110, 130), mat(0xf4ecd8));
    skull.position.set(c.x + 340, 60, c.z + 160);
    skull.rotation.y = 0.7;
    scene.add(skull);
  } else if (h.id === 'amber') {
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(420, 560, 780, 10), mat(0x9a6a4a));
    cliff.position.set(c.x + 420, 330, c.z - 320);
    scene.add(cliff);
    fallMesh = new THREE.Mesh(new THREE.PlaneGeometry(190, 700),
      new THREE.MeshLambertMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    fallMesh.position.set(c.x + 130, 360, c.z - 120);
    fallMesh.rotation.y = 0.75;
    scene.add(fallMesh);
    for (let i = 0; i < 10; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(18 + rand() * 14, 60 + rand() * 50, 6),
        new THREE.MeshLambertMaterial({ color: 0xf39c12, emissive: 0x7a4d00 }));
      shard.position.set(c.x + (rand() - 0.5) * 640, 34, c.z + 300 + (rand() - 0.5) * 260);
      scene.add(shard);
    }
  } else if (h.id === 'ash') {
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(720, 1050, 14), mat(0x5d5648));
    volcano.position.set(c.x - 520, 470, c.z - 420);
    scene.add(volcano);
    const lava = new THREE.Mesh(new THREE.CircleGeometry(150, 18),
      new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
    lava.rotation.x = -Math.PI / 2;
    lava.position.set(c.x - 520, 985, c.z - 420);
    scene.add(lava);
    const flow = new THREE.Mesh(new THREE.PlaneGeometry(90, 760),
      new THREE.MeshBasicMaterial({ color: 0xff7a2a, side: THREE.DoubleSide }));
    flow.position.set(c.x - 330, 470, c.z - 260);
    flow.rotation.set(-0.5, 0.6, 0.35);
    scene.add(flow);
    smokePuffs = [];
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(70 + i * 26, 10, 8),
        new THREE.MeshLambertMaterial({ color: 0x4a4a52, transparent: true, opacity: 0.82 }));
      puff.position.set(c.x - 520 + i * 66, 1080 + i * 82, c.z - 420);
      puff.userData.baseY = puff.position.y;
      puff.userData.phase = i;
      smokePuffs.push(puff);
      scene.add(puff);
    }
  } else if (h.id === 'reed') {
    for (let i = 0; i < 26; i++) {
      const reedH = 220 + rand() * 260;
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(7, 11, reedH, 6), mat(0x3d8b5f));
      const a = rand() * Math.PI * 2;
      const rr = 300 + rand() * 260;
      reed.position.set(c.x + Math.cos(a) * rr, reedH / 2, c.z + Math.sin(a) * rr);
      scene.add(reed);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 52, 6), mat(0x7a4a21));
      tip.position.set(reed.position.x, reedH + 20, reed.position.z);
      scene.add(tip);
    }
  } else if (h.id === 'fern') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const fern = new THREE.Mesh(new THREE.ConeGeometry(90, 200, 8), mat(0x2e7d46));
      fern.position.set(c.x + Math.cos(a) * 560, 95, c.z + Math.sin(a) * 560);
      scene.add(fern);
    }
    // Egg nests.
    for (let i = 0; i < 5; i++) {
      const nest = new THREE.Mesh(new THREE.CylinderGeometry(64, 78, 26, 12), mat(0x9a7a4a));
      const a = rand() * Math.PI * 2;
      nest.position.set(c.x + Math.cos(a) * 470, 13, c.z + Math.sin(a) * 470);
      scene.add(nest);
      for (let e = 0; e < 4; e++) {
        const egg = new THREE.Mesh(new THREE.SphereGeometry(21, 10, 8), mat(0xfdf6e3));
        egg.scale.y = 1.3;
        egg.position.set(nest.position.x + (rand() - 0.5) * 60, 38, nest.position.z + (rand() - 0.5) * 60);
        scene.add(egg);
      }
    }
  }
}

function refreshTrail(state) {
  while (trailGroup.children.length) trailGroup.remove(trailGroup.children[0]);
  const q = state.activeDrive;
  if (!q) return;
  const c = holeCentre(holeById(q.to));
  const dx = c.x - state.rider.x, dz = c.z - state.rider.z;
  const dist = Math.hypot(dx, dz);
  const steps = Math.min(15, Math.floor(dist / 190));
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 190, 6), mat(0x5d3a1a));
    pole.position.set(state.rider.x + dx * t, 95, state.rider.z + dz * t);
    trailGroup.add(pole);
    const pennant = new THREE.Mesh(new THREE.BoxGeometry(86, 36, 4), mat(0xf7b731));
    pennant.position.set(pole.position.x + 40, 168, pole.position.z);
    trailGroup.add(pennant);
  }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(36, 62, 1250, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd94d, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  beacon.position.set(c.x, 625, c.z);
  trailGroup.add(beacon);
}

export function initValleyRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
}

export function renderValley3d(state, t) {
  if (!renderer) return;
  if (builtForSeed !== state.seed) buildValley(state.seed);
  const rider = state.rider;
  mountGroup.position.set(rider.x, Math.abs(Math.sin(rider.step)) * 7, rider.z);
  mountGroup.rotation.y = -rider.heading;
  mountLegs.forEach((leg, i) => {
    leg.rotation.z = Math.sin(rider.step + (i % 2) * Math.PI) * 0.34;
  });
  if (mountNeck) mountNeck.rotation.z = Math.sin(t * 0.7) * 0.035;
  if (mountTail) mountTail.rotation.y = Math.sin(t * 0.9) * 0.09;
  if (howdahMesh) howdahMesh.visible = !!state.saddle.howdah;
  if (bannersMesh) bannersMesh.visible = !!state.saddle.banners;
  if (hornMesh) hornMesh.visible = !!state.saddle.horn;
  refreshTrail(state);
  while (raptorGroup.children.length) raptorGroup.remove(raptorGroup.children[0]);
  if (state.raptors) {
    raptorGroup.visible = true;
    for (let i = 0; i < state.raptors.count; i++) {
      const raptor = buildRaptor();
      raptor.position.set(
        state.raptors.x + (i - 1) * 150,
        Math.abs(Math.sin(t * 10 + i * 2)) * 12,
        state.raptors.z + (i % 2) * 130 - 65,
      );
      raptor.rotation.y = -Math.atan2(rider.z - raptor.position.z, rider.x - raptor.position.x);
      raptorGroup.add(raptor);
    }
  } else raptorGroup.visible = false;
  if (state.trex) {
    trexGroup.visible = true;
    trexGroup.position.set(state.trex.x, Math.abs(Math.sin(t * 2.6)) * 16, state.trex.z);
    trexGroup.rotation.y = -Math.atan2(rider.z - state.trex.z, rider.x - state.trex.x);
  } else trexGroup.visible = false;
  const night = state.migrationNight || state.trex;
  scene.background.set(night ? 0x3a2c4a : 0xf7c98b);
  scene.fog.color.set(night ? 0x4a3a52 : 0xf2c894);
  for (const puff of smokePuffs) {
    puff.position.y = puff.userData.baseY + Math.sin(t * 0.45 + puff.userData.phase) * 20;
  }
  const yaw = state.cameraYaw;
  const back = state.mode === 'dialog' ? 640 : 820;
  camera.position.set(
    rider.x - Math.cos(yaw) * back - Math.sin(yaw) * 210,
    state.mode === 'dialog' ? 430 : 520,
    rider.z - Math.sin(yaw) * back + Math.cos(yaw) * 210,
  );
  camera.lookAt(rider.x + Math.cos(yaw) * 620, 210, rider.z + Math.sin(yaw) * 620);
  renderer.render(scene, camera);
}
