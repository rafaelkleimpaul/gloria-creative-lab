// Glória Spatial · cycle 2 — the dial is the hero; real hall photos projected into room volumes.
const $ = s => document.querySelector(s);
const body = document.body, range = $('#range'), numEl = $('#num'), roomEl = $('#room'), cta = $('#cta'), ctax = $('#ctax');
const ROOMS = [
  { name: 'Salão Nobre', short: 'Nobre', cap: 140, img: 'nobre.webp', x: -6.3, W: 4.4, H: 3.3, P: 3.1, D: 4.3, vy: .42 },
  { name: 'Salão Verde & Branco', short: 'V&B', cap: 150, img: '../media/orig/vbB.webp', x: 0, W: 4.8, H: 3.2, P: 3.1, D: 7.2, vy: .2 },
  { name: 'Salão Social', short: 'Social', cap: 550, img: 'social.webp', x: 8.2, W: 7.26, H: 3.43, P: 2.8, D: 5.2, vy: .27 },
];
const mobile = matchMedia('(max-width:760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fitOf = n => n <= 140 ? 0 : n <= 150 ? 1 : 2;
let N = 10, fit = 0;

// today's lunch hours
if (new Date().getDay() === 0) $('#today').textContent = '11h às 14h45';

// ---------- ring (SVG): a thin quiet arc, only the three capacity thresholds marked ----------
// scale is sqrt so small parties (most events) get room on the arc and 140/150 don't collide with 10
const svg = $('#ring'), NS = 'http://www.w3.org/2000/svg', A0 = -140, A1 = 140, R = 258;
const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
const fOf = n => Math.sqrt((n - 10) / 540), nOf = f => 10 + f * f * 540;
const angN = n => (A0 + (A1 - A0) * fOf(n)) * Math.PI / 180;
const pt = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
const arc = (n0, n1, r) => { const a0 = angN(n0), a1 = angN(n1), [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`; };
svg.appendChild(el('path', { d: arc(10, 550, R), class: 'base' }));
const prog = el('path', { class: 'prog' }); svg.appendChild(prog);
const TH = [[140, 'NOBRE 140', 'end', -.02], [150, '150 V&B', 'start', .02], [550, 'SOCIAL 550', 'end', 0]];
const ths = TH.map(([n, t, anc, da]) => {
  const a = angN(n), [x1, y1] = pt(a, R - 9), [x2, y2] = pt(a, R + 9);
  const l = el('line', { x1, y1, x2, y2, class: 'th' }); svg.appendChild(l);
  const [x, y] = pt(a + da, R + 22); const tx = el('text', { x, y: y + 4, 'text-anchor': n === 550 ? 'middle' : anc }); tx.textContent = t; svg.appendChild(tx);
  if (n === 550) tx.setAttribute('y', y + 14);
  return [l, tx];
});
const knob = el('circle', { r: 6, class: 'knob' }); svg.appendChild(knob);
const hit = el('circle', { r: R, class: 'hit' }); svg.appendChild(hit);

function setN(n, fromRange) {
  N = Math.max(10, Math.min(550, Math.round(n / 10) * 10));
  if (!fromRange) range.value = N;
  fit = fitOf(N);
  prog.setAttribute('d', N > 10 ? arc(10, N, R) : '');
  ths.forEach(([l, t], i) => { l.classList.toggle('on', i === fit); t.classList.toggle('on', i === fit); });
  const [kx, ky] = pt(angN(N), R); knob.setAttribute('cx', kx); knob.setAttribute('cy', ky);
  numEl.textContent = N;
  const r = ROOMS[fit];
  roomEl.innerHTML = `<b>${r.name}</b><span>até ${r.cap} pessoas · ${Math.round(N / r.cap * 100)}% da capacidade</span>`;
  range.setAttribute('aria-valuetext', `${N} convidados, ${r.name}`);
  ctax.textContent = `· ${N} no ${r.short}`;
  cta.href = 'https://wa.me/5547996382552?text=' + encodeURIComponent(`Olá! Gostaria de um orçamento para um evento com cerca de ${N} convidados no ${r.name} (Restaurante Glória).`);
  document.querySelectorAll('.lbl').forEach((l, i) => l.classList.toggle('fit', i === fit));
  if (window.__still) window.__still.forEach((d, i) => d.classList.toggle('fit', i === fit));
}
range.addEventListener('input', () => setN(+range.value, true));
let dragging = false;
const fromPointer = e => {
  const b = svg.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
  let a = Math.atan2(x, -y) * 180 / Math.PI; a = Math.max(A0, Math.min(A1, a));
  setN(nOf((a - A0) / (A1 - A0)));
};
hit.addEventListener('pointerdown', e => { dragging = true; hit.setPointerCapture(e.pointerId); fromPointer(e); range.focus({ preventScroll: true }); });
hit.addEventListener('pointermove', e => dragging && fromPointer(e));
hit.addEventListener('pointerup', () => dragging = false);
hit.addEventListener('pointercancel', () => dragging = false);
setN(10);

// ---------- scroll state ----------
const alm = $('#almoco');
let scrollP = 0, paused = false;
function onScroll() {
  scrollP = Math.min(1, Math.max(0, scrollY / (innerHeight * .9)));
  body.classList.toggle('maq', scrollP > .35);
  const top = alm.getBoundingClientRect().top;
  body.classList.toggle('out', top < innerHeight * .95);
  paused = top <= 0;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// ---------- static fallback ----------
function goStatic() {
  body.classList.add('static');
  const s = $('#still'); s.innerHTML = '';
  window.__still = ROOMS.map(r => { const d = document.createElement('div'); d.style.backgroundImage = `url(${r.img})`; s.appendChild(d); return d; });
  setN(N);
}
let gl2 = null;
try { gl2 = document.createElement('canvas').getContext('webgl2'); } catch (e) { }
if (reduced || !gl2) goStatic(); else initGL().catch(() => goStatic());

async function initGL() {
  const THREE = await import('../vendor/three.module.js');
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x0c0907, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(mobile ? 64 : 48, 1, .05, 80);

  const loader = new THREE.TextureLoader();
  const texs = await Promise.all(ROOMS.map(r => loader.loadAsync(r.img)));
  texs.forEach(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; });

  // room volumes: photo projected from its own viewpoint onto back wall, floor, ceiling and sides
  const roomVS = `varying vec3 vL; varying float vDist;
    void main(){ vL = position; vec4 mv = modelViewMatrix*vec4(position,1.); vDist=-mv.z; gl_Position = projectionMatrix*mv; }`;
  const roomFS = `uniform sampler2D map; uniform vec4 uP; uniform vec2 uWH; uniform float uExpo, uSat, uIntro;
    varying vec3 vL; varying float vDist;
    void main(){
      float fog = exp(-vDist*0.035);
      if(!gl_FrontFacing){ float s = .05 + .025*step(.5, vL.y/uWH.y); gl_FragColor = vec4(vec3(s*1.2,s*.95,s*.78)*fog*uIntro,1.); return; }
      float k = uP.w/(uP.w - vL.z);
      vec2 q = uP.xy + (vL.xy - uP.xy)*k;
      vec2 uv = vec2(q.x/uWH.x + .5, q.y/uWH.y);
      vec3 c = texture2D(map, clamp(uv, .002, .998)).rgb;
      float depth = clamp(-vL.z/uP.z, 0., 1.);
      c *= mix(1., .78, depth*depth);
      float l = dot(c, vec3(.299,.587,.114));
      c = mix(vec3(l)*vec3(1.,.86,.7), c, uSat);
      gl_FragColor = vec4(c*uExpo*uIntro*mix(1.,fog,.5),1.);
      #include <colorspace_fragment>
    }`;
  const rooms = ROOMS.map((r, i) => {
    const g = new THREE.Group(); g.position.x = r.x; scene.add(g);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: texs[i] }, uP: { value: new THREE.Vector4(0, r.H / 2 + r.vy, r.D, r.P) }, uWH: { value: new THREE.Vector2(r.W, r.H) }, uExpo: { value: 1 }, uSat: { value: 1 }, uIntro: { value: 0 } },
      vertexShader: roomVS, fragmentShader: roomFS, side: THREE.DoubleSide,
    });
    const add = (geo, fn) => { fn(geo); g.add(new THREE.Mesh(geo, mat)); };
    add(new THREE.PlaneGeometry(r.W, r.H, 4, 4), q => q.translate(0, r.H / 2, -r.D));
    add(new THREE.PlaneGeometry(r.W, r.D, 4, 8), q => { q.rotateX(-Math.PI / 2); q.translate(0, 0, -r.D / 2); });
    add(new THREE.PlaneGeometry(r.W, r.D, 4, 8), q => { q.rotateX(Math.PI / 2); q.translate(0, r.H, -r.D / 2); });
    add(new THREE.PlaneGeometry(r.D, r.H, 8, 4), q => { q.rotateY(Math.PI / 2); q.translate(-r.W / 2, r.H / 2, -r.D / 2); });
    add(new THREE.PlaneGeometry(r.D, r.H, 8, 4), q => { q.rotateY(-Math.PI / 2); q.translate(r.W / 2, r.H / 2, -r.D / 2); });
    // thin jamb line around the opening + faint volume edges
    const fr = new THREE.LineBasicMaterial({ color: 0xffd7a8, transparent: true, opacity: .5 });
    const w = r.W / 2, jamb = new THREE.BufferGeometry().setFromPoints([[-w, 0], [-w, r.H], [w, r.H], [w, 0]].map(([x, y]) => new THREE.Vector3(x, y, .002)));
    g.add(new THREE.Line(jamb, fr));
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.W, r.H, r.D)); eg.translate(0, r.H / 2, -r.D / 2);
    const em = new THREE.LineBasicMaterial({ color: 0x9aa4ad, transparent: true, opacity: .12 });
    g.add(new THREE.LineSegments(eg, em));
    return { g, mat, fr, em, expo: 1, z: 0 };
  });

  // shared floor with light spilling out of each opening
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uR: { value: ROOMS.map(r => new THREE.Vector4(r.x, 0, r.W, 1)) }, uIntro: { value: 0 } },
    vertexShader: `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec4 uR[3]; uniform float uIntro; varying vec3 vW; varying float vD;
      void main(){ vec3 c = vec3(.016,.011,.008);
        for(int i=0;i<3;i++){ vec4 r=uR[i]; float dz = vW.z - r.y; float dx = (vW.x - r.x)/(r.z*.62);
          float pool = exp(-dx*dx*2.2)*exp(-max(dz,0.)*.55)*smoothstep(-.05,.25,dz);
          c += vec3(1.,.62,.32)*pool*.34*r.w; }
        float grain = fract(sin(dot(floor(vW.xz*60.), vec2(12.9898,78.233)))*43758.5453);
        c += (grain-.5)*.008;
        gl_FragColor = vec4(c*exp(-vD*.03)*uIntro,1.);
        #include <colorspace_fragment>
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), floorMat);
  floor.position.set(1, -.004, 20); scene.add(floor);

  // round tables of 10 laid on the floor in front of each hall (1 table = 10 seats)
  const tc = document.createElement('canvas'); tc.width = tc.height = 128; const x2 = tc.getContext('2d');
  x2.strokeStyle = '#fff'; x2.lineWidth = 5; x2.beginPath(); x2.arc(64, 64, 30, 0, 7); x2.stroke();
  x2.fillStyle = '#fff'; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; x2.beginPath(); x2.arc(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50, 7, 0, 7); x2.fill(); }
  const tTex = new THREE.CanvasTexture(tc);
  const layout = [{ cols: 4, sp: .98 }, { cols: 5, sp: .88 }, { cols: 11, sp: .72 }];
  const tables = []; ROOMS.forEach((r, i) => { const n = r.cap / 10, L = layout[i]; for (let k = 0; k < n; k++) { const c = k % L.cols, row = Math.floor(k / L.cols); tables.push({ room: i, k, x: r.x + (c - (L.cols - 1) / 2) * L.sp, z: .75 + row * L.sp, s: L.sp * .86 }); } });
  const tGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aLit = new THREE.InstancedBufferAttribute(new Float32Array(tables.length), 1); tGeo.setAttribute('aLit', aLit);
  const aVis = new THREE.InstancedBufferAttribute(new Float32Array(tables.length), 1); tGeo.setAttribute('aVis', aVis);
  const tMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tTex }, uIntro: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aLit; attribute float aVis; varying vec2 vUv; varying float vL; varying float vV;
      void main(){ vUv=uv; vL=aLit; vV=aVis; gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float uIntro; varying vec2 vUv; varying float vL; varying float vV;
      void main(){ float a = texture2D(map, vUv).a; vec3 c = mix(vec3(.72,.76,.8), vec3(.25,.85,.45), vL);
        gl_FragColor = vec4(c, a*mix(.3,1.,vL)*vV*uIntro); }`,
  });
  const tMesh = new THREE.InstancedMesh(tGeo, tMat, tables.length);
  const m4 = new THREE.Matrix4();
  tables.forEach((t, i) => { m4.makeScale(t.s, 1, t.s).setPosition(t.x, .01, t.z); tMesh.setMatrixAt(i, m4); });
  tMesh.frustumCulled = false; scene.add(tMesh);

  // sizing
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // camera poses
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = V(0, 2, 16), look = V(-4, 1.5, 0), tp = V(), tl = V(), hp = V(), hl = V(), mp = V(), ml = V();
  let mx = 0, my = 0, smx = 0, smy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const sm = t => t * t * (3 - 2 * t);
  let camF = 10 / 140, t0 = performance.now(), last = t0;
  const lbls = [...document.querySelectorAll('.lbl')], pv = V();

  body.classList.add('ready');
  function frame(now) {
    requestAnimationFrame(frame);
    if (paused || document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const intro = Math.min(1, (now - t0) / 1600), ie = 1 - Math.pow(1 - intro, 3);
    const r = ROOMS[fit], fr = N / r.cap;
    camF += (fr - camF) * Math.min(1, dt * 3);
    const e = .97 + .09 * sm(Math.min(1, camF)); // always close: the hall fills the frame
    const k = mobile ? 1.05 : 1;
    // hero: from a wide stance in front of the house to the hall's own viewpoint
    hp.set(r.x, 1.75, 10 * k).lerp(V(r.x, r.H / 2 + r.vy, r.P + .35), e);
    hl.set(r.x, r.H / 2 + r.vy, -1).lerp(V(r.x, r.H / 2 + r.vy, -r.D), e);
    hp.z += (1 - ie) * 1.4;
    // maquete: high three-quarter view over all halls and their tables
    if (mobile) { const fx = r.x + (fit === 2 ? 0 : .6); mp.set(fx, 8.5, 13 + (fit === 2 ? 4 : 0)); ml.set(fx, .2, 1.6); }
    else { mp.set(1.6, 10.5, 13.5); ml.set(1.6, 0, .9); }
    const p = sm(scrollP);
    tp.lerpVectors(hp, mp, p); tl.lerpVectors(hl, ml, p);
    smx += (mx - smx) * dt * 2; smy += (my - smy) * dt * 2;
    tp.x += smx * .6 * (1 - p * .5); tp.y -= smy * .3;
    const damp = Math.min(1, dt * 2.6);
    pos.lerp(tp, damp); look.lerp(tl, damp);
    cam.position.copy(pos); cam.lookAt(look);
    // rooms: the fitting hall lights up, the others recede and fade to grey
    rooms.forEach((o, i) => {
      const on = i === fit, tE = on ? mix(.5, 1, p) : mix(.2, .62, p), tZ = on ? 0 : -1.6 * (1 - p);
      o.expo += (tE - o.expo) * dt * 3; o.z += (tZ - o.z) * dt * 3;
      o.g.position.z = o.z;
      o.mat.uniforms.uExpo.value = o.expo; o.mat.uniforms.uSat.value = on ? 1 : .6 + .3 * p; o.mat.uniforms.uIntro.value = ie;
      o.fr.color.setHex(0xffd7a8); o.fr.opacity = on ? .55 : .2;
      floorMat.uniforms.uR.value[i].set(ROOMS[i].x, o.z, ROOMS[i].W, o.expo);
    });
    floorMat.uniforms.uIntro.value = ie; tMat.uniforms.uIntro.value = ie;
    const lit = Math.ceil(N / 10);
    tables.forEach((t, i) => {
      const tgt = t.room === fit && t.k < lit ? 1 : 0;
      aLit.array[i] += (tgt - aLit.array[i]) * Math.min(1, dt * 8);
      const vis = t.room === fit ? 1 : .35 + .65 * p;
      aVis.array[i] += (vis - aVis.array[i]) * Math.min(1, dt * 4);
    });
    aLit.needsUpdate = aVis.needsUpdate = true;
    if (p > .3) lbls.forEach((l, i) => {
      const R = ROOMS[i], rows = Math.ceil(R.cap / 10 / layout[i].cols);
      pv.set(R.x, 0, .75 + rows * layout[i].sp + .2).project(cam);
      const sx = (pv.x * .5 + .5) * innerWidth, hw = l.offsetWidth / 2 + 12;
      l.style.visibility = (sx < -hw * .2 || sx > innerWidth + hw * .2) ? 'hidden' : '';
      l.style.transform = `translate(${Math.min(innerWidth - hw, Math.max(hw, sx))}px,${(-pv.y * .5 + .5) * innerHeight}px) translate(-50%,0)`;
    });
    renderer.render(scene, cam);
  }
  const mix = (a, b, t) => a + (b - a) * t;
  requestAnimationFrame(frame);
}
