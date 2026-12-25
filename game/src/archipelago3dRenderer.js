// KEPULAUAN REMPAH v2 — the archipelago in real 3D. Third-person sailing over an
// open sea: five named islands with terrain you can read from the water, a striped
// lighthouse, a smoking volcano, a stone fort, a floating market and white salt
// flats, golden route buoys to the contract island, storm cells with rain, and a
// pirate brig that hunts your cargo. The boat is yours: sail, hull band and
// deckhouse upgrades appear on the hull the moment they are bought.
//
// World units match spiceArchipelagoWorld.js (x east, z south). The renderer is
// deterministic for a given seed so screenshots reproduce byte-for-byte.

import { ISLANDS, SPICES, islandById, merchantById, merchantsOn } from './spiceArchipelagoWorld.js';

const THREE = window.THREE;

let renderer = null;
let scene = null;
let camera = null;
let boatGroup = null;
let sailMesh = null;
let hullBand = null;
let deckhouse = null;
let figurehead = null;
let pirateGroup = null;
let stormGroup = null;
let rainLines = null;
let buoyGroup = null;
let walkerGroup = null;
let dockGroup = null;
let seaMesh = null;
let smokePuffs = [];
let clouds = [];
let nameSprites = [];
let builtForSeed = null;

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function mat(color, opts) {
  return new THREE.MeshLambertMaterial({ color, ...(opts || {}) });
}

function textSprite(text, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(8,38,52,.88)';
  const r = 26;
  g.beginPath();
  g.roundRect(6, 6, 500, 148, r);
  g.fill();
  g.strokeStyle = color || '#f7b731';
  g.lineWidth = 6;
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.font = '900 54px system-ui, sans-serif';
  g.fillText(text, 256, 72);
  g.fillStyle = '#cfeefb';
  g.font = '700 34px system-ui, sans-serif';
  g.fillText(sub || '', 256, 124);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(430, 134, 1);
  sp.renderOrder = 5;
  return sp;
}

function stripedTexture(colors, w, h, vertical) {
  const c = document.createElement('canvas');
  c.width = w || 128; c.height = h || 128;
  const g = c.getContext('2d');
  const n = colors.length;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i];
    if (vertical) g.fillRect((c.width / n) * i, 0, c.width / n + 1, c.height);
    else g.fillRect(0, (c.height / n) * i, c.width, c.height / n + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function palmTree(rand, scale) {
  const tree = new THREE.Group();
  const trunkMat = mat(0x8a5a33);
  const lean = (rand() - 0.5) * 0.35;
  let x = 0, y = 0;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(2.6 - i * 0.4, 3.2 - i * 0.4, 16, 6), trunkMat);
    x += lean * 14; y += 14;
    seg.position.set(x, y, 0);
    seg.rotation.z = -lean;
    tree.add(seg);
  }
  const leafMat = mat(rand() > 0.5 ? 0x2e9e57 : 0x37b24d);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(5, 44, 4), leafMat);
    const a = (i / 7) * Math.PI * 2 + rand();
    leaf.position.set(x + Math.cos(a) * 16, y + 14, Math.sin(a) * 16);
    leaf.rotation.z = Math.cos(a) * 1.15;
    leaf.rotation.x = -Math.sin(a) * 1.15;
    tree.add(leaf);
  }
  for (let i = 0; i < 3; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(3.4, 8, 6), mat(0x6b4423));
    nut.position.set(x + (rand() - 0.5) * 8, y + 6, (rand() - 0.5) * 8);
    tree.add(nut);
  }
  tree.scale.setScalar(scale || 1);
  return tree;
}

function house(rand, roofColor, w) {
  const h = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, w * 0.62, w * 0.8),
    mat([0xf6e3c1, 0xfdf3d8, 0xf3d9ae][Math.floor(rand() * 3)]),
  );
  walls.position.y = w * 0.31;
  h.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, w * 0.55, 4), mat(roofColor));
  roof.position.y = w * 0.62 + w * 0.27;
  roof.rotation.y = Math.PI / 4;
  h.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, w * 0.4, 1.5), mat(0x5d3a1a));
  door.position.set(0, w * 0.2, w * 0.41);
  h.add(door);
  return h;
}

function islandTerrain(island, rand) {
  const group = new THREE.Group();
  group.position.set(island.x, 0, island.z);
  const R = island.radius;
  // Sandy shore ring, then two green terraces rising to a peak — readable relief.
  const shore = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.3, 26, 40), mat(island.sand));
  shore.position.y = 2;
  group.add(shore);
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(R * 1.24, R * 1.42, 48),
    new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0.75 }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 3;
  group.add(foam);
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.78, R * 1.05, 70, 36), mat(island.hill));
  terrace.position.y = 42;
  group.add(terrace);
  const peakH = island.landmark === 'volcano' ? 430 : 210 + rand() * 90;
  const peak = new THREE.Mesh(new THREE.ConeGeometry(R * 0.62, peakH, 30), mat(island.hillDark));
  peak.position.y = 70 + peakH / 2;
  group.add(peak);
  // Village ring on the terrace.
  const houses = 9 + Math.floor(rand() * 5);
  for (let i = 0; i < houses; i++) {
    const a = (i / houses) * Math.PI * 2 + rand() * 0.4;
    const rr = R * (0.72 + rand() * 0.16);
    const h = house(rand, island.roof, 34 + rand() * 22);
    h.position.set(Math.cos(a) * rr, 74, Math.sin(a) * rr);
    h.rotation.y = -a + Math.PI / 2;
    group.add(h);
  }
  // Palms everywhere the terrace is not village.
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2;
    const rr = R * (0.45 + rand() * 0.55);
    const y = rr > R * 0.8 ? 26 : 74;
    const palm = palmTree(rand, 0.9 + rand() * 0.9);
    palm.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    palm.rotation.y = rand() * Math.PI * 2;
    group.add(palm);
  }
  // Spice groves: coloured crop rows naming the home spice.
  const spice = SPICES.find((s) => s.id === island.homeSpice);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const rr = R * (0.5 + rand() * 0.3);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(11 + rand() * 7, 8, 6), mat(spice.color));
    bush.position.set(Math.cos(a) * rr, 82, Math.sin(a) * rr);
    group.add(bush);
  }
  buildLandmark(group, island, rand);
  // Pier reaching into the sea toward the archipelago centre.
  const toCentre = Math.atan2(-island.z, -island.x);
  const pier = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(300, 8, 44), mat(0x9a6a3b));
  deck.position.y = 16;
  pier.add(deck);
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 34, 6), mat(0x6e4a26));
    post.position.set(i * 44, 0, 18);
    pier.add(post);
    const post2 = post.clone();
    post2.position.z = -18;
    pier.add(post2);
  }
  pier.position.set(Math.cos(toCentre) * (R * 1.05 + 130), 0, Math.sin(toCentre) * (R * 1.05 + 130));
  pier.rotation.y = -toCentre;
  group.add(pier);
  // Name banner floating over the island.
  const banner = textSprite(island.name.toUpperCase(), island.landmarkName);
  banner.position.set(0, peakH + 300, 0);
  group.add(banner);
  nameSprites.push(banner);
  return group;
}

function buildLandmark(group, island, rand) {
  const R = island.radius;
  if (island.landmark === 'lighthouse') {
    const lh = new THREE.Group();
    const tex = stripedTexture(['#ffffff', '#c0392b', '#ffffff', '#c0392b', '#ffffff', '#c0392b']);
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 40, 300, 18),
      new THREE.MeshLambertMaterial({ map: tex }),
    );
    tower.position.y = 150;
    lh.add(tower);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(24, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    lamp.position.y = 322;
    lh.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(38, 44, 12), mat(0x2c3e50));
    cap.position.y = 362;
    lh.add(cap);
    lh.position.set(R * 0.42, 70, -R * 0.3);
    group.add(lh);
  } else if (island.landmark === 'volcano') {
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(52, 70, 26, 18),
      new THREE.MeshBasicMaterial({ color: 0xff6b35 }));
    lava.position.y = 70 + 430 - 6;
    group.add(lava);
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(38 + i * 13, 12, 9),
        new THREE.MeshLambertMaterial({ color: 0xf4f6f7, transparent: true, opacity: 0.82 }));
      puff.position.set(i * 34, 540 + i * 46, -i * 12);
      puff.userData.baseY = puff.position.y;
      puff.userData.phase = i * 0.9;
      smokePuffs.push(puff);
      group.add(puff);
    }
  } else if (island.landmark === 'fort') {
    const fort = new THREE.Group();
    const stone = mat(0x9aa5b1);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(300, 90, 26), stone);
    wall.position.y = 45;
    fort.add(wall);
    for (const sx of [-150, 150]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(42, 48, 190, 12), stone);
      tower.position.set(sx, 95, 0);
      fort.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(56, 60, 10), mat(0x2471a3));
      cap.position.set(sx, 220, 0);
      fort.add(cap);
    }
    for (let i = -4; i <= 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(22, 30, 28), stone);
      tooth.position.set(i * 34, 104, 0);
      fort.add(tooth);
    }
    const flag = new THREE.Mesh(new THREE.BoxGeometry(74, 40, 3), mat(0x2471a3));
    flag.position.set(40, 268, 0);
    fort.add(flag);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 130, 6), mat(0x5d4037));
    pole.position.y = 230;
    fort.add(pole);
    fort.position.set(0, 120, -R * 0.18);
    fort.rotation.y = 0.5;
    group.add(fort);
  } else if (island.landmark === 'market') {
    // Floating market: awning boats rafted in the bay.
    for (let i = 0; i < 9; i++) {
      const a = -0.7 + i * 0.18;
      const rr = R * (1.28 + (i % 3) * 0.16);
      const mb = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(96, 16, 34), mat(0x7a4a21));
      hull.position.y = 10;
      mb.add(hull);
      const awningTex = stripedTexture(['#ffffff', island.roof, '#ffffff', island.roof], 128, 64, true);
      const awning = new THREE.Mesh(new THREE.ConeGeometry(58, 30, 4),
        new THREE.MeshLambertMaterial({ map: awningTex }));
      awning.position.y = 48;
      awning.rotation.y = Math.PI / 4;
      awning.scale.set(1.25, 1, 0.62);
      mb.add(awning);
      for (let k = 0; k < 4; k++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 16),
          mat(SPICES[Math.floor(rand() * SPICES.length)].color));
        crate.position.set(-32 + k * 21, 26, (rand() - 0.5) * 10);
        mb.add(crate);
      }
      mb.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      mb.rotation.y = -a + Math.PI / 2;
      group.add(mb);
    }
  } else if (island.landmark === 'saltflats') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const rr = R * (0.55 + (i % 2) * 0.22);
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(88, 96, 10, 22), mat(0xffffff));
      pan.position.set(Math.cos(a) * rr, 80, Math.sin(a) * rr);
      group.add(pan);
      const pile = new THREE.Mesh(new THREE.ConeGeometry(34, 52, 14), mat(0xfdfefe));
      pile.position.set(Math.cos(a) * rr + 40, 104, Math.sin(a) * rr + 24);
      group.add(pile);
    }
  }
}

function personFigure(cloth, skin, hatColor) {
  const p = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 26, 8), mat(0x34495e));
  legs.position.y = 13;
  p.add(legs);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(10, 13, 34, 10), mat(cloth));
  torso.position.y = 43;
  p.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(11, 12, 10), mat(skin));
  head.position.y = 72;
  p.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(19, 14, 12), mat(hatColor || 0xe8c872));
  hat.position.y = 84;
  p.add(hat);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 30, 6), mat(cloth));
    arm.position.set(s * 15, 46, 0);
    arm.rotation.z = s * 0.5;
    p.add(arm);
  }
  return p;
}

function buildBoat(pirate) {
  const boat = new THREE.Group();
  // Hull from a tapered shape: wide stern, pointed bow (+x forward).
  const shape = new THREE.Shape();
  shape.moveTo(-78, -26);
  shape.lineTo(38, -30);
  shape.quadraticCurveTo(96, -14, 118, 0);
  shape.quadraticCurveTo(96, 14, 38, 30);
  shape.lineTo(-78, 26);
  shape.quadraticCurveTo(-92, 0, -78, -26);
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 34, bevelEnabled: true, bevelSize: 6, bevelThickness: 6 });
  const hull = new THREE.Mesh(hullGeo, mat(pirate ? 0x2b2b38 : 0x8a4b16));
  hull.rotation.x = Math.PI / 2;
  hull.position.y = 30;
  boat.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(150, 6, 48), mat(pirate ? 0x4a4a5a : 0xc98d4e));
  deck.position.set(-4, 32, 0);
  boat.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(4, 5.5, 215, 8), mat(0x5d3a1a));
  mast.position.set(14, 135, 0);
  boat.add(mast);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 128, 6), mat(0x5d3a1a));
  boom.rotation.z = Math.PI / 2 - 0.1;
  boom.position.set(-46, 52, 0);
  boat.add(boom);
  // Triangular lateen sail; striped once the monsoon sail upgrade is fitted.
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(-118, 8);
  sailShape.lineTo(2, 178);
  sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sail = new THREE.Mesh(sailGeo, new THREE.MeshLambertMaterial({
    color: pirate ? 0x1c1c26 : 0xfff6dd, side: THREE.DoubleSide,
  }));
  sail.position.set(12, 56, 0);
  sail.rotation.y = 0.38;
  boat.add(sail);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(40, 22, 2), mat(pirate ? 0x000000 : 0xc0392b));
  flag.position.set(-8, 238, 0);
  boat.add(flag);
  if (!pirate) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(168, 12, 62), mat(0x3d2b1f));
    band.position.set(-2, 20, 0);
    band.visible = false;
    boat.add(band);
    hullBand = band;
    const head = new THREE.Mesh(new THREE.ConeGeometry(11, 44, 8), mat(0xf7b731));
    head.rotation.z = -Math.PI / 2.4;
    head.position.set(118, 44, 0);
    head.visible = false;
    boat.add(head);
    figurehead = head;
    const houseMesh = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(58, 40, 44), mat(0xa9713a));
    box.position.y = 20;
    houseMesh.add(box);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(46, 26, 4), mat(0xc0392b));
    roof.position.y = 53;
    roof.rotation.y = Math.PI / 4;
    houseMesh.add(roof);
    houseMesh.position.set(-52, 34, 0);
    houseMesh.visible = false;
    boat.add(houseMesh);
    deckhouse = houseMesh;
    sailMesh = sail;
    // Cargo crates on deck, recoloured by load each frame.
    boat.userData.crates = [];
    for (let i = 0; i < 8; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), mat(0xb5651d));
      crate.position.set(-26 + (i % 4) * 24, 45 + Math.floor(i / 4) * 21, (i % 2 ? 11 : -11));
      boat.add(crate);
      boat.userData.crates.push(crate);
    }
    const captain = personFigure(0xc0392b, 0xc98a5e, 0xf7dc6f);
    captain.position.set(-6, 34, 14);
    captain.rotation.y = -Math.PI / 2;
    boat.add(captain);
    const mate = personFigure(0x2471a3, 0xa96f45, 0xe8c872);
    mate.position.set(30, 34, -13);
    mate.rotation.y = -Math.PI / 2;
    boat.add(mate);
  }
  return boat;
}

function buildWorld(seed) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0xa8dcf0, 2600, 7200);
  camera = new THREE.PerspectiveCamera(58, 1280 / 720, 1, 14000);

  const sun = new THREE.DirectionalLight(0xfff2d5, 1.55);
  sun.position.set(1800, 2600, 900);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbfe8ff, 0x2e7d6b, 0.85));

  const rand = seededRand(seed ^ 0x5eed);
  // Sea: big disc, vertex-coloured shallows near islands via a second ring set.
  seaMesh = new THREE.Mesh(
    new THREE.CircleGeometry(5600, 64),
    new THREE.MeshLambertMaterial({ color: 0x1b7fa8 }),
  );
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = 0;
  scene.add(seaMesh);
  const deep = new THREE.Mesh(new THREE.CircleGeometry(5600, 64),
    new THREE.MeshBasicMaterial({ color: 0x146b8f, transparent: true, opacity: 0.35 }));
  deep.rotation.x = -Math.PI / 2;
  deep.position.y = -2;
  scene.add(deep);
  for (const island of ISLANDS) {
    const shallow = new THREE.Mesh(new THREE.CircleGeometry(island.radius * 1.75, 40),
      new THREE.MeshBasicMaterial({ color: 0x3ec6c6, transparent: true, opacity: 0.5 }));
    shallow.rotation.x = -Math.PI / 2;
    shallow.position.set(island.x, 1.5, island.z);
    scene.add(shallow);
  }
  // Whitecap sparkles scattered on the open water.
  const capGeo = new THREE.ConeGeometry(9, 5, 5);
  const capMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 120; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 300 + rand() * 3000;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(Math.cos(a) * rr, 3, Math.sin(a) * rr);
    cap.scale.setScalar(0.7 + rand() * 1.6);
    scene.add(cap);
  }
  // Reef ring at the edge of the world.
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.ConeGeometry(60 + rand() * 70, 90 + rand() * 130, 7), mat(0x5d7a72));
    rock.position.set(Math.cos(a) * 2750, 20, Math.sin(a) * 2750);
    scene.add(rock);
  }
  smokePuffs = [];
  nameSprites = [];
  for (const island of ISLANDS) scene.add(islandTerrain(island, rand));
  // Puffy trade-wind clouds.
  clouds = [];
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(70 + rand() * 80, 12, 9), cm);
      puff.position.set(k * 95 - n * 45, rand() * 36, (rand() - 0.5) * 70);
      puff.scale.y = 0.55;
      cloud.add(puff);
    }
    cloud.position.set((rand() - 0.5) * 5200, 780 + rand() * 420, (rand() - 0.5) * 5200);
    cloud.userData.speed = 6 + rand() * 10;
    clouds.push(cloud);
    scene.add(cloud);
  }
  boatGroup = buildBoat(false);
  scene.add(boatGroup);
  pirateGroup = buildBoat(true);
  pirateGroup.visible = false;
  scene.add(pirateGroup);
  // Storm cell: dark cloud bank + rain curtain.
  stormGroup = new THREE.Group();
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x3a4556, transparent: true, opacity: 0.96 });
  for (let i = 0; i < 11; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(150 + rand() * 170, 12, 9), darkMat);
    puff.position.set((rand() - 0.5) * 780, 320 + rand() * 130, (rand() - 0.5) * 780);
    puff.scale.y = 0.5;
    stormGroup.add(puff);
  }
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = [];
  for (let i = 0; i < 900; i++) {
    const x = (rand() - 0.5) * 1050, z = (rand() - 0.5) * 1050, y = rand() * 420;
    rainPos.push(x, y, z, x + 14, y - 46, z);
  }
  rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(rainPos, 3));
  rainLines = new THREE.LineSegments(rainGeo,
    new THREE.LineBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.65 }));
  stormGroup.add(rainLines);
  stormGroup.visible = false;
  scene.add(stormGroup);
  buoyGroup = new THREE.Group();
  scene.add(buoyGroup);
  walkerGroup = personFigure(0xc0392b, 0xc98a5e, 0xf7dc6f);
  walkerGroup.visible = false;
  scene.add(walkerGroup);
  dockGroup = new THREE.Group();
  scene.add(dockGroup);
  builtForSeed = seed;
}

function refreshBuoys(state) {
  while (buoyGroup.children.length) buoyGroup.remove(buoyGroup.children[0]);
  const c = state.activeContract;
  if (!c || state.mode !== 'sail') return;
  const dest = islandById(c.to);
  const dx = dest.x - state.boat.x, dz = dest.z - state.boat.z;
  const dist = Math.hypot(dx, dz);
  const steps = Math.min(14, Math.floor(dist / 240));
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const buoy = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(17, 12, 9),
      new THREE.MeshBasicMaterial({ color: 0xf7b731 }));
    ball.position.y = 16;
    buoy.add(ball);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 52, 6), mat(0x8a5a33));
    pole.position.y = 30;
    buoy.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(30, 17, 2), mat(0xc0392b));
    flag.position.set(16, 50, 0);
    buoy.add(flag);
    buoy.position.set(state.boat.x + dx * t, 0, state.boat.z + dz * t);
    buoyGroup.add(buoy);
  }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(26, 44, 900, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd94d, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  beacon.position.set(dest.x, 450, dest.z);
  buoyGroup.add(beacon);
}

function refreshDock(state) {
  while (dockGroup.children.length) dockGroup.remove(dockGroup.children[0]);
  if (state.mode !== 'dock' || !state.dockIsland) { walkerGroup.visible = false; return; }
  const island = islandById(state.dockIsland);
  const toCentre = Math.atan2(-island.z, -island.x);
  const baseX = island.x + Math.cos(toCentre) * (island.radius * 1.02);
  const baseZ = island.z + Math.sin(toCentre) * (island.radius * 1.02);
  const tangent = toCentre + Math.PI / 2;
  // Market stalls along the shore with spice-coloured awnings and crates.
  const rand = seededRand(777);
  for (let i = 0; i < 6; i++) {
    const off = -330 + i * 132;
    const sx = baseX + Math.cos(tangent) * off;
    const sz = baseZ + Math.sin(tangent) * off;
    const stall = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(104, 34, 52), mat(0x9a6a3b));
    counter.position.y = 30;
    stall.add(counter);
    const spice = SPICES[i % SPICES.length];
    const awnTex = stripedTexture(['#ffffff', spice.color, '#ffffff', spice.color], 128, 64, true);
    const awning = new THREE.Mesh(new THREE.ConeGeometry(86, 42, 4),
      new THREE.MeshLambertMaterial({ map: awnTex }));
    awning.position.y = 104;
    awning.rotation.y = Math.PI / 4;
    awning.scale.set(1.15, 1, 0.66);
    stall.add(awning);
    for (const px of [-48, 48]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 92, 6), mat(0x6e4a26));
      post.position.set(px, 46, 22);
      stall.add(post);
    }
    for (let k = 0; k < 5; k++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(19, 19, 19),
        mat(SPICES[Math.floor(rand() * SPICES.length)].color));
      crate.position.set(-38 + k * 19, 57, (rand() - 0.5) * 16);
      stall.add(crate);
    }
    stall.position.set(sx, 14, sz);
    stall.rotation.y = -toCentre - Math.PI / 2;
    dockGroup.add(stall);
  }
  // The island's named merchants stand by their stalls, name banners overhead.
  const merchants = merchantsOn(island.id);
  merchants.forEach((m, i) => {
    const off = -160 + i * 320;
    const mx = baseX + Math.cos(tangent) * off + Math.cos(toCentre) * 86;
    const mz = baseZ + Math.sin(tangent) * off + Math.sin(toCentre) * 86;
    const fig = personFigure(m.cloth, m.skin, m.accent);
    fig.scale.setScalar(1.35);
    fig.position.set(mx, 14, mz);
    fig.rotation.y = -toCentre + Math.PI;
    dockGroup.add(fig);
    const banner = textSprite(m.name, m.title, m.accent);
    banner.scale.set(250, 78, 1);
    banner.position.set(mx, 205, mz);
    dockGroup.add(banner);
  });
  // Walker (the captain ashore) walks the shore path.
  const walkOff = (state.walker.x - 640) * 0.85;
  walkerGroup.visible = true;
  walkerGroup.scale.setScalar(1.35);
  walkerGroup.position.set(
    baseX + Math.cos(tangent) * walkOff + Math.cos(toCentre) * 150,
    14 + Math.abs(Math.sin(state.walker.step)) * 4,
    baseZ + Math.sin(tangent) * walkOff + Math.sin(toCentre) * 150,
  );
  walkerGroup.rotation.y = -tangent + (state.walker.facing > 0 ? 0 : Math.PI);
  // Your boat moored beside the pier.
  boatGroup.position.set(
    island.x + Math.cos(toCentre) * (island.radius * 1.05 + 260),
    6, island.z + Math.sin(toCentre) * (island.radius * 1.05 + 260),
  );
  boatGroup.rotation.y = -toCentre + 0.4;
}

export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
}

export function renderWorld3d(state, t) {
  if (!renderer) return;
  if (builtForSeed !== state.seed) buildWorld(state.seed);
  const boat = state.boat;
  // Upgrades appear on the hull.
  if (sailMesh) {
    const striped = !!state.upgrades.sail;
    if (sailMesh.userData.striped !== striped) {
      sailMesh.userData.striped = striped;
      sailMesh.material = new THREE.MeshLambertMaterial({
        side: THREE.DoubleSide,
        ...(striped
          ? { map: stripedTexture(['#ffffff', '#c0392b', '#ffffff', '#c0392b', '#ffffff', '#f7b731']) }
          : { color: 0xfff6dd }),
      });
      sailMesh.scale.setScalar(striped ? 1.14 : 1);
    }
  }
  if (hullBand) hullBand.visible = !!state.upgrades.hull;
  if (figurehead) figurehead.visible = !!state.upgrades.hull;
  if (deckhouse) deckhouse.visible = !!state.upgrades.hold;
  // Cargo crates coloured by what is actually in the hold.
  if (boatGroup.userData.crates) {
    const loads = [];
    for (const spice of SPICES) {
      const n = state.cargo[spice.id] || 0;
      for (let i = 0; i < Math.min(n, 4); i++) loads.push(spice.color);
    }
    boatGroup.userData.crates.forEach((crate, i) => {
      crate.visible = i < Math.max(2, loads.length);
      if (loads[i]) crate.material = mat(loads[i]);
    });
  }

  const bob = Math.sin(t * 1.7) * 3.2;
  const roll = Math.sin(t * 1.3) * 0.045 + (state.inStorm ? Math.sin(t * 3.1) * 0.09 : 0);
  if (state.mode === 'dock') {
    refreshDock(state);
    const island = islandById(state.dockIsland);
    const toCentre = Math.atan2(-island.z, -island.x);
    const tangent = toCentre + Math.PI / 2;
    const walkOff = (state.walker.x - 640) * 0.85;
    const fx = island.x + Math.cos(toCentre) * (island.radius * 1.02) + Math.cos(tangent) * walkOff;
    const fz = island.z + Math.sin(toCentre) * (island.radius * 1.02) + Math.sin(tangent) * walkOff;
    camera.position.set(
      fx + Math.cos(toCentre) * 560 - Math.cos(tangent) * 180,
      300,
      fz + Math.sin(toCentre) * 560 - Math.sin(tangent) * 180,
    );
    camera.lookAt(fx - Math.cos(toCentre) * 120, 110, fz - Math.sin(toCentre) * 120);
    buoyGroup.visible = false;
  } else {
    walkerGroup.visible = false;
    while (dockGroup.children.length) dockGroup.remove(dockGroup.children[0]);
    boatGroup.position.set(boat.x, 6 + bob, boat.z);
    boatGroup.rotation.set(roll, -boat.heading, Math.sin(t * 1.1) * 0.03);
    buoyGroup.visible = true;
    refreshBuoys(state);
    // Third-person chase camera, lifted so the whole archipelago reads.
    const yaw = state.cameraYaw;
    const back = state.inStorm ? 480 : 440;
    const side = 190;
    camera.position.set(
      boat.x - Math.cos(yaw) * back - Math.sin(yaw) * side,
      240,
      boat.z - Math.sin(yaw) * back + Math.cos(yaw) * side,
    );
    camera.lookAt(
      boat.x + Math.cos(yaw) * 520,
      60,
      boat.z + Math.sin(yaw) * 520,
    );
  }
  // Pirate brig.
  if (state.pirate) {
    pirateGroup.visible = true;
    pirateGroup.position.set(state.pirate.x, 6 + Math.sin(t * 1.9 + 2) * 3, state.pirate.z);
    pirateGroup.rotation.set(Math.sin(t * 1.4) * 0.05, -state.pirate.heading, 0);
  } else pirateGroup.visible = false;
  // Storm cell follows its state; sky darkens inside it.
  if (state.storm) {
    stormGroup.visible = true;
    stormGroup.position.set(state.storm.x, 0, state.storm.z);
    if (rainLines) rainLines.position.y = -((t * 260) % 120);
  } else stormGroup.visible = false;
  scene.background.set(state.inStorm ? 0x5a6b7d : 0x87ceeb);
  scene.fog.color.set(state.inStorm ? 0x6b7c8c : 0xa8dcf0);
  // Ambient life: volcano smoke rises, clouds drift with the trade wind.
  for (const puff of smokePuffs) {
    puff.position.y = puff.userData.baseY + Math.sin(t * 0.5 + puff.userData.phase) * 16;
  }
  for (const cloud of clouds) {
    cloud.position.x += cloud.userData.speed * 0.016;
    if (cloud.position.x > 2900) cloud.position.x = -2900;
  }
  renderer.render(scene, camera);
}
