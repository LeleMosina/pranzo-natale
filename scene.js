/* Mondo 3D del film: bosco innevato, la villa, sala da pranzo con il menù nei piatti, fuochi.
   Richiede Three.js r128. Resa "da cinema": luci in HDR, bagliore (bloom), scie anamorfiche e color grading. */
window.Scene = (() => {
'use strict';
const IX = 600;                                   // la sala è lontana dal bosco: lo stacco della porta nasconde il salto
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pathX = z => 4 * Math.sin(z * 0.045) * Math.min(1, Math.max(0, (z + 5) / 30));
const rnd = (a, b) => a + Math.random() * (b - a);
const PAL = [0xffd27a, 0xff4d5e, 0xfff3d6, 0xe8c27a, 0xff8a3d];
const WARM = [0xffe2a8, 0xffe2a8, 0xffd27a, 0xffe2a8, 0xff5a4e, 0xffe2a8];

/* ---------------- disposizione tavoli (senza Three, serve anche al fallback) ---------------- */
let L = { list: [{ x: 0, z: 0, rt: 0.9, seats: 6 }], half: 7, bx0: -2, bx1: 2, bz0: -2, bz1: 2 };
let aspect = innerWidth / innerHeight, KINDS = [];
function kindOf(name) {
  const n = String(name || '').toLowerCase();
  if (/aperit/.test(n)) return 'aperitivo';
  if (/antipast/.test(n)) return 'antipasti';
  if (/prim/.test(n)) return 'primi';
  if (/second/.test(n)) return 'secondi';
  if (/contorn/.test(n)) return 'contorni';
  if (/dolc|dessert/.test(n)) return 'dolci';
  if (/bevand|vin|drink|bere/.test(n)) return 'bevande';
  return 'altro';
}
const TALL = { aperitivo: 1, dolci: 1, bevande: 1 };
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
  KINDS = (C.menu || []).map(c => kindOf(c.portata));
}
const seatAng = (t, i) => Math.PI / 2 + i * 2 * Math.PI / Math.max(1, t.seats);
function courseSeat(k, N) {
  const s = Math.max(1, L.list[0].seats), mult = Math.max(1, Math.floor(s * 0.75 / Math.max(N - 1, 1)));
  return (k * mult) % s;
}

/* ---------------- inquadrature (array semplici) ---------------- */
const shot = {
  path: (z, h, ahead) => ({ pos: [pathX(z), h, z], look: [pathX(z - ahead), h * 0.82, z - ahead], fov: 55 }),
  houseReveal: () => ({ pos: [pathX(4), 2.8, 4], look: [0, 4.2, -26], fov: 50 }),
  houseWide: () => ({ pos: [0.3, 2.3, -2.5], look: [-0.2, 3.0, -26], fov: 56 }),
  door: () => ({ pos: [0, 2.1, -21.4], look: [0, 1.8, -27], fov: 46 }),
  interiorWide: () => ({ pos: [IX, 2.4, L.half - 0.7], look: [IX + L.list[0].x * 0.5, 0.6, L.list[0].z * 0.5], fov: 56 }),
  interiorMid: () => { const t = L.list[0]; return { pos: [IX + t.x + 0.6, 1.9, t.z + t.rt + 2.4], look: [IX + t.x, 0.75, t.z], fov: 50 }; },
  course(k, N) {
    // primo piano del piatto di questa portata: il piatto sta nella metà alta, sotto c'è il cartello
    const t = L.list[0], i = courseSeat(k, N), a0 = seatAng(t, i), tall = TALL[KINDS[k]] ? 1 : 0, w = k % 2;
    const a = a0 + (w ? 0.2 : -0.15), pr = t.rt - 0.21;
    const px = t.x + Math.cos(a0) * pr, pz = t.z + Math.sin(a0) * pr;
    const d = 0.8 + tall * 0.34 + w * 0.06, h = 1.32 + tall * 0.14 + w * 0.05;
    const pitch = Math.atan2(h - 0.84 - tall * 0.04, d) + 0.22, reach = h / Math.tan(pitch);
    const ca = Math.cos(a), sa = Math.sin(a);
    return { pos: [IX + px + ca * d, h, pz + sa * d], look: [IX + px + ca * (d - reach), 0, pz + sa * (d - reach)], fov: 48 };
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
  windowOut: () => ({ pos: [-3, 2.4, -21.6], look: [-3, 2.7, -27], fov: 50 }),
  skyUp: () => ({ pos: [0, 3.4, 4], look: [0, 9.5, -40], fov: 56 }),
  skyHigh: () => ({ pos: [0, 10, 9], look: [0, 15, -60], fov: 58 }),
  skyEnd: () => ({ pos: [0, 13, 24], look: [0, 19, -70], fov: 60 }),
};

/* ---------------- stato Three ---------------- */
let T, R_, scene, cam, ok = false, time = 0, envNow = '', quality = 1, qFrames = 0, qAcc = 0, qStage = 0;
let path = [], groups = [], siglaP, siglaL;
const tex = {};
let skyGroup, hemi, moonL, porch, camL, snow, snowArr, snowVel, SNOW_N = 1500;
let door, doorGlow, doorPlane, windowsGlow = [], smoke = [], lightSets = [], sparkles, sparkBase, mist = [];
let intL, intLBase;
const flames = [], tableLights = [], chairs = [];
let fireL, fireGlow, beam, seatGlow, hlMat, chairMat, hl = null;
let fw, fwPos, fwCol, fwVel, fwLife, fwMax, fwBase, fwPtr = 0, fwNext = 1, fwFlash = 0;
const FW_N = 1500;
let ovW = 0, lastOv = null;
let V, P, LK, OP, OL, TMP;
let extObjs = [], intObjs = [];
let post = null, lastInfo = { calls: 0, tris: 0 };
let G1;                                           // geometrie di base riusate

function canvasTex(size, draw, h = size) {
  const c = document.createElement('canvas'); c.width = size; c.height = h;
  draw(c.getContext('2d'), size, h);
  return new T.CanvasTexture(c);
}
function radial(g, s, stops, cx = s / 2, cy = s / 2, r = s / 2) {
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}
function disc(g, x, y, r, col) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); }
function makeTextures() {
  tex.dot = canvasTex(64, (g, s) => radial(g, s, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]));
  tex.mist = canvasTex(128, (g, s) => radial(g, s, [[0, 'rgba(255,255,255,.6)'], [0.45, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]));
  tex.flame = canvasTex(64, (g, s) => { g.translate(s / 2, s * 0.62); g.scale(0.45, 1); radial(g, s, [[0, '#fff8e6'], [0.25, '#ffd98a'], [0.6, 'rgba(255,140,40,.55)'], [1, 'rgba(255,90,10,0)']], 0, 0, s * 0.42); });
  tex.moon = canvasTex(256, (g, s) => {
    radial(g, s, [[0, 'rgba(255,250,230,.95)'], [0.16, 'rgba(255,248,225,.9)'], [0.18, 'rgba(200,215,255,.35)'], [0.5, 'rgba(150,170,255,.08)'], [1, 'rgba(120,140,255,0)']]);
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
  // cibo: fette viste dall'alto
  tex.spiral = canvasTex(128, g => {
    g.fillStyle = '#c38c48'; g.fillRect(0, 0, 128, 128);
    disc(g, 64, 64, 58, '#f2dcae');
    g.lineCap = 'round';
    const sp = (col, w, off) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let a = 0; a < 6.1 * Math.PI; a += 0.08) { const r = 2 + a * 2.85 + off; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.stroke(); };
    sp('#d98585', 6.5, 0); sp('#4f8a3a', 2.4, 4.5);
  });
  tex.chicken = canvasTex(128, g => {
    g.fillStyle = '#9c5d24'; g.fillRect(0, 0, 128, 128);
    disc(g, 64, 64, 60, '#c0813a'); disc(g, 64, 64, 52, '#efe2c8'); disc(g, 64, 64, 50, '#f3e8d3');
    disc(g, 62, 66, 27, '#8d6b3d');
    for (let i = 0; i < 40; i++) disc(g, 62 + rnd(-20, 20), 66 + rnd(-20, 20), rnd(1.5, 3.5), ['#5c3f22', '#4e7d32', '#b08a55'][i % 3]);
  });
  tex.roast = canvasTex(128, g => {
    g.fillStyle = '#3a1f12'; g.fillRect(0, 0, 128, 128);
    disc(g, 64, 64, 60, '#4a2716'); disc(g, 64, 64, 53, '#8e5c4a'); disc(g, 64, 64, 40, '#a67061'); disc(g, 64, 64, 22, '#b98375');
    g.strokeStyle = 'rgba(240,210,190,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(64 + rnd(-15, 15), 64 + rnd(-15, 15), rnd(8, 30), rnd(0, 6), rnd(0, 6) + 1); g.stroke(); }
  });
  tex.ridge = canvasTex(64, g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#c98a3a' : '#ebbb6a'; g.fillRect(i * 4, 0, 4, 64); } });
  tex.label = canvasTex(256, g => {
    g.fillStyle = '#efe3c6'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#b8862f'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 108);
    g.fillStyle = '#6b1424'; g.font = 'bold 46px Georgia, serif'; g.textAlign = 'center'; g.fillText('VINO', 128, 64);
    g.fillStyle = '#b8862f'; g.font = '24px Georgia, serif'; g.fillText('D · O · C', 128, 98);
  }, 128);
}

/* ---------------- geometrie: colori per vertice, fusione, lotti ---------------- */
function colored(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new T.Color();
  for (let i = 0; i < p.count; i++) { fn(col, p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
// un colore per faccia: look "low poly"; fn riceve il centro della faccia e la sua normale verticale
function paintFaces(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), col = new T.Color();
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    fn(col, cx, cy, cz, n.getY(i), i / 3);
    for (let k = 0; k < 3; k++) { c[(i + k) * 3] = col.r; c[(i + k) * 3 + 1] = col.g; c[(i + k) * 3 + 2] = col.b; }
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
// colore (fisso o funzione delle coordinate locali) prima della trasformazione
function paint(geo, color, flat) {
  if (flat) return paintFaces(geo, typeof color === 'function' ? (c, x, y, z, ny, fi) => color(c, x, y, z, fi * 3) : c => c.set(color));
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new T.Color();
  for (let i = 0; i < p.count; i++) {
    if (typeof color === 'function') color(col, p.getX(i), p.getY(i), p.getZ(i), i); else col.set(color);
    c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
  }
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
// tanti pezzi piccoli → una sola chiamata di disegno
function Batch() {
  const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), S = new T.Vector3(), Pp = new T.Vector3();
  const b = {
    put(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, flat = false) {
      const g = paint(geo.clone(), color, flat);
      g.applyMatrix4(m4.compose(Pp.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), S.set(sx, sy, sz)));
      parts.push(g); return b;
    },
    putM(geo, color, matrix, flat = false) { const g = paint(geo.clone(), color, flat); g.applyMatrix4(matrix); parts.push(g); return b; },
    box(w, h, d, color, x, y, z, ry = 0) { return b.put(G1.box, color, x, y, z, 0, ry, 0, w, h, d); },
    count: () => parts.length,
    geo: () => merge(parts),
    mesh(mat) { return new T.Mesh(merge(parts), mat); },
  };
  return b;
}
const hdr = (hex, k) => new T.Color(hex).multiplyScalar(k);
function hdrFn(hex, k) { const c0 = hdr(hex, k); return c => c.copy(c0); }
function lamb(color, extra = {}) { return new T.MeshLambertMaterial(Object.assign({ color }, extra)); }
function basic(color, extra = {}) { return new T.MeshBasicMaterial(Object.assign({ color }, extra)); }
function phong(color, extra = {}) { return new T.MeshPhongMaterial(Object.assign({ color, shininess: 40, specular: 0x2a2a2a }, extra)); }
function add(mesh, x = 0, y = 0, z = 0, parent = scene) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
function sprite(map, color, size, x, y, z, o = {}) {
  const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: o.normal ? T.NormalBlending : T.AdditiveBlending, opacity: o.opacity ?? 1, fog: o.fog ?? true }));
  if (o.gain) s.material.color.multiplyScalar(o.gain);
  s.scale.set(size * (o.sx || 1), size * (o.sy || 1), 1);
  return add(s, x, y, z, o.parent || scene);
}
function glowPoints(list, size, o = {}) {
  const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new T.Color(), k = o.gain || 1;
  list.forEach((p, i) => { pos.set([p[0], p[1], p[2]], i * 3); c.set(p[3] ?? 0xffffff); col.set([c.r * k, c.g * k, c.b * k], i * 3); });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const pts = new T.Points(g, new T.PointsMaterial({ size, map: o.map || tex.dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: o.fog ?? true, opacity: o.opacity ?? 1 }));
  scene.add(pts);
  return pts;
}
function lights(list, size, gain, speed, outside = true) {
  const p = glowPoints(list, size, { gain });
  lightSets.push({ p, base: p.geometry.attributes.color.array.slice(), speed, outside });
  return p;
}

/* abete a palchi spioventi, neve sui rami rivolti verso l'alto */
function treeGeo(slim) {
  const parts = [];
  const g1 = new T.Color(0x1b4630), g2 = new T.Color(0x2c6846), g3 = new T.Color(0x10291b), s1 = new T.Color(0xf2f6ff), s2 = new T.Color(0xbfcdea);
  const n = 5, base = slim ? 1.45 : 1.85, top = slim ? 5.1 : 5.4;
  for (let ti = 0; ti < n; ti++) {
    const f = ti / (n - 1), r = base * (1 - f * 0.74), h = (slim ? 1.5 : 1.65) * (1 - f * 0.3), y0 = 0.75 + f * (top - 0.75 - 1.15);
    const pts = [[r * 0.25, y0 + h * 0.2], [r, y0], [r * 0.84, y0 + h * 0.13], [r * 0.42, y0 + h * 0.58], [0, y0 + h]].map(([x, y]) => new T.Vector2(x, y));
    const g = new T.LatheGeometry(pts, 9, ti * 0.7);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), rr = Math.hypot(x, z);
      if (rr < 1e-4) continue;
      const a = Math.atan2(z, x), w = 0.5 + 0.5 * Math.sin(a * 4.5 + ti * 2.1), k = 1 + (w - 0.5) * 0.2 * (rr / r);
      p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y - w * 0.12 * (rr / r) * (rr / r));
    }
    parts.push(paintFaces(g, (c, x, y, z, ny) => {
      const rel = (y - y0) / h, rad = Math.hypot(x, z) / r, nz = Math.sin(x * 9.1 + z * 7.3 + y * 5.7);
      if (ny < -0.15) c.copy(g3);
      else if (ny > 0.3 && (rel > 0.6 || (rad > 0.62 && nz > -0.35))) c.copy(s1).lerp(s2, 0.5 + 0.5 * nz);
      else c.copy(g1).lerp(g2, 0.5 + 0.5 * nz);
    }));
  }
  const tr = new T.CylinderGeometry(0.14, 0.2, 1.2, 6); tr.translate(0, 0.6, 0); parts.push(paintFaces(tr, c => c.set(0x3b2618)));
  const mound = new T.SphereGeometry(base * 0.6, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2); mound.scale(1, 0.2, 1);
  parts.push(paintFaces(mound, c => c.set(0xe4ebf8)));
  return merge(parts);
}
function hipRoofGeo(a, b, hr) {
  const rl = a - b, v = [
    -a, 0, b, a, 0, b, rl, hr, 0, -a, 0, b, rl, hr, 0, -rl, hr, 0,
    a, 0, -b, -a, 0, -b, -rl, hr, 0, a, 0, -b, -rl, hr, 0, rl, hr, 0,
    a, 0, b, a, 0, -b, rl, hr, 0,
    -a, 0, -b, -a, 0, b, -rl, hr, 0,
  ];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals();
  return g;
}
const groundY = (x, z) => {
  const dp = Math.abs(x - pathX(z)), house = Math.abs(x) < 16 && z < -12 && z > -44;
  const k = house ? 0 : Math.min(1, Math.max(0, (dp - 3) / 8));
  return k * (0.45 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + 0.25 * Math.sin(x * 0.21 + z * 0.13));
};

/* ---------------- esterno ---------------- */
function buildExterior() {
  // cielo, stelle, luna, montagne lontane (seguono la camera)
  skyGroup = new T.Group(); scene.add(skyGroup);
  const sg = colored(new T.SphereGeometry(400, 24, 14), (c, x, y) => {
    const t = Math.max(0, Math.min(1, y / 260));
    c.set(0x2a3d74).lerp(new T.Color(0x03060f), Math.pow(t, 0.65));
  });
  skyGroup.add(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })));
  const st = [];
  for (let i = 0; i < 1100; i++) { const a = rnd(0, Math.PI * 2), e = Math.asin(rnd(0.08, 1)); st.push([Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380]); }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(new Float32Array(st.flat()), 3));
  const stars = new T.Points(sgeo, new T.PointsMaterial({ size: 1.8, sizeAttenuation: false, color: 0xdfe6ff, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
  stars.material.color.multiplyScalar(1.35); skyGroup.add(stars);
  sprite(tex.moon, 0xffffff, 90, -80, 120, -320, { fog: false, normal: true, parent: skyGroup, gain: 1.35 });
  {
    const N = 96, R = 300, v = [], cl = [], fogC = new T.Color(0x0e1a36), rock = new T.Color(0x16213f), snowC = new T.Color(0x3f4f80);
    const hAt = i => { const a = i / N * Math.PI * 2; return 16 + 22 * (0.5 + 0.5 * Math.sin(a * 3 + 1)) * (0.6 + 0.4 * Math.sin(a * 7.3)) + 14 * Math.max(0, Math.sin(a * 11 + 2)) + 5 * Math.abs(Math.sin(a * 29 + 1)); };
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, h0 = hAt(i), h1 = hAt(i + 1);
      const P0 = [Math.cos(a0) * R, -12, Math.sin(a0) * R], P1 = [Math.cos(a1) * R, -12, Math.sin(a1) * R];
      const Q0 = [P0[0], h0, P0[2]], Q1 = [P1[0], h1, P1[2]];
      v.push(...P0, ...Q0, ...P1, ...P1, ...Q0, ...Q1);
      const top = h => rock.clone().lerp(snowC, Math.min(1, Math.max(0, (h - 24) / 22)));
      [fogC, top(h0), fogC, fogC, top(h0), top(h1)].forEach(c => cl.push(c.r, c.g, c.b));
    }
    const mg = new T.BufferGeometry();
    mg.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3));
    mg.setAttribute('color', new T.BufferAttribute(new Float32Array(cl), 3));
    skyGroup.add(new T.Mesh(mg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })));
  }

  // terreno innevato, sentiero calpestato e pozze di luce calda finte
  const lanterns = [];
  for (let z = 72, s = 1; z > -18; z -= 8, s = -s) lanterns.push([pathX(z) + s * 2.3, z]);
  const pools = lanterns.concat([[-3.3, -12.5], [3.3, -12.5]]);
  const gg = new T.PlaneGeometry(320, 320, 110, 110); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, groundY(gp.getX(i), gp.getZ(i)));
  const ground = colored(gg, (c, x, y, z) => {
    const dp = Math.abs(x - pathX(z));
    c.set(0xdbe5f6);
    if (z < 78 && z > -26 && dp < 2.2) c.lerp(new T.Color(0xaab6cc), 0.55);
    let warm = 0;
    pools.forEach(([lx, lz]) => { const d = Math.hypot(x - lx, z - lz); warm = Math.max(warm, 1 - d / 4.5); });
    const dh = Math.hypot(x / 1.7, z + 24.5); warm = Math.max(warm, (1 - dh / 8) * 1.15);
    if (warm > 0) c.lerp(new T.Color(0xffc98a), Math.min(1, warm) * 0.75);
  });
  add(new T.Mesh(ground, lamb(0xffffff, { vertexColors: true })));

  // la neve che luccica lungo il sentiero
  const sp = [];
  for (let i = 0; i < 1200; i++) {
    const z = rnd(-26, 80), x = pathX(z) + rnd(-11, 11);
    if (Math.abs(x - pathX(z)) < 0.8) continue;
    sp.push([x, groundY(x, z) + 0.04, z, i % 5 ? 0xffffff : 0xcfe0ff]);
  }
  sparkles = glowPoints(sp, 0.075, { gain: 1.7 }); sparkBase = sparkles.geometry.attributes.color.array.slice();

  // banchi di nebbia bassa
  for (let i = 0; i < 34; i++) {
    const z = rnd(-40, 90), x = pathX(z) + rnd(-26, 26);
    const s = sprite(tex.mist, 0x9db0d6, 1, x, rnd(0.5, 1.4), z, { normal: true, opacity: rnd(0.06, 0.12), sx: rnd(14, 22), sy: rnd(3.5, 5.5) });
    mist.push({ s, x, ph: rnd(0, 6) });
  }

  // alberi (due sagome)
  const tg = treeGeo(false), tgS = treeGeo(true), trees = [];
  for (let i = 0; i < 2400 && trees.length < 340; i++) {
    const x = rnd(-95, 95), z = rnd(-150, 110);
    if (Math.abs(x - pathX(z)) < 4.8 && z > -30) continue;
    if (Math.abs(x) < 17 && z < -14 && z > -46) continue;
    if (Math.abs(z + 12.5) < 2 && Math.abs(x) < 15) continue;
    trees.push([x, z]);
  }
  const treeMat = lamb(0xffffff, { vertexColors: true });
  const imA = new T.InstancedMesh(tg, treeMat, trees.length), imB = new T.InstancedMesh(tgS, treeMat, trees.length);
  let na = 0, nb = 0;
  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  trees.forEach(([x, z], i) => {
    const near = Math.abs(x - pathX(z)) < 12 ? rnd(0.7, 1.3) : rnd(1, 2.3);
    q.setFromAxisAngle(up, rnd(0, 6.28)); sc.set(near, near * rnd(0.9, 1.25), near); ps.set(x, groundY(x, z) - 0.05, z);
    m4.compose(ps, q, sc);
    if (i % 3 === 0) imB.setMatrixAt(nb++, m4); else imA.setMatrixAt(na++, m4);
  });
  imA.count = na; imB.count = nb;
  imA.frustumCulled = imB.frustumCulled = false;
  scene.add(imA, imB);

  // lanterne del vialetto
  const post_ = new T.InstancedMesh(new T.BoxGeometry(0.08, 1.4, 0.08), lamb(0x22262c), lanterns.length);
  const lamp = new T.InstancedMesh(new T.BoxGeometry(0.26, 0.34, 0.26), basic(0xffffff), lanterns.length);
  lamp.material.color.copy(hdr(0xffd48a, 2.2));
  lanterns.forEach(([x, z], i) => {
    post_.setMatrixAt(i, m4.makeTranslation(x, 0.7, z));
    lamp.setMatrixAt(i, m4.makeTranslation(x, 1.55, z));
  });
  post_.frustumCulled = lamp.frustumCulled = false;
  scene.add(post_, lamp);
  glowPoints(lanterns.map(([x, z]) => [x, 1.55, z, 0xffb85c]), 2.2, { gain: 1.5 });

  buildVilla(tg);
}

/* ---------------- la villa ---------------- */
function buildVilla(tg) {
  const H = new T.Group(); H.position.set(0, 0, -30); scene.add(H);
  const W = 14, D = 8, F1 = 3.9, F2 = 7.3, FZ = D / 2, DY = 0.56;
  const B = Batch(), E = Batch(), O = Batch(), EG = Batch(); // B: muri e pietra, E: luci della villa (HDR), O/EG: cancello e recinzione
  const STU = 0xdca56d, STO = 0xccbda4, CRE = 0xf2e7d3, SHU = 0x2e5c3c, SHU2 = 0x23492f, WOOD = 0x3a2418, SNO = 0xf2f6ff, TER = 0x93452b, IRON = 0x1c1e23, GREEN = 0x1f5a34;
  B.box(W, F2, D, STU, 0, F2 / 2, 0);
  B.box(W + 0.24, 0.56, D + 0.24, STO, 0, 0.28, 0);
  B.box(W + 0.16, 0.2, D + 0.16, CRE, 0, F1, 0);
  B.box(W + 0.5, 0.34, D + 0.5, CRE, 0, F2 + 0.05, 0);
  B.box(W + 0.62, 0.1, D + 0.62, TER, 0, F2 + 0.27, 0);
  for (let y = 0.56, j = 0; y < F2 - 0.4; y += 0.5, j++) {
    const w = j % 2 ? 0.34 : 0.56;
    [-1, 1].forEach(sx => {
      B.box(w, 0.44, 0.07, STO, sx * (W / 2 - w / 2 + 0.02), y + 0.25, FZ + 0.035);
      B.box(0.07, 0.44, w, STO, sx * (W / 2 + 0.035), y + 0.25, FZ - w / 2 + 0.02);
    });
  }
  // tetto a padiglione coperto di neve, comignoli
  B.put(hipRoofGeo((W + 0.9) / 2, (D + 0.9) / 2, 2.3), (c, x, y, z) => c.set(SNO).lerp(new T.Color(0xc3cfe9), 0.3 + 0.3 * Math.sin(x * 1.3 + z * 0.9) * Math.cos(z * 1.7)), 0, F2 + 0.32, 0);
  [-4.3, 4.3].forEach(x => {
    B.box(0.85, 2.7, 0.85, STU, x, F2 + 1.5, -1.2);
    B.box(1.05, 0.16, 1.05, CRE, x, F2 + 2.9, -1.2);
    B.box(0.95, 0.14, 0.95, SNO, x, F2 + 3.05, -1.2);
    for (let i = 0; i < 6; i++) smoke.push({ s: sprite(tex.dot, 0x9aa3b8, 1, x, F2 + 3.2, -31.2, { normal: true, opacity: 0 }), x, y: F2 + 3.2, z: -31.2, p: i / 6 + (x > 0 ? 0.08 : 0) });
  });

  // finestre: vetro acceso con tende, telaio, cornice in pietra, persiane verdi, neve sul davanzale
  const win = (x, cy, w, h, lit, ped) => {
    const z = FZ;
    E.put(G1.plane, (c, px, py) => { const k = lit * (0.8 + 0.34 * (0.5 - py)); c.setRGB(1.2 * k, 0.8 * k, 0.36 * k); }, x, cy, z + 0.012, 0, 0, 0, w, h, 1);
    [-1, 1].forEach(s => E.put(G1.plane, c => c.setRGB(0.62 * lit, 0.22 * lit, 0.12 * lit), x + s * w * 0.39, cy + h * 0.04, z + 0.016, 0, 0, 0, w * 0.22, h * 0.92, 1));
    B.box(0.06, h, 0.05, WOOD, x, cy, z + 0.03);
    B.box(w, 0.05, 0.05, WOOD, x, cy + h * 0.17, z + 0.03);
    B.box(w, 0.05, 0.05, WOOD, x, cy - h * 0.2, z + 0.03);
    B.box(w + 0.32, 0.2, 0.12, CRE, x, cy + h / 2 + 0.1, z + 0.06);
    B.box(0.16, h + 0.02, 0.1, CRE, x - w / 2 - 0.08, cy, z + 0.05);
    B.box(0.16, h + 0.02, 0.1, CRE, x + w / 2 + 0.08, cy, z + 0.05);
    B.box(w + 0.42, 0.11, 0.26, CRE, x, cy - h / 2 - 0.055, z + 0.13);
    B.box(w + 0.34, 0.05, 0.2, SNO, x, cy - h / 2 + 0.02, z + 0.14);
    if (ped) { B.box(w + 0.6, 0.1, 0.24, CRE, x, cy + h / 2 + 0.32, z + 0.1); B.box(w + 0.5, 0.05, 0.22, SNO, x, cy + h / 2 + 0.39, z + 0.1); }
    [-1, 1].forEach(s => B.put(G1.slat, (c, px, py) => c.set(Math.floor((py + 0.5) * 16) % 2 ? SHU : SHU2), x + s * (w / 2 + 0.16 + w * 0.26), cy, z + 0.06, 0, s * 0.12, 0, w * 0.52, h + 0.04, 0.04));
    const wg = sprite(tex.dot, 0xffa94d, Math.max(w, h) * 2.1, x, cy, -30 + z + 0.45, { opacity: 0.4 * lit }); wg.userData.o = 0.4 * lit; windowsGlow.push(wg);
  };
  [-5.3, -3, 3, 5.3].forEach((x, i) => win(x, 2.2, 1.05, 1.8, i === 3 ? 0.8 : 1, true));
  [-5.3, -3, 3, 5.3].forEach((x, i) => win(x, 5.6, 0.95, 1.5, i === 0 ? 0.55 : 0.95, false));
  win(0, F1 + 0.15 + 1.1, 1.1, 2.2, 1, false);
  // finestre sui fianchi
  [-1, 1].forEach(s => [1.6, -1.6].forEach(z => [2.2, 5.6].forEach(cy => {
    E.put(G1.plane, (c, px, py) => { const k = 0.85 + 0.3 * (0.5 - py); c.setRGB(1.15 * k, 0.78 * k, 0.36 * k); }, s * (W / 2 + 0.012), cy, z, 0, s * Math.PI / 2, 0, 0.95, 1.6, 1);
    B.box(0.26, 0.1, 1.3, CRE, s * (W / 2 + 0.12), cy - 0.85, z);
    B.box(0.24, 0.05, 1.2, SNO, s * (W / 2 + 0.13), cy - 0.78, z);
  })));

  // portale: porta, lunetta, gradini, colonne e balcone
  doorPlane = add(new T.Mesh(new T.PlaneGeometry(1.42, 2.42), basic(0xffffff)), 0, DY + 1.22, FZ + 0.004, H);
  doorPlane.material.color.copy(hdr(0xffd9a0, 2.4));
  door = new T.Group(); door.position.set(-0.72, DY, FZ + 0.06); H.add(door);
  const DB = Batch();
  DB.box(1.44, 2.44, 0.1, 0x1f4a33, 0.72, 1.22, 0);
  [[0.4, 0.7], [1.04, 0.7], [0.4, 1.78], [1.04, 1.78]].forEach(([x, y]) => DB.box(0.46, y < 1 ? 0.8 : 0.95, 0.03, 0x1a3f2b, x, y, 0.055));
  DB.put(G1.sph, 0xe8c27a, 1.25, 1.15, 0.08, 0, 0, 0, 0.05, 0.05, 0.05);
  DB.put(new T.TorusGeometry(0.3, 0.1, 7, 20), (c, x, y, z) => c.set(Math.sin(x * 40 + y * 33) > 0.6 ? 0x2f7a46 : GREEN), 0.72, 1.72, 0.1, 0, 0, 0, 1, 1, 0.6);
  for (let b = 0; b < 9; b++) { const a = b * 0.7 + 0.3; DB.put(G1.sph, 0xc8243b, 0.72 + Math.cos(a) * 0.3, 1.72 + Math.sin(a) * 0.3, 0.17, 0, 0, 0, 0.035, 0.035, 0.035); }
  DB.put(G1.sph, 0xb01e33, 0.72, 1.42, 0.17, 0, 0, 0, 0.1, 0.07, 0.05);
  door.add(DB.mesh(lamb(0xffffff, { vertexColors: true })));
  B.box(0.16, 2.6, 0.14, CRE, -0.82, DY + 1.3, FZ + 0.07);
  B.box(0.16, 2.6, 0.14, CRE, 0.82, DY + 1.3, FZ + 0.07);
  E.put(new T.CircleGeometry(0.66, 18, 0, Math.PI), hdrFn(0xffcf86, 1.9), 0, DY + 2.5, FZ + 0.012);
  B.put(new T.TorusGeometry(0.73, 0.07, 6, 18, Math.PI), CRE, 0, DY + 2.5, FZ + 0.08);
  [0.5, 1.57, 2.64].forEach(a => B.put(G1.box, WOOD, Math.cos(a) * 0.31, DY + 2.5 + Math.sin(a) * 0.31, FZ + 0.03, 0, 0, a - Math.PI / 2, 0.035, 0.62, 0.03));
  B.box(1.5, 0.06, 0.05, WOOD, 0, DY + 2.48, FZ + 0.03);
  B.box(2.7, 0.19, 1.35, STO, 0, 0.095, FZ + 0.68);
  B.box(2.4, 0.19, 0.92, STO, 0, 0.285, FZ + 0.46);
  B.box(2.1, 0.19, 0.5, STO, 0, 0.475, FZ + 0.25);
  [-1.35, 1.35].forEach(x => {
    B.put(G1.cyl, CRE, x, 0.19 + (F1 - 0.19) / 2, FZ + 1.05, 0, 0, 0, 0.19, F1 - 0.19, 0.19);
    B.box(0.5, 0.16, 0.5, STO, x, 0.27, FZ + 1.05);
    B.box(0.54, 0.18, 0.54, CRE, x, F1 - 0.09, FZ + 1.05);
  });
  B.box(3.6, 0.22, 1.42, CRE, 0, F1 + 0.11, FZ + 0.69);
  B.box(3.5, 0.06, 1.32, SNO, 0, F1 + 0.25, FZ + 0.69);
  for (let x = -1.6; x <= 1.61; x += 0.2) B.put(G1.cyl8, CRE, x, F1 + 0.56, FZ + 1.32, 0, 0, 0, 0.035, 0.6, 0.035);
  [-1, 1].forEach(s => { for (let z = 0.2; z < 1.3; z += 0.2) B.put(G1.cyl8, CRE, s * 1.7, F1 + 0.56, FZ + z, 0, 0, 0, 0.035, 0.6, 0.035); });
  B.box(3.5, 0.1, 0.14, CRE, 0, F1 + 0.9, FZ + 1.32);
  [-1, 1].forEach(s => B.box(0.14, 0.1, 1.25, CRE, s * 1.7, F1 + 0.9, FZ + 0.7));
  B.box(3.4, 0.05, 0.12, SNO, 0, F1 + 0.97, FZ + 1.32);
  // ghirlande: arco della porta e ringhiera del balcone, con lucine
  const lit = [];
  for (let n = 0; n <= 34; n++) {
    const a = n / 34 * Math.PI, x = Math.cos(a) * 0.9, y = DY + 2.5 + Math.sin(a) * 0.9;
    B.put(G1.ico, (c, px, py, pz, i) => c.set([GREEN, 0x2c7046, 0x174a2a][(i / 3 | 0) % 3]), x, y, FZ + 0.16, rnd(0, 3), rnd(0, 3), 0, 0.085, 0.07, 0.07, true);
    if (n % 2) lit.push([x, y, -30 + FZ + 0.25, WARM[n % WARM.length]]);
  }
  for (let n = 0; n <= 70; n++) {
    const u = n / 70, x = -1.72 + u * 3.44, y = F1 + 0.84 - Math.sin(((u * 4) % 1) * Math.PI) * 0.2;
    B.put(G1.ico, (c, px, py, pz, i) => c.set([GREEN, 0x2c7046, 0x174a2a][(i / 3 | 0) % 3]), x, y, FZ + 1.4, rnd(0, 3), rnd(0, 3), 0, 0.075, 0.06, 0.06, true);
    if (n % 3 === 0) lit.push([x, y - 0.02, -30 + FZ + 1.48, WARM[n % WARM.length]]);
  }
  [-1.72, -0.86, 0, 0.86, 1.72].forEach(x => B.put(G1.sph, 0xb01e33, x, F1 + 0.86, FZ + 1.44, 0, 0, 0, 0.09, 0.07, 0.05));
  // colonne avvolte di lucine
  [-1.35, 1.35].forEach(x => { for (let i = 0; i < 16; i++) { const a = i * 1.15, y = 0.4 + i * 0.21; lit.push([x + Math.cos(a) * 0.23, y, -30 + FZ + 1.05 + Math.sin(a) * 0.23, WARM[i % WARM.length]]); } });
  // lucine e ghiaccioli sotto il cornicione
  const ev = [];
  for (let i = 0; i <= 56; i++) { const x = -7.15 + i * 14.3 / 56, f = (i % 4) / 4; ev.push([x, F2 - 0.14 - Math.sin(f * Math.PI) * 0.16, -30 + FZ + 0.32, WARM[i % WARM.length]]); }
  lights(ev, 0.55, 2.1, 2.2);
  lights(lit, 0.42, 2.0, 1.8);
  const ic = [];
  for (let x = -7.1; x < 7.1; x += 0.16) if (Math.random() < 0.62) ic.push([x, rnd(0.12, 0.48)]);
  const icM = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5), phong(0xe2efff, { shininess: 110, specular: 0xffffff, transparent: true, opacity: 0.82 }), ic.length);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s3 = new T.Vector3(), p3 = new T.Vector3();
  ic.forEach(([x, l], i) => icM.setMatrixAt(i, m4.compose(p3.set(x, F2 - 0.12 - l / 2, FZ + 0.27), q.setFromEuler(e.set(Math.PI, 0, 0)), s3.set(0.03, l, 0.03))));
  icM.frustumCulled = false; H.add(icM);
  // lanterna appesa sotto il balcone
  E.box(0.22, 0.3, 0.22, hdrFn(0xffd48a, 2.4), 0, F1 - 0.5, FZ + 0.75);
  B.box(0.3, 0.06, 0.3, IRON, 0, F1 - 0.32, FZ + 0.75);
  B.box(0.02, 0.3, 0.02, IRON, 0, F1 - 0.16, FZ + 0.75);
  sprite(tex.dot, 0xffc27a, 1.6, 0, F1 - 0.5, -30 + FZ + 0.75, { gain: 1.2 });
  // abeti in vaso ai lati dei gradini
  [-2.1, 2.1].forEach(x => {
    B.box(0.56, 0.5, 0.56, TER, x, 0.25, FZ + 1.6);
    B.box(0.64, 0.08, 0.64, 0xa8553a, x, 0.52, FZ + 1.6);
    const t = new T.Mesh(tg, lamb(0xffffff, { vertexColors: true })); t.scale.set(0.26, 0.3, 0.26); add(t, x, 0.5, FZ + 1.6, H);
    const pl = []; for (let i = 0; i < 18; i++) { const f = i / 18, y = 0.75 + f * 1.3, r = (1 - f) * 0.45 + 0.05, a = i * 2.3; pl.push([x + Math.cos(a) * r, y, -30 + FZ + 1.6 + Math.sin(a) * r, PAL[i % PAL.length]]); }
    lights(pl, 0.3, 2.0, 1.6);
  });

  // cancello d'ingresso con pilastri, lanterne e recinzione in ferro
  [-3.3, 3.3].forEach(x => {
    O.box(0.72, 2.4, 0.72, STO, x, 1.2, -12.5);
    O.box(0.88, 0.18, 0.88, CRE, x, 2.49, -12.5);
    O.box(0.8, 0.14, 0.8, SNO, x, 2.65, -12.5);
    O.box(0.08, 0.14, 0.08, IRON, x, 2.78, -12.5);
    O.put(G1.cone4, IRON, x, 3.26, -12.5, 0, Math.PI / 4, 0, 0.24, 0.18, 0.24);
    EG.box(0.22, 0.3, 0.22, hdrFn(0xffd48a, 2.4), x, 3.02, -12.5);
    sprite(tex.dot, 0xffb85c, 2.4, x, 3.02, -12.5, { gain: 1.4 });
    [-0.36, 0.36].forEach(dz => { const w = O; w.put(new T.TorusGeometry(0.2, 0.06, 6, 14), GREEN, x, 1.7, -12.5 + dz * 1.03, 0, 0, 0, 1, 1, 0.6); w.put(G1.sph, 0xb01e33, x, 1.48, -12.5 + dz * 1.12, 0, 0, 0, 0.07, 0.06, 0.04); });
  });
  [-1, 1].forEach(s => {
    const x0 = 3.75, x1 = 13.6, mid = s * (x0 + x1) / 2, len = x1 - x0;
    O.box(len, 0.36, 0.42, STO, mid, 0.18, -12.5);
    O.box(len, 0.08, 0.46, SNO, mid, 0.4, -12.5);
    O.box(len, 0.05, 0.04, IRON, mid, 0.62, -12.5);
    O.box(len, 0.05, 0.04, IRON, mid, 1.48, -12.5);
    for (let x = x0; x <= x1; x += 0.2) { O.box(0.035, 1.2, 0.035, IRON, s * x, 1.0, -12.5); O.put(G1.cone4, IRON, s * x, 1.66, -12.5, 0, 0, 0, 0.03, 0.1, 0.03); }
  });

  const emM = new T.MeshBasicMaterial({ vertexColors: true });
  H.add(B.mesh(lamb(0xffffff, { vertexColors: true })), E.mesh(emM));
  scene.add(O.mesh(lamb(0xffffff, { vertexColors: true })), EG.mesh(emM));
  doorGlow = sprite(tex.dot, 0xffc27a, 5, 0, DY + 1.3, -25.5, { opacity: 0 });
  porch = new T.PointLight(0xffb35c, 1.7, 16, 2); porch.position.set(0, 3.0, -23.6); scene.add(porch);
  [-4.2, 4.2].forEach(x => { const l = new T.PointLight(0xffa64d, 0.75, 10, 2); l.position.set(x, 2.1, -22.6); scene.add(l); });

  // abete decorato in giardino e pupazzo di neve
  const big = new T.Mesh(tg, lamb(0xffffff, { vertexColors: true })); big.scale.set(1.35, 1.5, 1.35); add(big, 10.2, 0, -19.5);
  const tl = [];
  for (let i = 0; i < 60; i++) { const f = i / 60, h = 0.9 + f * 6.6, r = (1 - f) * 2.3 + 0.25, a = i * 2.1; tl.push([10.2 + Math.cos(a) * r, h, -19.5 + Math.sin(a) * r, PAL[i % PAL.length]]); }
  lights(tl, 0.55, 2.0, 1.6);
  sprite(tex.dot, 0xffe7a8, 2.2, 10.2, 8.1, -19.5, { gain: 1.6 });
  const sn = new T.Group(); sn.position.set(-9.4, 0, -18.5); sn.rotation.y = 0.5; scene.add(sn);
  const white = lamb(0xf3f6ff);
  [[0.7, 0.65], [0.5, 1.68], [0.33, 2.4]].forEach(([r, y]) => add(new T.Mesh(new T.SphereGeometry(r, 14, 10), white), 0, y, 0, sn));
  const nose = add(new T.Mesh(new T.ConeGeometry(0.06, 0.32, 8), lamb(0xff7a1a)), 0, 2.4, 0.42, sn); nose.rotation.x = Math.PI / 2;
  const sc2 = add(new T.Mesh(new T.TorusGeometry(0.33, 0.07, 6, 16), lamb(0xb01e33)), 0, 2.08, 0, sn); sc2.rotation.x = Math.PI / 2;
}

/* ---------------- il menù nei piatti ---------------- */
let FM;                                            // materiali del cibo
function foodMats() {
  FM = {
    food: new T.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x303030 }),
    glass: new T.MeshPhongMaterial({ color: 0xeaf3ff, transparent: true, opacity: 0.2, shininess: 160, specular: 0xffffff, depthWrite: false, side: T.DoubleSide }),
    tonic: phong(0xe6f4ff, { transparent: true, opacity: 0.38, shininess: 120, specular: 0xffffff, depthWrite: false }),
    bubbly: phong(0xf2cf6e, { transparent: true, opacity: 0.72, shininess: 120, specular: 0xffffff, emissive: 0x3a2a00, depthWrite: false }),
    wine: phong(0x5c0a1b, { transparent: true, opacity: 0.93, shininess: 130, specular: 0xffffff, depthWrite: false }),
    beer: phong(0xe39a2c, { transparent: true, opacity: 0.88, shininess: 110, specular: 0xffffff, emissive: 0x3a1c00, depthWrite: false }),
    bottle: phong(0x15361f, { shininess: 120, specular: 0x88aa99 }),
    foil: phong(0xc9a04a, { shininess: 90, specular: 0xffe7a8 }),
    label: new T.MeshLambertMaterial({ map: tex.label }),
    sauce: phong(0xa8231a, { shininess: 90, specular: 0x553333 }),
    gravy: phong(0x4a2412, { shininess: 100, specular: 0x554433 }),
    crust: lamb(0xc89246),
    spiral: lamb(0xffffff, { map: tex.spiral }),
    chicken: lamb(0xffffff, { map: tex.chicken }),
    roast: lamb(0xffffff, { map: tex.roast }),
    roastSide: lamb(0x4a2716),
    ridge: lamb(0xffffff, { map: tex.ridge }),
    silver: phong(0xd8dde3, { shininess: 140, specular: 0xffffff }),
  };
}
function lathe(pts, seg = 20) { return new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg); }
function glassMesh(g, geo, x, y, z, mat = FM.glass) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; }
function highball(g, B, x, z) {
  glassMesh(g, new T.CylinderGeometry(0.031, 0.028, 0.12, 20, 1, true), x, 0.06, z);
  B.put(G1.cyl, 0xd5e3f2, x, 0.005, z, 0, 0, 0, 0.028, 0.01, 0.028);
  glassMesh(g, new T.CylinderGeometry(0.027, 0.0255, 0.085, 20), x, 0.053, z, FM.tonic);
  for (let i = 0; i < 3; i++) B.put(G1.box, 0xf1f9ff, x + rnd(-0.01, 0.01), 0.083 + i * 0.006, z + rnd(-0.01, 0.01), rnd(0, 1), rnd(0, 1), rnd(0, 1), 0.019, 0.019, 0.019);
  B.put(G1.cyl, (c, px, py, pz) => { const r = Math.hypot(px, pz); c.set(r > 0.85 ? 0x4f8a1f : r > 0.7 ? 0xe8f2c4 : 0xbfe060); }, x + 0.024, 0.112, z + 0.006, Math.PI / 2, 0, 0.3, 0.021, 0.004, 0.021);
  B.put(G1.cyl, 0xc8243b, x - 0.01, 0.1, z - 0.004, 0.1, 0, 0.3, 0.0035, 0.16, 0.0035);
}
function flute(g, B, x, z) {
  glassMesh(g, lathe([[0.026, 0], [0.026, 0.003], [0.004, 0.007], [0.003, 0.07], [0.011, 0.08], [0.02, 0.11], [0.022, 0.15], [0.021, 0.19]]), x, 0, z);
  glassMesh(g, lathe([[0.0, 0.076], [0.009, 0.083], [0.0185, 0.11], [0.0205, 0.15], [0, 0.15]]), x, 0, z, FM.bubbly);
  for (let i = 0; i < 7; i++) B.put(G1.sph, 0xfff6d8, x + rnd(-0.008, 0.008), rnd(0.09, 0.145), z + rnd(-0.008, 0.008), 0, 0, 0, 0.0018, 0.0018, 0.0018);
}
function goblet(g, x, z) {
  glassMesh(g, lathe([[0.03, 0], [0.03, 0.003], [0.004, 0.007], [0.004, 0.07], [0.018, 0.08], [0.034, 0.11], [0.033, 0.14], [0.028, 0.17]]), x, 0, z);
  glassMesh(g, lathe([[0, 0.075], [0.017, 0.082], [0.0315, 0.105], [0.0322, 0.118], [0, 0.118]]), x, 0, z, FM.wine);
}
function beerMug(g, B, x, z) {
  glassMesh(g, new T.CylinderGeometry(0.033, 0.031, 0.118, 20, 1, true), x, 0.059, z);
  B.put(G1.cyl, 0xd5e3f2, x, 0.005, z, 0, 0, 0, 0.031, 0.01, 0.031);
  glassMesh(g, new T.CylinderGeometry(0.03, 0.028, 0.088, 20), x, 0.054, z, FM.beer);
  B.put(G1.cyl, 0xfbf6ea, x, 0.106, z, 0, 0, 0, 0.0315, 0.022, 0.0315);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; B.put(G1.sph, 0xfffbf2, x + Math.cos(a) * 0.017, 0.118, z + Math.sin(a) * 0.017, 0, 0, 0, 0.012, 0.008, 0.012); }
  const h = glassMesh(g, new T.TorusGeometry(0.026, 0.0065, 6, 14, Math.PI), x + 0.033, 0.06, z); h.rotation.z = -Math.PI / 2;
}
function bottle(g, x, z) {
  const add2 = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add2(new T.CylinderGeometry(0.033, 0.033, 0.19, 20), FM.bottle, 0.095);
  add2(new T.CylinderGeometry(0.013, 0.033, 0.045, 20), FM.bottle, 0.2125);
  add2(new T.CylinderGeometry(0.0125, 0.013, 0.07, 14), FM.bottle, 0.27);
  add2(new T.CylinderGeometry(0.0138, 0.0138, 0.034, 14), FM.foil, 0.29);
  add2(new T.CylinderGeometry(0.0336, 0.0336, 0.08, 20, 1, true, -1.05, 2.1), FM.label, 0.09);
}
const FOOD = {
  aperitivo(g, B) {
    highball(g, B, -0.042, -0.04);
    const m = new T.Matrix4(), r = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3();
    for (let n = 0; n < 12; n++) {
      const x = 0.028 + rnd(-0.04, 0.045), z = 0.03 + rnd(-0.03, 0.045), y = 0.009 + rnd(0, 0.008), ry = rnd(0, 6.28), tilt = rnd(-0.3, 0.3);
      const col = new T.Color(0xd8963e).lerp(new T.Color(0xf2c472), rnd(0, 1)).getHex();
      r.compose(p.set(x, y, z), q.setFromEuler(e.set(tilt, ry, 0)), s.set(1, 1, 1));
      [-1, 1].forEach(side => {
        m.compose(p.set(side * 0.012, 0, 0), q.setFromEuler(e.set(0, 0, -side * Math.PI / 2)), s.set(0.0065, 0.024, 0.013));
        B.putM(G1.cone, col, r.clone().multiply(m), true);
      });
    }
  },
  antipasti(g, B) {
    [-0.05, 0, 0.05].forEach((x, n) => {
      const z = -0.045 - (n === 1 ? 0.008 : 0), ry = rnd(-0.25, 0.25);
      B.put(G1.box, (c, px, py) => c.set(py > 0.3 ? 0xe2b06c : 0xc8893f), x, 0.007, z, 0, ry, 0, 0.047, 0.012, 0.033);
      B.put(G1.box, (c, px, py, pz) => c.set(0x4c2a1a).lerp(new T.Color(0x6b3d24), 0.5 + 0.5 * Math.sin(px * 30 + pz * 20)), x, 0.0145, z, 0, ry, 0, 0.041, 0.006, 0.027);
      B.put(G1.sph, 0x3f8a3a, x + 0.006, 0.019, z, 0, 0, 0, 0.005, 0.002, 0.004);
    });
    const rotGeo = new T.CylinderGeometry(0.019, 0.019, 0.011, 22);
    [[-0.045, 0.03], [-0.022, 0.055], [-0.065, 0.06]].forEach(([x, z]) => { const m = new T.Mesh(rotGeo, [FM.crust, FM.spiral, FM.crust]); m.position.set(x, 0.0065, z); m.rotation.set(rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12)); g.add(m); });
    const sf = new T.ConeGeometry(0.022, 0.046, 16, 1); sf.scale(1, 1, 0.55);
    [[0.04, 0.035, 0.4], [0.064, 0.062, -0.35]].forEach(([x, z, ry]) => { const m = new T.Mesh(sf, FM.ridge); m.position.set(x, 0.012, z); m.rotation.set(Math.PI / 2, 0, ry); g.add(m); });
  },
  primi(g, B) {
    const s = new T.Mesh(new T.CylinderGeometry(0.086, 0.09, 0.004, 32), FM.sauce); s.position.y = 0.002; s.scale.z = 0.94; g.add(s);
    for (let n = 0; n < 26; n++) {
      const r = Math.sqrt(Math.random()) * 0.058, a = rnd(0, 6.28), y = 0.009 + (1 - r / 0.06) * 0.013 + rnd(0, 0.003);
      B.put(G1.sph, (c, px) => c.set(0xf3dc9e).lerp(new T.Color(0xd4ae6c), 0.5 + 0.5 * Math.sin(px * 11)), Math.cos(a) * r, y, Math.sin(a) * r, rnd(-0.4, 0.4), rnd(0, 6.28), rnd(-0.3, 0.3), 0.0125, 0.0085, 0.0095);
    }
    [[0.01, 0.03, 0.4], [-0.02, 0.028, -0.6], [0.004, 0.034, 1.8]].forEach(([x, y, ry]) => B.put(G1.sph, 0x2f7d34, x, y, rnd(-0.01, 0.01), 0.3, ry, 0, 0.018, 0.0025, 0.009));
    for (let n = 0; n < 12; n++) B.put(G1.box, 0xf7f1df, rnd(-0.04, 0.04), 0.03 + rnd(-0.004, 0.004), rnd(-0.04, 0.04), rnd(0, 3), rnd(0, 3), rnd(0, 3), 0.007, 0.0012, 0.005);
  },
  secondi(g, B) {
    for (let n = 0; n < 4; n++) {
      B.put(G1.boxS, (c, px, py, pz) => {
        const e = Math.max(Math.abs(px), Math.abs(pz)) * 2;
        if (Math.abs(py) < 0.49 || e > 0.8) c.set(0x5a2e1c); else c.set(0xc4525c).lerp(new T.Color(0xe08e8a), 1 - e);
      }, -0.05 + n * 0.022, 0.006 + n * 0.004, -0.038 + n * 0.003, 0.06, -0.55 + n * 0.25, 0.1, 0.07, 0.006, 0.044);
    }
    const gv = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.002, 18), FM.gravy); gv.position.set(0.035, 0.002, 0.04); gv.scale.set(1.3, 1, 0.9); g.add(gv);
    const ch = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.016, 24), [lamb(0xb9793a), FM.chicken, lamb(0xb9793a)]); ch.position.set(-0.042, 0.009, 0.042); ch.rotation.y = rnd(0, 6); g.add(ch);
    [[0.03, 0.03, 0.2], [0.052, 0.052, -0.25]].forEach(([x, z, t]) => { const m = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.009, 24), [FM.roastSide, FM.roast, FM.roastSide]); m.position.set(x, 0.008, z); m.rotation.set(t, rnd(0, 6), 0.15); g.add(m); });
    for (let n = 0; n < 5; n++) B.put(G1.box, 0x3f6b2a, -0.005 + rnd(-0.012, 0.012), 0.013, -0.005 + rnd(-0.01, 0.01), 0, rnd(0, 3), 0, 0.022, 0.0015, 0.002);
  },
  contorni(g, B) {
    for (let n = 0; n < 12; n++) {
      const s = rnd(0.011, 0.016);
      B.put(G1.ico1, (c, x, y, z, i) => { const h = Math.abs(Math.sin((i / 3 | 0) * 12.9898 + n * 3.1)); c.set(h > 0.85 ? 0xa8692a : 0xe9c06e).lerp(new T.Color(0xcf9440), h * 0.6); },
        rnd(-0.075, -0.005), 0.01 + rnd(0, 0.006), rnd(-0.06, 0.035), rnd(0, 3), rnd(0, 3), rnd(0, 3), s * 1.2, s * 0.85, s, true);
    }
    const greens = [0x4caf50, 0x7cb342, 0x2e7d32, 0x9ccc65, 0x8e2445];
    for (let n = 0; n < 15; n++) B.put(G1.sph, greens[n % greens.length], rnd(0.005, 0.07), 0.008 + rnd(0, 0.013), rnd(-0.03, 0.07), rnd(-0.6, 0.6), rnd(0, 6), rnd(-0.6, 0.6), rnd(0.015, 0.022), 0.0028, rnd(0.009, 0.013));
    for (let n = 0; n < 3; n++) B.put(G1.sph, 0xd9261c, rnd(0.015, 0.06), 0.02, rnd(0, 0.06), 0, 0, 0, 0.008, 0.008, 0.008);
    for (let n = 0; n < 5; n++) B.put(G1.box, 0xf08a24, rnd(0.015, 0.06), 0.022, rnd(0, 0.06), rnd(0, 1), rnd(0, 3), 0, 0.022, 0.003, 0.003);
  },
  dolci(g, B) {
    const pg = new T.CylinderGeometry(0.02, 0.056, 0.125, 16, 6);
    const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.78 + 0.22 * Math.cos(8 * a); p.setX(i, x * k); p.setZ(i, z * k); }
    B.put(pg, (c, x, y, z) => { if (y > 0.022 + 0.01 * Math.sin(x * 260 + z * 190)) c.set(0xfdfbf6); else c.set(0xf4c55c).lerp(new T.Color(0xd99a3a), Math.max(0, -y / 0.0625) * 0.8); }, -0.005, 0.0625, -0.012, 0, 0.3, 0, 1, 1, 1, true);
    B.put(G1.sph, 0xffffff, -0.005, 0.126, -0.012, 0, 0, 0, 0.024, 0.008, 0.024);
    for (let n = 0; n < 26; n++) { const a = rnd(0, 6.28), r = rnd(0.055, 0.11); B.put(G1.box, 0xfbfbfb, Math.cos(a) * r, 0.0015, Math.sin(a) * r, 0, rnd(0, 3), 0, 0.004, 0.001, 0.004); }
    flute(g, B, 0.112, -0.062);
    for (let n = 0; n < 3; n++) B.put(G1.ico, 0x8a5a2b, -0.045 + n * 0.018, 0.01, 0.075 + rnd(-0.008, 0.008), rnd(0, 3), rnd(0, 3), 0, 0.009, 0.007, 0.009, true);
    for (let n = 0; n < 4; n++) B.put(G1.sph, 0xbf8a4f, 0.01 + n * 0.014, 0.006, 0.07 + rnd(-0.01, 0.01), 0, rnd(0, 3), 0, 0.01, 0.0045, 0.006);
    for (let n = 0; n < 2; n++) B.put(G1.sph, 0x4b2312, 0.06 + n * 0.012, 0.007, 0.045, 0, rnd(0, 3), 0, 0.013, 0.006, 0.007);
  },
  bevande(g, B) {
    bottle(g, 0, -0.07);
    goblet(g, 0.072, -0.004);
    beerMug(g, B, -0.074, 0.004);
    highball(g, B, 0.012, 0.066);
  },
  altro(g, B) {
    const d = new T.Mesh(new T.SphereGeometry(0.1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), FM.silver); d.scale.y = 0.75; g.add(d);
    const k = new T.Mesh(new T.SphereGeometry(0.012, 12, 8), FM.silver); k.position.y = 0.082; g.add(k);
  },
};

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
  const fp = add(new T.Mesh(new T.PlaneGeometry(1.5, 0.9), basic(0xffffff)), -h + 0.71, 0.55, -1, G); fp.rotation.y = Math.PI / 2;
  fp.material.color.copy(hdr(0xff7a24, 2));
  fireGlow = sprite(tex.dot, 0xff8a33, 3.2, IX - h + 1, 0.7, -1, { opacity: 0.8, gain: 1.3 });
  fireL = new T.PointLight(0xff7a2a, 1.4, 9, 2); fireL.position.set(IX - h + 1.4, 1, -1); scene.add(fireL);
  // albero di Natale nell'angolo
  const tree = new T.Mesh(treeGeo(false), lamb(0xffffff, { vertexColors: true })); tree.scale.set(0.62, 0.62, 0.62);
  add(tree, h - 1.8, 0, -h + 1.8, G);
  const lightsL = [];
  for (let i = 0; i < 70; i++) { const f = i / 70, y = 0.5 + f * 2.6, r = (1 - f) * 1.15 + 0.12, a = i * 2.4; lightsL.push([IX + h - 1.8 + Math.cos(a) * r, y, -h + 1.8 + Math.sin(a) * r, PAL[i % PAL.length]]); }
  // fili di luci lungo le pareti (diventano bokeh dietro la tavola)
  const per = [];
  for (let i = 0; i < 90; i++) {
    const f = i / 90, side = Math.floor(f * 4), u = (f * 4) % 1, sag = Math.sin(((u * 8) % 1) * Math.PI) * 0.25;
    const along = -h + 0.4 + u * (h * 2 - 0.8), y = 3.4 - sag;
    const p = side === 0 ? [along, y, -h + 0.15] : side === 1 ? [h - 0.15, y, along] : side === 2 ? [-along, y, h - 0.15] : [-h + 0.15, y, -along];
    per.push([IX + p[0], p[1], p[2], i % 4 ? 0xffd9a0 : 0xffb35c]);
  }
  intL = glowPoints(lightsL.concat(per), 0.32, { gain: 1.9 }); intLBase = intL.geometry.attributes.color.array.slice();
  sprite(tex.dot, 0xffe7a8, 1.1, IX + h - 1.8, 3.35, -h + 1.8, { gain: 1.6 });

  // tavoli
  const cloth = lamb(0xc9bba2), runner = lamb(0x8e1b2b), green = lamb(0x1f4d33), cream = lamb(0xf6edd9);
  chairMat = lamb(0x3a2217);
  hlMat = lamb(0xe8c27a, { emissive: 0x6b4a10 });
  let nSeats = 0; L.list.forEach(t => { nSeats += t.seats; });
  const plateM = new T.InstancedMesh(new T.CylinderGeometry(0.135, 0.11, 0.02, 28), phong(0xeee8dc, { shininess: 70, specular: 0x333333 }), nSeats);
  const rimM = new T.InstancedMesh(new T.TorusGeometry(0.128, 0.007, 4, 28), phong(0xe8c27a, { shininess: 90, specular: 0xffe7a8 }), nSeats);
  const prof = [[0, 0], [0.04, 0], [0.006, 0.01], [0.006, 0.09], [0.04, 0.12], [0.045, 0.2], [0.042, 0.2], [0.036, 0.13], [0.004, 0.1]].map(([x, y]) => new T.Vector2(x, y));
  const glassM = new T.InstancedMesh(new T.LatheGeometry(prof, 12), phong(0xe6f0ff, { transparent: true, opacity: 0.3, depthWrite: false, shininess: 150, specular: 0xffffff }), nSeats);
  const cutM = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.005, 0.18), phong(0xe8c27a, { shininess: 90, specular: 0xffe7a8 }), nSeats * 2);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), v = new T.Vector3();
  foodMats();
  const napkins = [];
  let si = 0;
  L.list.forEach((t, ti) => {
    const tg = new T.Group(); tg.position.set(t.x, 0, t.z); G.add(tg);
    add(new T.Mesh(new T.CylinderGeometry(t.rt, t.rt, 0.05, 40), cloth), 0, 0.76, 0, tg);
    add(new T.Mesh(new T.CylinderGeometry(t.rt + 0.01, t.rt + 0.13, 0.66, 40, 1, true), cloth), 0, 0.43, 0, tg);
    const run = add(new T.Mesh(new T.CircleGeometry(t.rt * 0.42, 32), runner), 0, 0.787, 0, tg); run.rotation.x = -Math.PI / 2;
    const wr = add(new T.Mesh(new T.TorusGeometry(t.rt * 0.27, 0.045, 6, 22), green), 0, 0.81, 0, tg); wr.rotation.x = Math.PI / 2;
    for (let b = 0; b < 7; b++) { const a = b * 0.9; add(new T.Mesh(new T.SphereGeometry(0.022, 6, 5), runner), Math.cos(a) * t.rt * 0.27, 0.84, Math.sin(a) * t.rt * 0.27, tg); }
    [0, 2.1, 4.2].forEach((a, ci) => {
      const ch = 0.17 + ci * 0.05, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08;
      add(new T.Mesh(new T.CylinderGeometry(0.03, 0.03, ch, 10), cream), x, 0.79 + ch / 2, z, tg);
      const fl = sprite(tex.flame, 0xffffff, 0.12, IX + t.x + x, 0.79 + ch + 0.055, t.z + z, { sx: 0.7, sy: 1.4, gain: 3 });
      const gl = sprite(tex.dot, 0xffb055, 0.55, IX + t.x + x, 0.79 + ch + 0.05, t.z + z, { opacity: 0.6, gain: 1.4 });
      flames.push({ fl, gl, ph: rnd(0, 10), base: 0.12 });
    });
    if (ti < 3) { const pl2 = new T.PointLight(0xffb062, 1.2, 6.5, 2); pl2.position.set(IX + t.x, 1.25, t.z); scene.add(pl2); tableLights.push(pl2); }
    // il menù: un piatto per portata sulla prima tavola
    const used = new Set();
    if (ti === 0) KINDS.forEach((kind, k) => {
      const i = courseSeat(k, KINDS.length); if (used.has(i)) return; used.add(i);
      const a = seatAng(t, i), pr = t.rt - 0.21;
      const g = new T.Group(); g.position.set(t.x + Math.cos(a) * pr, 0.806, t.z + Math.sin(a) * pr); g.rotation.y = Math.PI / 2 - a; G.add(g);
      const B = Batch();
      (FOOD[kind] || FOOD.altro)(g, B);
      if (B.count()) g.add(B.mesh(FM.food));
    });
    chairs[ti] = [];
    for (let i = 0; i < t.seats; i++, si++) {
      const a = seatAng(t, i), c = Math.cos(a), s = Math.sin(a), rot = -a + Math.PI / 2;
      const px = t.x + c * (t.rt - 0.21), pz = t.z + s * (t.rt - 0.21);
      plateM.setMatrixAt(si, m4.makeTranslation(IX + px, 0.795, pz));
      rimM.setMatrixAt(si, m4.makeRotationX(Math.PI / 2).setPosition(IX + px, 0.806, pz));
      glassM.setMatrixAt(si, m4.makeTranslation(IX + t.x + Math.cos(a + 0.22) * (t.rt - 0.07), 0.787, t.z + Math.sin(a + 0.22) * (t.rt - 0.07)));
      if (!used.has(i)) napkins.push([IX + px, pz, rot]);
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
  [plateM, rimM, cutM, glassM].forEach(m => { m.frustumCulled = false; });
  scene.add(plateM, rimM, cutM, glassM);
  // tovagliolo piegato con agrifoglio sui piatti senza portata
  if (napkins.length) {
    const NB = Batch();
    NB.box(0.08, 0.012, 0.055, 0x8e1b2b, 0, 0.007, 0);
    NB.box(0.014, 0.0145, 0.057, 0xe8c27a, 0, 0.007, 0);
    NB.put(G1.sph, 0x1f5a34, -0.012, 0.016, -0.004, 0, 0.5, 0, 0.014, 0.0025, 0.007);
    NB.put(G1.sph, 0x1f5a34, 0.012, 0.016, -0.004, 0, -0.5, 0, 0.014, 0.0025, 0.007);
    [[-0.004, 0], [0.004, 0.002], [0, -0.004]].forEach(([x, z]) => NB.put(G1.sph, 0xc8243b, x, 0.019, z, 0, 0, 0, 0.004, 0.004, 0.004));
    const nm = new T.InstancedMesh(NB.geo(), FM.food, napkins.length);
    napkins.forEach(([x, z, r], i) => nm.setMatrixAt(i, m4.compose(v.set(x, 0.806, z), q.setFromEuler(e.set(0, r, 0)), one)));
    nm.frustumCulled = false; scene.add(nm);
  }
  // lampadario a candele sopra la tavola
  {
    const t = L.list[0], CB = Batch(), cy = 2.3;
    CB.put(new T.TorusGeometry(0.55, 0.022, 6, 40), 0xd4a94e, 0, cy, 0, Math.PI / 2, 0, 0);
    CB.put(new T.TorusGeometry(0.22, 0.018, 6, 24), 0xd4a94e, 0, cy + 0.28, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; CB.put(G1.cyl8, 0xb8913f, Math.cos(a) * 0.28, cy + 0.55, Math.sin(a) * 0.28, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45, 0.008, 1.2, 0.008); }
    CB.put(G1.cyl8, 0xb8913f, 0, cy + 1.3, 0, 0, 0, 0, 0.01, 1.2, 0.01);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55;
      CB.put(G1.cyl, 0xd4a94e, x, cy + 0.02, z, 0, 0, 0, 0.035, 0.02, 0.035);
      CB.put(G1.cyl8, 0xf6edd9, x, cy + 0.1, z, 0, 0, 0, 0.016, 0.14, 0.016);
      const fl = sprite(tex.flame, 0xffffff, 0.09, IX + t.x + x, cy + 0.2, t.z + z, { sx: 0.7, sy: 1.4, gain: 3 });
      const gl = sprite(tex.dot, 0xffb055, 0.5, IX + t.x + x, cy + 0.19, t.z + z, { opacity: 0.6, gain: 1.4 });
      flames.push({ fl, gl, ph: rnd(0, 10), base: 0.09 });
    }
    const cm = CB.mesh(phong(0xffffff, { vertexColors: true, shininess: 80, specular: 0x8a7040 })); cm.position.set(t.x, 0, t.z); G.add(cm);
  }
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
  const c = new T.Color(PAL[Math.floor(rnd(0, PAL.length))]), c2 = new T.Color(0xfff3d6), k = 2.4;
  const n = quality < 1 ? 90 : 140, sp = rnd(9, 14);
  for (let j = 0; j < n; j++) {
    const i = fwPtr; fwPtr = (fwPtr + 1) % FW_N;
    const th = rnd(0, Math.PI * 2), ph = Math.acos(rnd(-1, 1)), v = sp * rnd(0.75, 1);
    fwPos.set([x, y, z], i * 3);
    fwVel.set([Math.sin(ph) * Math.cos(th) * v, Math.cos(ph) * v, Math.sin(ph) * Math.sin(th) * v], i * 3);
    fwLife[i] = fwMax[i] = rnd(1.4, 2.3);
    const cc = Math.random() < 0.2 ? c2 : c; fwBase.set([cc.r * k, cc.g * k, cc.b * k], i * 3);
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

/* ---------------- post-produzione: bagliore, scie anamorfiche, color grading ---------------- */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS_DOWN = `uniform sampler2D tD;uniform vec2 uTx;uniform float uThr,uKnee;varying vec2 vUv;
void main(){vec3 c=(texture2D(tD,vUv+uTx*vec2(-1.,-1.)).rgb+texture2D(tD,vUv+uTx*vec2(1.,-1.)).rgb+texture2D(tD,vUv+uTx*vec2(-1.,1.)).rgb+texture2D(tD,vUv+uTx*vec2(1.,1.)).rgb)*.25;
if(uThr<0.){gl_FragColor=vec4(c,1.);return;}
float b=max(c.r,max(c.g,c.b));float s=clamp(b-uThr+uKnee,0.,2.*uKnee);s=s*s/(4.*uKnee+1e-4);
gl_FragColor=vec4(c*max(s,b-uThr)/max(b,1e-4),1.);}`;
const FS_BLUR = `uniform sampler2D tD;uniform vec2 uDir;varying vec2 vUv;
void main(){vec3 c=texture2D(tD,vUv).rgb*.227027;
c+=(texture2D(tD,vUv+uDir*1.384615).rgb+texture2D(tD,vUv-uDir*1.384615).rgb)*.316216;
c+=(texture2D(tD,vUv+uDir*3.230769).rgb+texture2D(tD,vUv-uDir*3.230769).rgb)*.070270;
gl_FragColor=vec4(c,1.);}`;
const FS_COMP = `uniform sampler2D tS,tB1,tB2,tB3,tK;uniform float uBloom,uStreak,uCA,uIn,uT;varying vec2 vUv;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 soft(vec3 x){vec3 t=max(x-.8,0.);return min(x,.8)+.2*(1.-exp(-t/.2));}
void main(){
 vec2 d=vUv-.5;vec2 o=d*uCA*dot(d,d)*4.;
 vec3 c=vec3(texture2D(tS,vUv+o).r,texture2D(tS,vUv).g,texture2D(tS,vUv-o).b);
 vec3 b=texture2D(tB1,vUv).rgb*.55+texture2D(tB2,vUv).rgb*.75+texture2D(tB3,vUv).rgb*.95;
 vec3 k=texture2D(tK,vUv).rgb*vec3(.45,.65,1.);
 c+=b*uBloom+k*uStreak;
 c=soft(c);
 float l=dot(c,vec3(.299,.587,.114));
 vec3 sh=mix(vec3(.92,.98,1.08),vec3(1.02,.99,.97),uIn);
 c*=mix(sh,mix(vec3(1.05,1.,.92),vec3(1.,.99,.97),uIn),smoothstep(.05,.75,l));
 c=mix(c,c*c*(3.-2.*c),.2);
 l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.08);
 c+=(hs(vUv*997.+uT)-.5)/200.;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
function setupPost() {
  try {
    const caps = R_.capabilities, gl = R_.getContext();
    let type = T.UnsignedByteType;
    if (caps.isWebGL2 && R_.extensions.has('EXT_color_buffer_float')) type = T.HalfFloatType;
    const works = ty => {
      const rt = new T.WebGLRenderTarget(4, 4, { type: ty, format: T.RGBAFormat });
      R_.setRenderTarget(rt);
      const good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      R_.setRenderTarget(null); rt.dispose(); return good;
    };
    if (type === T.HalfFloatType && !works(type)) type = T.UnsignedByteType;
    const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type, depthBuffer: false, stencilBuffer: false };
    const rt = () => new T.WebGLRenderTarget(4, 4, o);
    const so = Object.assign({}, o, { depthBuffer: true });
    const ms = caps.isWebGL2 && T.WebGLMultisampleRenderTarget && R_.getPixelRatio() < 1.5;
    const rtS = ms ? new T.WebGLMultisampleRenderTarget(4, 4, so) : new T.WebGLRenderTarget(4, 4, so);
    const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    const p = { hdr: type === T.HalfFloatType, rtS, b1a: rt(), b1b: rt(), b2a: rt(), b2b: rt(), b3a: rt(), b3b: rt(), ka: rt(), kb: rt(), scene: new T.Scene(), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    p.mDown = mk(FS_DOWN, { tD: { value: null }, uTx: { value: new T.Vector2() }, uThr: { value: 1 }, uKnee: { value: 0.3 } });
    p.mBlur = mk(FS_BLUR, { tD: { value: null }, uDir: { value: new T.Vector2() } });
    p.mComp = mk(FS_COMP, {
      tS: { value: rtS.texture }, tB1: { value: p.b1a.texture }, tB2: { value: p.b2a.texture }, tB3: { value: p.b3a.texture }, tK: { value: p.ka.texture },
      uBloom: { value: 0.8 }, uStreak: { value: 0.4 }, uCA: { value: 0.0032 }, uIn: { value: 0 }, uT: { value: 0 },
    });
    p.quad = new T.Mesh(new T.PlaneGeometry(2, 2), p.mComp); p.quad.frustumCulled = false; p.scene.add(p.quad);
    post = p;
    sizePost();
  } catch (e) { post = null; }
}
function sizePost() {
  if (!post) return;
  const v = new T.Vector2(); R_.getDrawingBufferSize(v);
  const w = Math.max(1, v.x | 0), h = Math.max(1, v.y | 0), s = (rt, f) => rt.setSize(Math.max(1, Math.round(w / f)), Math.max(1, Math.round(h / f)));
  post.w = w; post.h = h; post.rtS.setSize(w, h);
  s(post.b1a, 4); s(post.b1b, 4); s(post.b2a, 8); s(post.b2b, 8); s(post.b3a, 16); s(post.b3b, 16); s(post.ka, 8); s(post.kb, 8);
}
function pass(mat, target) { post.quad.material = mat; R_.setRenderTarget(target); R_.render(post.scene, post.cam); }
function blurPair(a, b) {
  const u = post.mBlur.uniforms;
  u.tD.value = a.texture; u.uDir.value.set(1 / a.width, 0); pass(post.mBlur, b);
  u.tD.value = b.texture; u.uDir.value.set(0, 1 / b.height); pass(post.mBlur, a);
}
function renderPost(inside) {
  const p = post, d = p.mDown.uniforms, u = p.mBlur.uniforms, c = p.mComp.uniforms;
  R_.setRenderTarget(p.rtS); R_.render(scene, cam);
  lastInfo = { calls: R_.info.render.calls, tris: R_.info.render.triangles };
  d.tD.value = p.rtS.texture; d.uTx.value.set(1 / p.w, 1 / p.h);
  d.uThr.value = p.hdr ? (inside ? 1.12 : 1.0) : (inside ? 0.93 : 0.86); d.uKnee.value = p.hdr ? (inside ? 0.25 : 0.35) : 0.1;
  pass(p.mDown, p.b1a); blurPair(p.b1a, p.b1b);
  d.uThr.value = -1;
  d.tD.value = p.b1a.texture; d.uTx.value.set(1 / p.b1a.width, 1 / p.b1a.height); pass(p.mDown, p.b2a); blurPair(p.b2a, p.b2b);
  d.tD.value = p.b2a.texture; d.uTx.value.set(1 / p.b2a.width, 1 / p.b2a.height); pass(p.mDown, p.b3a); blurPair(p.b3a, p.b3b);
  // scia anamorfica: lo stesso bagliore stirato in orizzontale
  u.tD.value = p.b2a.texture; u.uDir.value.set(2.5 / p.ka.width, 0); pass(p.mBlur, p.ka);
  u.tD.value = p.ka.texture; u.uDir.value.set(6 / p.ka.width, 0); pass(p.mBlur, p.kb);
  u.tD.value = p.kb.texture; u.uDir.value.set(14 / p.ka.width, 0); pass(p.mBlur, p.ka);
  c.uIn.value = inside ? 1 : 0; c.uT.value = time % 50;
  c.uBloom.value = p.hdr ? (inside ? 0.62 : 0.85) : (inside ? 0.4 : 0.55); c.uStreak.value = p.hdr ? 0.42 : 0.25;
  pass(p.mComp, null);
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
  extObjs.forEach(o => { o.visible = !inside; });
  intObjs.forEach(o => { o.visible = inside; });
  hemi.color.set(inside ? 0xffc89a : 0x7f9be0); hemi.groundColor.set(inside ? 0x2a140c : 0x1a2340);
  hemi.intensity = inside ? 0.42 : 0.62;
  moonL.intensity = inside ? 0 : 0.55;
  camL.intensity = inside ? 0.35 : 0;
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
function glitter(t) {
  const c = sparkles.geometry.attributes.color, a = c.array;
  for (let i = 0; i < a.length / 3; i++) {
    const s = Math.sin(t * (1.1 + (i % 7) * 0.33) + i * 12.9898), k = RM ? 0.3 : (s > 0.9 ? (s - 0.9) * 10 : 0);
    a[i * 3] = sparkBase[i * 3] * k; a[i * 3 + 1] = sparkBase[i * 3 + 1] * k; a[i * 3 + 2] = sparkBase[i * 3 + 2] * k;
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
    G1 = {
      box: new T.BoxGeometry(1, 1, 1), boxS: new T.BoxGeometry(1, 1, 1, 8, 1, 8), slat: new T.BoxGeometry(1, 1, 1, 1, 16, 1),
      plane: new T.PlaneGeometry(1, 1, 1, 4), sph: new T.SphereGeometry(1, 12, 9), ico: new T.IcosahedronGeometry(1, 0), ico1: new T.IcosahedronGeometry(1, 1),
      cyl: new T.CylinderGeometry(1, 1, 1, 18), cyl8: new T.CylinderGeometry(1, 1, 1, 8), cone: new T.ConeGeometry(1, 1, 8), cone4: new T.ConeGeometry(1, 1, 4),
    };
    R_.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    R_.setSize(innerWidth, innerHeight, false);
    scene = new T.Scene();
    scene.background = new T.Color(0x0e1a36);
    scene.fog = new T.FogExp2(0x0e1a36, 0.02);
    cam = new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.03, 900);
    hemi = new T.HemisphereLight(0x7f9be0, 0x1a2340, 0.62); scene.add(hemi);
    moonL = new T.DirectionalLight(0xa9bfff, 0.55); moonL.position.set(-60, 90, -120); scene.add(moonL);
    camL = new T.PointLight(0xffe2c2, 0, 3.4, 2); scene.add(camL);         // luce di riempimento che segue la camera dentro casa
    makeTextures();
    const n0 = scene.children.length;
    buildExterior();
    const n1 = scene.children.length;
    buildInterior(C);
    // fuori e dentro non si vedono mai insieme: si disegna solo il set in cui è la camera
    extObjs = scene.children.slice(n0, n1).filter(o => !o.isLight);
    intObjs = scene.children.slice(n1).filter(o => !o.isLight);
    buildSnow();
    buildFireworks();
    setupPost();
    setEnv('ext');
    ok = api.ok = true;
    return true;
  },
  resize(w, h) {
    aspect = w / h;
    if (!ok) return;
    R_.setSize(w, h, false);
    cam.aspect = aspect; cam.updateProjectionMatrix();
    sizePost();
  },
  stats() { return ok ? { calls: lastInfo.calls, tris: lastInfo.tris, post: !!post, hdr: !!(post && post.hdr), pr: R_.getPixelRatio() } : null; },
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
    const inside = info.grp === 'int';
    if (!RM) { const k = inside ? 0.45 : 1; P.x += Math.sin(time * 0.7) * 0.03 * k; P.y += Math.sin(time * 0.9 + 1) * 0.025 * k; LK.x += Math.sin(time * 0.5 + 2) * 0.04 * k; }
    cam.position.copy(P); cam.lookAt(LK);
    if (Math.abs(cam.fov - info.fov) > 0.01) { cam.fov = info.fov; cam.updateProjectionMatrix(); }
    setEnv(info.grp);
    skyGroup.position.copy(cam.position);

    // porta, fiamme, luci
    door.rotation.y = st.door * 1.5;               // si apre verso l'interno e scopre la luce
    if (inside) { scene.fog.density = 0.055 / Math.max(1, (cam.position.y - 1.5) / 2.2); camL.position.set(P.x, P.y + 0.35, P.z); }
    doorGlow.material.opacity = st.door * 0.9;
    doorGlow.scale.setScalar(4 + st.door * 6);
    const fl = RM ? 1 : 1 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.04;
    porch.intensity = 1.7 * fl;
    lightSets.forEach(l => { if (l.outside !== inside) twinkle(l.p, l.base, RM ? 0 : l.speed, time); });
    if (inside) {
      flames.forEach(f => {
        const k = RM ? 1 : 1 + Math.sin(time * 11 + f.ph) * 0.12 + Math.sin(time * 27 + f.ph * 2) * 0.08;
        f.fl.scale.set(f.base * 0.7 * k, f.base * 1.4 * (2 - k), 1);
        f.gl.material.opacity = 0.45 + (k - 1) * 1.5;
      });
      tableLights.forEach((l, i) => { l.intensity = 1.2 * (RM ? 1 : 1 + Math.sin(time * 8 + i * 3) * 0.06 + Math.sin(time * 19 + i) * 0.05); });
      fireL.intensity = 1.4 * (1 + Math.sin(time * 7) * 0.15 + Math.sin(time * 17) * 0.1);
      fireGlow.material.opacity = 0.65 + Math.sin(time * 9) * 0.12;
      twinkle(intL, intLBase, RM ? 0 : 1.4, time);
    } else {
      windowsGlow.forEach((w, i) => { w.material.opacity = w.userData.o * (1 + Math.sin(time * 1.3 + i) * 0.08); });
      glitter(time);
      mist.forEach(m => { m.s.position.x = m.x + Math.sin(time * 0.05 + m.ph) * 3; });
      smoke.forEach(sm => {
        sm.p = (sm.p + dt * 0.12) % 1;
        sm.s.position.set(sm.x + sm.p * 1.6, sm.y + sm.p * 4.5, sm.z - sm.p * 0.8);
        sm.s.scale.setScalar(0.8 + sm.p * 3.2);
        sm.s.material.opacity = Math.sin(sm.p * Math.PI) * 0.28;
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

    if (post) renderPost(inside);
    else { R_.setRenderTarget(null); R_.render(scene, cam); }

    // qualità adattiva: prima si abbassa la risoluzione, poi si spegne la post-produzione
    if (!window.__HQ && qStage < 2 && dt > 0) {
      qFrames++; qAcc += dt;
      if (qFrames >= 120) {
        const avg = qAcc / qFrames; qFrames = 0; qAcc = 0;
        if (avg > 1 / 40) {
          qStage++;
          if (qStage === 1) { R_.setPixelRatio(Math.min(devicePixelRatio || 1, 1.2)); quality = 0.8; snow.geometry.setDrawRange(0, 1000); }
          else { post = null; R_.setPixelRatio(1); quality = 0.6; snow.geometry.setDrawRange(0, 700); }
          R_.setSize(innerWidth, innerHeight, false); sizePost();
        } else qStage = 2;
      }
    }
  },
};
return api;
})();
