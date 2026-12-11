/* Glória in Motion — concept D. Type is the camera. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const H_ = document.documentElement;
const RM = H_.classList.contains('rm');
const isM = () => innerWidth < 760;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eout = t => 1 - Math.pow(1 - t, 4);
const MEDIA = '../media/';
gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

/* ---------- data ---------- */
const BEATS = [
  { t: '11:00', l: 'almoço', img: 'h010.webp', fx: .5, fy: .55, col: '#d0262c' },
  { t: '12:30', l: 'salão', img: 'h001.webp', fx: .5, fy: .6, col: '#0f5a2a' },
  { t: '14:15', l: 'sobremesa', img: 'h032.webp', fx: .5, fy: .5, col: '#141111' },
  { t: '19:00', l: 'noite',  img: 'lustre_night.webp', fx: .5, fy: .35, col: '#e5197e' },
  { t: '22:00', l: 'pista', img: 'pista_night.webp', fx: .45, fy: .6, col: '#1d0b17' }
];
// cumulative reel values per column (monotone → the odometer always rolls forward)
const VALS = [[11, 11, 10, 10], [11, 12, 13, 20], [11, 14, 21, 25], [11, 19, 30, 30], [12, 22, 30, 30]];
const EVENTS = [
  ['orig/arco.webp', 'orig/socialC.webp', 'orig/pergola.webp', 'orig/bolo3.webp', 'bolo1_night.webp', 'orig/flores.webp', 'orig/jardim.webp', 'orig/mesaouro.webp'],
  ['orig/palco.webp', 'pista_night.webp', 'orig/socialpano.webp', 'orig/luzrosa.webp', 'lustre_night.webp', 'noite_night.webp'],
  ['orig/nobreA.webp', 'orig/nobreB.webp', 'orig/socialA.webp', 'orig/poltronas.webp', 'orig/vbB.webp', 'orig/lounge.webp'],
  ['evA_night.webp', 'orig/evB.webp', 'orig/nobreC.webp', 'orig/nobrepreto.webp', 'orig/xadrez.webp', 'orig/vbA.webp']
];

/* ---------- images ---------- */
const IM = {};
const load = src => {
  if (IM[src]) return IM[src].p;
  const im = new Image(); im.decoding = 'async';
  const p = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); });
  im.src = MEDIA + src; IM[src] = { im, p }; return p;
};
const got = src => { const o = IM[src]; return o && o.im.complete && o.im.naturalWidth ? o.im : null; };

/* ---------- canvas strip engine ---------- */
function Strips(cv) {
  const ctx = cv.getContext('2d');
  const o = { ctx, W: 0, H: 0 };
  o.size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.75), r = cv.getBoundingClientRect();
    o.W = r.width; o.H = r.height;
    cv.width = Math.round(o.W * dpr); cv.height = Math.round(o.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // draw strip i of n from img, cover-mapped into rect R
  o.strip = (img, i, n, R, p) => {
    if (!img) return;
    const sw = R.w / n, iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(R.w / iw, R.h / ih) * (p.z || 1.06);
    const ox = (iw * s - R.w) * (p.fx ?? .5), oy = (ih * s - R.h) * (p.fy ?? .5);
    const sW = sw / s, sH = R.h / s;
    const sx = clamp((i * sw + ox + (p.px || 0)) / s, 0, iw - sW), sy = clamp(oy / s, 0, ih - sH);
    const g = p.gap || 0, ws = p.ws ?? 1, ov = g < .5 ? 1 : 0;
    ctx.save();
    if (p.a !== undefined) ctx.globalAlpha = p.a;
    ctx.translate(R.x + i * sw + sw / 2 + (p.dx || 0), R.y + R.h / 2 + (p.dy || 0));
    if (p.rot) ctx.rotate(p.rot);
    if (ws !== 1 || p.sc) ctx.scale(ws * (p.sc || 1), p.sc || 1);
    ctx.drawImage(img, sx, sy, sW, sH, -sw / 2 + g / 2 - ov / 2, -R.h / 2, sw - g + ov, R.h);
    if (p.shade > .01) { ctx.fillStyle = 'rgba(0,0,0,' + p.shade.toFixed(3) + ')'; ctx.fillRect(-sw / 2 + g / 2, -R.h / 2, sw - g, R.h); }
    ctx.restore();
  };
  // whole frame in one draw (rest state): same cover mapping as the strips, zero seams
  o.whole = (img, R, p) => {
    if (!img) return;
    const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(R.w / iw, R.h / ih) * (p.z || 1.06);
    const sW = R.w / s, sH = R.h / s;
    const sx = clamp((iw * s - R.w) * (p.fx ?? .5) / s, 0, iw - sW), sy = clamp((ih * s - R.h) * (p.fy ?? .5) / s, 0, ih - sH);
    ctx.drawImage(img, sx, sy, sW, sH, R.x, R.y, R.w, R.h);
  };
  return o;
}

/* ---------- letter roll + magnetic (micro-interactions) ---------- */
$$('.roll').forEach(el => {
  const t = el.textContent; el.setAttribute('aria-label', t); el.textContent = '';
  [...t].forEach((ch, i) => {
    const c = document.createElement('span'); c.className = 'c'; c.setAttribute('aria-hidden', 'true');
    const s = ch === ' ' ? ' ' : ch;
    c.innerHTML = '<i style="--i:' + i + '" data-c="' + s + '">' + s + '</i>'; el.appendChild(c);
  });
});
if (!RM && matchMedia('(pointer:fine)').matches) {
  $$('.mag, .dock .pill').forEach(b => {
    const k = b.classList.contains('mag') ? .3 : .18;
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * k, y: (e.clientY - r.top - r.height / 2) * k * 1.4, duration: .4, ease: 'power3.out' });
    });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.35)' }));
  });
}

/* ---------- painel "Almoço hoje" (Flip from the agora pill) ---------- */
const painel = $('#painel'), agora = $('.agora');
function today() {
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = k => (f.find(x => x.type === k) || {}).value || '';
  const sun = /dom/i.test(g('weekday')), m = (+g('hour') % 24) * 60 + +g('minute');
  const end = sun ? 14 * 60 + 45 : 14 * 60 + 15;
  $('[data-hoje]').textContent = sun ? '11h–14h45' : '11h–14h15';
  const st = $('[data-status]');
  if (m < 660) { st.textContent = 'Abre hoje às 11h'; st.style.setProperty('--c', '#ffcc33'); }
  else if (m < end) { st.textContent = 'Aberto agora · até ' + (sun ? '14h45' : '14h15'); st.style.setProperty('--c', '#3ddc6a'); }
  else { st.textContent = 'Almoço encerrado hoje · amanhã às 11h'; st.style.setProperty('--c', '#ff6b6b'); }
}
function realNow() {
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = k => (f.find(x => x.type === k) || {}).value || '';
  const sun = /dom/i.test(g('weekday')), h = +g('hour') % 24, m = h * 60 + +g('minute');
  const end = sun ? 14 * 60 + 45 : 14 * 60 + 15;
  const [lab, col] = m < 660 ? ['abre às 11h', '#ffcc33'] : m < end ? ['aberto · até ' + (sun ? '14h45' : '14h15'), '#3ddc6a'] : ['almoço encerrado', '#ff6b6b'];
  const tb = $('.agora .at b'), al = $('.agora .al'), dot = $('.agora .dot');
  if (tb) tb.textContent = String(h).padStart(2, '0') + ':' + g('minute');
  if (al) al.textContent = lab;
  if (dot) { dot.style.background = col; dot.style.boxShadow = '0 0 0 4px ' + col + '33'; }
  agora && agora.setAttribute('aria-label', 'Agora em Joinville: ' + tb.textContent + ', ' + lab + '. Abrir horários de hoje');
}
realNow(); setInterval(realNow, 20000);
let lastOpener = null;
function openP(from) {
  if (!painel.hidden) return closeP();
  lastOpener = from; today();
  const state = Flip.getState(agora);
  painel.hidden = false;
  $$('[aria-controls="painel"]').forEach(b => b.setAttribute('aria-expanded', 'true'));
  if (!RM) {
    Flip.from(state, { targets: painel, duration: .7, ease: 'expo.out', absolute: true, scale: false });
    gsap.fromTo(painel.querySelector('.pin').children, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .035, ease: 'power3.out', delay: .12 });
  }
  painel.querySelector('.x').focus({ preventScroll: true });
}
function closeP() {
  $$('[aria-controls="painel"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  const done = () => { painel.hidden = true; gsap.set(painel, { clearProps: 'all' }); lastOpener && lastOpener.focus({ preventScroll: true }); };
  if (RM) return done();
  gsap.to(painel, { opacity: 0, y: -10, scale: .97, duration: .25, ease: 'power2.in', onComplete: done });
}
$$('[data-open="painel"], .agora').forEach(b => b.addEventListener('click', () => openP(b)));
painel.querySelector('.x').addEventListener('click', closeP);
addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) closeP(); });

/* ---------- reels (odometer columns) ---------- */
function reels(el, cols, rows) {
  el.innerHTML = '';
  const out = [];
  cols.forEach(c => {
    if (c === ':') { const s = document.createElement('span'); s.className = 'colon'; s.textContent = ':'; el.appendChild(s); out.push(s); return; }
    const col = document.createElement('span'); col.className = 'col';
    const reel = document.createElement('span'); reel.className = 'reel';
    reel.innerHTML = Array.from({ length: rows }, (_, i) => '<span>' + (i % 10) + '</span>').join('');
    col.appendChild(reel); el.appendChild(col); out.push(col);
  });
  return out;
}

/* ============================================================
   DAY STAGE
   ============================================================ */
const stage = $('.stage'), clockEl = $('.clock'), wordEl = $('.word');
const S = { pos: 0, intro: 0, expand: 0, veil: 0, out: 0 };
const CK = { c0: 11, c1: 11, c2: 10, c3: 10, wd: 151, wg: 900, gr: 0 };
const IN = { o0: -11, o1: -11, o2: -10, o3: -10, ax: 0 };
const HOV = { x: 0, y: 0, a: 0, ta: 0 };
let DW = null, CY = [0, 0, 0, 0, 0], SD, cols = [], colon, boost = [0, 0, 0, 0, 0], master, introDone = false, stageVis = true, LINES = [];

if (!RM) {
  SD = Strips($('.strips'));
  BEATS.forEach((b, i) => i < 2 && load(b.img));
  cols = reels(clockEl, ['0', '0', ':', '0', '0'], 40); colon = cols[2];
  const digitCols = cols.filter(c => c !== colon);

  // desktop: one composition per beat (never the same twice)
  // 0 full-bleed + clock over photo · 1 centred column with clock behind · 2 left half-bleed, copy right · 3 top band · 4 right half-bleed
  const LAY = [
    { x: 0, y: 0, w: 1, h: 1, dim: .62 },
    { x: .4, y: .07, w: .2, h: .86, dim: 0 },
    { x: 0, y: 0, w: .5, h: 1, dim: .25 },
    { x: 0, y: 0, w: 1, h: .6, dim: .55 },
    { x: .5, y: 0, w: .5, h: 1, dim: .2 }
  ];
  const frame = (j = 0) => {
    const W = SD.W, H = SD.H, m = isM(), L = LAY[j];
    const b = m ? { x: 0, y: H * .085, w: W, h: H * .44 } : { x: W * L.x, y: H * L.y, w: W * L.w, h: H * L.h };
    const e = eio(S.expand);
    const os = e * 12; // overscan when full-bleed so no field colour peeks at the edges
    return { x: lerp(b.x, 0, e) - os, y: lerp(b.y, 0, e) - os, w: lerp(b.w, W, e) + os * 2, h: lerp(b.h, H, e) + os * 2 };
  };

  function drawDay(time) {
    const { ctx, W, H } = SD; ctx.clearRect(0, 0, W, H);
    const n = isM() ? 8 : 16;
    const k = Math.min(Math.floor(S.pos), BEATS.length - 2), t = clamp(S.pos - k);
    const RA = frame(k), RB = frame(k + 1);
    let R = t < .5 ? RA : RB;
    const A = got(BEATS[k].img), B = got(BEATS[k + 1].img), ba = BEATS[k], bb = BEATS[k + 1];
    const flip = k === 2, act = Math.sin(t * Math.PI);
    const gap = flip ? 0 : act * 14; // gap only while moving: field colour never shows at rest
    const rest = (t < .0005 || t > .9995) && S.intro >= 1 && S.out < .001 && HOV.a < .02;
    if (rest) { const b = t < .5 ? ba : bb; SD.whole((t < .5 ? A : B) || A || B, R, { fx: b.fx, fy: b.fy }); }
    else for (let i = 0; i < n; i++) {
      const o = i / (n - 1), dir = i % 2 ? 1 : -1, cx = R.x + (i + .5) * R.w / n;
      const g = HOV.a * Math.exp(-Math.pow((cx - HOV.x) / (R.w * .13), 2));
      let dy = -g * 30, px = (HOV.x - cx) * .08 * g;
      // intro: strips arrive from alternate edges, centre first
      const iu = eout(clamp((S.intro - Math.abs(o - .5) * 2 * .38) / .62));
      dy += dir * (1 - iu) * H * 1.05; const irot = dir * (1 - iu) * .22;
      // outro: everything falls
      const ou = eio(clamp((S.out - o * .35) / .65)); dy += ou * H * 1.2; const orot = ou * dir * .12;
      const base = { gap, px, dy, rot: irot + orot };
      if (t < .0005 || t > .9995) {
        const im = t < .5 ? A : B, b = t < .5 ? ba : bb;
        SD.strip(im || A || B, i, n, R, { ...base, fx: b.fx, fy: b.fy });
      } else if (flip) {
        const u = eio(clamp((t - o * .45) / .55)), ang = u * Math.PI, c = Math.cos(ang);
        const first = ang < Math.PI / 2, b = first ? ba : bb;
        SD.strip(first ? A : B, i, n, R, { ...base, fx: b.fx, fy: b.fy, ws: Math.max(Math.abs(c), .004), shade: Math.sin(ang) * .65, dy: dy - Math.sin(ang) * R.h * .04, sc: 1 + Math.sin(ang) * .05 });
      } else {
        const u = eio(clamp((t - o * .4) / .6));
        if (u < 1) SD.strip(A, i, n, RA, { ...base, fx: ba.fx, fy: ba.fy, dy: dy + dir * u * H * 1.15, rot: base.rot + dir * u * .16 });
        if (u > 0) SD.strip(B, i, n, RB, { ...base, fx: bb.fx, fy: bb.fy, dy: dy - dir * (1 - u) * H * 1.15, rot: base.rot - dir * (1 - u) * .16 });
      }
    }
    if (!isM()) {
      const tt = eio(t);
      const rgba = (h, al) => 'rgba(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + al.toFixed(3) + ')';
      [[RA, LAY[k].dim * (1 - tt), ba.col], [RB, LAY[k + 1].dim * tt, bb.col]].forEach(([Q, d, c]) => {
        d *= 1 - S.expand; if (d < .01) return;
        const gr = ctx.createLinearGradient(Q.x, 0, Q.x + Q.w, Q.y + Q.h);
        gr.addColorStop(0, rgba(c, d * .92)); gr.addColorStop(.5, rgba(c, d * .18)); gr.addColorStop(1, 'rgba(10,6,6,' + (d * .6).toFixed(3) + ')');
        ctx.fillStyle = gr; ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
      });
    }
    if (S.veil > .005) {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(8,5,7,' + S.veil * .7 + ')'); gr.addColorStop(.5, 'rgba(8,5,7,' + S.veil + ')'); gr.addColorStop(1, 'rgba(8,5,7,' + S.veil * .8 + ')');
      ctx.fillStyle = gr; ctx.fillRect(R.x, R.y, R.w, R.h);
    }
  }

  function drawClock() {
    const wd = lerp(25, CK.wd, IN.ax), wg = lerp(100, CK.wg, IN.ax);
    const v = [CK.c0 + IN.o0, CK.c1 + IN.o1, CK.c2 + IN.o2, CK.c3 + IN.o3];
    let j = 0;
    cols.forEach((c, i) => {
      const b = boost[i] || 0;
      c.style.fontVariationSettings = `'wdth' ${clamp(wd - b * 70, 25, 151).toFixed(1)},'wght' ${clamp(wg - b * 720, 100, 1000).toFixed(0)},'GRAD' ${CK.gr.toFixed(0)},'opsz' 144`;
      if (c === colon) return;
      if (DW) { const val = v[j], f = Math.floor(val), fr = val - f, a = (clamp(wd - b * 70, 25, 151) - 25) / 126;
        const wAt = d => lerp(DW[0][d % 10], DW[1][d % 10], a); c.style.width = lerp(wAt(f), wAt(f + 1), fr).toFixed(4) + 'em'; }
      c.firstChild.style.transform = 'translate3d(0,' + (-v[j++] / 40 * 100).toFixed(3) + '%,0)';
    });
  }

  // pointer: strips lift, digits thin out under the cursor
  stage.addEventListener('pointermove', e => { HOV.x = e.clientX; HOV.y = e.clientY; HOV.ta = e.pointerType === 'mouse' ? 1 : .6; });
  stage.addEventListener('pointerleave', () => { HOV.ta = 0; });
  new IntersectionObserver(es => { stageVis = es[0].isIntersecting; }).observe(stage);

  gsap.ticker.add(time => {
    if (!stageVis) return;
    HOV.a += (HOV.ta - HOV.a) * .08;
    const near = HOV.a > .01;
    cols.forEach((c, i) => {
      let tgt = 0;
      if (near && introDone) { const r = c.getBoundingClientRect(); const d = (HOV.x - (r.left + r.width / 2)) / (r.width * 1.1); tgt = Math.exp(-d * d) * HOV.a * (HOV.y > r.top - 120 ? 1 : .25); }
      boost[i] += (tgt - boost[i]) * .12;
    });
    drawDay(time); drawClock();
  });

  /* --- sizing / fitting --- */
  function measureDigits() {
    const sp = document.createElement('span'); sp.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:100px;font-variant-numeric:proportional-nums';
    clockEl.appendChild(sp);
    DW = [[25, 100], [151, 900]].map(([wd, wg]) => { sp.style.fontVariationSettings = `'wdth' ${wd},'wght' ${wg},'opsz' 144`; return [...'0123456789'].map(d => { sp.textContent = d; return sp.getBoundingClientRect().width / 100; }); });
    sp.remove();
  }
  function fitClock() {
    measureDigits();
    clockEl.style.fontSize = '100px';
    const save = [CK.wd, CK.wg, IN.ax]; CK.wd = 151; CK.wg = 900; IN.ax = 1; drawClock();
    const w = cols.reduce((a, c) => a + c.getBoundingClientRect().width, 0) || 300;
    [CK.wd, CK.wg, IN.ax] = save;
    const m = isM(), H = innerHeight;
    let fs = (innerWidth * (m ? .94 : .96)) / w * 100;
    fs = Math.min(fs, H * (m ? .2 : .46) / .8);
    clockEl.style.fontSize = fs + 'px';
    if (m) clockEl.style.top = (H * (.085 + .44) - fs * .8 * .55) + 'px';
    // beat 1 (desktop): clock centred vertically, behind the photo column
    { const r = colon.getBoundingClientRect(); const cx = (r.left + r.width / 2) / innerWidth; LAY[1].x = clamp(cx - .115, .1, .8); LAY[1].w = .17; }
    CY = m ? [0, 0, 0, 0, 0] : [0, -(H * .5 - H * .015 - fs * .8 / 2), 0, 0, 0];
  }

  /* --- signature word: ALMOÇO → CELEBRAR --- */
  const CARDS = [['A', 'A', 0, 6, 'keep'], ['L', 'L', 1, 2, 'keep'], ['M', 'C', 2, 0, 'chg'], ['O', 'E', 3, 1, 'chg'], ['Ç', 'E', 4, 3, 'chg'], ['O', 'B', 5, 4, 'chg'], ['', 'R', 6, 5, 'new'], ['', 'R', 7, 7, 'new']];
  let wdB = 80;
  function buildWord() {
    wordEl.innerHTML = '<span class="wm"></span>';
    const wm = wordEl.firstChild;
    const meas = (s, wd) => { if (!s) return 0; wm.style.fontVariationSettings = `'wdth' ${wd},'wght' 900,'opsz' 144`; wm.textContent = s; return wm.getBoundingClientRect().width; };
    wordEl.style.fontSize = '100px';
    const wA = meas('ALMOÇO', 151);
    let fs = innerWidth * (isM() ? .94 : .9) / wA * 100; fs = Math.min(fs, innerHeight * .36 / .8);
    wordEl.style.fontSize = fs + 'px';
    const target = meas('ALMOÇO', 151) * (isM() ? 1 : 1.02);
    let lo = 25, hi = 151;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; meas('CELEBRAR', mid) > target ? hi = mid : lo = mid; }
    wdB = lo;
    const els = CARDS.map(([o, nw, , , kind]) => {
      const cd = document.createElement('span'); cd.className = 'cd'; cd.dataset.k = kind;
      cd.innerHTML = '<span class="in"><span class="fa">' + o + '</span><span class="fb">' + nw + '</span></span>';
      cd._wa = meas(o, 151); cd._wb = meas(nw, wdB);
      const fa = cd.querySelector('.fa'), fb = cd.querySelector('.fb');
      fa.style.setProperty('--wd', 151); fb.style.setProperty('--wd', wdB.toFixed(1));
      gsap.set([fa, fb], { xPercent: -50 });
      if (kind === 'chg') gsap.set(fb, { rotationX: 180 });
      if (kind === 'keep') fb.style.display = 'none';
      if (kind === 'new') fa.style.display = 'none';
      return cd;
    });
    return els;
  }

  /* --- copy (SplitText masked lines) --- */
  let splits = [];
  function buildCopy() {
    splits.forEach(s => s.revert());
    splits = $$('.beat').map(b => SplitText.create(b.querySelectorAll('.k, h2, p'), { type: 'lines', mask: 'lines', linesClass: 'ln' }));
    LINES = splits.map(s => s.lines);
  }

  /* --- master scroll choreography --- */
  function build() {
    const prog = master ? master.scrollTrigger.progress : 0;
    if (master) { master.scrollTrigger.kill(); master.progress(0).kill(); }
    SD.size(); fitClock(); buildCopy(); stage.classList.add('go');
    const cards = buildWord();
    const ins = cards.map(c => c.querySelector('.in'));
    const byK = k => cards.filter(c => c.dataset.k === k);
    LINES.forEach((L, i) => gsap.set(L, { yPercent: i === 0 && introDone ? 0 : 110 }));
    gsap.set(clockEl, { yPercent: 0, y: 0, zIndex: 4 }); gsap.set(stage, { backgroundColor: BEATS[0].col });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true });
    const cOut = (k, at, d = 1.5) => tl.fromTo(LINES[k], { yPercent: 0 }, { yPercent: -112, duration: d * .3, stagger: d * .03, ease: 'power3.in', immediateRender: false }, at);
    const cIn = (k, at, d = 1.5) => tl.fromTo(LINES[k], { yPercent: 112 }, { yPercent: 0, duration: d * .4, stagger: d * .04, ease: 'power3.out', immediateRender: false }, at);
    const roll = (k, at, d, ease = 'power3.inOut') => { const V = VALS[k]; tl.to(CK, { c0: V[0], c1: V[1], c2: V[2], c3: V[3], duration: d, ease }, at); };
    const breathe = (at, d) => tl.to(CK, { wd: 34, wg: 230, gr: -120, duration: d * .42, ease: 'power2.in' }, at).to(CK, { wd: 151, wg: 900, gr: 0, duration: d * .45, ease: 'power3.out' }, at + d * .5);
    const trans = (k, at, d = 1.5) => {
      tl.to(S, { pos: k + 1, duration: d }, at);
      roll(k + 1, at + d * .1, d * .8); breathe(at + d * .05, d);
      tl.to(stage, { backgroundColor: BEATS[k + 1].col, duration: d * .45, ease: 'power1.inOut' }, at + d * .28);
      tl.to(clockEl, { y: CY[k + 1], duration: d * .8, ease: 'power3.inOut' }, at + d * .1);
      tl.set(clockEl, { zIndex: !isM() && k + 1 === 1 ? 0 : 4 }, at + d * .5);
      cOut(k, at, d); cIn(k + 1, at + d * .26, d);
    };
    trans(0, .5); trans(1, 2.5);
    // ---- signature: ALMOÇO → CELEBRAR ----
    cOut(2, 4.4, 1.3);
    tl.to(clockEl, { yPercent: 125, duration: .7, ease: 'power3.in' }, 4.45);
    tl.to(CK, { wd: 25, wg: 100, duration: .6, ease: 'power2.in' }, 4.45);
    tl.to(S, { expand: 1, duration: .95 }, 4.6);
    tl.to(S, { veil: .42, duration: .8 }, 4.8);
    tl.to(stage, { backgroundColor: '#0d0b0b', duration: .5 }, 4.6);
    const entering = ins.filter((_, i) => CARDS[i][4] !== 'new');
    // FLIP: measure ALMOÇO layout, re-stack DOM into CELEBRAR order, animate the difference
    // cards are absolutely positioned in both layouts, so the Flip tween is pure transform+width and scrubs both ways
    const place = (key, wk) => {
      const order = cards.slice().sort((a, b) => CARDS[cards.indexOf(a)][key] - CARDS[cards.indexOf(b)][key]);
      const sum = order.reduce((t, c) => t + c[wk], 0); let x = (wordEl.clientWidth - sum) / 2;
      order.forEach(c => { c.style.left = x + 'px'; c.style.width = c[wk] + 'px'; x += c[wk]; });
    };
    cards.forEach(c => wordEl.appendChild(c));
    place(2, '_wa');
    const st = Flip.getState(cards);
    place(3, '_wb');
    tl.add(Flip.from(st, { duration: 1.45, ease: 'power3.inOut', stagger: .045 }), 6.05);
    // (after Flip.getState so Flip doesn't capture opacity 0) never tween opacity on .in (it would flatten preserve-3d and expose back faces) — fade the card instead
    tl.fromTo(entering, { yPercent: 70, rotationX: -100 }, { yPercent: 0, rotationX: 0, duration: .62, stagger: .07, ease: 'back.out(1.5)' }, 4.85);
    tl.fromTo(entering.map(e => e.parentNode), { opacity: 0 }, { opacity: 1, duration: .25, stagger: .07 }, 4.85);
    tl.to(byK('chg').map(c => c.firstChild), { rotationX: 180, duration: 1, stagger: .1, ease: 'power3.inOut' }, 6.1);
    const keepIn = byK('keep').map(c => c.firstChild), keepFa = byK('keep').map(c => c.querySelector('.fa'));
    tl.to(keepIn, { yPercent: -55, duration: .65, ease: 'power2.out', stagger: .08 }, 6.1).to(keepIn, { yPercent: 0, duration: .6, ease: 'bounce.out', stagger: .08 }, 6.75);
    tl.to(keepFa, { '--wd': wdB, duration: 1.2, ease: 'power2.inOut' }, 6.15);
    tl.fromTo(byK('new').map(c => c.querySelector('.fb')), { yPercent: -160, rotationX: 95, opacity: 0 }, { yPercent: 0, rotationX: 0, opacity: 1, duration: .7, stagger: .14, ease: 'back.out(1.6)' }, 6.7);
    tl.to(S, { pos: 3, duration: 1.7 }, 6.0);
    tl.to(stage, { backgroundColor: BEATS[3].col, duration: .3 }, 6.5);
    tl.to(S, { veil: .3, duration: .6 }, 7.0);
    // seat: before the hold every letter lands on the same baseline, same height, same wdth
    tl.to(keepIn, { yPercent: 0, duration: .25, ease: 'power2.out' }, 7.7);
    tl.to(byK('new').map(c => c.querySelector('.fb')), { yPercent: 0, rotationX: 0, opacity: 1, duration: .25, ease: 'power2.out' }, 7.7);
    tl.to(byK('chg').map(c => c.firstChild), { rotationX: 180, duration: .25 }, 7.7);
    tl.to(keepFa, { '--wd': wdB, duration: .25 }, 7.7);
    // hold CELEBRAR, then the flaps fall and the clock returns at night
    const vis = cards.slice().sort((x, y) => CARDS[cards.indexOf(x)][3] - CARDS[cards.indexOf(y)][3]);
    tl.to(vis, { yPercent: 150, rotation: i => (i % 2 ? 7 : -7), duration: .7, stagger: .05, ease: 'power3.in' }, 8.1);
    tl.to(vis, { opacity: 0, duration: .3, stagger: .05, ease: 'power1.in' }, 8.45);
    tl.to(S, { expand: 0, veil: 0, duration: .9 }, 8.25);
    roll(3, 8.3, 1, 'power3.out');
    tl.to(clockEl, { yPercent: 0, duration: .8, ease: 'power3.out' }, 8.45);
    tl.to(CK, { wd: 151, wg: 900, duration: .8, ease: 'power3.out' }, 8.5);
    cIn(3, 8.6, 1.2);
    trans(3, 9.8);
    // outro: the pista opens to full bleed and darkens — the list rises over it
    cOut(4, 11.6, 1.2);
    tl.to(S, { expand: 1, duration: .9 }, 11.6);
    tl.to(S, { veil: .6, duration: .8 }, 11.75);
    tl.to(clockEl, { yPercent: 125, duration: .7, ease: 'power3.in' }, 11.65);
    tl.to(CK, { wd: 25, wg: 100, duration: .6, ease: 'power2.in' }, 11.65);
    tl.to({}, { duration: .1 }, 12.45);

    master = tl;
    ScrollTrigger.create({
      trigger: '.day', start: 'top top', end: 'bottom bottom', scrub: .7, animation: tl,
      onUpdate: self => setAgora(self.progress * tl.duration())
    });
    tl.progress(prog);
  }

  // "agora" pill = real São Paulo clock + real lunch status (never the scripted beat time)
  function setAgora() {}

  /* --- intro (time-based, first 3 s) --- */
  function intro() {
    const tl = gsap.timeline({ onComplete: () => { introDone = true; } });
    tl.to(S, { intro: 1, duration: 1.9, ease: 'none' }, 0);
    tl.to(IN, { o0: 0, duration: 1.5, ease: 'expo.out' }, .15)
      .to(IN, { o1: 0, duration: 1.7, ease: 'expo.out' }, .22)
      .to(IN, { o2: 0, duration: 1.9, ease: 'expo.out' }, .3)
      .to(IN, { o3: 0, duration: 2.1, ease: 'expo.out' }, .36)
      .to(IN, { ax: 1, duration: 1.5, ease: 'power4.inOut' }, .2);
    tl.fromTo(LINES[0], { yPercent: 112 }, { yPercent: 0, duration: .9, stagger: .06, ease: 'power4.out' }, 1.35);
    tl.from('.dock .pill, .brand', { y: -30, opacity: 0, duration: .8, stagger: .07, ease: 'back.out(1.7)' }, .55);
    tl.from('.mdock', { yPercent: 160, duration: .9, ease: 'expo.out' }, .9);
    tl.add(() => gsap.to(colon, { opacity: .18, duration: .5, repeat: -1, yoyo: true, ease: 'steps(1)', repeatDelay: .5 }), 2.2);
  }

  // boot: wait for the font (for correct measuring) + hero photo, capped
  const fontP = document.fonts ? Promise.all([document.fonts.load("900 100px 'Roboto Flex'"), document.fonts.load("900 100px 'RF Local'")]).catch(() => 0) : Promise.resolve();
  Promise.race([Promise.all([fontP, load(BEATS[0].img)]), new Promise(r => setTimeout(r, 1500))]).then(() => {
    build(); intro();
    BEATS.forEach(b => load(b.img));
    let lw = innerWidth;
    addEventListener('resize', gsap.utils.debounce ? gsap.utils.debounce(onR, 250) : onR);
    function onR() { if (Math.abs(innerWidth - lw) < 2) { SD.size(); return; } lw = innerWidth; build(); ScrollTrigger.refresh(); }
  });
  SD.size();
}

/* ============================================================
   CELEBRAR — kinetic event list scrubbing image sequences
   ============================================================ */
const cel = $('.cel'), CV = Strips($('.cel-cv'));
const evBtns = $$('.ev-w');
const evSplits = evBtns.map(b => {
  const t = b.querySelector('.ev-t'), s = t.textContent; t.textContent = '';
  return [...s].map(ch => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; t.appendChild(c); return c; });
});
const SQ = { cur: null, prev: null, t: 1, enter: RM ? 1 : 0, ev: -1, fr: 0 };
let celLoaded = false, manual = false, scrollIdx = -1, auto = null;
function loadEvents() { if (celLoaded) return; celLoaded = true; EVENTS[0].forEach(load); setTimeout(() => EVENTS.flat().forEach(load), 400); }
new IntersectionObserver(es => es[0].isIntersecting && loadEvents(), { rootMargin: '150% 0px' }).observe(cel);

function fitEv() {
  const ul = $('.ev'); ul.style.setProperty('--evfs', '100px');
  let maxW = 0;
  evSplits.forEach(chs => { chs.forEach(c => { c.style.setProperty('--wd', 151); c.style.setProperty('--wg', 900); }); maxW = Math.max(maxW, chs[0].parentNode.getBoundingClientRect().width); });
  const m = isM(), avail = innerWidth - 2 * parseFloat(getComputedStyle(ul).left) - (m ? 0 : 140);
  let fs = avail / maxW * 100; fs = Math.min(fs, innerHeight * (m ? .1 : .17));
  ul.style.setProperty('--evfs', fs + 'px');
  evSplits.forEach((chs, i) => paintEv(i, i === SQ.ev, true));
}
function paintEv(i, on, instant) {
  const chs = evSplits[i];
  evBtns[i].classList.toggle('on', on); evBtns[i].setAttribute('aria-pressed', on);
  const v = { '--wd': on ? 151 : 42, '--wg': on ? 900 : 260 };
  if (instant || RM) return chs.forEach(c => { c.style.setProperty('--wd', v['--wd']); c.style.setProperty('--wg', v['--wg']); });
  gsap.to(chs, { ...v, duration: on ? .9 : .6, ease: on ? 'expo.out' : 'power3.out', stagger: { each: on ? .028 : .012, from: on ? 'start' : 'end' }, overwrite: true });
}
function setFrame(ev, fr) {
  const list = EVENTS[ev]; fr = clamp(fr | 0, 0, list.length - 1);
  if (ev !== SQ.ev) { const prev = SQ.ev; SQ.ev = ev; evBtns.forEach((_, i) => (i === ev || i === prev) && paintEv(i, i === ev)); $('[data-tot]').textContent = String(list.length).padStart(2, '0'); }
  if (fr === SQ.fr && SQ.cur === list[fr]) return;
  SQ.fr = fr; $('[data-fr]').textContent = String(fr + 1).padStart(2, '0');
  SQ.prev = SQ.cur || list[fr]; SQ.cur = list[fr]; load(SQ.cur);
  if (RM) { SQ.t = 1; drawCel(); return; }
  gsap.fromTo(SQ, { t: 0 }, { t: 1, duration: .6, ease: 'none', overwrite: true });
}
function drawCel() {
  const { ctx, W, H } = CV; ctx.clearRect(0, 0, W, H);
  const n = isM() ? 6 : 12, R = { x: 0, y: 0, w: W, h: H };
  const A = got(SQ.prev) || got(SQ.cur), B = got(SQ.cur) || A;
  if (!B) return;
  for (let i = 0; i < n; i++) {
    const o = i / (n - 1), dir = i % 2 ? 1 : -1;
    const eu = eout(clamp((SQ.enter - o * .4) / .6));
    const base = { gap: (1 - eu) * 6, dy: dir * (1 - eu) * H, fx: .5, fy: .5, z: 1.08 };
    const u = eio(clamp((SQ.t - o * .4) / .6)), ang = u * Math.PI, c = Math.cos(ang);
    if (SQ.t >= 1 || A === B) CV.strip(B, i, n, R, base);
    else CV.strip(ang < Math.PI / 2 ? A : B, i, n, R, { ...base, ws: Math.max(Math.abs(c), .004), shade: Math.sin(ang) * .6 });
  }
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(13,11,12,.86)'); g.addColorStop(.62, 'rgba(13,11,12,.5)'); g.addColorStop(1, 'rgba(13,11,12,.3)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
let celVis = false;
new IntersectionObserver(es => { celVis = es[0].isIntersecting; }).observe($('.cel-pin'));
if (!RM) gsap.ticker.add(() => { if (celVis) drawCel(); });

// scroll drives word + frame (Apple-style scrubbed sequence); hover/tap overrides
function fromScroll(p) {
  const x = clamp(p, 0, .9999) * 4, ev = Math.floor(x), fr = (x - ev) * EVENTS[ev].length;
  if (ev !== scrollIdx) { scrollIdx = ev; manual = false; stopAuto(); }
  if (!manual) setFrame(ev, fr);
}
function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
evBtns.forEach((b, i) => {
  b.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = b.querySelector('.ev-t').getBoundingClientRect();
    manual = true; stopAuto(); setFrame(i, clamp((e.clientX - r.left) / r.width) * EVENTS[i].length);
  });
  b.addEventListener('click', () => {
    manual = true; stopAuto(); setFrame(i, 0); let f = 0;
    if (!RM) auto = setInterval(() => { f = (f + 1) % EVENTS[i].length; setFrame(i, f); }, 900);
  });
});
$('.ev').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { manual = false; } });

CV.size(); fitEv();
if (RM) {
  Promise.all(EVENTS[0].map(load)).then(() => { CV.size(); setFrame(0, 0); drawCel(); });
  addEventListener('resize', () => { CV.size(); drawCel(); fitEv(); });
} else {
  setFrame(0, 0);
  ScrollTrigger.create({ trigger: cel, start: 'top top', end: 'bottom bottom', onUpdate: s => fromScroll(s.progress) });
  // entry: words slide in from alternating sides, width axis opens
  const ent = gsap.timeline({ scrollTrigger: { trigger: cel, start: 'top bottom', end: 'top top', scrub: .6 } });
  ent.to(SQ, { enter: 1, duration: 1, ease: 'none' }, 0);
  evBtns.forEach((b, i) => ent.from(b, { xPercent: i % 2 ? 40 : -40, duration: .8, ease: 'power3.out' }, .1 + i * .06));
  ent.from('.cel-top, .cel-meta', { y: 40, opacity: 0, duration: .5, stagger: .1 }, .5);
  let lw = innerWidth;
  addEventListener('resize', gsap.utils.debounce ? gsap.utils.debounce(() => { CV.size(); if (Math.abs(innerWidth - lw) > 2) { lw = innerWidth; fitEv(); } }, 250) : () => CV.size());
}

/* ============================================================
   SALÕES — capacities as kinetic numerals + strip tiles
   ============================================================ */
$$('.sa').forEach((sa, si) => {
  const n = sa.dataset.n, num = sa.querySelector('.num');
  const cs = reels(num, [...n], 30);
  // capacity sets the numeral size: 550 is visibly bigger
  num.style.setProperty('--nfs', isM() ? '30vw' : (si === 2 ? '14.5vw' : '9vw'));
  const tgt = [...n].map((d, i) => +d + 10 + (i === 2 ? 10 : 0));
  const tile = sa.querySelector('.tile'), src = tile.dataset.img, k = 6;
  for (let i = 0; i < k; i++) {
    const sl = document.createElement('div'); sl.className = 'sl';
    sl.style.left = (i * 100 / k) + '%'; sl.style.width = (100 / k + .2) + '%';
    const im = document.createElement('img'); im.src = MEDIA + src; im.alt = i ? '' : tile.dataset.alt; if (i) im.setAttribute('aria-hidden', 'true');
    im.style.width = (k * 100) + '%'; im.style.left = (-i * 100) + '%';
    sl.appendChild(im); tile.appendChild(sl);
  }
  const fv = (wd, wg) => cs.forEach(c => c.style.fontVariationSettings = `'wdth' ${wd},'wght' ${wg},'opsz' 144`);
  if (RM) { cs.forEach((c, i) => c.firstChild.style.transform = 'translateY(' + (-tgt[i] / 30 * 100) + '%)'); fv(151, 900); return; }
  const P = { a: 0 };
  const draw = () => {
    cs.forEach((c, i) => { const v = lerp(0, tgt[i], clamp(P.a * 1.25 - i * .12)); c.firstChild.style.transform = 'translate3d(0,' + (-eio(clamp(v / tgt[i])) * tgt[i] / 30 * 100).toFixed(3) + '%,0)'; });
    fv(lerp(25, 151, eout(P.a)).toFixed(1), lerp(120, 900, eout(P.a)).toFixed(0));
  };
  draw();
  gsap.to(P, { a: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: sa, start: 'top 95%', end: 'bottom 75%', scrub: .5 } });
  gsap.from(tile.children, { yPercent: i => (i % 2 ? 101 : -101), ease: 'power3.out', stagger: .05, scrollTrigger: { trigger: tile, start: 'top 92%', end: 'top 45%', scrub: .6 } });
});
if (!RM) {
  gsap.from(SplitText.create('.cta-h', { type: 'words,chars' }).chars, { yPercent: 100, rotationX: -90, opacity: 0, stagger: .03, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.cta', start: 'top 75%', end: 'top 25%', scrub: .6 } });
  gsap.from(SplitText.create('.salas-h', { type: 'words' }).words, { yPercent: 60, opacity: 0, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.salas-h', start: 'top 90%', end: 'top 50%', scrub: .6 } });
}
})();
