// EMBER VALE — the town in 3D: a market square with the Ember Bell tower and
// quest board, five named districts of timber houses, stalls, braziers and
// lantern strings, named townsfolk standing where their lives happen, wolves
// on the mill road and the Ember Wraith over the festival. Third-person hero
// with visible gear: ember lantern, warden cloak, bellmetal sword.

import { DISTRICTS, NPCS, districtById, districtCentre } from './emberValeWorld.js';

const THREE = window.THREE;
let renderer = null, scene = null, camera = null;
let heroGroup = null, lanternMesh = null, cloakMesh = null, swordMesh = null;
let trailGroup = null, wolfGroup = null, wraithGroup = null;
let smokePuffs = [], wheelMesh = null, bellMesh = null, builtForSeed = null;

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function mat(color, opts) { return new THREE.MeshLambertMaterial({ color, ...(opts || {}) }); }

function textSprite(text, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(43,24,10,.9)';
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
  sp.scale.set(310, 97, 1);
  sp.renderOrder = 5;
  return sp;
}

function stripedTexture(colors) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  colors.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect((128 / colors.length) * i, 0, 128 / colors.length + 1, 64);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function timberHouse(rand, roofColor, w) {
  const h = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.72, w * 0.82),
    mat([0xf6e3c1, 0xfdf3d8, 0xf3d9ae, 0xeed7b0][Math.floor(rand() * 4)]));
  walls.position.y = w * 0.36;
  h.add(walls);
  // Timber beams.
  for (const sx of [-0.48, 0.48]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5, w * 0.72, 5), mat(0x5d3a1a));
    beam.position.set(sx * w, w * 0.36, w * 0.42);
    h.add(beam);
  }
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(w, 6, 5), mat(0x5d3a1a));
  beamTop.position.set(0, w * 0.7, w * 0.42);
  h.add(beamTop);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, w * 0.62, 4), mat(roofColor));
  roof.position.y = w * 0.72 + w * 0.31;
  roof.rotation.y = Math.PI / 4;
  h.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, w * 0.42, 3), mat(0x4a2c10));
  door.position.set(-w * 0.18, w * 0.21, w * 0.42);
  h.add(door);
  for (const sx of [0.22, -0.36]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.17, w * 0.17, 3),
      new THREE.MeshBasicMaterial({ color: 0xffd94d }));
    win.position.set(sx * w, w * 0.48, w * 0.42);
    h.add(win);
  }
  if (rand() > 0.45) {
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(13, 30, 13), mat(0x8d6e63));
    chimney.position.set(w * 0.26, w * 1.05, 0);
    h.add(chimney);
  }
  return h;
}

function personFigure(cloth, skin, hatColor, scale) {
  const p = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 30, 8), mat(0x34495e));
  legs.position.y = 15; p.add(legs);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(12, 15, 40, 10), mat(cloth));
  torso.position.y = 50; p.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.5, 7, 10), mat(0x5d3a1a));
  belt.position.y = 36; p.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(13, 12, 10), mat(skin));
  head.position.y = 84; p.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(22, 17, 12), mat(hatColor || 0xe8c872));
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

function stall(rand, awningColor) {
  const s = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(120, 38, 58), mat(0x9a6a3b));
  counter.position.y = 32; s.add(counter);
  const tex = stripedTexture(['#ffffff', awningColor, '#ffffff', awningColor]);
  const awning = new THREE.Mesh(new THREE.ConeGeometry(98, 48, 4),
    new THREE.MeshLambertMaterial({ map: tex }));
  awning.position.y = 118;
  awning.rotation.y = Math.PI / 4;
  awning.scale.set(1.15, 1, 0.66);
  s.add(awning);
  for (const px of [-54, 54]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 104, 6), mat(0x6e4a26));
    post.position.set(px, 52, 24); s.add(post);
  }
  const goods = [0xe67e22, 0xc0392b, 0xf1c40f, 0x27ae60, 0x8e44ad];
  for (let k = 0; k < 6; k++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20),
      mat(goods[Math.floor(rand() * goods.length)]));
    crate.position.set(-44 + k * 18, 62, (rand() - 0.5) * 18);
    s.add(crate);
  }
  return s;
}

function brazier() {
  const b = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(20, 10, 16, 10), mat(0x2c3e50));
  bowl.position.y = 44; b.add(bowl);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 40, 6), mat(0x2c3e50));
  leg.position.y = 20; b.add(leg);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(15, 44, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.92 }));
  flame.position.y = 74; b.add(flame);
  const core = new THREE.Mesh(new THREE.ConeGeometry(8, 30, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe27a }));
  core.position.y = 70; b.add(core);
  return b;
}

function lanternString(from, to, rand) {
  const g = new THREE.Group();
  const colors = [0xff6b35, 0xf7b731, 0xe74c3c, 0xffd94d, 0xff8c42];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    const y = 190 - Math.sin(t * Math.PI) * 42;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(13, 10, 8),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    lamp.scale.y = 1.25;
    lamp.position.set(x, y, z);
    g.add(lamp);
  }
  return g;
}

function buildTown(seed) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2b879);
  scene.fog = new THREE.Fog(0xf2c894, 2400, 6800);
  camera = new THREE.PerspectiveCamera(58, 1280 / 720, 1, 14000);
  const sun = new THREE.DirectionalLight(0xffe0b3, 1.5);
  sun.position.set(-1600, 2400, 1200);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x4a6b3a, 0.85));
  const rand = seededRand(seed ^ 0x9a1e || 12345);

  // Valley floor: grass, dirt square, roads to each district.
  const ground = new THREE.Mesh(new THREE.CircleGeometry(3400, 48), mat(0x6aa84f));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const square = new THREE.Mesh(new THREE.CircleGeometry(430, 40), mat(0xd9b380));
  square.rotation.x = -Math.PI / 2;
  square.position.y = 1.5;
  scene.add(square);
  for (const d of DISTRICTS.slice(1)) {
    const c = districtCentre(d);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(d.dist, 92), mat(0xc9a06a));
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = -d.angle;
    road.position.set(c.x / 2, 1.2, c.z / 2);
    scene.add(road);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(300, 32), mat(0xd9b380));
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(c.x, 1.4, c.z);
    scene.add(plaza);
  }
  // Backdrop hills + pine forest ring.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.15;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(520 + rand() * 420, 620 + rand() * 520, 9),
      mat(i % 2 ? 0x4c7f38 : 0x3d6b53));
    hill.position.set(Math.cos(a) * 3050, 180, Math.sin(a) * 3050);
    scene.add(hill);
  }
  for (let i = 0; i < 130; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 1750 + rand() * 850;
    const pine = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 44, 6), mat(0x5d3a1a));
    trunk.position.y = 22; pine.add(trunk);
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(52 - k * 13, 95, 8), mat(0x2e7d46));
      cone.position.y = 80 + k * 52;
      pine.add(cone);
    }
    pine.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    pine.scale.setScalar(1 + rand() * 1.3);
    scene.add(pine);
  }

  // Market Square: Ember Bell tower, quest board, stalls, braziers.
  const tower = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(58, 78, 430, 14), mat(0xb08968));
  shaft.position.y = 215; tower.add(shaft);
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(150, 120, 150), mat(0x8a5a33));
  belfry.position.y = 490; tower.add(belfry);
  bellMesh = new THREE.Mesh(new THREE.ConeGeometry(46, 78, 14),
    new THREE.MeshLambertMaterial({ color: 0xf7b731, emissive: 0x7a4d00 }));
  bellMesh.position.y = 478; tower.add(bellMesh);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(118, 170, 4), mat(0x922b21));
  spire.position.y = 635; spire.rotation.y = Math.PI / 4; tower.add(spire);
  tower.position.set(0, 0, -330);
  scene.add(tower);
  const bellBanner = textSprite('EMBER VALE', 'Market Square · the Ember Bell');
  bellBanner.position.set(0, 860, -330);
  scene.add(bellBanner);

  const board = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(190, 150, 12), mat(0x7a4a21));
  panel.position.y = 130; board.add(panel);
  const paperTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 200;
    const g = c.getContext('2d');
    g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, 256, 200);
    g.fillStyle = '#922b21';
    g.font = '900 34px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('QUESTS', 128, 44);
    g.fillStyle = '#2b180a';
    g.font = '700 19px system-ui, sans-serif';
    ['12 quests · 6 townsfolk', 'goats · wolves · herbs', 'braziers · lanterns', 'THE EMBER WRAITH'].forEach((l, i) => {
      g.fillText(l, 128, 84 + i * 30);
    });
    return new THREE.CanvasTexture(c);
  })();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(172, 134),
    new THREE.MeshBasicMaterial({ map: paperTex }));
  paper.position.set(0, 130, 8);
  board.add(paper);
  for (const px of [-78, 78]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 130, 6), mat(0x5d3a1a));
    post.position.set(px, 55, 0); board.add(post);
  }
  const boardRoof = new THREE.Mesh(new THREE.ConeGeometry(140, 52, 4), mat(0xc0392b));
  boardRoof.position.y = 232; boardRoof.rotation.y = Math.PI / 4;
  boardRoof.scale.set(1.2, 1, 0.5);
  board.add(boardRoof);
  board.position.set(-260, 0, 60);
  board.rotation.y = 0.5;
  scene.add(board);

  const stallColors = ['#c0392b', '#2471a3', '#b9770e', '#1e8449', '#7d3c98', '#d35400'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    if (Math.abs(a - Math.PI * 1.5) < 0.4) continue;
    const st = stall(rand, stallColors[i % stallColors.length]);
    st.position.set(Math.cos(a) * 360, 0, Math.sin(a) * 360);
    st.rotation.y = -a - Math.PI / 2;
    scene.add(st);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const b = brazier();
    b.position.set(Math.cos(a) * 255, 0, Math.sin(a) * 255);
    scene.add(b);
  }
  // Lantern strings across the square.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    scene.add(lanternString(
      { x: Math.cos(a) * 420, z: Math.sin(a) * 420 },
      { x: Math.cos(a + 2.2) * 420, z: Math.sin(a + 2.2) * 420 }, rand));
  }

  // District houses + landmarks + banners.
  smokePuffs = [];
  for (const d of DISTRICTS) {
    const c = districtCentre(d);
    const houses = d.id === 'market' ? 12 : 10;
    for (let i = 0; i < houses; i++) {
      const a = (i / houses) * Math.PI * 2 + rand() * 0.35;
      const rr = (d.id === 'market' ? 720 : 380) + rand() * 170;
      const h = timberHouse(rand, d.roof, 92 + rand() * 55);
      h.position.set(c.x + Math.cos(a) * rr, 0, c.z + Math.sin(a) * rr);
      h.rotation.y = -a + Math.PI / 2 + (rand() - 0.5) * 0.3;
      scene.add(h);
    }
    if (d.id !== 'market') {
      const banner = textSprite(d.name.toUpperCase(), d.landmark);
      banner.position.set(c.x, 560, c.z);
      scene.add(banner);
    }
    buildDistrictLandmark(d, c, rand);
  }

  // Named townsfolk + wandering villagers.
  for (const npc of NPCS) {
    const fig = personFigure(npc.cloth, npc.skin, npc.accent, 1.55);
    fig.position.set(npc.x, 0, npc.z);
    fig.rotation.y = rand() * Math.PI * 2;
    scene.add(fig);
    const banner = textSprite(npc.name, npc.title, npc.accent);
    banner.scale.set(215, 67, 1);
    banner.position.set(npc.x, 265, npc.z);
    scene.add(banner);
  }
  const villagerCloths = [0x7d6608, 0x616a6b, 0x884ea0, 0x2e86c1, 0xba4a00, 0x229954];
  for (let i = 0; i < 26; i++) {
    const d = DISTRICTS[Math.floor(rand() * DISTRICTS.length)];
    const c = districtCentre(d);
    const a = rand() * Math.PI * 2, rr = 90 + rand() * 330;
    const fig = personFigure(villagerCloths[i % villagerCloths.length],
      [0xd9a06b, 0xa96f45, 0xc98a5e][i % 3], 0xe8c872, 1.45);
    fig.position.set(c.x + Math.cos(a) * rr, 0, c.z + Math.sin(a) * rr);
    fig.rotation.y = rand() * Math.PI * 2;
    scene.add(fig);
  }
  // Goats near Millbrook.
  const mill = districtCentre(districtById('mill'));
  for (let i = 0; i < 7; i++) {
    const goat = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(52, 34, 30), mat(0xf4f1ea));
    body.position.y = 42; goat.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 20), mat(0xe8e2d4));
    head.position.set(36, 62, 0); goat.add(head);
    for (const sx of [-18, 18]) for (const sz of [-10, 10]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 34, 5), mat(0xd8d2c4));
      leg.position.set(sx, 17, sz); goat.add(leg);
    }
    goat.position.set(mill.x + (rand() - 0.5) * 520, 0, mill.z + 240 + (rand() - 0.5) * 260);
    goat.rotation.y = rand() * Math.PI * 2;
    scene.add(goat);
  }

  heroGroup = buildHero();
  scene.add(heroGroup);
  trailGroup = new THREE.Group();
  scene.add(trailGroup);
  wolfGroup = new THREE.Group();
  wolfGroup.visible = false;
  scene.add(wolfGroup);
  wraithGroup = buildWraith();
  wraithGroup.visible = false;
  scene.add(wraithGroup);
  builtForSeed = seed;
}

function buildDistrictLandmark(d, c, rand) {
  if (d.id === 'forge') {
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(34, 48, 380, 12), mat(0x7b241c));
    chimney.position.set(c.x - 120, 190, c.z - 80);
    scene.add(chimney);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(36 + i * 12, 10, 8),
        new THREE.MeshLambertMaterial({ color: 0xf4f6f7, transparent: true, opacity: 0.8 }));
      puff.position.set(c.x - 120 + i * 30, 430 + i * 44, c.z - 80);
      puff.userData.baseY = puff.position.y;
      puff.userData.phase = i;
      smokePuffs.push(puff);
      scene.add(puff);
    }
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(70, 36, 30), mat(0x2c3e50));
    anvil.position.set(c.x + 60, 40, c.z + 40);
    scene.add(anvil);
  } else if (d.id === 'mill') {
    const millHouse = timberHouse(rand, d.roof, 170);
    millHouse.position.set(c.x, 0, c.z - 140);
    scene.add(millHouse);
    wheelMesh = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(95, 10, 8, 24), mat(0x6e4a26));
    wheelMesh.add(rim);
    for (let i = 0; i < 8; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(12, 185, 8), mat(0x8a5a33));
      spoke.rotation.z = (i / 8) * Math.PI;
      wheelMesh.add(spoke);
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(44, 26, 10), mat(0xa9713a));
      const a = (i / 8) * Math.PI * 2;
      paddle.position.set(Math.cos(a) * 95, Math.sin(a) * 95, 0);
      paddle.rotation.z = a;
      wheelMesh.add(paddle);
    }
    wheelMesh.position.set(c.x + 150, 105, c.z - 140);
    scene.add(wheelMesh);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(1500, 150),
      new THREE.MeshLambertMaterial({ color: 0x2e86c1, transparent: true, opacity: 0.85 }));
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = 0.5;
    river.position.set(c.x + 260, 2, c.z + 190);
    scene.add(river);
  } else if (d.id === 'chapel') {
    const chapel = new THREE.Group();
    const nave = new THREE.Mesh(new THREE.BoxGeometry(190, 170, 300), mat(0xfdfefe));
    nave.position.y = 85; chapel.add(nave);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(190, 130, 4), mat(0x7d3c98));
    roof.position.y = 235; roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.85, 1, 1.35);
    chapel.add(roof);
    const towerC = new THREE.Mesh(new THREE.BoxGeometry(90, 320, 90), mat(0xf4f1ea));
    towerC.position.set(0, 160, -190); chapel.add(towerC);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(78, 150, 4), mat(0x6c3483));
    spire.position.set(0, 395, -190); spire.rotation.y = Math.PI / 4; chapel.add(spire);
    const win = new THREE.Mesh(new THREE.BoxGeometry(56, 110, 4),
      new THREE.MeshBasicMaterial({ color: 0xbb8fce }));
    win.position.set(0, 110, 152); chapel.add(win);
    chapel.position.set(c.x, 0, c.z - 120);
    scene.add(chapel);
    for (let i = 0; i < 18; i++) {
      const herb = new THREE.Mesh(new THREE.SphereGeometry(14 + rand() * 8, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff8c42 }));
      herb.position.set(c.x + (rand() - 0.5) * 560, 18, c.z + 190 + (rand() - 0.5) * 240);
      scene.add(herb);
    }
  } else if (d.id === 'gate') {
    const gate = new THREE.Group();
    for (const sx of [-150, 150]) {
      const towerG = new THREE.Mesh(new THREE.CylinderGeometry(62, 74, 330, 12), mat(0x9aa5b1));
      towerG.position.set(sx, 165, 0); gate.add(towerG);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(84, 96, 10), mat(0x1e8449));
      cap.position.set(sx, 378, 0); gate.add(cap);
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(380, 70, 60), mat(0x808b96));
    arch.position.y = 300; gate.add(arch);
    const bannerM = new THREE.Mesh(new THREE.BoxGeometry(120, 170, 6), mat(0x145a32));
    bannerM.position.y = 200; gate.add(bannerM);
    gate.position.set(c.x + 190, 0, c.z + 190);
    gate.rotation.y = -0.78;
    scene.add(gate);
  }
}

function buildHero() {
  const hero = personFigure(0x922b21, 0xd9a06b, 0xf7dc6f, 1.6);
  // Ember lantern in the left hand.
  lanternMesh = new THREE.Group();
  const cage = new THREE.Mesh(new THREE.BoxGeometry(24, 32, 24), mat(0x2c3e50));
  lanternMesh.add(cage);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(11, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc94d }));
  lanternMesh.add(glow);
  lanternMesh.position.set(-34, 62, 8);
  lanternMesh.visible = false;
  hero.add(lanternMesh);
  // Warden cloak down the back.
  cloakMesh = new THREE.Mesh(new THREE.ConeGeometry(30, 108, 10, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x145a32, side: THREE.DoubleSide }));
  cloakMesh.position.set(0, 62, -14);
  cloakMesh.visible = false;
  hero.add(cloakMesh);
  // Bellmetal sword on the back.
  swordMesh = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(7, 92, 3),
    new THREE.MeshLambertMaterial({ color: 0xf7dc6f, emissive: 0x6b4d00 }));
  swordMesh.add(blade);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(30, 7, 7), mat(0x6e2c00));
  guard.position.y = -48;
  swordMesh.add(guard);
  swordMesh.position.set(10, 92, -20);
  swordMesh.rotation.z = 0.6;
  swordMesh.visible = false;
  hero.add(swordMesh);
  return hero;
}

function buildWraith() {
  const w = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.ConeGeometry(95, 330, 12),
    new THREE.MeshLambertMaterial({ color: 0x1c1c26, transparent: true, opacity: 0.94 }));
  robe.position.y = 165;
  w.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(42, 12, 10), mat(0x0d0d14));
  head.position.y = 345;
  w.add(head);
  for (const sx of [-16, 16]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff6b35 }));
    eye.position.set(sx, 352, 36);
    w.add(eye);
  }
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(13, 7, 190, 8), mat(0x1c1c26));
    arm.position.set(s * 105, 250, 30);
    arm.rotation.z = s * 0.9;
    w.add(arm);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(14, 60, 6),
      new THREE.MeshBasicMaterial({ color: 0xff8c42 }));
    claw.position.set(s * 180, 190, 40);
    claw.rotation.z = s * 2.2;
    w.add(claw);
  }
  const rand = seededRand(99);
  for (let i = 0; i < 40; i++) {
    const ember = new THREE.Mesh(new THREE.SphereGeometry(4 + rand() * 5, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffa53d }));
    const a = rand() * Math.PI * 2;
    ember.position.set(Math.cos(a) * (90 + rand() * 130), rand() * 380, Math.sin(a) * (90 + rand() * 130));
    w.add(ember);
  }
  return w;
}

function refreshTrail(state) {
  while (trailGroup.children.length) trailGroup.remove(trailGroup.children[0]);
  const q = state.activeQuest;
  if (!q) return;
  const c = districtCentre(districtById(q.to));
  const dx = c.x - state.hero.x, dz = c.z - state.hero.z;
  const dist = Math.hypot(dx, dz);
  const steps = Math.min(16, Math.floor(dist / 150));
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(15, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc94d }));
    lamp.scale.y = 1.3;
    lamp.position.set(state.hero.x + dx * t, 95 + Math.sin(t * 9) * 12, state.hero.z + dz * t);
    trailGroup.add(lamp);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 82, 6), mat(0x5d3a1a));
    pole.position.set(lamp.position.x, 42, lamp.position.z);
    trailGroup.add(pole);
  }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(30, 52, 980, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd94d, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
  beacon.position.set(c.x, 490, c.z);
  trailGroup.add(beacon);
}

export function initValeRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
}

export function renderVale3d(state, t) {
  if (!renderer) return;
  if (builtForSeed !== state.seed) buildTown(state.seed);
  const hero = state.hero;
  heroGroup.position.set(hero.x, Math.abs(Math.sin(hero.step)) * 5, hero.z);
  heroGroup.rotation.y = -hero.heading - Math.PI / 2;
  if (lanternMesh) lanternMesh.visible = !!state.gear.lantern;
  if (cloakMesh) cloakMesh.visible = !!state.gear.cloak;
  if (swordMesh) swordMesh.visible = !!state.gear.sword;
  refreshTrail(state);
  // Wolves.
  while (wolfGroup.children.length) wolfGroup.remove(wolfGroup.children[0]);
  if (state.wolves) {
    wolfGroup.visible = true;
    for (let i = 0; i < state.wolves.count; i++) {
      const wolf = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(76, 40, 34), mat(0x4d5656));
      body.position.y = 48; wolf.add(body);
      const head = new THREE.Mesh(new THREE.ConeGeometry(20, 52, 8), mat(0x3d4444));
      head.rotation.z = -Math.PI / 2;
      head.position.set(58, 62, 0); wolf.add(head);
      for (const sx of [-26, 26]) for (const sz of [-12, 12]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 44, 5), mat(0x3d4444));
        leg.position.set(sx, 22, sz); wolf.add(leg);
      }
      for (const sz of [-9, 9]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(4.5, 6, 5),
          new THREE.MeshBasicMaterial({ color: 0xff6b35 }));
        eye.position.set(76, 70, sz); wolf.add(eye);
      }
      wolf.position.set(
        state.wolves.x + (i - 1) * 95,
        Math.abs(Math.sin(t * 9 + i * 2)) * 7,
        state.wolves.z + (i % 2) * 80 - 40,
      );
      wolf.rotation.y = -Math.atan2(hero.z - wolf.position.z, hero.x - wolf.position.x);
      wolfGroup.add(wolf);
    }
  } else wolfGroup.visible = false;
  // Wraith over the square on festival night / final quest.
  if (state.wraith) {
    wraithGroup.visible = true;
    wraithGroup.position.set(state.wraith.x, 60 + Math.sin(t * 1.6) * 22, state.wraith.z);
    wraithGroup.rotation.y = -Math.atan2(hero.z - state.wraith.z, hero.x - state.wraith.x) - Math.PI / 2;
  } else wraithGroup.visible = false;
  // Dusk deepens toward festival night.
  const night = state.festivalNight || state.wraith;
  scene.background.set(night ? 0x2c3550 : 0xf2b879);
  scene.fog.color.set(night ? 0x3a4460 : 0xf2c894);
  for (const puff of smokePuffs) {
    puff.position.y = puff.userData.baseY + Math.sin(t * 0.5 + puff.userData.phase) * 14;
  }
  if (wheelMesh) wheelMesh.rotation.z = t * 0.35;
  if (bellMesh) bellMesh.rotation.z = Math.sin(t * 1.4) * 0.08;
  // Third-person camera.
  const yaw = state.cameraYaw;
  const back = state.mode === 'dialog' ? 420 : 570;
  camera.position.set(
    hero.x - Math.cos(yaw) * back - Math.sin(yaw) * 120,
    state.mode === 'dialog' ? 270 : 350,
    hero.z - Math.sin(yaw) * back + Math.cos(yaw) * 120,
  );
  camera.lookAt(hero.x + Math.cos(yaw) * 460, 95, hero.z + Math.sin(yaw) * 460);
  renderer.render(scene, camera);
}
