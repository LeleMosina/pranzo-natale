/* Mondo 3D del film: bosco innevato, casa, sala da pranzo, fuochi. Richiede Three.js r128. */
window.Scene = (() => {
'use strict';
const IX = 600;                                   // la sala è lontana dal bosco: lo stacco della porta nasconde il salto
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pathX = z => 4 * Math.sin(z * 0.045) * Math.min(1, Math.max(0, (z + 5) / 30));
const rnd = (a, b) => a + Math.random() * (b - a);
const PAL = [0xffd27a, 0xff4d5e, 0xfff3d6, 0xe8c27a, 0xff8a3d];

/* ---------------- disposizione tavoli (senza Three, serve anche al fallback) ---------------- */
let L = { list: [{ x: 0, z: 0, rt: 0.9, seats: 6 }], half: 7, bx0: -2, bx1: 2, bz0: -2, bz1: 2 };
let aspect = innerWidth / innerHeight;
function prepare(C) {
  // griglia a due colonne: dall'alto, su un telefono in verticale, i tavoli stanno tutti nell'inquadratura
  const tav = (C.tavoli || []).filter(t => t.ospiti && t.ospiti.length);
  const n = Math.max(1, tav.length), cols = n === 1 ? 1 : 2, rows = Math.ceil(n / cols), gap = 4.2;
  const list = tav.map((t, i) => {
    const row = Math.floor(i / cols), alone = cols === 2 && i === n - 1 && n % 2 === 1;
    const col = i % cols, x = alone ? 0 : (col - (cols - 1) / 2) * gap, z = ((rows - 1) / 2 - row) * gap;
    return { x, z, rt: 0.5 + Math.max(t.ospiti.length, 4) * 0.075, seats: t.ospiti.length };
  });
  // senza posti assegnati: una sola tavola rotonda apparecchiata per 10
  if (!list.length) list.push({ x: 0, z: 0, rt: 0.5 + 10 * 0.075, seats: 10 });
  const m = 0.75;
  const bx0 = Math.min(...list.map(t => t.x - t.rt - m)), bx1 = Math.max(...list.map(t => t.x + t.rt + m));
  const bz0 = Math.min(...list.map(t => t.z - t.rt - m)), bz1 = Math.max(...list.map(t => t.z + t.rt + m));
  L = { list, bx0, bx1, bz0, bz1, half: Math.max(7, Math.max(-bx0, bx1, -bz0, bz1) + 3.5) };
}
const seatAng = (t, i) => Math.PI / 2 + i * 2 * Math.PI / Math.max(1, t.seats);

/* ---------------- inquadrature (array semplici) ---------------- */
const shot = {
  path: (z, h, ahead) => ({ pos: [pathX(z), h, z], look: [pathX(z - ahead), h * 0.82, z - ahead], fov: 55 }),
  houseReveal: () => ({ pos: [pathX(4), 2.6, 4], look: [0, 3.4, -26], fov: 50 }),
  houseWide: () => ({ pos: [0.9, 2.6, -3.5], look: [0, 1.4, -26], fov: 50 }),
  door: () => ({ pos: [0, 1.8, -21.6], look: [0, 1.25, -27], fov: 46 }),
  interiorWide: () => ({ pos: [IX, 2.4, L.half - 0.7], look: [IX + L.list[0].x * 0.5, 0.6, L.list[0].z * 0.5], fov: 56 }),
  interiorMid: () => { const t = L.list[0]; return { pos: [IX + t.x + 0.6, 1.9, t.z + t.rt + 2.4], look: [IX + t.x, 0.75, t.z], fov: 50 }; },
  course(k, N, seats) {
    const t = L.list[0], step = (2 * Math.PI / Math.max(1, t.seats)) * Math.max(1, Math.floor(t.seats * 0.75 / Math.max(N - 1, 1)));
    const a = Math.PI / 2 + k * step, c = Math.cos(a), s = Math.sin(a);
    // il piatto resta nella metà alta dello schermo, sopra i titoli; un'inquadratura sì e una no è più larga
    const wide = k % 2, d = t.rt + 1.1 + wide * 0.55, hgt = 1.75 + wide * 0.4;
    return { pos: [IX + t.x + c * d, hgt, t.z + s * d], look: [IX + t.x + c * (t.rt - 0.05 - wide * 0.2), 0.6 - wide * 0.1, t.z + s * (t.rt - 0.05 - wide * 0.2)], fov: 48 + wide * 4 };
  },
  above(f) {
    const t = L.list[0], a = Math.PI / 2 + 0.5 + f * 1.5;
    return { pos: [IX + t.x + Math.cos(a) * 2.5, 2.7 + f * 0.9, t.z + Math.sin(a) * 2.5], look: [IX + t.x, 0.72, t.z], fov: 50 };
  },
  posti() {
    // dall'alto, con tutti i tavoli nella metà bassa (sopra c'è il cartello con la ricerca)
    const vf = 58, t = Math.tan(vf * Math.PI / 360), a = Math.min(aspect, 1.4);
    const portrait = aspect < 1, frac = portrait ? 0.5 : 0.75, cy = portrait ? 0.73 : 0.62;
    const Wb = L.bx1 - L.bx0, Db = L.bz1 - L.bz0, xb = (L.bx0 + L.bx1) / 2, zb = (L.bz0 + L.bz1) / 2;
    const h = Math.max(6, Db / (frac * 2 * t * 0.9), Wb / (2 * t * a * 0.9));
    const zc = zb - (cy - 0.5) * 2 * h * t;
    return { pos: [IX + xb, h, zc + h * 0.18], look: [IX + xb, 0, zc], fov: vf };
  },
  table(i) { const t = L.list[i]; return { pos: [IX + t.x, 4.2, t.z + t.rt + 1.7], look: [IX + t.x, 0, t.z - 1.6], fov: 50 }; },
  windowOut: () => ({ pos: [-3, 2.1, -23.4], look: [-3, 2.05, -27], fov: 44 }),
  skyUp: () => ({ pos: [0, 3.4, 4], look: [0, 9.5, -40], fov: 56 }),
  skyHigh: () => ({ pos: [0, 10, 9], look: [0, 15, -60], fov: 58 }),
  skyEnd: () => ({ pos: [0, 13, 24], look: [0, 19, -70], fov: 60 }),
};

/* ---------------- stato Three ---------------- */
let T, R_, scene, cam, ok = false, time = 0, envNow = '', quality = 1, qFrames = 0, qAcc = 0;
let path = [], groups = [], siglaP, siglaL;
const tex = {};
let skyGroup, hemi, moonL, porch, snow, snowArr, snowVel, SNOW_N = 1500;
let door, doorGlow, doorPlane, windowsGlow = [], smoke = [], eave, eaveBase, treeL, treeLBase, intL, intLBase;
const flames = [], tableLights = [], chairs = [];
let fireL, fireGlow, beam, seatGlow, hlMat, chairMat, hl = null;
let fw, fwPos, fwCol, fwVel, fwLife, fwMax, fwBase, fwPtr = 0, fwNext = 1, fwFlash = 0;
const FW_N = 1500;
let ovW = 0, lastOv = null;
let V, P, LK, OP, OL, TMP;

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return new T.CanvasTexture(c);
}
function radial(g, s, stops, cx = s / 2, cy = s / 2, r = s / 2) {
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}
function makeTextures() {
  tex.dot = canvasTex(64, (g, s) => radial(g, s, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]));
  tex.bokeh = canvasTex(64, (g, s) => radial(g, s, [[0, 'rgba(255,255,255,.45)'], [0.78, 'rgba(255,255,255,.6)'], [0.9, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]));
  tex.flame = canvasTex(64, (g, s) => { g.translate(s / 2, s * 0.62); g.scale(0.45, 1); radial(g, s, [[0, '#fff8e6'], [0.25, '#ffd98a'], [0.6, 'rgba(255,140,40,.55)'], [1, 'rgba(255,90,10,0)']], 0, 0, s * 0.42); });
  tex.moon = canvasTex(256, (g, s) => {
    radial(g, s, [[0, 'rgba(255,250,230,.9)'], [0.16, 'rgba(255,248,225,.85)'], [0.18, 'rgba(200,215,255,.35)'], [0.5, 'rgba(150,170,255,.08)'], [1, 'rgba(120,140,255,0)']]);
    g.fillStyle = 'rgba(200,195,180,.35)';
    [[118, 120, 9], [140, 136, 6], [126, 142, 4], [134, 114, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  });
  tex.planks = canvasTex(256, (g, s) => {
    for (let i = 0; i < 8; i++) { const l = 22 + Math.random() * 10; g.fillStyle = `hsl(24,45%,${l}%)`; g.fillRect(i * 32, 0, 32, s); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * 32, 0, 2, s); g.fillRect(i * 32, (i * 97) % s, 32, 2); }
  });
  tex.planks.wrapS = tex.planks.wrapT = T.RepeatWrapping;
  tex.wall = canvasTex(128, (g, s) => {
    g.fillStyle = '#4a2018'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#55261c'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, s);
    g.fillStyle = 'rgba(232,194,122,.12)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 32 + 8, j * 32 + 16, 3, 0, 7); g.fill(); }
  });
  tex.wall.wrapS = tex.wall.wrapT = T.RepeatWrapping;
}

/* geometria colorata per vertice + fusione */
function colored(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new T.Color();
  for (let i = 0; i < p.count; i++) { fn(col, p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
function merge(geos) {
  let n = 0; geos.forEach(g => { n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  geos.forEach(g => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; });
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.BufferAttribute(pos, 3));
  m.setAttribute('normal', new T.BufferAttribute(nor, 3));
  m.setAttribute('color', new T.BufferAttribute(col, 3));
  return m;
}
function treeGeo() {
  const parts = [];
  const green = new T.Color(0x1c4a31), green2 = new T.Color(0x2a6243), snowC = new T.Color(0xe9f0ff);
  [[1.7, 2.3, 1.45], [1.3, 2.0, 2.7], [0.9, 1.7, 3.8]].forEach(([r, h, y]) => {
    const g = new T.ConeGeometry(r, h, 7, 3); g.translate(0, y, 0);
    parts.push(colored(g, (c, x, vy, z) => {
      const f = (vy - (y - h / 2)) / h + Math.sin(x * 7 + z * 5) * 0.08;
      if (f > 0.6) c.copy(snowC); else c.copy(green).lerp(green2, Math.max(0, Math.sin(x * 3 + z * 2)) * 0.6);
    }));
  });
  const tr = new T.CylinderGeometry(0.16, 0.22, 1, 6); tr.translate(0, 0.5, 0);
  parts.push(colored(tr, c => c.set(0x3b2618)));
  return merge(parts);
}
function lamb(color, extra = {}) { return new T.MeshLambertMaterial(Object.assign({ color }, extra)); }
function basic(color, extra = {}) { return new T.MeshBasicMaterial(Object.assign({ color }, extra)); }
function add(mesh, x = 0, y = 0, z = 0, parent = scene) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
function sprite(map, color, size, x, y, z, o = {}) {
  const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: o.normal ? T.NormalBlending : T.AdditiveBlending, opacity: o.opacity ?? 1, fog: o.fog ?? true }));
  s.scale.set(size * (o.sx || 1), size * (o.sy || 1), 1);
  return add(s, x, y, z, o.parent || scene);
}
function glowPoints(list, size, o = {}) {
  const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new T.Color();
  list.forEach((p, i) => { pos.set([p[0], p[1], p[2]], i * 3); c.set(p[3] ?? 0xffffff); col.set([c.r, c.g, c.b], i * 3); });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const pts = new T.Points(g, new T.PointsMaterial({ size, map: o.map || tex.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: o.fog ?? true, opacity: o.opacity ?? 1 }));
  scene.add(pts);
  return pts;
}

/* ---------------- esterno ---------------- */
function buildExterior() {
  // cielo, stelle, luna (seguono la camera)
  skyGroup = new T.Group(); scene.add(skyGroup);
  const sg = colored(new T.SphereGeometry(400, 24, 14), (c, x, y) => {
    const t = Math.max(0, Math.min(1, y / 260));
    c.set(0x24366a).lerp(new T.Color(0x03060f), Math.pow(t, 0.7));
  });
  skyGroup.add(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })));
  const st = [];
  for (let i = 0; i < 900; i++) { const a = rnd(0, Math.PI * 2), e = Math.asin(rnd(0.08, 1)); st.push([Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380]); }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(new Float32Array(st.flat()), 3));
  skyGroup.add(new T.Points(sgeo, new T.PointsMaterial({ size: 1.7, sizeAttenuation: false, color: 0xdfe6ff, transparent: true, opacity: 0.85, fog: false, depthWrite: false })));
  sprite(tex.moon, 0xffffff, 90, -80, 120, -320, { fog: false, normal: true, parent: skyGroup });

  // terreno innevato, sentiero calpestato e pozze di luce calda finte
  const lanterns = [];
  for (let z = 72, s = 1; z > -18; z -= 8, s = -s) lanterns.push([pathX(z) + s * 2.3, z]);
  const gg = new T.PlaneGeometry(320, 320, 110, 110); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), dp = Math.abs(x - pathX(z));
    const house = Math.abs(x) < 16 && z < -12 && z > -44;
    const k = house ? 0 : Math.min(1, Math.max(0, (dp - 3) / 8));
    gp.setY(i, k * (0.45 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + 0.25 * Math.sin(x * 0.21 + z * 0.13)));
  }
  const ground = colored(gg, (c, x, y, z) => {
    const dp = Math.abs(x - pathX(z));
    c.set(0xdbe5f6);
    if (z < 78 && z > -26 && dp < 2.2) c.lerp(new T.Color(0xaab6cc), 0.55);
    let warm = 0;
    lanterns.forEach(([lx, lz]) => { const d = Math.hypot(x - lx, z - lz); warm = Math.max(warm, 1 - d / 4.5); });
    const dh = Math.hypot(x, z + 24); warm = Math.max(warm, (1 - dh / 11) * 1.1);
    if (warm > 0) c.lerp(new T.Color(0xffc98a), Math.min(1, warm) * 0.75);
  });
  add(new T.Mesh(ground, lamb(0xffffff, { vertexColors: true })));

  // alberi
  const tg = treeGeo(), trees = [];
  for (let i = 0; i < 2000 && trees.length < 340; i++) {
    const x = rnd(-95, 95), z = rnd(-150, 110);
    if (Math.abs(x - pathX(z)) < 4.8 && z > -30) continue;
    if (Math.abs(x) < 17 && z < -14 && z > -46) continue;
    trees.push([x, z]);
  }
  const im = new T.InstancedMesh(tg, lamb(0xffffff, { vertexColors: true }), trees.length);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  trees.forEach(([x, z], i) => {
    const near = Math.abs(x - pathX(z)) < 12 ? rnd(0.7, 1.3) : rnd(1, 2.3);
    q.setFromAxisAngle(up, rnd(0, 6.28)); sc.set(near, near * rnd(0.9, 1.25), near); ps.set(x, 0, z);
    im.setMatrixAt(i, m4.compose(ps, q, sc));
  });
  scene.add(im);

  // lanterne
  const post = new T.InstancedMesh(new T.BoxGeometry(0.08, 1.4, 0.08), lamb(0x22262c), lanterns.length);
  const lamp = new T.InstancedMesh(new T.BoxGeometry(0.26, 0.34, 0.26), basic(0xffd48a), lanterns.length);
  lanterns.forEach(([x, z], i) => {
    post.setMatrixAt(i, m4.makeTranslation(x, 0.7, z));
    lamp.setMatrixAt(i, m4.makeTranslation(x, 1.55, z));
  });
  scene.add(post, lamp);
  glowPoints(lanterns.map(([x, z]) => [x, 1.55, z, 0xffb85c]), 2.2);

  // casa
  const H = new T.Group(); H.position.set(0, 0, -30); scene.add(H);
  const wall = lamb(0x7a2a20), white = lamb(0xf3f6ff), dark = lamb(0x2a1a14);
  add(new T.Mesh(new T.BoxGeometry(10, 4.2, 8), wall), 0, 2.1, 0, H);
  add(new T.Mesh(new T.BoxGeometry(10.3, 0.3, 8.3), lamb(0x3b2a24)), 0, 0.15, 0, H);
  [[-5, 4], [5, 4]].forEach(([x]) => add(new T.Mesh(new T.BoxGeometry(0.25, 4.2, 0.25), white), x, 2.1, 4, H));
  const L_ = Math.hypot(4.7, 2.6), ang = Math.atan2(2.6, 4.7);
  [[1, 2.35], [-1, -2.35]].forEach(([sgn, z]) => {
    const r = add(new T.Mesh(new T.BoxGeometry(11.2, 0.4, L_), white), 0, 5.55, z, H); r.rotation.x = sgn * ang;
  });
  const tri = new T.Shape(); tri.moveTo(-4, 0); tri.lineTo(4, 0); tri.lineTo(0, 2.6); tri.lineTo(-4, 0);
  [-5, 5].forEach(x => { const m = add(new T.Mesh(new T.ShapeGeometry(tri), lamb(0x6a241b, { side: T.DoubleSide })), x, 4.2, 0, H); m.rotation.y = Math.PI / 2; });
  add(new T.Mesh(new T.BoxGeometry(0.8, 2.2, 0.8), lamb(0x5a2a22)), 3, 6.4, -1.5, H);
  add(new T.Mesh(new T.BoxGeometry(1, 0.25, 1), white), 3, 7.55, -1.5, H);
  // finestre
  const winM = basic(0xffc061);
  [[-3, 2.2, 4.01], [3, 2.2, 4.01]].forEach(([x, y, z]) => {
    add(new T.Mesh(new T.PlaneGeometry(1.5, 1.35), winM), x, y, z, H);
    add(new T.Mesh(new T.BoxGeometry(1.6, 0.08, 0.08), dark), x, y, z + 0.03, H);
    add(new T.Mesh(new T.BoxGeometry(0.08, 1.45, 0.08), dark), x, y, z + 0.03, H);
    add(new T.Mesh(new T.BoxGeometry(1.8, 0.14, 0.3), white), x, y - 0.75, z + 0.1, H);
    windowsGlow.push(sprite(tex.dot, 0xffa94d, 4.2, x, y, -25.6, { opacity: 0.55 }));
  });
  [[5.01, -1.5], [-5.01, -1.5]].forEach(([x, z]) => { const w = add(new T.Mesh(new T.PlaneGeometry(1.3, 1.2), winM), x, 2.2, z, H); w.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; });
  // porta con ghirlanda
  doorPlane = add(new T.Mesh(new T.PlaneGeometry(1.42, 2.42), basic(0xffd9a0)), 0, 1.22, 4.004, H);
  door = new T.Group(); door.position.set(-0.72, 0, 4.06); H.add(door);
  add(new T.Mesh(new T.BoxGeometry(1.44, 2.44, 0.1), lamb(0x1f4a33)), 0.72, 1.22, 0, door);
  add(new T.Mesh(new T.SphereGeometry(0.05, 8, 6), lamb(0xe8c27a)), 1.25, 1.15, 0.08, door);
  const wr = add(new T.Mesh(new T.TorusGeometry(0.3, 0.09, 6, 18), lamb(0x1d5a36)), 0.72, 1.7, 0.1, door);
  wr.scale.z = 0.6;
  add(new T.Mesh(new T.SphereGeometry(0.09, 8, 6), lamb(0xc8243b)), 0.72, 1.42, 0.16, door);
  add(new T.Mesh(new T.BoxGeometry(1.9, 0.18, 0.25), white), 0, 2.55, 4.1, H);
  doorGlow = sprite(tex.dot, 0xffc27a, 5, 0, 1.4, -25.5, { opacity: 0 });
  porch = new T.PointLight(0xffb35c, 2.2, 18, 2); porch.position.set(0, 3.1, -24.4); scene.add(porch);
  const wl = new T.PointLight(0xffa64d, 1.1, 11, 2); wl.position.set(-3, 2.2, -24.5); scene.add(wl);
  const wl2 = wl.clone(); wl2.position.x = 3; scene.add(wl2);
  // lucine sulla grondaia
  const ev = [];
  for (let i = 0; i <= 26; i++) { const x = -5.6 + i * 11.2 / 26, f = (i % 3) / 3; ev.push([x, 4.25 - Math.sin(f * Math.PI) * 0.14, -25.3, PAL[i % PAL.length]]); }
  eave = glowPoints(ev, 0.6); eaveBase = eave.geometry.attributes.color.array.slice();
  // fumo dal camino
  for (let i = 0; i < 7; i++) smoke.push({ s: sprite(tex.dot, 0x9aa3b8, 1, 3, 7.8, -31.5, { normal: true, opacity: 0 }), p: i / 7 });
  // abete decorato fuori
  const big = new T.Mesh(tg, lamb(0xffffff, { vertexColors: true })); big.scale.set(1.5, 1.7, 1.5); add(big, 8.6, 0, -21);
  const tl = [];
  for (let i = 0; i < 46; i++) { const f = i / 46, h = 0.9 + f * 6.2, r = (1 - f) * 2.3 + 0.25, a = i * 2.1; tl.push([8.6 + Math.cos(a) * r, h, -21 + Math.sin(a) * r, PAL[i % PAL.length]]); }
  treeL = glowPoints(tl, 0.55); treeLBase = treeL.geometry.attributes.color.array.slice();
  sprite(tex.dot, 0xffe7a8, 2.2, 8.6, 7.6, -21);
  // pupazzo di neve
  const sn = new T.Group(); sn.position.set(-6.4, 0, -19.5); sn.rotation.y = 0.5; scene.add(sn);
  [[0.7, 0.65], [0.5, 1.68], [0.33, 2.4]].forEach(([r, y]) => add(new T.Mesh(new T.SphereGeometry(r, 14, 10), white), 0, y, 0, sn));
  const nose = add(new T.Mesh(new T.ConeGeometry(0.06, 0.32, 8), lamb(0xff7a1a)), 0, 2.4, 0.42, sn); nose.rotation.x = Math.PI / 2;
  const sc2 = add(new T.Mesh(new T.TorusGeometry(0.33, 0.07, 6, 16), lamb(0xb01e33)), 0, 2.08, 0, sn); sc2.rotation.x = Math.PI / 2;
}

/* ---------------- sala da pranzo ---------------- */
function buildInterior(C) {
  const G = new T.Group(); G.position.set(IX, 0, 0); scene.add(G);
  const h = L.half;
  const pl = tex.planks.clone(); pl.needsUpdate = true; pl.repeat.set(h / 1.5, h / 1.5);
  const floor = new T.PlaneGeometry(h * 2, h * 2, 40, 40); floor.rotateX(-Math.PI / 2);
  add(new T.Mesh(floor, lamb(0xffffff, { map: pl })), 0, 0, 0, G);
  const wt = tex.wall.clone(); wt.needsUpdate = true; wt.repeat.set(h, 3);
  const wm = lamb(0xffffff, { map: wt });
  [[0, -h, 0], [0, h, Math.PI], [-h, 0, Math.PI / 2], [h, 0, -Math.PI / 2]].forEach(([x, z, r]) => {
    const w = add(new T.Mesh(new T.PlaneGeometry(h * 2, 6, 20, 6), wm), x, 3, z, G); w.rotation.y = r;
  });
  // finestre sulla notte
  [-h * 0.4, h * 0.4].forEach(x => {
    add(new T.Mesh(new T.PlaneGeometry(1.6, 2), basic(0x1a2c62)), x, 2.3, -h + 0.02, G);
    add(new T.Mesh(new T.BoxGeometry(1.8, 0.1, 0.1), lamb(0xf1e8d8)), x, 2.3, -h + 0.05, G);
    add(new T.Mesh(new T.BoxGeometry(0.1, 2.1, 0.1), lamb(0xf1e8d8)), x, 2.3, -h + 0.05, G);
  });
  // camino
  add(new T.Mesh(new T.BoxGeometry(0.7, 1.7, 2.6), lamb(0x3a302c)), -h + 0.35, 0.85, -1, G);
  add(new T.Mesh(new T.BoxGeometry(0.9, 0.14, 3), lamb(0xf3ece0)), -h + 0.45, 1.75, -1, G);
  const fp = add(new T.Mesh(new T.PlaneGeometry(1.5, 0.9), basic(0xff7a24)), -h + 0.71, 0.55, -1, G); fp.rotation.y = Math.PI / 2;
  fireGlow = sprite(tex.dot, 0xff8a33, 3.2, IX - h + 1, 0.7, -1, { opacity: 0.8 });
  fireL = new T.PointLight(0xff7a2a, 1.4, 9, 2); fireL.position.set(IX - h + 1.4, 1, -1); scene.add(fireL);
  // albero di Natale nell'angolo
  const tree = new T.Mesh(treeGeo(), lamb(0xffffff, { vertexColors: true })); tree.scale.set(0.75, 0.62, 0.75);
  add(tree, h - 1.8, 0, -h + 1.8, G);
  const lights = [];
  for (let i = 0; i < 70; i++) { const f = i / 70, y = 0.5 + f * 2.5, r = (1 - f) * 1.25 + 0.12, a = i * 2.4; lights.push([IX + h - 1.8 + Math.cos(a) * r, y, -h + 1.8 + Math.sin(a) * r, PAL[i % PAL.length]]); }
  // fili di luci lungo le pareti (diventano bokeh dietro la tavola)
  const per = [];
  for (let i = 0; i < 90; i++) {
    const f = i / 90, side = Math.floor(f * 4), u = (f * 4) % 1, sag = Math.sin(((u * 8) % 1) * Math.PI) * 0.25;
    const along = -h + 0.4 + u * (h * 2 - 0.8), y = 3.4 - sag;
    const p = side === 0 ? [along, y, -h + 0.15] : side === 1 ? [h - 0.15, y, along] : side === 2 ? [-along, y, h - 0.15] : [-h + 0.15, y, -along];
    per.push([IX + p[0], p[1], p[2], i % 4 ? 0xffd9a0 : 0xffb35c]);
  }
  intL = glowPoints(lights.concat(per), 0.32); intLBase = intL.geometry.attributes.color.array.slice();
  sprite(tex.dot, 0xffe7a8, 1.1, IX + h - 1.8, 3.25, -h + 1.8);

  // tavoli
  const cloth = lamb(0xd6c9b2), runner = lamb(0x8e1b2b), green = lamb(0x1f4d33), cream = lamb(0xf6edd9);
  chairMat = lamb(0x3a2217);
  hlMat = lamb(0xe8c27a, { emissive: 0x6b4a10 });
  let nSeats = 0; L.list.forEach(t => { nSeats += t.seats; });
  const plateM = new T.InstancedMesh(new T.CylinderGeometry(0.135, 0.11, 0.02, 24), lamb(0xffffff), nSeats);
  const rimM = new T.InstancedMesh(new T.TorusGeometry(0.128, 0.007, 4, 28), lamb(0xe8c27a), nSeats);
  const prof = [[0, 0], [0.04, 0], [0.006, 0.01], [0.006, 0.09], [0.04, 0.12], [0.045, 0.2], [0.042, 0.2], [0.036, 0.13], [0.004, 0.1]].map(([x, y]) => new T.Vector2(x, y));
  const glassM = new T.InstancedMesh(new T.LatheGeometry(prof, 12), lamb(0xe6f0ff, { transparent: true, opacity: 0.35, depthWrite: false }), nSeats);
  const cutM = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.005, 0.18), lamb(0xe8c27a), nSeats * 2);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), v = new T.Vector3();
  let si = 0;
  L.list.forEach((t, ti) => {
    const tg = new T.Group(); tg.position.set(t.x, 0, t.z); G.add(tg);
    add(new T.Mesh(new T.CylinderGeometry(t.rt, t.rt, 0.05, 36), cloth), 0, 0.76, 0, tg);
    add(new T.Mesh(new T.CylinderGeometry(t.rt + 0.01, t.rt + 0.13, 0.66, 36, 1, true), cloth), 0, 0.43, 0, tg);
    const run = add(new T.Mesh(new T.CircleGeometry(t.rt * 0.42, 32), runner), 0, 0.787, 0, tg); run.rotation.x = -Math.PI / 2;
    const wr = add(new T.Mesh(new T.TorusGeometry(t.rt * 0.27, 0.045, 6, 22), green), 0, 0.81, 0, tg); wr.rotation.x = Math.PI / 2;
    for (let b = 0; b < 7; b++) { const a = b * 0.9; add(new T.Mesh(new T.SphereGeometry(0.022, 6, 5), runner), Math.cos(a) * t.rt * 0.27, 0.84, Math.sin(a) * t.rt * 0.27, tg); }
    [0, 2.1, 4.2].forEach((a, ci) => {
      const ch = 0.17 + ci * 0.05, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08;
      add(new T.Mesh(new T.CylinderGeometry(0.03, 0.03, ch, 10), cream), x, 0.79 + ch / 2, z, tg);
      const fl = sprite(tex.flame, 0xffffff, 0.12, IX + t.x + x, 0.79 + ch + 0.055, t.z + z, { sx: 0.7, sy: 1.4 });
      const gl = sprite(tex.dot, 0xffb055, 0.55, IX + t.x + x, 0.79 + ch + 0.05, t.z + z, { opacity: 0.6 });
      flames.push({ fl, gl, ph: rnd(0, 10), base: 0.12 });
    });
    if (ti < 3) { const pl = new T.PointLight(0xffb062, 1.2, 6.5, 2); pl.position.set(IX + t.x, 1.25, t.z); scene.add(pl); tableLights.push(pl); }
    chairs[ti] = [];
    for (let i = 0; i < t.seats; i++, si++) {
      const a = seatAng(t, i), c = Math.cos(a), s = Math.sin(a), rot = -a + Math.PI / 2;
      const px = t.x + c * (t.rt - 0.21), pz = t.z + s * (t.rt - 0.21);
      plateM.setMatrixAt(si, m4.makeTranslation(IX + px, 0.795, pz));
      rimM.setMatrixAt(si, m4.makeRotationX(Math.PI / 2).setPosition(IX + px, 0.806, pz));
      glassM.setMatrixAt(si, m4.makeTranslation(IX + t.x + Math.cos(a + 0.22) * (t.rt - 0.07), 0.787, t.z + Math.sin(a + 0.22) * (t.rt - 0.07)));
      [-1, 1].forEach((side, k) => {
        v.set(IX + px - s * side * 0.18, 0.792, pz + c * side * 0.18);
        q.setFromEuler(e.set(0, rot, 0));
        cutM.setMatrixAt(si * 2 + k, m4.compose(v, q, one));
      });
      const chair = new T.Group(); chair.position.set(t.x + c * (t.rt + 0.38), 0, t.z + s * (t.rt + 0.38)); chair.rotation.y = rot; G.add(chair);
      const seatMesh = add(new T.Mesh(new T.BoxGeometry(0.44, 0.06, 0.42), chairMat), 0, 0.46, 0, chair);
      const back = add(new T.Mesh(new T.BoxGeometry(0.44, 0.55, 0.05), chairMat), 0, 0.76, 0.2, chair);
      chairs[ti].push({ meshes: [seatMesh, back], wx: IX + chair.position.x, wz: chair.position.z });
    }
  });
  scene.add(plateM, rimM, cutM, glassM);
  // raggio di luce sul posto trovato
  beam = new T.Mesh(new T.ConeGeometry(0.5, 3.4, 24, 1, true), basic(0xffd68a, { transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  scene.add(beam);
  seatGlow = sprite(tex.dot, 0xffd68a, 1.6, 0, -50, 0, { opacity: 0 });
}

/* ---------------- neve / pulviscolo ---------------- */
function buildSnow() {
  snowArr = new Float32Array(SNOW_N * 3); snowVel = new Float32Array(SNOW_N);
  for (let i = 0; i < SNOW_N; i++) { snowArr[i * 3] = rnd(-18, 18); snowArr[i * 3 + 1] = rnd(-6, 16); snowArr[i * 3 + 2] = rnd(-18, 18); snowVel[i] = rnd(0.5, 1.4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(snowArr, 3));
  snow = new T.Points(g, new T.PointsMaterial({ size: 0.11, map: tex.dot, transparent: true, depthWrite: false, opacity: 0.9, color: 0xffffff }));
  snow.frustumCulled = false; scene.add(snow);
}
function updateSnow(dt, interior) {
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, a = snowArr;
  const fall = interior ? 0.05 : 1.1, hx = 18, hy = 11, n = snow.geometry.drawRange.count === Infinity ? SNOW_N : snow.geometry.drawRange.count;
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    a[j + 1] -= snowVel[i] * fall * dt;
    a[j] += Math.sin(time * 0.6 + i) * 0.25 * dt;
    let d = a[j] - cx; if (d > hx) a[j] -= hx * 2; else if (d < -hx) a[j] += hx * 2;
    d = a[j + 1] - cy; if (d > hy) a[j + 1] -= hy * 2; else if (d < -hy) a[j + 1] += hy * 2;
    d = a[j + 2] - cz; if (d > hx) a[j + 2] -= hx * 2; else if (d < -hx) a[j + 2] += hx * 2;
  }
  snow.geometry.attributes.position.needsUpdate = true;
}

/* ---------------- fuochi d'artificio ---------------- */
function buildFireworks() {
  fwPos = new Float32Array(FW_N * 3); fwCol = new Float32Array(FW_N * 3); fwVel = new Float32Array(FW_N * 3);
  fwLife = new Float32Array(FW_N); fwMax = new Float32Array(FW_N); fwBase = new Float32Array(FW_N * 3);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(fwPos, 3)); g.setAttribute('color', new T.BufferAttribute(fwCol, 3));
  fw = new T.Points(g, new T.PointsMaterial({ size: 2.2, map: tex.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  fw.frustumCulled = false; scene.add(fw);
}
function burst(x, y, z) {
  const c = new T.Color(PAL[Math.floor(rnd(0, PAL.length))]), c2 = new T.Color(0xfff3d6);
  const n = quality < 1 ? 90 : 140, sp = rnd(9, 14);
  for (let k = 0; k < n; k++) {
    const i = fwPtr; fwPtr = (fwPtr + 1) % FW_N;
    const th = rnd(0, Math.PI * 2), ph = Math.acos(rnd(-1, 1)), v = sp * rnd(0.75, 1);
    fwPos.set([x, y, z], i * 3);
    fwVel.set([Math.sin(ph) * Math.cos(th) * v, Math.cos(ph) * v, Math.sin(ph) * Math.sin(th) * v], i * 3);
    fwLife[i] = fwMax[i] = rnd(1.4, 2.3);
    const cc = Math.random() < 0.2 ? c2 : c; fwBase.set([cc.r, cc.g, cc.b], i * 3);
  }
  fwFlash = 1;
  if (api.onBurst) api.onBurst();
}
function updateFireworks(dt, on) {
  if (on) { fwNext -= dt; if (fwNext <= 0) { burst(rnd(-30, 30), rnd(20, 36), rnd(-80, -55)); fwNext = rnd(1.1, 2.3); } }
  const drag = Math.pow(0.35, dt);
  for (let i = 0; i < FW_N; i++) {
    if (fwLife[i] <= 0) continue;
    const j = i * 3;
    fwLife[i] -= dt;
    fwVel[j] *= drag; fwVel[j + 1] = fwVel[j + 1] * drag - 3.4 * dt; fwVel[j + 2] *= drag;
    fwPos[j] += fwVel[j] * dt; fwPos[j + 1] += fwVel[j + 1] * dt; fwPos[j + 2] += fwVel[j + 2] * dt;
    let b = fwLife[i] <= 0 ? 0 : Math.min(1, (fwLife[i] / fwMax[i]) * 1.7);
    if (fwLife[i] < 0.6 && Math.random() < 0.5) b *= 0.25;
    fwCol[j] = fwBase[j] * b; fwCol[j + 1] = fwBase[j + 1] * b; fwCol[j + 2] = fwBase[j + 2] * b;
  }
  fw.geometry.attributes.position.needsUpdate = true;
  fw.geometry.attributes.color.needsUpdate = true;
  fwFlash = Math.max(0, fwFlash - dt * 1.8);
}

/* ---------------- percorso della camera ---------------- */
function setPath(list) {
  if (!ok) return;
  path = list.map(k => ({ at: k.at, grp: k.grp, pos: new T.Vector3(...k.pos), look: new T.Vector3(...k.look), fov: k.fov || 50 }));
  groups = [];
  let i0 = 0;
  for (let i = 1; i <= path.length; i++) {
    if (i < path.length && path[i].grp === path[i - 1].grp) continue;
    const pts = path.slice(i0, i);
    const curve = arr => arr.length > 1 ? new T.CatmullRomCurve3(arr, false, 'centripetal') : null;
    groups.push({ i0, i1: i - 1, grp: path[i0].grp, cp: curve(pts.map(p => p.pos)), cl: curve(pts.map(p => p.look)) });
    i0 = i;
  }
  const k0 = path[0];
  siglaP = new T.CatmullRomCurve3([new T.Vector3(0, 55, 170), new T.Vector3(10, 26, 122), k0.pos.clone()], false, 'centripetal');
  siglaL = new T.CatmullRomCurve3([new T.Vector3(-20, 40, -60), new T.Vector3(0, 12, 20), k0.look.clone()], false, 'centripetal');
}
function camAt(s) {
  let g = groups[0];
  for (let j = 1; j < groups.length; j++) {
    const mid = (path[groups[j - 1].i1].at + path[groups[j].i0].at) / 2;
    if (s >= mid) g = groups[j];
  }
  const a = g.i0, b = g.i1;
  if (a === b || s <= path[a].at) { P.copy(path[a].pos); LK.copy(path[a].look); return { fov: path[a].fov, grp: g.grp }; }
  if (s >= path[b].at) { P.copy(path[b].pos); LK.copy(path[b].look); return { fov: path[b].fov, grp: g.grp }; }
  let i = a; while (i < b && s > path[i + 1].at) i++;
  const t = (s - path[i].at) / (path[i + 1].at - path[i].at), e = 0.5 - 0.5 * Math.cos(Math.PI * t), u = (i - a + e) / (b - a);
  g.cp.getPoint(u, P); g.cl.getPoint(u, LK);
  return { fov: path[i].fov + (path[i + 1].fov - path[i].fov) * e, grp: g.grp };
}

function setEnv(grp) {
  const inside = grp === 'int';
  if (envNow === (inside ? 'int' : 'ext')) return;
  envNow = inside ? 'int' : 'ext';
  scene.fog.color.set(inside ? 0x140a06 : 0x0e1a36);
  scene.fog.density = inside ? 0.06 : 0.02;
  scene.background.set(inside ? 0x0d0705 : 0x0e1a36);
  skyGroup.visible = !inside;
  hemi.color.set(inside ? 0xffc89a : 0x7f9be0); hemi.groundColor.set(inside ? 0x2a140c : 0x1a2340);
  hemi.intensity = inside ? 0.5 : 0.62;
  moonL.intensity = inside ? 0 : 0.55;
  snow.material.size = inside ? 0.03 : 0.11;
  snow.material.color.set(inside ? 0xffcf8a : 0xffffff);
  snow.material.opacity = inside ? 0.55 : 0.9;
}
function twinkle(points, base, speed, t) {
  const c = points.geometry.attributes.color, a = c.array;
  for (let i = 0; i < a.length / 3; i++) {
    const k = 0.55 + 0.45 * Math.sin(t * speed + i * 1.7);
    a[i * 3] = base[i * 3] * k; a[i * 3 + 1] = base[i * 3 + 1] * k; a[i * 3 + 2] = base[i * 3 + 2] * k;
  }
  c.needsUpdate = true;
}

/* ---------------- API ---------------- */
const api = {
  ok: false, shot, prepare, setPath, onBurst: null,
  init(canvas, C) {
    prepare(C);
    T = window.THREE;
    if (!T) return false;
    try {
      R_ = new T.WebGLRenderer({ canvas, antialias: (devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
    } catch (e) { return false; }
    if (!R_.getContext()) return false;
    V = T.Vector3; P = new V(); LK = new V(); OP = new V(); OL = new V(); TMP = new V();
    R_.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    R_.setSize(innerWidth, innerHeight, false);
    scene = new T.Scene();
    scene.background = new T.Color(0x0e1a36);
    scene.fog = new T.FogExp2(0x0e1a36, 0.02);
    cam = new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 900);
    hemi = new T.HemisphereLight(0x7f9be0, 0x1a2340, 0.62); scene.add(hemi);
    moonL = new T.DirectionalLight(0xa9bfff, 0.55); moonL.position.set(-60, 90, -120); scene.add(moonL);
    makeTextures();
    buildExterior();
    buildInterior(C);
    buildSnow();
    buildFireworks();
    setEnv('ext');
    ok = api.ok = true;
    return true;
  },
  resize(w, h) {
    aspect = w / h;
    if (!ok) return;
    R_.setSize(w, h, false);
    cam.aspect = aspect; cam.updateProjectionMatrix();
  },
  highlight(ti, i) { hl = ti == null ? null : { ti, i, t0: time }; },
  seatPoint(ti, i) { const t = L.list[ti], a = seatAng(t, i); return [IX + t.x + Math.cos(a) * (t.rt + 0.38), 1.35, t.z + Math.sin(a) * (t.rt + 0.38)]; },
  tablePoint(ti) { const t = L.list[ti]; return [IX + t.x, 1.25 + t.rt * 0.3, t.z]; },
  project(p) {
    if (!ok) return { x: 0, y: 0, vis: false };
    TMP.set(p[0], p[1], p[2]).project(cam);
    return { x: (TMP.x + 1) / 2 * innerWidth, y: (1 - TMP.y) / 2 * innerHeight, vis: TMP.z > -1 && TMP.z < 1 };
  },
  salvo(n = 4) { if (!ok) return; for (let k = 0; k < n; k++) setTimeout(() => burst(rnd(-26, 26), rnd(20, 34), rnd(-78, -55)), k * 320); },
  frame(s, dt, st) {
    if (!ok || !groups.length) return;
    time += dt;
    let info;
    if (st.sigla != null) {
      const t = st.sigla, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      siglaP.getPoint(e, P); siglaL.getPoint(e, LK); info = { fov: 55, grp: 'ext' };
    } else info = camAt(s);
    // volo verso il tavolo trovato
    if (st.override != null) lastOv = st.override;
    ovW += ((st.override != null ? 1 : 0) - ovW) * (1 - Math.exp(-dt * 2.2));
    if (ovW > 0.002 && lastOv != null) {
      const o = shot.table(lastOv);
      OP.set(...o.pos); OL.set(...o.look);
      P.lerp(OP, ovW); LK.lerp(OL, ovW);
    }
    if (!RM) { P.x += Math.sin(time * 0.7) * 0.03; P.y += Math.sin(time * 0.9 + 1) * 0.025; LK.x += Math.sin(time * 0.5 + 2) * 0.04; }
    cam.position.copy(P); cam.lookAt(LK);
    if (Math.abs(cam.fov - info.fov) > 0.01) { cam.fov = info.fov; cam.updateProjectionMatrix(); }
    const inside = info.grp === 'int';
    setEnv(info.grp);
    skyGroup.position.copy(cam.position);

    // porta, fiamme, luci
    door.rotation.y = st.door * 1.5;               // si apre verso l'interno e scopre la luce
    if (inside) scene.fog.density = 0.055 / Math.max(1, (cam.position.y - 1.5) / 2.2);
    doorGlow.material.opacity = st.door * 0.9;
    doorGlow.scale.setScalar(4 + st.door * 6);
    const fl = RM ? 1 : 1 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.04;
    porch.intensity = 2.2 * fl;
    windowsGlow.forEach((w, i) => { w.material.opacity = 0.5 + Math.sin(time * 1.3 + i) * 0.05; });
    if (inside) {
      flames.forEach(f => {
        const k = RM ? 1 : 1 + Math.sin(time * 11 + f.ph) * 0.12 + Math.sin(time * 27 + f.ph * 2) * 0.08;
        f.fl.scale.set(f.base * 0.7 * k, f.base * 1.4 * (2 - k), 1);
        f.gl.material.opacity = 0.45 + (k - 1) * 1.5;
      });
      tableLights.forEach((l, i) => { l.intensity = 1.5 * (RM ? 1 : 1 + Math.sin(time * 8 + i * 3) * 0.06 + Math.sin(time * 19 + i) * 0.05); });
      fireL.intensity = 1.4 * (1 + Math.sin(time * 7) * 0.15 + Math.sin(time * 17) * 0.1);
      fireGlow.material.opacity = 0.65 + Math.sin(time * 9) * 0.12;
      twinkle(intL, intLBase, RM ? 0 : 1.4, time);
    } else {
      twinkle(eave, eaveBase, RM ? 0 : 2.2, time);
      twinkle(treeL, treeLBase, RM ? 0 : 1.6, time);
      smoke.forEach(sm => {
        sm.p = (sm.p + dt * 0.12) % 1;
        sm.s.position.set(3 + sm.p * 1.6, 7.8 + sm.p * 4.5, -31.5 - sm.p * 0.8);
        sm.s.scale.setScalar(0.8 + sm.p * 3.2);
        sm.s.material.opacity = Math.sin(sm.p * Math.PI) * 0.3;
      });
    }
    // posto evidenziato
    const want = hl && chairs[hl.ti] && chairs[hl.ti][hl.i];
    chairs.forEach((row, ti) => row.forEach((c, i) => {
      const m = want && hl.ti === ti && hl.i === i ? hlMat : chairMat;
      if (c.meshes[0].material !== m) c.meshes.forEach(x => { x.material = m; });
    }));
    if (want) {
      const c = want, pulse = 0.75 + Math.sin(time * 3) * 0.25;
      beam.position.set(c.wx, 0.45 + 1.7, c.wz); beam.material.opacity = 0.16 * pulse * Math.min(1, (time - hl.t0) * 2);
      seatGlow.position.set(c.wx, 0.75, c.wz); seatGlow.material.opacity = 0.9 * pulse;
      hlMat.emissive.setRGB(0.42 * pulse, 0.29 * pulse, 0.06 * pulse);
    } else { beam.material.opacity = 0; seatGlow.material.opacity = 0; }

    updateSnow(dt, inside);
    updateFireworks(dt, st.fw && !inside);
    if (!inside) hemi.intensity = 0.62 + fwFlash * 0.35;

    R_.render(scene, cam);

    // qualità adattiva
    if (qFrames < 150 && dt > 0) {
      qFrames++; qAcc += dt;
      if (qFrames === 150 && qAcc / 150 > 1 / 38 && quality === 1) {
        quality = 0.6; R_.setPixelRatio(1); R_.setSize(innerWidth, innerHeight, false);
        snow.geometry.setDrawRange(0, 700);
      }
    }
  },
};
return api;
})();
