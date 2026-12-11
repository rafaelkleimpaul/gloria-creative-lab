// Glória Liquid · cycle 2 — engine: one full-screen liquid sheet, two waters, three pools.
import { VERT, FRAG } from './shader.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- live hours (São Paulo) ---------- */
function hours() {
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  const parts = Object.fromEntries(f.formatToParts(new Date()).map(p => [p.type, p.value]));
  const sun = /dom/i.test(parts.weekday);
  const m = (+parts.hour % 24) * 60 + +parts.minute;
  const close = sun ? 14 * 60 + 45 : 14 * 60 + 15, closeTxt = sun ? '14h45' : '14h15';
  let s;
  if (m < 11 * 60) s = `abre hoje às 11h · até ${closeTxt}`;
  else if (m < close) s = `aberto agora · até ${closeTxt}`;
  else s = `hoje 11h–${closeTxt} · encerrado`;
  $$('[data-hours]').forEach(e => (e.textContent = s));
}
hours(); setInterval(hours, 60000);

/* ---------- springs ---------- */
let snapAll = true;
class S { constructor(v) { this.x = v; this.v = 0; this.t = v; }
  step(dt, k = 120, c = 16) { if (reduce || snapAll) { this.x = this.t; this.v = 0; return this.x; }
    const n = Math.ceil(dt / .006), h = dt / n;
    for (let i = 0; i < n; i++) { const a = k * (this.t - this.x) - c * this.v; this.v += a * h; this.x += this.v * h; }
    return this.x; } }

/* ---------- state ---------- */
let W = innerWidth, H = innerHeight, U = Math.min(W, H), mobile = W < 760;
let base = 1;                 // start at night: celebrar (vinho)
const front = { cx: 0, cy: 0, R: new S(0), on: false, to: 0 };
let split = 0;
const mouse = { x: W * .5, y: H * .5 };
const handle = { drag: false, x: new S(0), y: new S(0), moved: 0, sx: 0, sy: 0 };
const blobs = Array.from({ length: 6 }, () => ({ x: new S(0), y: new S(0), r: new S(0) }));
const rip = []; let ripI = 0;
const lens = [0, 1, 2].map(() => ({ x: 0, y: 0, r: 0, hov: new S(0) }));
let dive = { idx: -1, a: new S(0) };
let intro = new S(0); intro.t = 1;
let t0 = performance.now(), time = 0, visual = -1;

// the drop lives fully on screen, bottom-right (desktop) / right, above the dock (mobile)
// the handle is a meniscus: the sheet bulges in from the right edge (centre a little inside the screen)
function anchor() { return mobile ? { x: W - 22, y: H * .585 } : { x: W - 30, y: H - 132 }; }
function dropR() { return mobile ? 40 : 52; }
function layoutLenses() {
  if (mobile) {
    const rs = Math.min(W * .4, H * .2);
    lens[0].r = rs; lens[0].x = W * .54; lens[0].y = H * .5;
    lens[1].r = rs * Math.sqrt(140 / 550); lens[1].x = W * .26; lens[1].y = H * .77;
    lens[2].r = rs * Math.sqrt(150 / 550); lens[2].x = W * .74; lens[2].y = H * .79;
  } else {
    const rs = Math.min(H * .3, W * .19);
    lens[0].r = rs; lens[0].x = W * .575; lens[0].y = H * .55;
    lens[1].r = rs * Math.sqrt(140 / 550); lens[1].x = W * .24; lens[1].y = H * .7;
    lens[2].r = rs * Math.sqrt(150 / 550); lens[2].x = W * .875; lens[2].y = H * .27;
  }
  $$('.lens').forEach((b, i) => { const L = lens[i]; b.style.cssText = `left:${L.x - L.r}px;top:${L.y - L.r}px;width:${L.r * 2}px;height:${L.r * 2}px`; });
}
function ripple(x, y, a) { rip[ripI] = [x, y, time, a]; ripI = (ripI + 1) % 12; }

/* ---------- DOM state ---------- */
function setVisual(v) {
  if (v === visual) return; visual = v;
  body.dataset.state = v ? 'night' : 'day';
  $$('[data-copy]').forEach(el => { const on = (el.dataset.copy === 'night') === !!v; el.toggleAttribute('inert', !on); el.setAttribute('aria-hidden', on ? 'false' : 'true'); });
  $('#handle').setAttribute('aria-label', v ? 'trocar para almoçar' : 'trocar para celebrar');
  $('#handle .hl-to').textContent = v ? 'almoçar' : 'celebrar';
  $('#handle .hl-sub').textContent = v ? 'água clara · buffet do dia' : 'noite · três salões';
  $$('.drop-nav [data-go]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.go === 'night') === !!v ? 'true' : 'false'));
  moveDrop();
}
function moveDrop() {
  const nav = $('.drop-nav'), drop = $('.drop', nav), btn = $(`[data-go="${visual ? 'night' : 'day'}"]`, nav);
  if (!btn) return;
  const nb = nav.getBoundingClientRect(), bb = btn.getBoundingClientRect();
  const L = bb.left - nb.left, Wd = bb.width, prevL = parseFloat(drop.dataset.l || L), prevW = parseFloat(drop.dataset.w || Wd);
  drop.dataset.l = L; drop.dataset.w = Wd;
  const mid = { left: Math.min(prevL, L) + 'px', width: Math.max(prevL + prevW, L + Wd) - Math.min(prevL, L) + 'px' };
  drop.animate([{ left: prevL + 'px', width: prevW + 'px' }, mid, { left: L + 'px', width: Wd + 'px' }],
    { duration: reduce ? 0 : 720, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
}

function flood(x, y) {
  if (front.on || split > .05) return;
  front.on = true; front.to = 1 - base; front.cx = x; front.cy = y;
  front.R.x = dropR(); front.R.v = 0; front.R.t = Math.hypot(W, H) * 1.3;
  ripple(x, y, 9);
}
function goState(v) {
  if (split > .05) { scrollTo({ top: v === 1 ? innerHeight * 1.9 : 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
  if (front.on || v === base) return;
  const a = anchor(); flood(a.x, a.y);
}

/* ---------- WebGL ---------- */
const cv = $('#gl');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let prog, U_ = {}, tex = {};
const ok = () => !!prog;
const TEX = ['tDay', 'tNight', 'tText', 'tEnv', 'tS0', 'tS1', 'tS2'];
function setupGL() {
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
  const v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG); if (!v || !f) return false;
  prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); prog = null; return false; }
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(prog, i).name.replace('[0]', ''); U_[nm] = gl.getUniformLocation(prog, nm); }
  TEX.forEach((k, i) => { tex[k] = { unit: i, sz: [1, 1] }; gl.uniform1i(U_[k], i); blank(k); });
  return true;
}
function bindTex(k, src, mip = true) {
  const t = tex[k]; if (!t.t) t.t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + t.unit); gl.bindTexture(gl.TEXTURE_2D, t.t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); t.sz = [src.width, src.height];
  const wrap = k === 'tEnv' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}
function blank(k) {
  const t = tex[k]; t.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + t.unit); gl.bindTexture(gl.TEXTURE_2D, t.t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(k === 'tDay' ? [200, 206, 210, 255] : k === 'tText' ? [0, 0, 0, 255] : [40, 8, 18, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
}
const load = src => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

/* the giant word lives UNDER the liquid (R = almoço, G = celebrar), mipmapped for a soft halo */
const tc = document.createElement('canvas'), tx = tc.getContext('2d');
function drawText() {
  if (!ok()) return;
  const sc = Math.min(1.75, devicePixelRatio || 1, 2048 / Math.max(W, H));
  tc.width = Math.round(W * sc); tc.height = Math.round(H * sc);
  tx.setTransform(sc, 0, 0, sc, 0, 0); tx.fillStyle = '#000'; tx.fillRect(0, 0, W, H);
  tx.globalCompositeOperation = 'lighter'; tx.textBaseline = 'middle'; tx.textAlign = 'center';
  const word = (w, wt, frac, y, col) => {
    tx.font = `${wt} 100px Sora`; tx.letterSpacing = '-4.5px'; const m = tx.measureText(w).width;
    const size = Math.min((W * frac) / m * 100, H * (mobile ? .2 : .36));
    tx.font = `${wt} ${size}px Sora`; tx.letterSpacing = `${-size * .045}px`; tx.fillStyle = col; tx.fillText(w, W / 2, y);
  };
  const y = mobile ? H * .38 : H * .47;
  word('almoço', 300, mobile ? .92 : .84, y, '#f00');
  word('celebrar', 600, mobile ? .94 : .9, y, '#0f0');
  tx.globalCompositeOperation = 'source-over';
  bindTex('tText', tc, true);
}

function resize() {
  W = innerWidth; H = innerHeight; U = Math.min(W, H); mobile = W < 760;
  layoutLenses();
  if (!ok()) return;
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.dataset.dpr = dpr;
  gl.viewport(0, 0, cv.width, cv.height);
  drawText(); moveDrop();
}

/* ---------- choreography ---------- */
function targets(dt) {
  const e = sstep(.22, .82, split);
  const I = intro.x;
  // three pools condense from the sheet as it drains
  for (let i = 0; i < 3; i++) {
    const L = lens[i], b = blobs[i];
    let lx = L.x + Math.sin(time * .5 + i * 2) * L.r * .03, ly = L.y + Math.cos(time * .4 + i) * L.r * .03, lr = L.r * (1 + .06 * L.hov.x);
    if (dive.idx >= 0) {
      const a = dive.a.x;
      if (i === dive.idx) { lx = lerp(lx, W / 2, a); ly = lerp(ly, H / 2, a); lr = lerp(lr, Math.hypot(W, H) * .62, a); } else lr *= 1 - a;
    }
    b.x.t = lx; b.y.t = ly; b.r.t = lr * e;
    b.x.step(dt, 90, 11); b.y.step(dt, 90, 11); b.r.step(dt, 70, 8);
  }
  // handle: anchored meniscus + pulled drop + neck
  const A = anchor(), r0 = dropR(), ab = blobs[3], hb = blobs[4], nb = blobs[5];
  const hide = (1 - sstep(0, .12, split)) * I * (front.on ? 0 : 1);
  if (!handle.drag) { handle.x.t = A.x; handle.y.t = A.y - (reduce ? 0 : Math.sin(time * 1.3) * 3); }
  handle.x.step(dt, handle.drag ? 260 : 70, handle.drag ? 28 : 6); handle.y.step(dt, handle.drag ? 260 : 70, handle.drag ? 28 : 6);
  const dist = Math.hypot(handle.x.x - A.x, handle.y.x - A.y);
  ab.x.t = A.x + r0 * .55; ab.y.t = A.y; ab.r.t = r0 * 1.25 * hide; // root of the bulge, half off-screen
  hb.x.t = handle.x.x; hb.y.t = handle.y.x; hb.r.t = r0 * (1 + Math.min(.6, dist / 520)) * hide; // the pulled drop swells: more of the other water
  const rest = Math.max(0, 1 - dist / 90); // at rest the neck lies along the edge: the bulge is a lobe of the sheet, not a ball
  nb.x.t = lerp((handle.x.x + A.x) / 2, W + r0 * .15, rest); nb.y.t = lerp((handle.y.x + A.y) / 2, A.y - r0 * 1.3, rest); nb.r.t = Math.max(0, r0 * .62 - dist * .035 + rest * r0 * .35) * hide;
  for (const b of [ab, hb, nb]) { b.x.step(dt, 400, 40); b.y.step(dt, 400, 40); b.r.step(dt, 140, 13); }
  const he = $('#handle'); he.style.transform = `translate(${hb.x.x - 44}px,${hb.y.x - 44}px)`;
  body.classList.toggle('handle-off', hide < .5);
}

/* ---------- loop ---------- */
let raf = 0, last = performance.now(), running = true;
const uB = new Float32Array(24), uR = new Float32Array(48);
const LF = new Float32Array([0, -.02, 1.0, 0, 0, .02, 1.05, 0, 0, .04, 1.0, 0]);
function frame(now) {
  raf = 0;
  const dt = Math.min(.1, (now - last) / 1000); last = now; time = reduce ? 0 : (now - t0) / 1000;
  if (!snapAll) intro.step(dt, 30, 7);
  const sy = scrollY, vh = innerHeight;
  split = clamp((sy - vh * .05) / (vh * 1.75), 0, 1);
  const diag = Math.hypot(W, H);
  let R = 0, showN = 1 - base, fc = { x: front.cx, y: front.cy };
  if (front.on) {
    R = front.R.step(dt, 3.4, 2.7);
    if (R > diag * 1.2) { base = front.to; front.on = false; front.R.x = 0; R = 0; }
  }
  // scrolling while in almoço: a wine tide comes up from below
  const scrollR = base === 0 ? sstep(.03, .42, split) * diag * 1.35 : 0;
  if (scrollR > R) { R = scrollR; showN = 1; fc = { x: W * .5, y: H + 40 }; if (front.on && front.to === 0) front.on = false; }
  const nightVisual = base === 1 ? !(front.on && front.to === 0 && R > diag * .45) : (R > diag * .5);
  setVisual(nightVisual ? 1 : 0);
  body.style.setProperty('--split', split.toFixed(3));
  const ft = $('#contato').getBoundingClientRect().top; body.style.setProperty('--out', clamp((vh - ft) / (vh * .5), 0, 1).toFixed(3));
  body.classList.toggle('in-saloes', split > .8);
  if (dive.idx >= 0 && split < .75) closeDive();
  dive.a.step(dt, 60, 13);
  lens.forEach(L => L.hov.step(dt, 120, 10));
  targets(dt); snapAll = false;
  if (!ok()) { schedule(); return; }
  for (let i = 0; i < 6; i++) { const b = blobs[i]; uB[i * 4] = b.x.x; uB[i * 4 + 1] = b.y.x; uB[i * 4 + 2] = Math.max(0, b.r.x); }
  for (let i = 0; i < 12; i++) { const r = rip[i]; if (r) uR.set(r, i * 4); }
  const film = (1 - sstep(.18, .7, split)) * sstep(0, .5, intro.x);
  gl.uniform2f(U_.uView, W, H); gl.uniform1f(U_.uDpr, +cv.dataset.dpr || 1); gl.uniform1f(U_.uTime, time);
  gl.uniform4fv(U_.uB, uB); gl.uniform4fv(U_.uRip, uR); gl.uniform4fv(U_.uLF, LF);
  gl.uniform1f(U_.uK, lerp(40, U * .03, split)); gl.uniform1f(U_.uW, lerp(mobile ? 22 : 30, mobile ? 14 : 18, sstep(.2, .7, split)));
  gl.uniform1f(U_.uHW, mobile ? 18 : 24); gl.uniform1f(U_.uPull, Math.min(1, Math.hypot(handle.x.x - anchor().x, handle.y.x - anchor().y) / 160));
  gl.uniform1f(U_.uFilm, film); gl.uniform1f(U_.uAmp, mobile ? 12 : 17);
  gl.uniform1f(U_.uRefr, (mobile ? 40 : 55) * lerp(1, .38, sstep(.35, .8, split)));
  gl.uniform4f(U_.uFront, fc.x, fc.y, R, showN); gl.uniform1f(U_.uBase, base);
  gl.uniform1f(U_.uLensMix, sstep(.45, .85, split));
  gl.uniform1f(U_.uDive, dive.a.x); gl.uniform1f(U_.uDiveIdx, dive.idx);
  gl.uniform1f(U_.uTextA, sstep(.1, .8, intro.x) * (1 - sstep(.2, .5, split)));
  gl.uniform1f(U_.uIntro, intro.x); gl.uniform1f(U_.uMob, mobile ? 1 : 0);
  gl.uniform2f(U_.uPar, (mouse.x / W - .5) * -U * .02, (mouse.y / H - .5) * -U * .015);
  for (const k of ['Day', 'Night', 'S0', 'S1', 'S2']) gl.uniform2f(U_[`u${k}Sz`], ...tex['t' + k].sz);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  schedule();
}
function schedule() { if (running && !raf) raf = requestAnimationFrame(frame); }
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); schedule(); } });
new IntersectionObserver(([e]) => { running = !(e.intersectionRatio > .98) && !document.hidden; if (running) { last = performance.now(); schedule(); } }, { threshold: [0, .98, 1] }).observe($('#contato'));

/* ---------- input ---------- */
let lastRip = { x: 0, y: 0, t: 0 };
addEventListener('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (handle.drag) { handle.x.t = e.clientX; handle.y.t = e.clientY; handle.moved = Math.max(handle.moved, Math.hypot(e.clientX - handle.sx, e.clientY - handle.sy)); }
  const d = Math.hypot(e.clientX - lastRip.x, e.clientY - lastRip.y);
  if (!reduce && d > 60 && time - lastRip.t > .12) { ripple(e.clientX, e.clientY, Math.min(5, 1.5 + d * .02)); lastRip = { x: e.clientX, y: e.clientY, t: time }; }
}, { passive: true });
addEventListener('pointerdown', e => { if (!reduce && (e.target === document.documentElement || e.target === body || e.target.closest('#hero') && !e.target.closest('a,button'))) ripple(e.clientX, e.clientY, 6); }, { passive: true });
const hEl = $('#handle');
hEl.addEventListener('pointerdown', e => { handle.drag = true; handle.moved = 0; handle.sx = e.clientX; handle.sy = e.clientY; hEl.setPointerCapture(e.pointerId); body.classList.add('dragging'); e.preventDefault(); });
const endDrag = e => {
  if (!handle.drag) return; handle.drag = false; body.classList.remove('dragging');
  const A = anchor(), pull = Math.hypot(A.x - e.clientX, A.y - e.clientY);
  if (handle.moved < 6 || pull > Math.min(W, H) * .16) flood(clamp(e.clientX, 0, W), clamp(e.clientY, 0, H));
  else ripple(e.clientX, e.clientY, 6);
};
hEl.addEventListener('pointerup', endDrag); hEl.addEventListener('pointercancel', endDrag);
hEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goState(visual ? 0 : 1); } });
$$('[data-go]').forEach(b => b.addEventListener('click', e => { if (b.tagName === 'A') e.preventDefault(); goState(b.dataset.go === 'night' ? 1 : 0); }));

/* ---------- pools: hover swell, click = dive ---------- */
const SAL = [
  { n: 'salão social', c: 'até 550 pessoas', w: 'Salão Social', d: 'O maior e mais tradicional. Diferentes layouts — centenas de casamentos, formaturas e festas corporativas. Um dos mais conhecidos locais de eventos de Joinville.' },
  { n: 'salão nobre', c: 'até 140 pessoas', w: 'Salão Nobre', d: 'Eventos sociais e corporativos, com requinte e praticidade.' },
  { n: 'verde & branco', c: 'até 150 convidados', w: 'Salão Verde & Branco', d: 'Aconchegante e prático. Cardápios já elaborados para almoço ou jantar; equipe de maîtres, garçons, recepcionistas e decoração.' },
];
const dv = $('#dive');
function openDive(i) {
  dive.idx = i; dive.a.t = 1; const s = SAL[i];
  $('.dv-name', dv).textContent = s.n; $('.dv-cap', dv).textContent = s.c; $('.dv-desc', dv).textContent = s.d;
  $('.dv-wa', dv).href = 'https://wa.me/5547996382552?text=' + encodeURIComponent(`Olá! Gostaria de pedir um orçamento para um evento no ${s.w}.`);
  dv.hidden = false; body.classList.add('diving'); ripple(lens[i].x, lens[i].y, 10);
  requestAnimationFrame(() => dv.classList.add('on')); setTimeout(() => $('.dv-close', dv).focus(), 50);
}
function closeDive() {
  if (dive.idx < 0) return; const i = dive.idx; dive.a.t = 0; dv.classList.remove('on'); body.classList.remove('diving');
  setTimeout(() => { if (dive.a.t === 0) { dv.hidden = true; dive.idx = -1; } }, reduce ? 0 : 700);
  $$('.lens')[i]?.focus({ preventScroll: true });
}
$$('.lens').forEach((b, i) => {
  b.addEventListener('pointerenter', () => { lens[i].hov.t = 1; ripple(lens[i].x, lens[i].y - lens[i].r, 5); });
  b.addEventListener('pointerleave', () => (lens[i].hov.t = 0));
  b.addEventListener('focus', () => (lens[i].hov.t = 1)); b.addEventListener('blur', () => (lens[i].hov.t = 0));
  b.addEventListener('click', () => openDive(i));
});
$('.dv-close').addEventListener('click', closeDive);
addEventListener('keydown', e => { if (e.key === 'Escape') closeDive(); });

/* ---------- boot ---------- */
addEventListener('resize', resize);
const glOK = setupGL();
if (!glOK) body.classList.add('static', 'no-gl');
else if (reduce) body.classList.add('reduced');
resize(); setVisual(base);
if (glOK) {
  Promise.all([load('../media/lustre_night.webp'), load('../media/h010.webp'), document.fonts.load('300 100px Sora'), document.fonts.load('600 100px Sora')]).then(([n, d]) => {
    bindTex('tNight', n); bindTex('tDay', d); drawText(); body.classList.add('ready');
    t0 = performance.now(); intro.x = reduce ? 1 : 0;
    if (!reduce) { const A = anchor(); ripple(W / 2, H * .47, 12); setTimeout(() => ripple(A.x, A.y, 6), 900); }
    load('../media/tex_bokeh_lustre.webp').then(i => bindTex('tEnv', i));
    const lazy = () => ['../media/orig/socialC.webp', '../media/orig/nobreB.webp', '../media/orig/vbB.webp'].forEach((s, i) => load(s).then(im => bindTex('tS' + i, im)));
    setTimeout(lazy, 900);
  }).catch(e => { console.warn(e); body.classList.add('static', 'no-gl'); });
}
schedule();
