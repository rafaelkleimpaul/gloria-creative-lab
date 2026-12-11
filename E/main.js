// Glória Signature Next — "Mesa para 1 ou para 550"
// One table seen from above; the guest number is the camera.
import * as THREE from '../vendor/three.module.js';
import { VS_FLOOR, FS_FLOOR, VS_TABLE, FS_TABLE, VS_CHAIR, FS_CHAIR, VS_SET, FS_SET, VS_SH, FS_TSH, FS_CSH, VS_PLATE, FS_PLATE, FS_PSH } from './shaders.js';

const $ = (s) => document.getElementById(s);
const doc = document.documentElement;
const mq = (q) => matchMedia(q).matches;
const MOBILE = mq('(max-width: 760px)') || (mq('(pointer: coarse)') && Math.min(innerWidth, innerHeight) < 900);
const REDUCED = mq('(prefers-reduced-motion: reduce)');
const WA = 'https://wa.me/5547996382552';

/* ---------------- world constants (cm) ---------------- */
const TH = 76, TR = 105, SR = 74, CR = 116, SP = 335, MAXT = 55, MAXS = 550;
const ORDER = [0, 1, 9, 2, 8, 3, 7, 4, 6, 5];
const ROOMS = [
  { name: 'Salão Nobre', cap: 140, cols: 7, rows: 2, hero: [3, 1] },
  { name: 'Salão Verde & Branco', cap: 150, cols: 5, rows: 3, hero: [2, 1] },
  { name: 'Salão Social', cap: 550, cols: 14, rows: 4, hero: [6, 1], aisle: 300 },
];
const PLATE_W = 32, PLATE_H = 32 * 1109 / 1600; // hero photo plate, cm
const HERO = { x: 0, z: SR };

/* ---------------- scroll ⇄ guests mapping ---------------- */
// [p0, p1, n0, n1] ; holds are the "snaps" (1, 10, 140, 150, 550)
const SEG = [
  [0, .03, 1, 1], [.03, .13, 1, 10], [.13, .16, 10, 10], [.16, .39, 10, 140], [.39, .43, 140, 140],
  [.43, .46, 140, 150], [.46, .50, 150, 150], [.50, .69, 150, 550], [.69, .73, 550, 550],
];
const P_TILT0 = .73, P_TILT1 = .895;
function nOf(p) {
  for (const s of SEG) if (p <= s[1]) { const t = (p - s[0]) / (s[1] - s[0] || 1); return s[2] + (s[3] - s[2]) * Math.min(1, Math.max(0, t)); }
  return 550;
}
function pOf(n) {
  for (const s of SEG) {
    if (s[2] === s[3] && Math.abs(n - s[2]) < .5) return (s[0] + s[1]) / 2;
    if (s[2] !== s[3] && n > Math.min(s[2], s[3]) && n < Math.max(s[2], s[3])) return s[0] + (n - s[2]) / (s[3] - s[2]) * (s[1] - s[0]);
  }
  return n >= 550 ? .71 : 0;
}

/* ---------------- DOM: counter / CTA ---------------- */
const stage = $('stage'), num = $('num');
const digits = [];
for (let i = 0; i < 3; i++) {
  const d = document.createElement('span'); d.className = 'dg'; d.setAttribute('aria-hidden', 'true');
  const s = document.createElement('i'); s.innerHTML = '<b>0</b><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b>6</b><b>7</b><b>8</b><b>9</b>';
  d.appendChild(s); num.appendChild(d); digits.push(d);
}
const ruler = $('ruler'), rfill = $('rfill'), rkn = $('rkn');
const TICKS = [1, 10, 140, 150, 550];
const rPos = (n) => Math.log(n) / Math.log(550);
TICKS.forEach((t) => {
  const e = document.createElement('div'); e.className = 'tk'; e.style.left = (rPos(t) * 100) + '%';
  e.innerHTML = `<span>${t}</span>`; if (t === 150) e.querySelector('span').style.transform = 'translateX(10%)';
  if (t === 140) e.querySelector('span').style.transform = 'translateX(-110%)';
  ruler.appendChild(e); e.dataset.t = t;
});

const plural = (n) => n === 1 ? 'pessoa' : 'pessoas';
function roomFor(n) { return n <= 140 ? 0 : n <= 150 ? 1 : 2; }
function fits(n) { return ROOMS.filter((r) => n <= r.cap).map((r) => r.name.replace('Salão ', '')); }
function context(n) {
  if (n === 1) return `Almoço hoje, ${lunchHours()} · buffet a quilo: carnes, acompanhamentos, saladas e sobremesas.`;
  if (n < 10) return `Mesa para ${n}. Comida caseira e culinária alemã, no Bairro Glória.`;
  if (n === 10) return 'Uma mesa redonda completa — 10 lugares (ilustração).';
  const f = fits(n);
  if (n <= 150) return `Cabe ${f.length === 3 ? 'no Nobre, no Verde & Branco ou no Social' : 'no Verde & Branco ou no Social'}.` + (n === 140 ? ' Capacidade máxima do Salão Nobre.' : n === 150 ? ' Lotação do Verde & Branco.' : '');
  return n === 550 ? 'Capacidade máxima do Salão Social — o maior e mais tradicional.' : 'Salão Social: o maior e mais tradicional, até 550 pessoas.';
}
function waLink(n) {
  const room = n > 1 ? ROOMS[roomFor(n)].name : '';
  const msg = n <= 1 ? 'Olá! Gostaria de informações sobre o almoço no Restaurante Glória.'
    : `Olá! Gostaria de pedir um orçamento para um evento para ${n} pessoas no Restaurante Glória${n >= 11 ? ` (${room}, se possível)` : ''}.`;
  return WA + '?text=' + encodeURIComponent(msg);
}
let shownN = 0, lastRoomAnnounce = -1;
let lastSetT = 0, fastT = 0;
addEventListener('scroll', () => { num.classList.add('fast'); clearTimeout(fastT); fastT = setTimeout(() => num.classList.remove('fast'), 950); }, { passive: true });
function setCounter(n) {
  if (n === shownN) return; shownN = n;
  const now = performance.now(); if (now - lastSetT < 900) { num.classList.add("fast"); clearTimeout(fastT); fastT = setTimeout(() => num.classList.remove("fast"), 950); } lastSetT = now;
  const s = String(n).padStart(3, '0');
  const lead = n < 10 ? 2 : n < 100 ? 1 : 0;
  digits.forEach((d, i) => { d.classList.toggle('hide', i < lead); d.firstChild.style.transform = `translateY(${-(+s[i]) * 10}%)`; });
  num.setAttribute('aria-valuenow', n);
  const rf = n >= 11 ? ` — ${fits(n).length ? 'cabe no ' + fits(n).join(', ') : ''}` : n === 1 ? ' — almoço hoje' : '';
  num.setAttribute('aria-valuetext', `${n} ${plural(n)}${rf}`);
  $('unit').textContent = n === 1 ? 'pessoa à mesa' : n <= 10 ? 'pessoas à mesa' : 'convidados';
  $('ctx').textContent = context(n);
  $('ctaTxt').innerHTML = n === 1 ? 'Almoço hoje · como chegar' : `Pedir orçamento para <span class="n">${n}</span> pessoas`;
  $('cta').href = n === 1 ? 'https://www.google.com/maps/search/?api=1&query=R.+Marqu%C3%AAs+de+Olinda%2C+3451+-+Gl%C3%B3ria%2C+Joinville+-+SC' : waLink(n);
  $('dockN').textContent = n; $('dockWa').href = waLink(Math.max(n, 2)); $('dockWa').textContent = `Orçamento para ${n}`;
  const rp = rPos(n) * 100; rfill.style.width = rp + '%'; rkn.style.left = rp + '%';
  ruler.querySelectorAll('.tk').forEach((t) => t.classList.toggle('on', n >= +t.dataset.t));
  $('intro').classList.toggle('away', n > 3);
  // announce room snaps (live region) — only at capacity values
  const snapIdx = [140, 150, 550].indexOf(n);
  if (snapIdx >= 0 && snapIdx !== lastRoomAnnounce) { lastRoomAnnounce = snapIdx; $('live').textContent = `${ROOMS[snapIdx].name}: até ${ROOMS[snapIdx].cap} pessoas.`; }
  if (snapIdx < 0) lastRoomAnnounce = -1;
}

/* lunch hours (America/Sao_Paulo) */
function spNow() {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
  const g = (t) => f.find((x) => x.type === t).value;
  return { wd: g('weekday'), m: (+g('hour') % 24) * 60 + +g('minute') };
}
function lunchHours() { return spNow().wd === 'Sun' ? '11h–14h45' : '11h–14h15'; }
function lunchStatus() {
  const { wd, m } = spNow(); const end = wd === 'Sun' ? 14 * 60 + 45 : 14 * 60 + 15;
  if (m >= 660 && m < end) return { open: true, txt: `Aberto agora · almoço até ${wd === 'Sun' ? '14h45' : '14h15'}` };
  return { open: false, txt: m < 660 ? `Almoço hoje · ${lunchHours()}` : `Almoço amanhã · a partir das 11h` };
}
const ls = lunchStatus();
$('chipTxt').textContent = ls.txt; $('dot').classList.toggle('off', !ls.open);
$('popSt').textContent = (ls.open ? 'Aberto agora. ' : '') + 'Domingos e feriados até 14h45 (horário de Brasília).';
const chip = $('chip'), pop = $('pop');
chip.addEventListener('click', () => { const o = !pop.classList.contains('open'); pop.classList.toggle('open', o); chip.setAttribute('aria-expanded', o); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop.classList.contains('open')) { pop.classList.remove('open'); chip.setAttribute('aria-expanded', false); chip.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!pop.contains(e.target) && !chip.contains(e.target)) { pop.classList.remove('open'); chip.setAttribute('aria-expanded', false); } });

/* ---------------- scroll state & counter input ---------------- */
const vh = () => innerHeight;
function stageRange() { const top = stage.offsetTop; return { top, len: stage.offsetHeight - vh() }; }
function progress() { const r = stageRange(); return Math.min(1, Math.max(0, (scrollY - r.top) / r.len)); }
function goN(n, smooth) {
  n = Math.max(1, Math.min(550, Math.round(n)));
  const r = stageRange(); targetN = n; setCounter(n);
  scrollTo({ top: r.top + pOf(n) * r.len, behavior: smooth ? 'smooth' : 'instant' });
}
let targetN = 1;
num.addEventListener('keydown', (e) => {
  const n = shownN || 1; let v = null;
  const big = e.shiftKey ? 10 : 1;
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = n + big;
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = n - big;
  else if (e.key === 'PageUp') v = n + 10; else if (e.key === 'PageDown') v = n - 10;
  else if (e.key === 'Home') v = 1; else if (e.key === 'End') v = 550;
  if (v !== null) { e.preventDefault(); goN(v); }
});
// drag on the numeral: relative, logarithmic
let drag = null;
num.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, l: Math.log(shownN || 1) }; num.setPointerCapture(e.pointerId); });
num.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const d = (e.clientX - drag.x) - (e.clientY - drag.y) * .6;
  goN(Math.exp(drag.l + d / (MOBILE ? 46 : 70)));
});
const endDrag = () => { drag = null; };
num.addEventListener('pointerup', endDrag); num.addEventListener('pointercancel', endDrag);
// ruler: absolute, log scale
let rdrag = false;
const rulerSet = (e) => { const b = ruler.getBoundingClientRect(); const t = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); let n = Math.exp(t * Math.log(550)); for (const k of TICKS) if (Math.abs(rPos(n) - rPos(k)) < .018) n = k; goN(n); };
ruler.addEventListener('pointerdown', (e) => { rdrag = true; ruler.setPointerCapture(e.pointerId); rulerSet(e); });
ruler.addEventListener('pointermove', (e) => rdrag && rulerSet(e));
ruler.addEventListener('pointerup', () => (rdrag = false)); ruler.addEventListener('pointercancel', () => (rdrag = false));
// section 2 buttons
document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { goN(+b.dataset.set, !REDUCED); num.focus({ preventScroll: true }); }));
document.querySelectorAll('[data-wa]').forEach((a) => (a.href = waLink(+a.dataset.wa)));
$('dockUp').addEventListener('click', () => goN(shownN || 550, !REDUCED));

/* mini plans in section 2 (same procedural layout, as SVG) */
function planSVG(svg, idx) {
  const R = ROOMS[idx], s = 14, gap = R.aisle ? 9 : 0;
  const w = R.cols * s, h = R.rows * s + gap; const ox = (220 - w) / 2, oy = (90 - h) / 2;
  let out = `<rect x="${ox - 4}" y="${oy - 4}" width="${w + 8}" height="${h + 8}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/>`;
  let k = 0;
  for (let i = 0; i < R.cols; i++) for (let j = 0; j < R.rows; j++) {
    if (k++ >= R.cap / 10) break;
    const cx = ox + i * s + s / 2, cy = oy + j * s + s / 2 + (R.aisle && j >= R.rows / 2 ? gap : 0);
    out += `<circle cx="${cx}" cy="${cy}" r="4.6" fill="#f3f5f6"/><circle cx="${cx}" cy="${cy}" r="1.6" fill="#d0262c"/>`;
  }
  svg.innerHTML = out;
}
document.querySelectorAll('[data-plan]').forEach((s) => planSVG(s, +s.dataset.plan));

/* grain texture */
(() => {
  const c = $('grain'), x = c.getContext('2d'); c.width = c.height = 160; const d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = 150 + Math.random() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); c.style.width = c.style.height = '200%'; c.style.imageRendering = 'pixelated';
  c.style.background = `url(${c.toDataURL()})`; c.width = c.height = 1;
})();

/* dock visibility in section 2 */
const dock = $('dock');
let dockS2 = false;
new IntersectionObserver(([e]) => { dockS2 = e.isIntersecting && e.intersectionRatio > .25; dock.classList.toggle('on', dockS2); }, { threshold: [0, .25, .5] }).observe($('celebrar'));

/* ---------------- WebGL ---------------- */
let renderer = null;
function glOK() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; } }
if (REDUCED || !glOK()) {
  doc.classList.add('nogl');
  stage.style.height = '100vh';
  setCounter(1);
  // static frame: counter still drives copy + CTA
  goN = function (n) { n = Math.max(1, Math.min(550, Math.round(n))); setCounter(n); };
} else {
  try { initGL(); } catch (err) { console.warn(err); doc.classList.add('nogl'); stage.style.height = '100vh'; setCounter(1); }
}

function initGL() {
  const canvas = $('gl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE || devicePixelRatio < 2, alpha: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x080a0a, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders output display values directly
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 20000);

  const U = {
    uL: { value: new THREE.Vector2(.17, .23) }, uPx: { value: 20 }, uTime: { value: 0 }, uIntro: { value: 0 },
    uRoom: { value: new THREE.Vector4(-1, -1, 1, 1) }, uRoomA: { value: 0 }, uDraw: { value: 0 }, uExpo: { value: 1 },
    uTR: { value: TR }, uTH: { value: TH }, uLod: { value: MOBILE ? 1 : 0 }, uFog: { value: 0 }, uFogN: { value: 900 }, uFogF: { value: 4200 }, uFogC: { value: new THREE.Color(.035, .04, .04) },
  };

  /* --- layouts --- */
  let portrait = innerHeight > innerWidth * 1.05;
  let layouts = [];
  function buildLayouts() {
    layouts = ROOMS.map((R) => {
      let slots = [];
      for (let i = 0; i < R.cols; i++) for (let j = 0; j < R.rows; j++) {
        let u = (i - (R.cols - 1) / 2) * SP, v = (j - (R.rows - 1) / 2) * SP;
        if (R.aisle) v += (j < R.rows / 2 ? -1 : 1) * R.aisle / 2;
        slots.push([u, v, i, j]);
      }
      const h = slots.find((s) => s[2] === R.hero[0] && s[3] === R.hero[1]);
      const hu = h[0], hv = h[1];
      slots = slots.map((s) => [s[0] - hu, s[1] - hv]);
      let mu = Infinity, Mu = -Infinity, mv = Infinity, Mv = -Infinity;
      slots.forEach(([u, v]) => { mu = Math.min(mu, u); Mu = Math.max(Mu, u); mv = Math.min(mv, v); Mv = Math.max(Mv, v); });
      const pad = SP * .5 + 40;
      slots.sort((a, b) => (Math.hypot(a[0], a[1] * 1.15) - Math.hypot(b[0], b[1] * 1.15)) || (Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])));
      slots = slots.slice(0, R.cap / 10);
      const map = ([u, v]) => (portrait ? [v, u] : [u, v]);
      const ws = slots.map(map);
      const a = map([mu - pad, mv - pad]), b = map([Mu + pad, Mv + pad]);
      const rect = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      const aisle = R.aisle ? -hv : 0; // aisle centre in v
      return { slots: ws, rect, aisleV: aisle, aisleX: aisle, R };
    });
  }
  buildLayouts();

  /* --- state --- */
  const T = []; for (let k = 0; k < MAXT; k++) T.push({ x: 0, z: 0, a: 0 });
  const S = new Float32Array(MAXS); // seat appear
  const tAttr = new Float32Array(MAXT * 4);
  const sAttr = new Float32Array(MAXS * 4), s2Attr = new Float32Array(MAXS * 4);

  /* --- floor --- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_FLOOR, fragmentShader: FS_FLOOR }));
  floor.renderOrder = 0; scene.add(floor);

  const TMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

  /* --- instanced helpers --- */
  function inst(base, attrs, count) {
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    for (const k in attrs) g.setAttribute(k, attrs[k]);
    g.instanceCount = count; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
  }
  const tA = new THREE.InstancedBufferAttribute(tAttr, 4); tA.setUsage(THREE.DynamicDrawUsage);
  const sA = new THREE.InstancedBufferAttribute(sAttr, 4); sA.setUsage(THREE.DynamicDrawUsage);
  const s2A = new THREE.InstancedBufferAttribute(s2Attr, 4); s2A.setUsage(THREE.DynamicDrawUsage);

  // table shadows on floor
  const tsh = new THREE.Mesh(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), { aT: tA }, MAXT),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_SH.replace('#define KIND 0', '#define KIND 0'), fragmentShader: FS_TSH, ...TMUL }));
  tsh.renderOrder = 1; tsh.frustumCulled = false; scene.add(tsh);
  // chair shadows on floor
  const csh = new THREE.Mesh(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), { aS: sA, aS2: s2A }, MAXS),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_SH.replace('#define KIND 0', '#define KIND 1'), fragmentShader: FS_CSH, ...TMUL }));
  csh.renderOrder = 1; csh.frustumCulled = false; scene.add(csh);

  // tables (cloth to the floor)
  const tg = new THREE.CylinderGeometry(TR, TR + 7, TH, MOBILE ? 64 : 112, 1, false);
  tg.translate(0, TH / 2, 0);
  const tables = new THREE.Mesh(inst(tg, { aT: tA }, MAXT), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_TABLE, fragmentShader: FS_TABLE }));
  tables.frustumCulled = false; tables.renderOrder = 2; scene.add(tables);

  // chairs (merged boxes, vertex colour in "c")
  const chairGeo = (() => {
    const geos = [
      [new THREE.CylinderGeometry(21, 21, 5, 40), 0, 45, 2, .86], // round cushion
      [new THREE.CylinderGeometry(22, 21, 3, 40), 0, 41.5, 2, .3], // seat frame
      [new THREE.TorusGeometry(21, 2.6, 8, 28, Math.PI * .9).rotateX(-Math.PI / 2).rotateY(Math.PI * .05 - Math.PI), 0, 66, 2, .3], // curved back rail
    ];
    if (!MOBILE) [[-14, -12], [14, -12], [-14, 16], [14, 16]].forEach(([x, z]) => geos.push([new THREE.CylinderGeometry(1.4, 1.2, 40, 8), x, 20, z, .3]));
    const pos = [], nor = [], col = [];
    geos.forEach(([g0, x, y, z, c]) => {
      const b = g0.index ? g0.toNonIndexed() : g0; b.translate(x, y, z);
      pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array);
      for (let i = 0; i < b.attributes.position.count; i++) col.push(c);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('c', new THREE.Float32BufferAttribute(col, 1)); return g;
  })();
  const chairs = new THREE.Mesh(inst(chairGeo, { aS: sA, aS2: s2A }, MAXS), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_CHAIR, fragmentShader: FS_CHAIR }));
  chairs.frustumCulled = false; chairs.renderOrder = 2; scene.add(chairs);

  // place settings (procedural SDF decal per seat) + the real plate photo in miniature
  const SU = { ...U, uPlate: { value: null } };
  const sg = new THREE.PlaneGeometry(62, 60).rotateX(-Math.PI / 2); // local x∈±28, z∈±29 → q.y = -z
  sg.translate(0, 0, -4);
  const settings = new THREE.Mesh(inst(sg, { aS: sA, aS2: s2A }, MAXS), new THREE.ShaderMaterial({ uniforms: SU, vertexShader: VS_SET, fragmentShader: FS_SET, ...TMUL }));
  settings.frustumCulled = false; settings.renderOrder = 3; scene.add(settings);

  // hero: real photo plate + baked soft shadow
  const loader = new THREE.TextureLoader();
  const tex = (u, cb) => loader.load(u, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; cb && cb(); });
  let ready = 0;
  const plateTex = tex('img/plate.webp', () => (ready |= 1)); SU.uPlate.value = plateTex;
  const shTex = tex('img/plate_shadow.webp', () => (ready |= 2));
  const PU = { ...U, uMap: { value: plateTex }, uSh: { value: shTex }, uMouse: { value: new THREE.Vector2(.5, .5) } };
  const pshG = new THREE.PlaneGeometry(PLATE_W * 1840 / 1600, PLATE_H * 1349 / 1109).rotateX(-Math.PI / 2);
  const psh = new THREE.Mesh(pshG, new THREE.ShaderMaterial({ uniforms: PU, vertexShader: VS_PLATE, fragmentShader: FS_PSH, ...TMUL }));
  psh.position.set(HERO.x, TH + .35, HERO.z); psh.renderOrder = 4; scene.add(psh);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_W, PLATE_H).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: PU, vertexShader: VS_PLATE, fragmentShader: FS_PLATE, transparent: true, depthWrite: false, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  plate.position.set(HERO.x, TH + .45, HERO.z); plate.renderOrder = 5; scene.add(plate);

  /* --- size --- */
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    const p = H > W * 1.05; if (p !== portrait) { portrait = p; buildLayouts(); }
  }
  addEventListener('resize', resize); resize();

  /* --- framing --- */
  const fovT = (f) => Math.tan(THREE.MathUtils.degToRad(f) / 2);
  const cam = { cx: HERO.x, cz: HERO.z, lv: Math.log(60) }; // smoothed
  function rectUnion(r, x0, z0, x1, z1) { r[0] = Math.min(r[0], x0); r[1] = Math.min(r[1], z0); r[2] = Math.max(r[2], x1); r[3] = Math.max(r[3], z1); }
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function frameTarget(n, room) {
    // n = 1: the plate, fork, knife and glass (screen-composed); grows with the seats
    const r = (MOBILE || portrait) ? [HERO.x - 19, HERO.z - 21, HERO.x + 19, HERO.z + 12] : [HERO.x - 28, HERO.z - 23, HERO.x + 28, HERO.z + 13];
    // seats of table 0
    for (let o = 1; o < 10; o++) {
      const a = S[o]; if (a < .02) continue; const s = ORDER[o] * Math.PI / 5;
      const x = Math.sin(s) * SR, z = Math.cos(s) * SR;
      rectUnion(r, lerp(HERO.x, x - 34, a), lerp(HERO.z, z - 34, a), lerp(HERO.x, x + 34, a), lerp(HERO.z, z + 34, a));
      if (o > 0) rectUnion(r, -TR * a, -TR * a * .2, TR * a, TR);
    }
    if (n > 7) { const t = sstep(7, 10, n); rectUnion(r, -(TR + 42) * t, -(TR + 42) * t, (TR + 42) * t, (TR + 42) * t); }
    for (let k = 1; k < MAXT; k++) {
      const a = T[k].a; if (a < .01) continue; const e = TR + 62;
      rectUnion(r, lerp(0, T[k].x - e, a), lerp(0, T[k].z - e, a), lerp(0, T[k].x + e, a), lerp(0, T[k].z + e, a));
    }
    if (n >= 11) {
      const L = layouts[room], cap = L.R.cap, s = sstep(room === 0 ? 40 : room === 1 ? 141 : 200, cap, n);
      for (let i = 0; i < 4; i++) r[i] = lerp(r[i], L.rect[i] + (i < 2 ? -60 : 60), s);
    }
    // screen region where the frame must sit (fractions)
    const k = sstep(10, 24, n);
    const reg = MOBILE || portrait
      ? [lerp(.04, .04, k), lerp(.96, .96, k), lerp(.22, .17, k), lerp(.56, .56, k)]
      : [lerp(.2, .05, k), lerp(.8, .95, k), lerp(.05, .14, k), lerp(.80, .70, k)];
    const rw = r[2] - r[0], rh = r[3] - r[1];
    const vhW = Math.max(rh / (reg[3] - reg[2]), rw * H / ((reg[1] - reg[0]) * W));
    const cxs = (reg[0] + reg[1]) / 2 - .5, cys = (reg[2] + reg[3]) / 2 - .5;
    return { cx: (r[0] + r[2]) / 2 - cxs * vhW * W / H, cz: (r[1] + r[3]) / 2 - cys * vhW, vh: vhW };
  }

  /* --- room label DOM --- */
  const roomEl = $('room'), rn = $('rn'), rcap = $('rcap');
  let labelRoom = -1, roomDraw = 0, roomA = 0, curRect = [0, 0, 0, 0], rectInit = false;
  function setRoomLabel(i) {
    labelRoom = i; const R = ROOMS[i];
    rn.innerHTML = [...R.name].map((c, j) => `<span style="animation-delay:${j * 22}ms">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    rcap.textContent = `até ${R.cap} pessoas`;
    roomEl.classList.remove('snap'); void roomEl.offsetWidth; roomEl.classList.add('snap');
  }

  /* --- interaction: light follows cursor --- */
  const mouse = new THREE.Vector2(.5, .5), mT = new THREE.Vector2(.5, .5);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mT.set(e.clientX / W, e.clientY / H); }, { passive: true });

  /* --- loop --- */
  let nS = 1, last = performance.now(), t0 = -1, running = true, visible = true;
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), up = new THREE.Vector3();
  const photo = $('photo'), s2head = $('s2head'), hud = $('hud'), hint = $('hint');
  const proj = new THREE.Vector3();

  function update(dt, now) {
    const p = progress();
    if (!drag && !rdrag) { const n = Math.round(nOf(p)); targetN = n; setCounter(n); }
    const nT = nOf(p);
    // smoothed guests (slightly faster when far away)
    nS += (nT - nS) * (1 - Math.exp(-dt * (Math.abs(nT - nS) > 40 ? 4.5 : 7)));
    if (Math.abs(nT - nS) < .002) nS = nT;
    const n = nS, room = roomFor(Math.round(n));
    const L = layouts[room];

    // intro clock
    if (t0 < 0 && ready === 3) t0 = now;
    const ti = t0 < 0 ? 0 : Math.min(1, (now - t0) / 2200);
    U.uIntro.value = ti;

    // tables
    for (let k = 0; k < MAXT; k++) {
      const t = T[k], sl = L.slots[k];
      const seats = Math.min(10, Math.max(0, n - 10 * k));
      const ta = sl && seats > .001 ? 1 : 0;
      if (sl) { const f = 1 - Math.exp(-dt * (t.a < .02 ? 60 : 4.2)); t.x += (sl[0] - t.x) * f; t.z += (sl[1] - t.z) * f; }
      t.a += (ta - t.a) * (1 - Math.exp(-dt * 6)); if (Math.abs(ta - t.a) < .001) t.a = ta;
      tAttr.set([t.x, t.z, t.a, k], k * 4);
      for (let o = 0; o < 10; o++) {
        const i = k * 10 + o, st = Math.min(1, Math.max(0, seats - o));
        S[i] += (st - S[i]) * (1 - Math.exp(-dt * 12)); if (Math.abs(st - S[i]) < .001) S[i] = st;
        const sa = ORDER[o] * Math.PI / 5, dx = Math.sin(sa), dz = Math.cos(sa);
        sAttr.set([t.x + dx * SR, t.z + dz * SR, dx, dz], i * 4);
        s2Attr.set([S[i], i === 0 ? 1 : 0, t.a, o], i * 4);
      }
    }
    tA.needsUpdate = sA.needsUpdate = s2A.needsUpdate = true;
    // hero seat always present (it's the lunch plate)
    s2Attr[0] = 1; S[0] = 1;

    // room outline
    const showRoom = n >= 10.5 ? 1 : 0;
    roomA += (showRoom - roomA) * (1 - Math.exp(-dt * 4));
    if (!rectInit) { curRect = [...L.rect]; rectInit = true; }
    for (let i = 0; i < 4; i++) curRect[i] += (L.rect[i] - curRect[i]) * (1 - Math.exp(-dt * 5));
    if (n >= 10.5 && labelRoom !== room) { setRoomLabel(room); roomDraw = 0; }
    const full = Math.round(n) === L.R.cap;
    roomDraw = Math.min(1, roomDraw + dt * (full ? 1.6 : .9) * (n >= 10.5 ? 1 : 0));
    if (n < 10.5) { roomDraw = 0; labelRoom = -1; }
    U.uRoom.value.set(...curRect); U.uRoomA.value = roomA; U.uDraw.value = roomDraw;

    // framing
    const f = frameTarget(n, room);
    const k1 = 1 - Math.exp(-dt * 3.2);
    cam.cx += (f.cx - cam.cx) * k1; cam.cz += (f.cz - cam.cz) * k1; cam.lv += (Math.log(f.vh) - cam.lv) * k1;
    const introZoom = 1 + .28 * Math.pow(1 - ti, 3);
    const Vh = Math.exp(cam.lv) * introZoom;
    const fov0 = 24, h = Vh / 2 / fovT(fov0);
    const P0 = new THREE.Vector3(cam.cx, TH + h, cam.cz);

    // tilt into perspective (section 2)
    const tt = sstep(P_TILT0, P_TILT1, p);
    // gentle cursor parallax (top-down only)
    mouse.lerp(mT, 1 - Math.exp(-dt * 3));
    const par = (1 - tt) * Math.min(1, h / 3000);
    if (tt <= 0) {
      up.set(0, 0, -1); camera.up.copy(up); camera.fov = fov0;
      camera.position.copy(P0).add(v3.set((mouse.x - .5) * h * .05 * par, 0, (mouse.y - .5) * h * .05 * par));
      camera.lookAt(cam.cx, TH * (1 - Math.min(1, h / 3000)), cam.cz);
    } else {
      const S6 = layouts[2], rc = S6.rect;
      let P1, look;
      if (!portrait) { P1 = new THREE.Vector3(rc[0] - 60, 240, S6.aisleV); look = new THREE.Vector3(rc[2] - 600, 40, S6.aisleV); }
      else { P1 = new THREE.Vector3(S6.aisleX, 240, rc[3] + 60); look = new THREE.Vector3(S6.aisleX, 40, rc[1] + 600); }
      const e = tt < .5 ? 4 * tt * tt * tt : 1 - Math.pow(-2 * tt + 2, 3) / 2;
      const eh = sstep(.2, 1, tt), ehh = eh * eh * (3 - 2 * eh);
      camera.position.set(lerp(P0.x, P1.x, e), lerp(P0.y, P1.y, ehh), lerp(P0.z, P1.z, e));
      const et = sstep(.3, 1, tt);
      const cx0 = (rc[0] + rc[2]) / 2, cz0 = (rc[1] + rc[3]) / 2;
      const tx = lerp(lerp(cam.cx, cx0, sstep(0, .3, tt)), look.x, et), tz = lerp(lerp(cam.cz, cz0, sstep(0, .3, tt)), look.z, et);
      const ut = sstep(0, .8, tt);
      camera.up.set(0, ut, -(1 - ut)).normalize();
      camera.lookAt(tx, lerp(0, look.y, et), tz);
      camera.fov = lerp(fov0, portrait ? 64 : 50, e);
    }
    const camH = Math.max(10, camera.position.y);
    camera.near = Math.max(2, (camH - 100) * .75); camera.far = camH * 4 + 9000;
    U.uFogN.value = camH * 1.3 + 700; U.uFogF.value = camH * 1.3 + 5200;
    camera.updateProjectionMatrix();

    // light: cursor swings the "window"
    U.uL.value.set(.17 + (mouse.x - .5) * .16, .23 + (mouse.y - .5) * .12);
    PU.uMouse.value.copy(mouse);
    U.uPx.value = H * DPR / Vh * (tt > 0 ? 1 - tt * .9 : 1);
    U.uTime.value = now / 1000;
    U.uExpo.value = 1 + .5 * Math.pow(1 - ti, 2.2);
    U.uFog.value = sstep(.05, .6, tt);

    // photo crossfade + HUD tone
    const ph = sstep(.895, .955, p);
    photo.style.opacity = ph; photo.style.transform = `scale(${1.06 - .06 * ph})`;
    s2head.classList.toggle('on', ph > .6);
    hud.classList.toggle('dark', ph > .35); hud.classList.toggle('s2', tt > .15); dock.classList.toggle('on', tt > .15 || dockS2);
    hint.style.opacity = p > .02 ? 0 : 1;

    // room label at outline corner (projected)
    let lab = roomA > .5 && tt < .15 && labelRoom >= 0;
    if (lab) {
      proj.set(curRect[0], 0, curRect[1]).project(camera);
      const x = (proj.x * .5 + .5) * W, y = (-proj.y * .5 + .5) * H;
      lab = x > -40 && y > 84 && y < H * .62;
      const bx = Math.min(Math.max(x, 16), W - 360), by = y - 70;
      roomEl.style.transform = `translate(${bx}px,${by}px)`;
    }
    roomEl.classList.toggle('on', lab);
    roomEl.classList.toggle('full', full);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(.2, (now - last) / 1000); last = now;
    update(dt, now);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function setRun(v) { if (v === running) return; running = v; if (v) { last = performance.now(); requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => setRun(!document.hidden && visible));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRun(visible && !document.hidden); }).observe(stage);
  setCounter(1);
  requestAnimationFrame(frame);
  window.__E = { nOf, pOf, goN: (n) => goN(n) };
}
