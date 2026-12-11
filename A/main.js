// Glória Immersive · "A luz sobre a mesa" — concept A
import * as THREE from '../vendor/three.module.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eout = t => 1 - Math.pow(1 - t, 4);
const root = document.documentElement, body = document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ------------------------------------------------------------ hours (São Paulo time) */
function spNow() {
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const parts = Object.fromEntries(f.formatToParts(new Date()).map(p => [p.type, p.value]));
  const wd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].findIndex(d => parts.weekday.toLowerCase().startsWith(d));
  return { wd, min: +parts.hour * 60 + +parts.minute };
}
function hoursInfo() {
  const { wd, min } = spNow();
  const close = wd === 0 ? 14 * 60 + 45 : 14 * 60 + 15, open = 11 * 60;
  const closeTxt = wd === 0 ? '14h45' : '14h15';
  const fmt = m => { const h = Math.floor(m / 60), mm = m % 60; return h ? `${h}h${mm ? String(mm).padStart(2, '0') : ''}` : `${mm} min`; };
  const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  let state, big, sub, chip;
  if (min < open) { state = 'soon'; big = 'Hoje'; sub = `Abre às <b>11h</b> · em ${fmt(open - min)} · até ${closeTxt}`; chip = `abre em ${fmt(open - min)}`; }
  else if (min < close) { state = 'open'; big = 'Aberto'; sub = `Buffet servido até <b>${closeTxt}</b> · faltam ${fmt(close - min)}`; chip = `aberto · faltam ${fmt(close - min)}`; }
  else { state = 'closed'; const tw = wd === 6 ? 0 : wd + 1; big = 'Amanhã'; sub = `Hoje o almoço já encerrou. Amanhã: <b>11h–${tw === 0 ? '14h45' : '14h15'}</b>`; chip = 'encerrado · amanhã 11h'; }
  return { wd, state, big, sub, chip, hours: `11h–${closeTxt}`, date };
}
function paintHours() {
  const h = hoursInfo();
  body.classList.toggle('is-open', h.state === 'open');
  $$('[data-hours]').forEach(e => e.textContent = h.hours);
  $$('[data-status]').forEach(e => e.textContent = h.chip);
  $('[data-big]').textContent = h.big;
  $('[data-sub]').innerHTML = h.sub;
  $('[data-date]').textContent = h.date;
  $$('.hours li').forEach(li => li.classList.toggle('on', (li.dataset.day === 'su') === (h.wd === 0)));
}
paintHours(); setInterval(paintHours, 30000);

/* ------------------------------------------------------------ celebrar dialog */
const dlg = $('#celebrar');
$$('[data-open-celebrar]').forEach(b => b.addEventListener('click', () => dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '')));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ------------------------------------------------------------ smooth scroll (no hijack) */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: true });
  if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

/* ------------------------------------------------------------ scroll state */
const tgt = { p: 0, hp: 0 }, st = { p: 0, hp: 0 };
let outActive = false;
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom bottom', onUpdate: s => tgt.p = s.progress });
  ScrollTrigger.create({ trigger: '#almoco', start: 'top top', end: 'bottom bottom', onUpdate: s => tgt.hp = s.progress });
  ScrollTrigger.create({ trigger: '#contato', start: 'top top', onToggle: s => outActive = s.isActive });
  ScrollTrigger.create({ trigger: '#almoco', start: 'top 60%', end: 'bottom top', onToggle: s => $('[data-j="almoco"]').classList.toggle('on', s.isActive) });
}

/* ------------------------------------------------------------ WebGL */
function hasGL() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }
if (reduce || !hasGL()) { root.classList.add('no-gl'); body.classList.remove('is-loading'); }
else Promise.resolve().then(start);

async function start() {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x07090a, 1);
  const maxPR = Math.min(devicePixelRatio || 1, 1.75);
  let pr = maxPR;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loader = new THREE.TextureLoader();
  const tex = (url, mip = true) => new Promise((res, rej) => loader.load(url, t => {
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip;
    t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; res(t);
  }, undefined, rej));

  // giant word lives in a canvas texture so it can sit BETWEEN photo layers and receive light
  const tc = document.createElement('canvas'), tctx = tc.getContext('2d');
  const txt = new THREE.CanvasTexture(tc);
  txt.colorSpace = THREE.NoColorSpace; txt.generateMipmaps = true; txt.minFilter = THREE.LinearMipmapLinearFilter;

  const U = {
    uPhoto: { value: null }, uNrm: { value: null }, uMsk: { value: null }, uTxt: { value: txt }, uHall: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uIntro: { value: 0 }, uP: { value: 0 }, uHP: { value: 0 },
    uLight: { value: new THREE.Vector3(-.3, .1, .42) }, uLI: { value: 0 }, uCam: { value: new THREE.Vector4(.5, .7, 1, 0) },
    uWord: { value: new THREE.Vector4(1, 0, 1, 0) }, uIris: { value: new THREE.Vector4(0, 0, 0, 0) }, uHallOn: { value: 0 },
    uPar: { value: new THREE.Vector2() }, uMob: { value: 0 }
  };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  let W = 1, H = 1, A = 1, mob = false, layout = {};
  function drawWord() {
    const tpr = Math.min(pr, 1.5), cw = Math.min(2048, Math.round(W * tpr)), ch = Math.round(cw * H / W);
    tc.width = cw; tc.height = ch;
    tctx.fillStyle = '#000'; tctx.fillRect(0, 0, cw, ch); tctx.fillStyle = '#fff'; tctx.textBaseline = 'alphabetic'; tctx.textAlign = 'center';
    const lines = mob ? ['GLÓ', 'RIA'] : ['GLÓRIA'];
    const font = f => `800 condensed ${f}px Anybody`;
    if ('fontStretch' in tctx) tctx.fontStretch = 'condensed';
    tctx.font = font(100);
    const m = tctx.measureText('GLRI'), capH = m.actualBoundingBoxAscent / 100, wEm = Math.max(...lines.map(l => tctx.measureText(l).width)) / 100;
    const targetW = cw * (mob ? .9 : .88), maxCap = ch * (mob ? .245 : .4);
    let f = Math.min(targetW / wEm, maxCap / capH);
    tctx.font = font(f);
    const sx = clamp(targetW / (wEm * f), 1, 1.08);
    const base0 = mob ? ch * .115 + capH * f : ch * .57, gap = capH * f * 1.1;
    lines.forEach((l, i) => { tctx.save(); tctx.translate(cw / 2, base0 + i * gap); tctx.scale(sx, 1); tctx.fillText(l, 0, 0); tctx.restore(); });
    txt.needsUpdate = true;
  }
  function resize() {
    W = innerWidth; H = innerHeight; A = W / H; mob = A < .8;
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    U.uRes.value.set(W * pr, H * pr); U.uMob.value = mob ? 1 : 0;
    // photo framing: [cx, cy, scale] ; bird top (v=.80) placed at a fixed screen height
    if (mob) layout = { sc: .64, cx: .43, cy: .80 + .08 / .64, lz: .34, focus: [.28, .24] };
    else { const sc = clamp(A / 1.5 * .94, .98, 1.25); layout = { sc, cx: .56 - .03 * A / (sc * 1.5), cy: .80 - .035 / sc, lz: .44, focus: [.28, .24] }; }
    drawWord();
  }
  await document.fonts.load('800 100px Anybody').catch(() => {});
  resize(); addEventListener('resize', resize);

  // ---------- pointer / light
  const ptr = { x: .12, y: .06, has: false, t: 0 }, light = { x: -.6, y: -.25 };
  const toP = (cx, cy) => [(cx / W - .5) * A, .5 - cy / H];
  const cursor = $('.cursor'), hint = $('[data-hint]');
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    [ptr.x, ptr.y] = toP(e.clientX, e.clientY); ptr.has = true; ptr.t = performance.now();
    if (finePointer) { root.classList.add('has-cursor'); cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; hint.style.left = e.clientX + 'px'; hint.style.top = (e.clientY + 34) + 'px'; }
  }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { [ptr.x, ptr.y] = toP(e.clientX, e.clientY); ptr.has = true; ptr.t = performance.now(); askTilt(); } }, { passive: true });
  $$('a,button').forEach(a => { a.addEventListener('pointerenter', () => cursor.classList.add('hot')); a.addEventListener('pointerleave', () => cursor.classList.remove('hot')); });
  let tilt = null;
  function onTilt(e) { if (e.gamma == null) return; tilt = [clamp(e.gamma / 35, -1, 1), clamp((e.beta - 45) / 35, -1, 1)]; }
  let asked = false;
  function askTilt() {
    if (asked) return; asked = true;
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then(r => r === 'granted' && addEventListener('deviceorientation', onTilt)).catch(() => {});
  }
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') addEventListener('deviceorientation', onTilt);

  // ---------- textures: hero first, hall lazily
  const [photo, nrm, msk] = await Promise.all([tex('../media/h034.webp'), tex('assets/n.webp'), tex('assets/m.webp')]);
  U.uPhoto.value = photo; U.uNrm.value = nrm; U.uMsk.value = msk;
  const loadHall = () => { if (U.uHall.value) return; U.uHall.value = photo; tex('../media/h001.webp').then(t => { U.uHall.value = t; U.uHallOn.value = 1; }); };
  setTimeout(loadHall, 1800); addEventListener('scroll', loadHall, { once: true, passive: true });

  // ---------- DOM refs synced to the scene
  const heroUI = $('[data-hero-ui]'), vp = $('[data-vp]'), room = $('[data-room]');
  const walls = $$('.room__wall', room), ceil = $('.room__ceil'), floor = $('.room__floor');
  const t0 = performance.now();
  requestAnimationFrame(() => body.classList.remove('is-loading'));

  let running = true, raf = 0, last = t0, acc = 0, n = 0;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); loop(last); } });

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    // frame-time based resolution scaling (never below 1 css px)
    acc += dt; n++; if (n === 40) { const avg = acc / n; if (avg > .03 && pr > 1) { pr = Math.max(1, pr - .25); resize(); } acc = 0; n = 0; }

    st.p = lerp(st.p, tgt.p, 1 - Math.pow(.0009, dt)); st.hp = lerp(st.hp, tgt.hp, 1 - Math.pow(.0009, dt));
    const p = st.p, hp = st.hp, L = layout;

    // ---- intro: filament warms up, light sweeps in from the dark
    const intro = clamp(t / 1.6), ie = eout(intro);
    const flick = t < .5 ? (.55 + .45 * Math.sin(t * 61) * Math.sin(t * 23)) * sstep(0, .5, t) : 1;
    // ---- light target: cursor, else autonomous drift (touch: tilt or drift)
    const idle = !ptr.has || (now - ptr.t > 4200 && !finePointer);
    let lx, ly;
    const rest = mob ? [-.06, .02] : [-.24, .08];
    if (tilt) { lx = rest[0] + tilt[0] * .32; ly = rest[1] - tilt[1] * .25; }
    else if (idle) { lx = rest[0] + Math.sin(t * .62) * (mob ? .2 : .38) + Math.sin(t * .21) * .08; ly = rest[1] + Math.sin(t * .47 + 1.3) * .16; }
    else { lx = ptr.x; ly = ptr.y; }
    // intro sweep: from low-left darkness to rest
    lx = lerp(mob ? -.5 : -.95, lx, ie); ly = lerp(-.45, ly, ie);
    const k = 1 - Math.pow(.02, dt);
    light.x = lerp(light.x, lx, k); light.y = lerp(light.y, ly, k);
    const breathe = 1 + .035 * Math.sin(t * 2.1) * Math.sin(t * .7);

    // ---- scroll choreography (hero p: 0→1)
    const dive = eio(clamp(p / .6)), iris = eio(sstep(.08, .8, p)), hallIn = sstep(.3, .8, p);
    const zoom = 1 + dive * .9;
    const fx = lerp(L.cx, L.focus[0], dive * .85), fy = lerp(L.cy, L.focus[1], dive * .85);
    U.uCam.value.set(fx, fy, L.sc * zoom, 0);
    U.uLight.value.set(light.x * (1 - dive * .4), light.y * (1 - dive * .4), L.lz + dive * .1);
    U.uLI.value = ie * flick * breathe * (1 - dive * .45) * (1 + (1 - ie) * .4);
    U.uIntro.value = ie; U.uTime.value = t; U.uP.value = p; U.uHP.value = hp;
    // word flies past the camera
    const wz = 1 + Math.pow(dive, 1.6) * 2.6;
    U.uWord.value.set(wz, -dive * .5, 1 - sstep(.04, .22, p), dive * 4.5);
    // iris = the oval platter, rotated like the dish, opening onto the hall
    const pcx = (.31 - fx) * L.sc * zoom * 1.5, pcy = (.27 - fy) * L.sc * zoom;
    const irisS = Math.pow(iris, 1.2) * (mob ? 5.5 : 4.2);
    U.uIris.value.set(pcx * (1 - iris), pcy * (1 - iris), irisS, -.16 * (1 - iris));
    U.uPar.value.set(lerp(U.uPar.value.x, ptr.has ? ptr.x / A * 2 : Math.sin(t * .2) * .4, .04), lerp(U.uPar.value.y, ptr.has ? ptr.y * 2 : 0, .04));

    // ---- DOM sync
    const ui = 1 - sstep(0, .1, p);
    heroUI.style.opacity = ui; heroUI.style.visibility = ui < .01 ? 'hidden' : 'visible';
    hint.style.opacity = finePointer && ptr.has && t < 10 && p < .02 ? .9 : 0;
    // section 2: UI enters the hall, aligned to the vanishing point, arriving with the dolly
    const arrive = sstep(.0, .2, hp) * hallIn;
    vp.style.opacity = sstep(.01, .11, hp);
    vp.style.transform = `translate(-50%,-50%) scale(${lerp(.5, 1, eout(sstep(.0, .2, hp)))})`;
    walls.forEach((w, i) => { const a = sstep(.05 + i * .04, .22 + i * .04, hp); w.style.opacity = a; w.style.setProperty('--z', `${lerp(-900, 0, eout(a))}px`); });
    const a2 = sstep(.1, .3, hp); ceil.style.opacity = a2 * .9; ceil.style.setProperty('--z', `${lerp(-700, 0, eout(a2))}px`);
    floor.style.opacity = a2; floor.style.setProperty('--z', `${lerp(-1200, 0, eout(a2))}px`);
    room.style.visibility = arrive > 0 || hp > 0 ? 'visible' : 'hidden';

    renderer.render(scene, cam);
  }
  function loop(now) { if (!running) return; if (!outActive || n % 6 === 0) frame(now); else { last = now; n = (n + 1) % 40; } raf = requestAnimationFrame(loop); }
  loop(performance.now());
}

/* ============================================================ shaders */
const VERT = /* glsl */`
in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const FRAG = /* glsl */`
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uPhoto, uNrm, uMsk, uTxt, uHall;
uniform vec2 uRes, uPar; uniform float uTime, uIntro, uP, uHP, uLI, uHallOn, uMob;
uniform vec3 uLight; uniform vec4 uCam, uWord, uIris;

const vec3 TUNG = vec3(1.0, .58, .28);
const vec3 INK  = vec3(.0021, .0028, .0034);
float A;

vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec2 ph(vec2 q){ return vec2(q.x / (uCam.z * 1.5), q.y / uCam.z) + uCam.xy; }
vec2 wuv(vec2 q){ vec2 s = q / vec2(A, 1.); s.y -= uWord.y; return s / uWord.x + .5; }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
float inPh(vec2 u){ return step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.); }

// ---------------------------------------------------------------- hero: relit photograph + word between layers
vec3 hero(vec2 p){
  vec2 u = ph(p);
  float edge = smoothstep(0., .07, u.x) * smoothstep(1., .93, u.x) * smoothstep(0., .05, u.y) * smoothstep(1., .82, u.y);
  vec3 alb = lin(texture(uPhoto, u).rgb);
  alb = mix(vec3(dot(alb, vec3(.2126,.7152,.0722))), alb, 1.12);           // a touch richer
  vec4 nm = texture(uNrm, u);
  vec3 N = vec3(nm.xy * 2. - 1., 0.); N.xy *= 1.15 * (1. - smoothstep(.0, .35, uP) * .7); N.z = sqrt(max(1. - dot(N.xy, N.xy), .05)); N = normalize(N);
  float h = nm.b * .11;
  vec3 mk = texture(uMsk, u).rgb; float occ = mk.r * edge, gloss = mk.g, food = mk.b;

  vec3 P = vec3(p, h);
  vec3 Lv = uLight - P; float d = length(Lv); vec3 Ld = Lv / d;
  float att = uLI * 1.25 / (1. + d * d * 11.);
  float ndl = dot(N, Ld), diff = max(ndl, 0.), wrap = max((ndl + .55) / 1.55, 0.);
  vec3 Hv = normalize(Ld + vec3(0, 0, 1));
  float shin = mix(10., 140., gloss * gloss);
  float spec = pow(max(dot(N, Hv), 0.), shin) * (shin + 8.) / 40. * gloss * (1. - smoothstep(.0, .3, uP) * .85);
  float fres = pow(1. - N.z, 2.5);

  // height-field shadow: march toward the light across the photo
  vec2 dir = uLight.xy - p; float dl = length(dir); dir /= max(dl, 1e-4);
  float span = min(dl, .32), sh = 1.;
  for (int i = 1; i <= 9; i++) {
    float t = float(i) / 9. * span;
    float rh = h + (uLight.z - h) * (t / dl);
    float hq = texture(uNrm, ph(p + dir * t)).b * .11;
    sh *= 1. - .72 * smoothstep(.0, .018, hq - rh);
  }
  sh = mix(1., sh, .9);

  vec3 key = TUNG * att;
  // exposure clamp: the graded photo is the floor, light only ADDS
  float amb = mix(.16, .40, max(occ, food * edge)) * uIntro;
  vec3 c = alb * amb;
  c += alb * (key * (diff * .72 + wrap * .28) * mix(.55, 1., sh)) * .6;
  c += key * min(spec, 1.4) * sh * mix(.5, .9, food) * (.5 + .5 * fres);
  c += alb * food * TUNG * vec3(1., .55, .3) * pow(wrap, 2.) * att * .35 * (1. - sh * .5);   // subsurface-ish glow in the roast
  // cool moon fill from upper right + plate rim
  float fill = max(dot(N, normalize(vec3(.55, .8, .45))), 0.);
  c += alb * vec3(.10, .15, .22) * fill * (.07 + .05 * occ) * uIntro;
  c += vec3(1., .75, .5) * fres * smoothstep(-.1, .6, dot(normalize(N.xy + 1e-4), Ld.xy)) * att * occ * .22 * gloss;
  c += alb * INK * 6.;
  c *= mix(.0, 1., edge);

  // word (between the background and the plate)
  vec2 tu = wuv(p), ad = vec2(1. / A, 1.);
  float b = .4 + uWord.w;
  float tA = texture(uTxt, tu, uWord.w * .6).r * inPh(tu) * uWord.z;
  vec2 e = vec2(3.5 / uRes.x, 3.5 / uRes.y);
  float tx = texture(uTxt, tu + vec2(e.x, 0), b).r - texture(uTxt, tu - vec2(e.x, 0), b).r;
  float ty = texture(uTxt, tu + vec2(0, e.y), b).r - texture(uTxt, tu - vec2(0, e.y), b).r;
  // pillow normal from a wide blur (face curvature) + crisp bevel at the edges
  vec2 e2 = e * 9.;
  float px = texture(uTxt, tu + vec2(e2.x, 0), b + 3.).r - texture(uTxt, tu - vec2(e2.x, 0), b + 3.).r;
  float py = texture(uTxt, tu + vec2(0, e2.y), b + 3.).r - texture(uTxt, tu - vec2(0, e2.y), b + 3.).r;
  vec3 Nt = normalize(vec3(-tx * 1.6 - px * 1.2, -ty * 1.6 - py * 1.2, 1.));
  float bev = clamp(length(vec2(tx, ty)) * 1.5, 0., 1.);
  vec3 Pt = vec3(p, .03); vec3 Ltv = uLight - Pt; float dt = length(Ltv); vec3 Lt = Ltv / dt;
  float attT = uLI * 1.3 / (1. + dt * dt * 9.);
  float dT = max(dot(Nt, Lt), 0.);
  vec3 Ht = normalize(Lt + vec3(0, 0, 1));
  float sT = pow(max(dot(Nt, Ht), 0.), 16.) * .22 + pow(max(dot(Nt, Ht), 0.), 160.) * 2.2 * bev;
  // the plate throws its shadow onto the letters and the table
  vec2 toL = normalize(uLight.xy - p);
  float plSh = texture(uMsk, ph(p + toL * .05), 3.5).r * inPh(ph(p + toL * .05));
  float plSh2 = texture(uMsk, ph(p + toL * .11), 5.).r * inPh(ph(p + toL * .11));
  float shadeT = 1. - .78 * max(plSh, plSh2 * .7);
  float fillT = max(dot(Nt, normalize(vec3(.5, .7, .5))), 0.);
  // near-black bronze: very low albedo body; ONE broad specular lobe = the lamp's reflection, travelling with it.
  vec3 BRZ = vec3(.56, .36, .20);                                  // metal F0 tints its reflection
  vec3 Nf = normalize(vec3(-px * 1.4, -py * 1.4, 1.));             // pillowed face, no bright edge fillets
  vec3 Hf = normalize(Lt + vec3(0, 0, 1));
  float NdH = max(dot(Nf, Hf), 0.);
  vec3 F = BRZ + (1. - BRZ) * pow(1. - max(dot(Hf, vec3(0, 0, 1)), 0.), 5.);
  vec2 rd = p - uLight.xy + Nf.xy * .22;                           // normal bends where the lamp is reflected
  float sheen = exp(-dot(rd, rd) / .035), core = exp(-dot(rd, rd) / .004);
  float lobe = pow(NdH, 10.) * .12 * sheen;
  float envT = smoothstep(-.45, .45, p.y + Nf.y * 1.5);              // dim cool room reflected in the face
  vec3 env = mix(vec3(.004, .0045, .005), vec3(.022, .023, .026), envT) * BRZ * 1.5;
  vec2 eg = vec2(-tx, -ty); float face = dot(normalize(eg + 1e-5), normalize(uLight.xy - p + 1e-5));
  float chamf = bev * smoothstep(.25, 1., face);                    // only the chamfer facing the lamp, only near it
  vec3 letter = vec3(.012, .009, .006) * (dT * .7 + .3) * attT * TUNG * shadeT
              + TUNG * F * (sheen * 1.3 + core * 3.2 + lobe) * attT * shadeT
              + TUNG * F * chamf * sheen * attT * .7 * shadeT
              + env * uIntro * (1. - bev * .5)
              + vec3(.004, .0036, .0032);
  // letters cast a soft shadow onto the background
  float lS = texture(uTxt, wuv(p + toL * .028), 3.5).r * inPh(wuv(p + toL * .028)) * uWord.z;
  float halo = texture(uTxt, tu, b + 4.5).r * inPh(tu) * uWord.z;
  vec3 bg = c * (1. - .8 * lS) * (1. - .55 * plSh2) * (1. - .6 * halo);
  vec3 col = mix(bg, letter, tA * (1. - occ));
  col = mix(col, c, occ);

  // steam — scatters the tungsten light, in front of everything
  vec2 su = u; float tt = uTime;
  vec2 q = vec2(su.x * 3.2, su.y * 2.4 - tt * .16);
  q += vec2(fbm(q * 1.3 + tt * .05), fbm(q * 1.1 - tt * .04)) * 1.4;
  float steam = smoothstep(.5, .8, fbm(q)) * smoothstep(.70, .86, su.y) * smoothstep(1.12, .9, su.y)
              * smoothstep(.2, .38, su.x) * smoothstep(.92, .7, su.x);
  float above = texture(uMsk, u - vec2(0., .07), 4.).r * inPh(u - vec2(0., .07));   // depth mask: only over the dish
  steam *= above * (1. - tA * (1. - occ));
  float sc = .30 * uLI / (1. + pow(length(uLight.xy - p), 2.) * 9.);
  col += TUNG * vec3(1., .8, .6) * steam * sc * (.5 - uMob * .2) * max(1. - uP * 2.5, 0.);
  return col;
}

// ---------------------------------------------------------------- the long hall at night, depth dolly
vec3 hall(vec2 p){
  float sc = max(1., A / 1.5) * 1.03;
  vec2 vp = vec2(.5125, .513);
  vec2 hu = vec2(p.x / (sc * 1.5), (p.y + .03) / sc) + vp;
  float r = length((hu - vp) * vec2(1.5, 1.)), near = smoothstep(.04, .8, r);
  float z = mix(1.5, 1., smoothstep(.4, 1., uP)) * (1. + uHP * .55);
  hu = vp + (hu - vp) / (z * (1. + near * (uHP * .22 + (1. - smoothstep(.4, 1., uP)) * .25))) + uPar * near * vec2(-.012, -.008);
  vec3 h = lin(texture(uHall, hu).rgb) * uHallOn;
  float l = dot(h, vec3(.2126, .7152, .0722));
  float wood = smoothstep(.02, .15, h.r - h.b);
  // night base: a dim, slightly cool room (not a sepia wash)
  vec3 c = h * vec3(.018, .023, .032);
  // six pendant lamps from the photo: hot sources, pools falling downward, mirrored on the varnished floor
  vec2 LP[6] = vec2[6](vec2(.395, .775), vec2(.62, .775), vec2(.4425, .674), vec2(.581, .674), vec2(.4625, .629), vec2(.564, .629));
  float pool = 0., refl = 0., src = 0.;
  for (int i = 0; i < 6; i++) {
    vec2 L = LP[i];
    vec2 d = (hu - L) * vec2(1.5, 1.);
    float w = i < 2 ? 1. : (i < 4 ? .75 : .55);
    vec2 dd = d; dd.y *= dd.y < 0. ? .5 : 2.6;
    pool += w / (1. + dot(dd, dd) * 70.);
    src += w * exp(-dot(d, d) * 3000.);
    vec2 m = vec2(L.x, 2. * vp.y - L.y - .03);
    vec2 dm = (hu - m) * vec2(1.5 * 15., 1.7);
    refl += w * exp(-dot(dm, dm));
  }
  c += h * TUNG * pool * .2;
  float hot = smoothstep(.82, .97, l) * smoothstep(.56, .7, hu.y);
  vec3 glow = lin(texture(uHall, hu, 5.).rgb) * uHallOn;
  c += TUNG * (hot * 1.5 + src * 1.4) + TUNG * pow(dot(glow, vec3(.33)), 3.) * .12 * smoothstep(.55, .7, hu.y);
  float floorM = wood * (1. - smoothstep(vp.y - .12, vp.y - .02, hu.y));
  c += TUNG * vec3(1., .82, .62) * refl * floorM * (.3 + .7 * l) * 1.1;
  float win = smoothstep(.65, .92, l) * (1. - wood) * smoothstep(.62, .48, hu.y) * smoothstep(.32, .12, hu.x);
  c += vec3(.22, .34, .52) * win * .3;
  // the visitor still carries the light: warm pool around the cursor
  float cp = uLI / (1. + pow(length(uLight.xy - p), 2.) * 14.);
  c += h * TUNG * cp * .2;
  c *= 1. - .55 * smoothstep(.25, .95, length(p * vec2(.75, 1.)));
  return c;
}

void main(){
  A = uRes.x / uRes.y;
  vec2 p = (vUv - .5) * vec2(A, 1.);
  vec3 col = vec3(0);
  // iris: the platter's oval opens onto the hall
  vec2 q = p - uIris.xy; float cs = cos(uIris.w), sn = sin(uIris.w);
  q = mat2(cs, -sn, sn, cs) * q;
  vec2 rr = vec2(.74, .30) * uIris.z;
  float de = (length(q / max(rr, 1e-4)) - 1.) * min(rr.x, rr.y);
  float wob = (fbm(vec2(atan(q.y, q.x) * 3., uTime * .4)) - .5) * .012 * step(.001, uIris.z);
  de += wob;
  float inside = uIris.z > .0005 ? 1. - smoothstep(-.006, .006, de) : 0.;
  bool full = uIris.z > 3.9;
  if (!full) col = hero(p);
  if (inside > 0.) col = mix(col, hall(p), inside);
  if (uIris.z > .0005) {
    float fade = 1. - smoothstep(2.6, 3.9, uIris.z);
    float rimW = .05 * clamp(uIris.z, .35, 1.3);
    float band = smoothstep(.0, .003, de) * (1. - smoothstep(rimW, rimW + .025, de));
    col *= 1. - .9 * band * fade;                                                // the platter's dark rim
    col *= 1. - .55 * smoothstep(-.09, 0., de) * (1. - step(0., de)) * fade;     // depth: the hall sits below the rim
    vec2 ql = mat2(cs, -sn, sn, cs) * (uLight.xy - uIris.xy);
    float hl = smoothstep(.3, 1., dot(normalize(q + 1e-5), normalize(ql + 1e-5)));
    float px1 = 1.8 / uRes.y, lineD = abs(de - rimW * .4);
    col += TUNG * (1. - smoothstep(0., px1, lineD)) * (.08 + .9 * hl) * fade;   // glaze highlight, not a glow
  }

  // grade + film
  col += INK;
  col = aces(col * 1.5);
  col = pow(col, vec3(1. / 2.2));
  vec2 vv = vUv - .5; col *= 1. - .42 * pow(length(vv * vec2(1., .9)) * 1.25, 2.4);
  float g = hash(vUv * uRes + fract(uTime * 7.3) * 91.) - .5;
  col += g * mix(.07, .025, dot(col, vec3(.33)));
  col = mix(col, col * vec3(.98, 1., 1.04), .5);
  o = vec4(col, 1.);
}`;
