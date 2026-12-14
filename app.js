{
const C = window.CONTENUTI, S = window.Scene, M = window.Music;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const OUT = 'cubic-bezier(.2,.8,.2,1)';
const COLORS = ['#e8c27a', '#ffd98a', '#c8243b', '#fff6e0', '#ff6b7d'];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (s, a, b) => clamp((s - a) / (b - a));
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const root = document.documentElement;
try { history.scrollRestoration = 'manual'; } catch (e) {}

/* ================= mondo 3D ================= */
if (!Array.isArray(C.tavoli)) C.tavoli = [];
if (!Array.isArray(C.programma)) C.programma = [];
const HASP = C.tavoli.some(t => t.ospiti && t.ospiti.length);   // capitolo "Il tuo posto" solo se ci sono posti assegnati
const hasGL = S.init($('#gl'), C);
if (!hasGL) root.classList.add('nogl');
S.onBurst = () => M.boom();

/* ================= testi ================= */
function parseLocal(s) {
  const [d, t = '00:00'] = s.split('T');
  const [y, m, dd] = d.split('-').map(Number);
  const [h, mi] = t.split(':').map(Number);
  return new Date(y, m - 1, dd, h, mi);
}
const when = parseLocal(C.evento.data);
const giorno = when.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
const [first, ...rest] = (C.evento.titolo || 'Pranzo di Natale').split(' ');
const N = C.menu.length, NP = C.programma.length;

function splitChars(node) {
  const text = node.textContent, chars = [];
  node.textContent = '';
  text.split(/(\s+)/).forEach(part => {
    if (!part) return;
    if (/^\s+$/.test(part)) { node.append(' '); return; }
    const w = document.createElement('span'); w.style.cssText = 'display:inline-block;white-space:nowrap';
    [...part].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; w.append(s); chars.push(s); });
    node.append(w);
  });
  return { chars, last: -1 };
}
function paintSplit(sp, o) {
  if (Math.abs(o - sp.last) < 0.01 && o !== 0 && o !== 1) return;
  sp.last = o;
  const n = sp.chars.length;
  sp.chars.forEach((ch, i) => {
    const p = clamp((o - (i / n) * 0.45) / 0.55);
    ch.style.opacity = p.toFixed(3);
    ch.style.transform = p < 1 ? `translateY(${((1 - p) * 0.35).toFixed(3)}em)` : '';
    ch.style.filter = p < 1 && !RM ? `blur(${((1 - p) * 6).toFixed(1)}px)` : '';
  });
}

const cardsEl = $('#cards'), cards = {};
function card(id, cls, html) {
  const el = document.createElement('section');
  el.className = 'card ' + cls;
  el.innerHTML = `<div class="in">${html}</div>`;
  cardsEl.append(el);
  cards[id] = { el, in: el.firstElementChild, a: 0, b: 0, f: 0.3, o: -1, split: $$('.split', el).map(splitChars) };
}
const chev = '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
const addr = C.evento.indirizzo ? `<p class="small addr"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.evento.indirizzo)}" target="_blank" rel="noopener">${esc(C.evento.indirizzo)}</a></p>` : '';
card('start', 'lower', `<div class="hint-down"><p class="kick">Scorri per entrare</p>${chev}</div>`);
card('quando', 'lower', `<p class="kick">Il</p><p class="big split">${esc(giorno)}</p>`);
card('ora', 'lower', `<p class="kick">alle ore</p><p class="big split">${esc(C.evento.ora)}</p>`);
card('dove', 'lower', `<p class="kick">a</p><p class="big split">${esc(C.evento.luogo)}</p>${addr}`);
card('count', 'lower', `<p class="kick">Mancano</p><div class="cd" id="cd"></div>`);
card('casa', 'lower', `<p class="kick">Entrate pure,</p><p class="scr split">la tavola è pronta</p>`);
const posterBtn = C.locandina ? `<div class="btns"><button class="cta ghost poster-btn">Guarda la locandina</button></div>` : '';
card('menuT', 'lower scrim', `<p class="kick">Scena 1</p><p class="scr split">il Menù</p><p class="small">Una portata alla volta. Tocca un piatto per i dettagli</p>${posterBtn}`);
const tagHtml = p => p.tag ? ` <i class="tag">${esc(p.tag)}</i>` : '';
C.menu.forEach((c, k) => card('c' + k, 'lower scrim', `<p class="ciak">Ciak ${k + 1}</p><p class="scr split">${esc(c.portata)}</p><ul class="dishes">${c.piatti.map((p, pi) =>
  `<li><button class="dish" data-c="${k}" data-p="${pi}"><span class="txt"><b>${esc(p.nome)}${tagHtml(p)}</b><small>${esc(p.desc)}</small></span><span class="plus"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></button></li>`).join('')}</ul>`));
if (NP) card('giornata', 'upper scrim-top', `<p class="scr sm split">La giornata</p><ol class="day">${C.programma.map(x => `<li><time>${esc(x.ora)}</time><div><b>${esc(x.titolo)}</b><span>${esc(x.desc)}</span></div></li>`).join('')}</ol>`);
if (HASP) card('posti', 'upper', `<p class="scr sm split">Il tuo posto</p>
  <div class="find"><label for="cerca">Scrivi il tuo nome</label><input id="cerca" type="search" autocomplete="off" enterkeyhint="search" placeholder="Es. Giulia"></div>
  <p id="found" aria-live="polite"></p><div class="picks" id="picks"></div>
  <details class="all"><summary>Tutti gli ospiti</summary><div class="tbl">${C.tavoli.map((t, ti) => `<h4>${esc(t.nome)}</h4>${t.ospiti.map((o, i) => `<button class="pick" data-ti="${ti}" data-i="${i}">${esc(o)}</button>`).join('')}`).join('')}</div></details>`);
card('auguri', 'mid', `<p class="scr big-scr split">${esc(C.auguri.titolo)}</p>`);
card('msg', 'lower', `<p class="msg">${esc(C.auguri.testo)}</p><p class="firma">${esc(C.auguri.firma)}</p>`);
card('fine', 'lower', `<p class="fine">Fine</p><div class="btns"><button class="cta" id="fireBtn">Accendi i fuochi</button><button class="cta ghost" id="againBtn">Rivedi dall'inizio</button></div><p class="small">${esc(C.nota || '')}</p>`);
const dayLis = $$('.day li');
if (!hasGL && HASP) $('.all').open = true;

/* conto alla rovescia */
function tick() {
  const el = $('#cd'), ms = when - new Date();
  if (ms <= 0) { el.innerHTML = `<p>${ms > -8 * 36e5 ? 'Ci siamo: buon appetito!' : 'Grazie di essere stati con noi'}</p>`; return; }
  const parts = [[Math.floor(ms / 864e5), 'giorni'], [Math.floor(ms % 864e5 / 36e5), 'ore'], [Math.floor(ms % 36e5 / 6e4), 'min'], [Math.floor(ms % 6e4 / 1e3), 'sec']];
  el.innerHTML = parts.map(([n, l]) => `<div><b>${String(n).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
}
tick(); setInterval(tick, 1000);

/* ================= montaggio: inquadrature e cartelli lungo lo scroll ================= */
let TL, H = innerHeight, W0 = innerWidth;
function build() {
  const T = [], snaps = [], sh = S.shot;
  let at = 0, x;
  const key = (s, grp, d, snap = true) => { at += d; T.push(Object.assign({}, s, { grp, at })); if (snap) snaps.push(at); return at; };
  const rng = (id, a, b) => { cards[id].a = a; cards[id].b = b; };
  const k0 = key(sh.path(78, 3.2, 18), 'ext', 0); rng('start', -9, k0 + 0.45);
  x = key(sh.path(57, 2.1, 15), 'ext', 1.15); rng('quando', x - 0.45, x + 0.45);
  x = key(sh.path(38, 1.9, 15), 'ext', 1.0); rng('ora', x - 0.45, x + 0.45);
  x = key(sh.path(19, 1.9, 16), 'ext', 1.0); rng('dove', x - 0.45, x + 0.45);
  x = key(sh.houseReveal(), 'ext', 1.0); rng('count', x - 0.45, x + 0.45);
  const casa = key(sh.houseWide(), 'ext', 1.0); rng('casa', casa - 0.45, casa + 0.3);
  const doorAt = key(sh.door(), 'ext', 0.9, false);
  key(sh.interiorWide(), 'int', 0.15, false);
  const menuT = key(sh.interiorMid(), 'int', 0.65); rng('menuT', menuT - 0.35, menuT + 0.42);
  C.menu.forEach((c, k) => { x = key(sh.course(k, N), 'int', k ? 1.1 : 1.0); rng('c' + k, x - 0.45, x + 0.45); });
  let g0 = -99;
  if (NP) { g0 = key(sh.above(0), 'int', 1.1); const g1 = key(sh.above(1), 'int', 0.35 + NP * 0.5, false); rng('giornata', g0 - 0.4, g1 + 0.35); }
  let p0 = -99, p1 = -99;
  if (HASP) { p0 = key(sh.posti(), 'int', 1.0); p1 = key(sh.posti(), 'int', 0.9, false); rng('posti', p0 - 0.4, p1 + 0.4); }
  const lastIn = at;
  const w0 = key(sh.windowOut(), 'ext2', 0.9, false);
  const a0 = key(sh.skyUp(), 'ext2', 1.0); rng('auguri', a0 - 0.45, a0 + 0.45);
  x = key(sh.skyHigh(), 'ext2', 0.9); rng('msg', x - 0.4, x + 0.4);
  const f0 = key(sh.skyEnd(), 'ext2', 0.9); rng('fine', f0 - 0.4, 99);
  return {
    T, snaps, total: f0, casa, doorAt, cutDoor: doorAt + 0.075, g0, p0, p1, cut2: (lastIn + w0) / 2, a0,
    chapters: [
      { id: 'inizio', name: 'Il viaggio', sub: 'Il bosco, la data, la casa', at: 0 },
      { id: 'menu', name: 'Il menù', sub: N === 1 ? '1 portata' : `${N} portate`, at: menuT },
      NP && { id: 'programma', name: 'La giornata', sub: `Dalle ${C.programma[0].ora} alle ${C.programma[NP - 1].ora}`, at: g0 },
      HASP && { id: 'posti', name: 'Il tuo posto', sub: 'Trova il tuo tavolo', at: p0 },
      { id: 'auguri', name: 'Gli auguri', sub: 'Titoli di coda e fuochi', at: a0 },
    ].filter(Boolean),
  };
}
const track = $('#track'), snapsEl = $('#snaps');
function layout() {
  H = innerHeight; W0 = innerWidth;
  S.resize(innerWidth, innerHeight);
  TL = build();
  S.setPath(TL.T);
  track.style.height = Math.round(TL.total * H + H) + 'px';
  snapsEl.innerHTML = TL.snaps.map(a => `<i style="top:${Math.round(a * H)}px"></i>`).join('');
}
layout();

/* ================= effetti ================= */
const fx = $('#fx');
function burst(x, y, n = 16, spread = 110) {
  if (RM) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('span'), size = rnd(3, 7), a = rnd(0, Math.PI * 2), r = rnd(spread * 0.35, spread), c = COLORS[i % COLORS.length];
    d.className = 'spark';
    Object.assign(d.style, { left: x - size / 2 + 'px', top: y - size / 2 + 'px', width: size + 'px', height: size + 'px', background: c, boxShadow: `0 0 ${size * 2}px ${c}` });
    fx.append(d);
    d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 40}px) scale(0)`, opacity: 0 }],
      { duration: rnd(800, 1400), easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => d.remove();
  }
}
// grana della pellicola
{
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d'), img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  $('#grain').style.backgroundImage = `url(${c.toDataURL()})`;
}
// neve 2D se il 3D non c'è
let snow2d = null;
if (!hasGL) {
  const cv = $('#snow2d'), ctx = cv.getContext('2d');
  snow2d = { cv, ctx, f: [] };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); snow2d.f = RM ? [] : Array.from({ length: 70 }, () => ({ x: rnd(0, innerWidth), y: rnd(0, innerHeight), r: rnd(0.8, 3), s: rnd(0.3, 1) })); };
  size(); snow2d.size = size;
}
function paintSnow2d(dt) {
  const { ctx, f } = snow2d; ctx.clearRect(0, 0, innerWidth, innerHeight); ctx.fillStyle = 'rgba(255,255,255,.8)';
  f.forEach(p => { p.y += p.s * 40 * dt * (0.6 + p.r * 0.4); p.x += Math.sin(p.y * 0.02) * 0.3; if (p.y > innerHeight + 5) { p.y = -5; p.x = rnd(0, innerWidth); } ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); });
}

/* ================= etichette dei tavoli (proiettate dal 3D) ================= */
const labelsEl = $('#labels');
const tLabels = C.tavoli.map(t => { const s = document.createElement('span'); s.className = 'tlabel'; s.textContent = t.nome; labelsEl.append(s); return s; });
const meLabel = document.createElement('span'); meLabel.className = 'tlabel me'; labelsEl.append(meLabel);
let labelsShown = true;
function paintLabels(o) {
  if (o < 0.01 || !hasGL) {
    if (labelsShown) { tLabels.concat(meLabel).forEach(l => { l.style.opacity = 0; }); labelsShown = false; }
    return;
  }
  labelsShown = true;
  const place = (el, pt, op) => {
    const p = S.project(pt), hw = el.offsetWidth / 2 + 8, x = clamp(p.x, hw, innerWidth - hw);
    el.style.opacity = p.vis ? op : 0;
    el.style.transform = `translate(${x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`;
  };
  tLabels.forEach((el, ti) => place(el, S.tablePoint(ti), sel && sel.ti === ti ? 0 : o));
  if (sel) place(meLabel, S.seatPoint(sel.ti, sel.i), o); else meLabel.style.opacity = 0;
}

/* ================= ciclo principale ================= */
const flashEl = $('#flash'), dipEl = $('#dip'), progFill = $('#progFill'), chName = $('#chName'), top = $('#top'), fb = $('#fb');
let sT = 0, sC = 0, lastT = performance.now(), barsC = 1, barsShown = -1, frozen = false, sig = null, gateOn = true, doorSounded = false, raf = 0, chapter = null;
const opCache = new Map();
const setOp = (el, v) => { v = Math.round(v * 1000) / 1000; if (opCache.get(el) !== v) { opCache.set(el, v); el.style.opacity = v; } };
const SIG = 9800;

function render(s, dt, sigP) {
  const film = sigP == null;
  for (const id in cards) {
    const c = cards[id];
    const o = film ? clamp((s - c.a) / c.f) * clamp((c.b - s) / c.f) : 0;
    if (Math.abs(o - c.o) < 0.003 && o !== 0 && o !== 1) continue;
    if (o === c.o) continue;
    c.o = o;
    c.el.style.opacity = o.toFixed(3);
    c.el.style.visibility = o > 0.002 ? 'visible' : 'hidden';
    c.in.style.transform = `translate3d(0,${((1 - o) * 26).toFixed(1)}px,0)`;
    c.el.classList.toggle('live', o > 0.6);
    c.split.forEach(sp => paintSplit(sp, o));
  }
  if (NP && cards.giornata.o > 0) dayLis.forEach((li, j) => {
    const r = ramp(s, TL.g0 + j * 0.5 - 0.2, TL.g0 + j * 0.5 + 0.15), next = ramp(s, TL.g0 + (j + 1) * 0.5 - 0.2, TL.g0 + (j + 1) * 0.5 + 0.15);
    li.style.opacity = (r * (next > 0.5 ? 0.6 : 1)).toFixed(3);
    li.style.transform = `translateX(${((1 - r) * 18).toFixed(1)}px)`;
    li.classList.toggle('now', r > 0.5 && next < 0.5);
  });
  const door = ramp(s, TL.casa + 0.25, TL.doorAt - 0.05);
  const flash = film ? (s < TL.cutDoor ? ramp(s, TL.doorAt - 0.3, TL.cutDoor) : 1 - ramp(s, TL.cutDoor, TL.cutDoor + 0.45)) : 0;
  const dip = film ? (s < TL.cut2 ? ramp(s, TL.cut2 - 0.3, TL.cut2 - 0.03) : 1 - ramp(s, TL.cut2 + 0.03, TL.cut2 + 0.33)) : 0;
  setOp(flashEl, flash); setOp(dipEl, dip);
  if (flash > 0.6 && !doorSounded) { doorSounded = true; M.chime(0.7); M.whoosh(); }
  if (flash < 0.05) doorSounded = false;
  const bump = (c, w) => 1 - clamp(Math.abs(s - c) / w);
  const barsT = film ? 0.3 + 0.7 * Math.max(bump(TL.doorAt, 0.55), dip, ramp(s, TL.a0 - 0.6, TL.a0)) : 1;
  barsC += (barsT - barsC) * (1 - Math.exp(-dt * 3));
  const bv = Math.round(barsC * 500) / 500;
  if (bv !== barsShown) { barsShown = bv; root.style.setProperty('--bars', bv); }
  if (film) {
    progFill.style.width = (clamp(s / TL.total) * 100).toFixed(2) + '%';
    let cur = TL.chapters[0];
    TL.chapters.forEach(c => { if (s + 0.4 >= c.at) cur = c; });
    if (cur !== chapter) {
      chapter = cur; chName.textContent = cur.name;
      if (!RM) chName.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: OUT });
      if (!gateOn) try { history.replaceState(null, '', '#' + cur.id); } catch (e) {}
    }
  }
  const inside = film && s > TL.cutDoor && s < TL.cut2;
  fb.classList.toggle('int', inside);
  paintLabels(film && HASP ? cards.posti.o : 0);
  const postiOn = HASP && film && s > TL.p0 - 0.5 && s < TL.p1 + 0.5;
  S.frame(s, dt, { sigla: sigP, door, override: postiOn ? ov : null, fw: film && s > TL.a0 - 0.7 });
  if (snow2d) paintSnow2d(dt);
}
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
  lastT = now;
  if (!sig && !frozen && !gateOn) sT = scrollY / H;
  sC += (sT - sC) * (1 - Math.exp(-dt * (RM ? 14 : 4)));
  if (Math.abs(sT - sC) < 0.0004) sC = sT;
  const sigP = sig ? clamp((now - sig.t0 - 300) / (SIG - 300)) : gateOn ? 0 : null;
  render(sC, dt, sigP);
  raf = requestAnimationFrame(loop);
}
raf = requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(raf);
  if (!document.hidden) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
});

/* ================= sigla ================= */
const gate = $('#gate'), titles = $('#titles'), skipBtn = $('#skip');
$('#tPres').textContent = C.presenta || '';
$('#tFirst').textContent = first;
const firstSplit = splitChars($('#tFirst'));
$('#tRest').textContent = rest.join(' ');
$('#tDate').textContent = `${giorno} ${when.getFullYear()}`;
let sigTimers = [];
function runSigla() {
  sig = { t0: performance.now() };
  root.classList.add('locked'); scrollTo(0, 0); sT = sC = 0;
  titles.classList.add('on'); skipBtn.classList.add('on'); top.classList.remove('show');
  const A = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'both', easing: OUT }, o));
  if (RM) {
    sig.t0 -= SIG;
    [$('#tPres'), $('#tRest'), $('#tDate')].concat(firstSplit.chars).forEach(el => A(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 }));
    sigTimers.push(setTimeout(endSigla, 3500));
    return;
  }
  A($('#tPres'), [{ opacity: 0, transform: 'translateY(10px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)', offset: 0.25 }, { opacity: 1, filter: 'blur(0px)', offset: 0.75 }, { opacity: 0, filter: 'blur(4px)' }], { delay: 900, duration: 2600, easing: 'linear' });
  firstSplit.chars.forEach((ch, i) => A(ch, [{ opacity: 0, transform: 'translateY(.25em) scale(1.12)', filter: 'blur(10px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { delay: 3600 + i * 110, duration: 1150 }));
  A($('#flare'), [{ opacity: 0, transform: 'translateX(-30%) scaleY(.6)' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'translateX(30%) scaleY(1.3)' }], { delay: 3900, duration: 1600, easing: 'ease-in-out' });
  A($('#tRest'), [{ opacity: 0, transform: 'translateY(18px)', letterSpacing: '.14em' }, { opacity: 1, transform: 'none', letterSpacing: '0em' }], { delay: 4700, duration: 1500 });
  A($('#tDate'), [{ opacity: 0 }, { opacity: 1, offset: 0.33 }, { opacity: 1, offset: 0.66 }, { opacity: 0 }], { delay: 6000, duration: 3700, easing: 'linear' });
  $('.t-title').animate([{ opacity: 1, transform: 'none', filter: 'blur(0px)' }, { opacity: 0, transform: 'translateY(-30px) scale(.94)', filter: 'blur(8px)' }], { delay: 8300, duration: 1300, easing: 'ease-in', fill: 'forwards' });
  sigTimers.push(setTimeout(() => M.chime(1), 3700));
  sigTimers.push(setTimeout(endSigla, SIG));
}
function endSigla() {
  if (!sig) return;
  sig = null;
  sigTimers.forEach(clearTimeout); sigTimers = [];
  (titles.getAnimations ? titles.getAnimations({ subtree: true }) : []).forEach(a => a.cancel());
  titles.classList.remove('on'); skipBtn.classList.remove('on');
  root.classList.remove('locked'); scrollTo(0, 0); sT = sC = 0;
  top.classList.add('show');
}
skipBtn.addEventListener('click', () => {
  if (RM) return endSigla();
  const a = dipEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => { endSigla(); dipEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }); a.cancel(); };
});
$('#seal').addEventListener('click', e => {
  gateOn = false;
  M.start(); setAudioBtn(); buzz(20);
  const r = e.currentTarget.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 40, 170);
  gate.style.pointerEvents = 'none';
  gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: RM ? 10 : 1200, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => gate.remove();
  runSigla();
}, { once: true });

/* ================= capitoli e stacchi ================= */
const chaptersEl = $('#chapters'), chList = $('#chList');
function jump(at) {
  closeChapters();
  const go = () => { scrollTo(0, at * H); sT = sC = at; };
  if (RM) return go();
  M.whoosh();
  const a = dipEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => { go(); dipEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }); a.cancel(); };
}
function openChapters() {
  chList.innerHTML = TL.chapters.map(c => `<li><button data-at="${c.at}" class="${chapter && chapter.id === c.id ? 'on' : ''}"><b>${esc(c.name)}</b><span>${esc(c.sub)}</span></button></li>`).join('');
  chaptersEl.hidden = false;
  if (!RM) {
    chaptersEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    $$('li', chList).forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 80 + i * 60, easing: OUT, fill: 'backwards' }));
  }
  $('#chClose').focus({ preventScroll: true });
}
function closeChapters() { chaptersEl.hidden = true; }
const chPoster = $('#chPoster');
if (C.locandina) chPoster.hidden = false;
chPoster.addEventListener('click', () => { buzz(); openPoster(chPoster); });
$('#chBtn').addEventListener('click', openChapters);
chName.addEventListener('click', openChapters);
$('#chClose').addEventListener('click', closeChapters);
chList.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { buzz(); jump(+b.dataset.at); } });
addEventListener('hashchange', () => {
  const c = TL.chapters.find(x => x.id === location.hash.slice(1));
  if (c && c !== chapter && !sig) jump(c.at);
});

/* ================= audio ================= */
const audioBtn = $('#audioBtn');
function setAudioBtn() { audioBtn.setAttribute('aria-pressed', String(M.started && M.on)); }
audioBtn.addEventListener('click', () => {
  if (!M.started) { if (M.on) M.start(); else M.toggle(); } else M.toggle();
  setAudioBtn(); buzz();
});

/* ================= scheda piatto ================= */
const sheet = $('#sheet'), backdrop = $('#backdrop');
let openCard = null;
const insetOf = el => { const r = el.getBoundingClientRect(); return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 14px)`; };
function openSheet(btn, html, label, from = insetOf(btn)) {
  $('#sheetIn').innerHTML = html;
  sheet.setAttribute('aria-label', label);
  openCard = btn;
  sheet.hidden = false; sheet.scrollTop = 0; backdrop.classList.add('on');
  buzz(10);
  if (!RM) {
    sheet.animate([{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 700, easing: 'cubic-bezier(.77,0,.18,1)' });
    const hero = $('.bigplate, .poster', sheet);
    if (hero) hero.animate(hero.classList.contains('poster')
      ? [{ transform: 'translateY(40px) scale(.9) rotate(-2deg)', opacity: 0 }, { transform: 'none', opacity: 1 }]
      : [{ transform: 'rotate(-140deg) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, delay: 200, easing: OUT, fill: 'backwards' });
    $$('.sheet-in > :not(.bigplate):not(.poster)').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 380 + i * 80, easing: OUT, fill: 'backwards' }));
  }
  $('#closeSheet').focus({ preventScroll: true });
}
function openDish(btn) {
  const c = C.menu[btn.dataset.c], p = c.piatti[btn.dataset.p];
  openSheet(btn, `<div class="bigplate"><span>${esc(p.nome.trim().charAt(0))}</span></div><p class="course-name">${esc(c.portata)}</p><h3>${esc(p.nome)}</h3>${p.tag ? `<p class="sh-tag">${esc(p.tag)}</p>` : ''}<p class="desc">${esc(p.desc)}</p>${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}`, 'Dettaglio piatto');
}
function openPoster(btn) {
  const from = insetOf(btn);
  closeChapters();
  openSheet(btn, `<p class="course-name">La locandina</p><figure class="poster"><img src="${esc(C.locandina)}" alt="Il menù di Natale: la locandina"></figure>`, 'Locandina del menù', from);
}
function closeDish() {
  if (!openCard) return;
  const btn = openCard; openCard = null;
  backdrop.classList.remove('on');
  const fin = () => { sheet.hidden = true; if (btn.offsetParent) btn.focus({ preventScroll: true }); };
  if (RM) return fin();
  // se il pulsante non è più visibile (es. dall'indice dei capitoli) la scheda sfuma invece di richiudersi su di lui
  const back = btn.offsetParent && btn.getBoundingClientRect().width > 0;
  sheet.animate(back ? [{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: insetOf(btn) }] : [{ opacity: 1 }, { opacity: 0 }], { duration: back ? 560 : 400, easing: 'cubic-bezier(.77,0,.18,1)' }).onfinish = fin;
}
$('#closeSheet').addEventListener('click', closeDish);
backdrop.addEventListener('click', closeDish);
addEventListener('keydown', e => { if (e.key === 'Escape') { closeDish(); closeChapters(); } });

/* ================= il tuo posto ================= */
const input = $('#cerca'), foundEl = $('#found'), picks = $('#picks');
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
let ov = null, sel = null;
function choose(x) {
  sel = x; ov = x ? x.ti : null;
  S.highlight(x ? x.ti : null, x ? x.i : 0);
  picks.innerHTML = '';
  if (!x) return;
  const name = C.tavoli[x.ti].ospiti[x.i];
  foundEl.textContent = `${name} · ${C.tavoli[x.ti].nome}`;
  meLabel.textContent = name;
  buzz(15); M.chime(0.45);
}
function search(q) {
  const nq = norm(q);
  if (nq.length < 2) { foundEl.textContent = ''; picks.innerHTML = ''; choose(null); return; }
  const m = [];
  C.tavoli.forEach((t, ti) => t.ospiti.forEach((o, i) => { if (norm(o).includes(nq)) m.push({ ti, i }); }));
  if (!m.length) { choose(null); foundEl.textContent = 'Nessun ospite con questo nome'; return; }
  if (m.length === 1) { if (!sel || sel.ti !== m[0].ti || sel.i !== m[0].i) choose(m[0]); return; }
  choose(null);
  foundEl.textContent = `${m.length} ospiti: scegli il tuo nome`;
  picks.innerHTML = m.map(x => `<button class="pick" data-ti="${x.ti}" data-i="${x.i}">${esc(C.tavoli[x.ti].ospiti[x.i])}</button>`).join('');
}
if (input) {
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('focus', () => { frozen = true; sT = TL.p0; });
  input.addEventListener('blur', () => { frozen = false; scrollTo(0, TL.p0 * H); sT = TL.p0; });
}

cardsEl.addEventListener('click', e => {
  const d = e.target.closest('.dish'); if (d) return openDish(d);
  const pb = e.target.closest('.poster-btn'); if (pb) return openPoster(pb);
  const p = e.target.closest('.pick');
  if (p) { const x = { ti: +p.dataset.ti, i: +p.dataset.i }; input.value = C.tavoli[x.ti].ospiti[x.i]; choose(x); const all = $('.all'); if (all.open && hasGL) all.open = false; return; }
  if (e.target.closest('#fireBtn')) { buzz(20); S.salvo(5); return; }
  if (e.target.closest('#againBtn')) {
    buzz();
    const a = dipEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => { runSigla(); dipEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 }); a.cancel(); };
  }
});

/* ================= avvio ================= */
const startCh = TL.chapters.find(c => c.id === location.hash.slice(1) && c.id !== 'inizio');
if (startCh) {
  gateOn = false; gate.remove(); top.classList.add('show');
  scrollTo(0, startCh.at * H); sT = sC = startCh.at;
} else {
  root.classList.add('locked'); scrollTo(0, 0);
}
let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    S.resize(innerWidth, innerHeight);
    if (snow2d) snow2d.size();
    if (innerWidth !== W0) { const s = sC; layout(); scrollTo(0, s * H); sT = sC = s; }
  }, 120);
});
}
