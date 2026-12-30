// Casa 2 · Persecución en la selva, en 3D (Three.js).
// La cámara va detrás: se ve al mono persiguiendo y al pingüino adelante.
// Control tipo Roblox: palanca a la izquierda para moverse y botón para saltar.
// Reglas: cada puerta de bambú se abre con la letra que sigue (30 s, -6 s si falla);
// si el mono te atrapa, se dice la letra que seguía y vuelves a la última puerta.
import { THREE, penguin, monkey, tree, palm, bush, log, rock, gate, rng } from './3d/modelos.js';
import { Sky } from 'three/addons/objects/Sky.js';

const APP = window.APP, { L, N } = APP;
const COLS = ['red', 'yellow', 'blue', 'green', 'purple'];
const GATE_S = 30, WRONG_S = 6;
const PATH_W = 9, HALF = PATH_W / 2 - .7;          // ancho del camino y límite del pingüino
const SEG = 120;                                    // distancia entre puertas
const P_MAX = 9.5, M_BASE = 7.2;                    // velocidades
const CATCH = 1.7, START_GAP = 8;
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } };
const $ = s => document.querySelector(s);


// temporizadores del juego: se cancelan todos al salir o pausar (así nada sigue sonando por detrás)
const timers = new Set();
function later(fn, ms) { const id = window.setTimeout(() => { timers.delete(id); if (st && !st.paused) fn() }, ms); timers.add(id); return id }
function clearLater() { timers.forEach(id => window.clearTimeout(id)); timers.clear() }
let R = null, st = null, onDone = () => {}, raf = 0, last = 0, booted = false;

// ---------- Audio ----------
const music = { buf: null, src: null, gain: null };
function musicLoad() { const ac = APP.unlock(); if (!ac || music.loading) return; music.loading = fetch('kenney/sfx/persecucion.wav').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { music.buf = b }).catch(() => {}) }
function musicPlay() {
  const ac = APP.unlock(); if (!ac) return; musicStop();
  const go = () => { if (!music.buf || !st || st.musicOff || st.paused || document.hidden || music.src) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = music.buf; s.loop = true; g.gain.value = .3; s.connect(g).connect(ac.destination); s.start(); music.src = s; music.gain = g };
  music.buf ? go() : music.loading && music.loading.then(go);
}
function musicStop() { try { music.src && music.src.stop() } catch (e) {} music.src = null }
function musicTempo(danger, quiet) { if (!music.src) return; try { music.src.playbackRate.value = 1 + danger * .2; music.gain.gain.value = quiet ? .14 : .3 } catch (e) {} }
function monkeyCall() {
  const ac = APP.unlock(); if (!ac) return;
  try {
    [0, .16, .32].forEach((d, i) => {
      const t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(i === 2 ? 520 : 360, t); o.frequency.exponentialRampToValueAtTime(i === 2 ? 900 : 620, t + .1); o.frequency.exponentialRampToValueAtTime(i === 2 ? 600 : 400, t + .14);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .15);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .16);
    });
  } catch (e) {}
}

// ---------- Escena ----------
function boot() {
  if (booted) return; booted = true;
  const host = $('#three2');
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace;
  // luz física: cielo con dispersión atmosférica, tono ACES y el cielo ilumina los materiales
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .5;
  host.appendChild(r.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(55, 1, .1, 1500);
  const sky = new Sky(); sky.scale.setScalar(1000);
  const U = sky.material.uniforms;
  U.turbidity.value = 7; U.rayleigh.value = 1.6; U.mieCoefficient.value = .006; U.mieDirectionalG.value = .86;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 32), THREE.MathUtils.degToRad(35));
  U.sunPosition.value.copy(sunDir);
  scene.add(sky);
  // el mismo cielo, convertido en luz de ambiente y reflejos (iluminación basada en imagen)
  const pm = new THREE.PMREMGenerator(r), skyScene = new THREE.Scene(), sky2 = new Sky(); sky2.scale.setScalar(1000);
  Object.keys(U).forEach(k => { sky2.material.uniforms[k].value = U[k].value }); skyScene.add(sky2);
  scene.environment = pm.fromScene(skyScene).texture; scene.environmentIntensity = .35;
  // neblina de la selva: más densa a lo lejos, del color del horizonte
  const HAZE = 0x9fbfae; scene.fog = new THREE.FogExp2(HAZE, .011);
  scene.add(new THREE.HemisphereLight(0xdff2ff, 0x4a6b3a, .35));
  const sun = new THREE.DirectionalLight(0xffe2b8, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.dir = sunDir;
  scene.add(sun, sun.target);
  const SKY = HAZE;
  // suelo: textura generada (camino de tierra en el centro y pasto a los lados)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const cx = cv.getContext('2d');
  cx.fillStyle = '#5bb05a'; cx.fillRect(0, 0, 256, 256);
  const rr = rng(7);
  for (let i = 0; i < 900; i++) { cx.fillStyle = ['#4fa04f', '#66bb63', '#57a955'][i % 3]; cx.fillRect(rr() * 256, rr() * 256, 2 + rr() * 3, 4 + rr() * 6) }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(30, 30); tex.colorSpace = THREE.SRGBColorSpace;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: tex, roughness: .95, envMapIntensity: .6 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const cv2 = document.createElement('canvas'); cv2.width = 128; cv2.height = 256; const c2 = cv2.getContext('2d');
  const gr = c2.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(201,150,95,0)'); gr.addColorStop(.12, '#c9965f'); gr.addColorStop(.88, '#c9965f'); gr.addColorStop(1, 'rgba(201,150,95,0)');
  c2.fillStyle = gr; c2.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 160; i++) { c2.fillStyle = ['#b88550', '#d6a670', '#a97a4a'][i % 3]; c2.globalAlpha = .7; c2.beginPath(); c2.ellipse(16 + rr() * 96, rr() * 256, 2 + rr() * 4, 1.5 + rr() * 3, 0, 0, 7); c2.fill() }
  const tex2 = new THREE.CanvasTexture(cv2); tex2.wrapT = THREE.RepeatWrapping; tex2.repeat.set(1, 20); tex2.colorSpace = THREE.SRGBColorSpace;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(PATH_W + 1.6, 240), new THREE.MeshStandardMaterial({ map: tex2, transparent: true, roughness: 1 }));
  path.rotation.x = -Math.PI / 2; path.position.y = .02; path.receiveShadow = true; scene.add(path);

  // bosque a los lados (trozos que se reciclan)
  const chunks = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), r2 = rng(100 + i);
    for (let k = 0; k < 22; k++) {
      const side = k % 2 ? 1 : -1, x = side * (PATH_W / 2 + 2 + r2() * 22), z = -r2() * 30;
      const t = r2() < .3 ? palm(r2) : tree(r2); t.position.set(x, 0, z); t.rotation.y = r2() * 6; g.add(t);
      if (k % 3 === 0) { const b = bush(r2); b.position.set(side * (PATH_W / 2 + .8 + r2() * 1.5), 0, -r2() * 30); g.add(b) }
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false } o.matrixAutoUpdate = false; o.updateMatrix() }); g.matrixAutoUpdate = true;
    g.position.z = -i * 30; scene.add(g); chunks.push(g);
  }

  const P = penguin(), M = monkey();
  scene.add(P.root, M.root);
  const blob = (s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(s, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .18, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .04; scene.add(m); return m };
  R = { r, scene, cam, sun, sky, grass, path, chunks, P, M, pShadow: blob(.8), mShadow: blob(.7), host };
  window.addEventListener('resize', resize); resize();
  controls();
}
function resize() {
  if (!R) return;
  const w = R.host.clientWidth || innerWidth, h = R.host.clientHeight || innerHeight;
  R.r.setSize(w, h, false); R.r.domElement.style.width = w + 'px'; R.r.domElement.style.height = h + 'px';
  R.cam.aspect = w / h; R.cam.fov = w < h ? 68 : 52; R.cam.updateProjectionMatrix();
}

// ---------- Controles: palanca + botón de saltar ----------
const input = { x: 0, y: 0, jump: false };
function controls() {
  const pad = $('#joy'), knob = $('#joyK'), jb = $('#jumpB');
  let id = null, c0 = null;
  const set = (e) => {
    const rc = pad.getBoundingClientRect(), R0 = rc.width / 2;
    let dx = e.clientX - (rc.left + R0), dy = e.clientY - (rc.top + R0); const d = Math.hypot(dx, dy);
    if (d > R0) { dx *= R0 / d; dy *= R0 / d }
    knob.style.transform = `translate(${dx}px,${dy}px)`; input.x = dx / R0; input.y = -dy / R0;
  };
  pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); set(e); APP.unlock() });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) set(e) });
  const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; input.x = input.y = 0 };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  jb.addEventListener('pointerdown', e => { e.preventDefault(); input.jump = true; jb.classList.add('on') });
  const jup = () => jb.classList.remove('on'); jb.addEventListener('pointerup', jup); jb.addEventListener('pointerleave', jup);
  // teclado (para probar en computadora)
  const keys = {};
  addEventListener('keydown', e => { keys[e.key] = 1; if (e.key === ' ') input.jump = true; kb() });
  addEventListener('keyup', e => { keys[e.key] = 0; kb() });
  function kb() { if (id !== null) return; input.x = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0); input.y = (keys.ArrowUp || keys.w ? 1 : 0) - (keys.ArrowDown || keys.s ? 1 : 0) }
}

// ---------- HUD ----------
function say(t) { const b = $('#bub3'); b.textContent = t; b.hidden = !t }
function drawStrip() {
  const s = $('#strip3'); if (!s.children.length) L.forEach(([ch]) => { const d = document.createElement('i'); d.textContent = ''; s.appendChild(d) });
  [...s.children].forEach((d, i) => { d.className = i < st.idx ? 'ok' : i === st.idx ? 'now' : ''; d.textContent = i < st.idx ? L[i][0] : '' });
}
function tip(t) { say(t) }

// ---------- Mundo: obstáculos y puertas ----------
function clearWorld() {
  if (!st) return;
  st.obs.forEach(o => R.scene.remove(o.mesh)); st.obs = [];
  if (st.gate) { R.scene.remove(st.gate.mesh); st.gate = null }
}
// coloca los obstáculos entre z0 y la puerta del índice idx
function buildSegment(idx, z0) {
  const zg = z0 - SEG, r = rng(idx * 31 + 7 + st.tries), kinds = ['log'];
  if (idx >= 1) kinds.push('rock');
  if (idx >= 2) kinds.push('river');
  if (idx >= 5) kinds.push('log2');
  let z = z0 - 22;
  while (z > zg + 18) {
    const k = kinds[Math.floor(r() * kinds.length)];
    addObstacle(k, z, r);
    z -= 14 + r() * 10 - Math.min(idx, 10) * .4;
  }
  const g = gate(PATH_W + .4); g.position.z = zg; R.scene.add(g);
  st.gate = { mesh: g, z: zg, idx, open: false };
}
function addObstacle(k, z, r) {
  if (k === 'log' || k === 'log2') {
    const m = log(PATH_W + .6); m.position.set(0, 0, z); R.scene.add(m);
    st.obs.push({ k: 'log', z, mesh: m, d: .6 });
    if (k === 'log2') { const m2 = log(PATH_W + .6); m2.position.set(0, 0, z - 5.5); R.scene.add(m2); st.obs.push({ k: 'log', z: z - 5.5, mesh: m2, d: .6 }) }
  } else if (k === 'rock') {
    // dos o tres rocas dejando un hueco para pasar
    const gapX = (Math.floor(r() * 3) - 1) * 3;
    for (const x of [-3, 0, 3]) if (x !== gapX) { const m = rock(r); m.position.set(x + (r() - .5) * .6, 0, z); m.rotation.y = r() * 6; R.scene.add(m); st.obs.push({ k: 'rock', z, x: m.position.x, mesh: m, d: .8, rad: m.size }) }
  } else if (k === 'river') {
    const w = 2.6 + r() * .6;
    const m = new THREE.Group();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(60, w), new THREE.MeshStandardMaterial({ color: 0x4fb3e8, roughness: .15, metalness: .1, transparent: true, opacity: .92 }));
    water.rotation.x = -Math.PI / 2; water.position.y = .06; water.receiveShadow = true; m.add(water);
    for (const s of [1, -1]) { const bank = new THREE.Mesh(new THREE.BoxGeometry(60, .22, .45), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 1 })); bank.position.set(0, .08, s * (w / 2 + .12)); m.add(bank) }
    // piedritas en la orilla
    for (let i = 0; i < 10; i++) { const st0 = new THREE.Mesh(new THREE.IcosahedronGeometry(.25 + r() * .2, 0), new THREE.MeshStandardMaterial({ color: 0x9aa3a8, flatShading: true })); st0.position.set((r() - .5) * 16, .1, (r() > .5 ? 1 : -1) * (w / 2 + .3)); m.add(st0) }
    m.position.z = z; R.scene.add(m);
    // tapa el pasto y el camino donde está el río
    st.obs.push({ k: 'river', z, mesh: m, d: w / 2, water });
  }
}

// ---------- Estado ----------
function reset(fromIdx = 0) {
  clearWorld();
  st = Object.assign(st || {}, {
    idx: fromIdx, phase: 'intro', pz: 0, px: 0, py: 0, vy: 0, vz: 0, mz: START_GAP, mx: 0, my: 0,
    stun: 0, fall: 0, obs: [], gate: null, t: 0, left: GATE_S, tries: (st && st.tries) || 0, musicOff: false,
    tips: { log: 1, rock: 1, river: 1 }, look: 0, caughtT: 0, inv: 0
  });
  st.segStart = 0;
  buildSegment(st.idx, 0);
  R.P.hat.position.set(-.02, .5, 0); R.P.hat.rotation.set(0, 0, -.1);
  drawStrip(); hideChoices(); $('#card3').hidden = true; $('#timer3').hidden = true;
  R.cam.position.set(2.2, 6, st.mz + 9); st.look3 = null; st.ph = st.mph = 0;
}
function countdown(then) {
  st.phase = 'count'; st.countThen = then; clearLater();
  const el = $('#count3'); let n = 3;
  const step = () => {
    if (!st || st.paused) { el.hidden = true; return }
    el.hidden = false; el.textContent = n > 0 ? n : '¡Corre!';
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    if (n > 0) { APP.sfx('grab', .45, .8 + (3 - n) * .1); APP.say(String(n)); n--; st.countT = later(step, 1000) }
    else { APP.sfx('ok', .6); st.countT = later(() => { el.hidden = true }, 700); then() }
  };
  step();
}
function startRun() {
  st.phase = 'run'; musicPlay();
  say('¡Corre, pingüino! ¡El mono te persigue!');
  APP.say('¡Corre! ¡El mono te persigue!');
}

// ---------- Bucle ----------
function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (!st || st.paused) return;
  st.t += dt;
  update(dt);
  render(dt);
}
function update(dt) {
  const P = R.P, M = R.M;
  // --- pingüino ---
  let want = 0;
  if (st.phase === 'run' || st.phase === 'gate') {
    if (st.stun > 0) st.stun -= dt;
    const ix = input.x, iy = input.y;
    want = st.fall > 0 ? 0 : Math.max(0, iy) * P_MAX * (st.stun > 0 ? .5 : 1);
    if (st.py <= 0 || want > st.vz) st.vz += (want - st.vz) * Math.min(1, dt * (want > st.vz ? 4 : 6));
    if (st.fall <= 0) st.px = Math.max(-HALF, Math.min(HALF, st.px + ix * 7 * dt));
    if (input.jump) { st.jumpBuf = .45; input.jump = false }
    if (st.jumpBuf > 0) st.jumpBuf -= dt;
    if (st.jumpBuf > 0 && st.py <= 0 && st.fall <= 0) { st.jumpBuf = 0; st.vy = 9.2; st.stun = 0; if (iy > .2) st.vz = Math.max(st.vz, P_MAX * .85); APP.sfx('grab', .3, 1.3) }  // al saltar toma impulso hacia adelante
    st.pz -= st.vz * dt;
    // puerta: no se puede pasar si está cerrada
    if (st.gate && !st.gate.open && st.pz < st.gate.z + 1.8) { st.pz = st.gate.z + 1.8; st.vz = 0; if (st.phase === 'run') startGate() }
  }
  input.jump = false;
  // salto y caída al río
  if (st.fall > 0) {
    st.fall -= dt; st.py = Math.max(-1.6, st.py - dt * 4);
    if (st.fall <= 0) { st.py = 0; st.pz = st.fallZ; st.inv = 1.2 }
  } else {
    st.vy -= 26 * dt; st.py = Math.max(0, st.py + st.vy * dt); if (st.py <= 0) st.vy = 0;
  }
  if (st.inv > 0) st.inv -= dt;
  // choques
  if (st.phase === 'run' && st.inv <= 0 && st.fall <= 0) for (const o of st.obs) {
    const dz = Math.abs(st.pz - o.z);
    if (o.done) continue;
    if (o.k === 'log' && dz < .7 && st.py < .85) { hit(o); break }
    if (o.k === 'rock' && dz < .9 && Math.abs(st.px - o.x) < o.rad * .8 + .4 && st.py < 1.2) { hit(o); break }
    if (o.k === 'river' && dz < o.d - .2 && st.py <= 0) { splash(o); break }
    // consejos la primera vez
    if (st.tips[o.k] && o.z < st.pz && st.pz - o.z < 9) { st.tips[o.k] = 0; tip(o.k === 'rock' ? '¡Esquiva las rocas con la palanca!' : o.k === 'river' ? '¡Salta el río!' : '¡Toca el botón para saltar el tronco!') }
  }
  // --- mono ---
  const gap = st.mz - st.pz;
  if (st.phase === 'run') {
    let vm = M_BASE + Math.min(st.idx, 26) * .06;
    if (gap > 15) vm = Math.max(vm, st.vz + 1);           // no se queda muy atrás
    if (st.vz < 1 && gap > 6) vm += 2;                      // si te quedas quieta, se acerca rápido
    st.mz -= vm * dt;
    st.mx += (st.px - st.mx) * Math.min(1, dt * 1.5);
    if (st.mz - st.pz < CATCH) caught();
  } else if (st.phase === 'gate') {
    // el mono se acerca durante los 30 segundos
    st.left -= dt; st.gateGap = st.gateGap || gap;
    const target = CATCH + (st.gateGap - CATCH) * Math.max(0, st.left) / GATE_S;
    st.mz += (st.pz + target - st.mz) * Math.min(1, dt * 3);
    st.mx += (st.px - st.mx) * Math.min(1, dt * 1.5);
    updTimer();
    if (st.left <= 0) caught();
  }
  // brinco del mono cuando el pingüino salta / sobre troncos
  const mo = st.obs.find(o => (o.k === 'log' || o.k === 'river') && Math.abs(st.mz - o.z) < 1.6);
  st.my = mo ? Math.max(st.my, Math.sin(Math.min(1, (1.6 - Math.abs(st.mz - mo.z)) / 1.6) * Math.PI) * 1.3) : Math.max(0, st.my - dt * 4);
  st.danger = Math.max(0, Math.min(1, (7 - (st.mz - st.pz)) / 5));
  // limpiar obstáculos que quedaron atrás
  st.obs = st.obs.filter(o => { if (o.z > st.mz + 12) { R.scene.remove(o.mesh); return false } return true });
}
function hit(o) {
  // rebota hacia atrás, delante del obstáculo, para que pueda volver a saltar
  // tropieza y pasa de largo: pierde velocidad un momento (el mono se acerca) pero nunca se queda trabado
  st.stun = .45; st.vz = Math.min(st.vz, P_MAX * .35); st.inv = .9; st.vy = Math.max(st.vy, 5);
  if (o) o.done = true;
  APP.sfx('bad', .45); monkeyCall(); look(1.1);
  say('¡Uy! ¡Cuidado!');
}
function splash(o) {
  st.fall = 1.0; st.fallZ = o.z - o.d - .8; st.vz = 0; st.inv = 1.8;
  APP.sfx('mix', .5, .6); monkeyCall(); look(1.4);
  say('¡Al agua! ¡Salta más fuerte!');
}
function look(s) { st.look = s }

// ---------- Dibujo ----------
function render(dt) {
  const { P, M, cam, sun } = R, t = st.t;
  // pingüino
  P.root.position.set(st.px, st.py, st.pz);
  st.yaw = (st.yaw || 0) + ((-input.x * .35 * (st.vz > 1 ? 1 : .3)) - (st.yaw || 0)) * Math.min(1, dt * 8);
  P.root.rotation.y = st.yaw;
  const run = Math.min(1, st.vz / P_MAX);
  st.ph = (st.ph || 0) + dt * (8 + run * 8); const ph = st.ph;
  st.lean = (st.lean || 0) + ((-.18 * run - (st.stun > 0 ? .3 : 0)) - (st.lean || 0)) * Math.min(1, dt * 8);
  // aplastarse al caer y estirarse en el aire
  const sq = st.py > 0 ? 1 + Math.min(.12, Math.abs(st.vy) * .012) : 1 - (st.land > 0 ? st.land * .5 : 0);
  if (st.land > 0) st.land -= dt; if (st.wasAir && st.py <= 0) st.land = .18; st.wasAir = st.py > 0;
  P.root.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  P.feet.forEach((f, i) => { const s = Math.sin(ph + i * Math.PI); f.position.x = f.base.x + s * .35 * run; f.position.y = f.base.y + Math.max(0, Math.cos(ph + i * Math.PI)) * .3 * run });
  P.body.position.y = Math.abs(Math.sin(ph)) * .15 * run;
  P.inner.rotation.z = st.lean;
  P.wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (.15 + (st.py > 0 ? 1.1 : .5 + Math.sin(ph) * .4) * (run + (st.py > 0 ? 1 : 0)) * .8) });
  P.scarf.rotation.z = Math.sin(t * 14) * .25 * (run + .2);
  // mirar atrás asustado cuando el mono está cerca o al chocar
  if (st.look > 0) st.look -= dt;
  const back = st.look > 0 || st.danger > .7 || st.phase === 'caught';
  P.head.rotation.y += ((back ? -2.2 : 0) - P.head.rotation.y) * Math.min(1, dt * 10);
  P.eyes.eye.visible = !back; P.eyes.scared.visible = back;
  R.pShadow.position.set(st.px, .04, st.pz); R.pShadow.scale.setScalar(1 - Math.min(.5, st.py * .2));
  // mono
  st.mrun = (st.mrun || 0) + (((st.phase === 'run' || st.phase === 'gate') ? 1 : 0) - (st.mrun || 0)) * Math.min(1, dt * 5);
  const mrun = st.mrun; st.mph = (st.mph || 0) + dt * 13 * (.4 + .6 * mrun); const mph = st.mph;
  M.root.position.set(st.mx, st.my, st.mz);
  M.legs.forEach((l, i) => l.rotation.z = Math.sin(mph + i * Math.PI) * .7 * mrun);
  const reach = st.danger;
  M.arms.forEach((a, i) => a.rotation.z = (Math.sin(mph + i * Math.PI + Math.PI) * .6) * (1 - reach) * mrun + reach * (1.9 + Math.sin(t * 9 + i) * .25));
  M.body.position.y = Math.abs(Math.sin(mph)) * .12 * mrun;
  M.tail.rotation.z = Math.sin(t * 5) * .3;
  M.head.rotation.z = Math.sin(t * 3) * .08;
  R.mShadow.position.set(st.mx, .04, st.mz);
  // cámara detrás del mono, un poco a un lado, mirando al pingüino
  const portrait = R.cam.aspect < 1;
  const cz = st.mz + (portrait ? 6.5 : 5.5), cy = portrait ? 5.6 : 4.8, cxp = st.mx * .5 + 1.8;
  const shake = st.stun > 0 && !calm() ? (Math.random() - .5) * .25 : 0;
  cam.position.x += (cxp - cam.position.x) * Math.min(1, dt * 4); cam.position.y += (cy - cam.position.y) * Math.min(1, dt * 4);
  cam.position.z += (cz - cam.position.z) * Math.min(1, dt * 6);
  st.look3 = st.look3 || new THREE.Vector3(st.px * .6, 1.4, st.pz - 5);
  st.look3.lerp(new THREE.Vector3(st.px * .6, 1.4 + st.py * .25, st.pz - 5), Math.min(1, dt * 7));
  cam.lookAt(st.look3.x + shake, st.look3.y + shake, st.look3.z);
  // sol y sombras siguen al pingüino
  R.sun.target.position.set(st.px, 0, st.pz - 8); R.sun.position.copy(R.sun.target.position).addScaledVector(R.sun.dir, 50);
  R.sky.position.copy(cam.position);
  // suelo y bosque siguen el avance
  const gz = Math.round(st.pz / 10) * 10; R.grass.position.z = gz - 60; R.path.position.z = gz - 60;
  R.chunks.forEach(c => { while (c.position.z > cam.position.z + 15) c.position.z -= 180; while (c.position.z < cam.position.z - 175) c.position.z += 180 });
  // río: brillo del agua
  st.obs.forEach(o => { if (o.water) o.water.material.color.setHSL(.56, .7, .6 + Math.sin(t * 3 + o.z) * .03) });
  // puerta abriéndose
  if (st.gate && st.gate.open) st.gate.mesh.bars.position.y = Math.min(st.gate.mesh.H + .5, st.gate.mesh.bars.position.y + dt * 6);
  // peligro
  $('#danger3').style.opacity = (st.phase === 'run' || st.phase === 'gate' ? st.danger * .85 : 0).toFixed(2);
  musicTempo(st.danger || 0, st.phase === 'gate');
  if (st.phase === 'gate') placeChoices();
  R.r.render(R.scene, cam);
}

// ---------- Puerta con letras ----------
let choices = [];
function startGate() {
  st.phase = 'gate'; st.left = GATE_S; st.gateGap = st.mz - st.pz;
  const i = st.idx, pool = [];
  for (let d = -3; d <= 3; d++) { const k = i + d; if (d && k >= 0 && k < N) pool.push(k) }
  pool.sort(() => Math.random() - .5);
  const opts = [i, pool[0], pool[1]].sort(() => Math.random() - .5);
  const box = $('#letters3'); box.innerHTML = '';
  choices = opts.map((k, j) => {
    const el = document.createElement('img'); el.src = 'img3d/b3_' + k + '.png'; el.className = 'lt3'; el.draggable = false; el.ch = k;
    el.style.animationDelay = j * .12 + 's'; box.appendChild(el); dragable(el); return el;
  });
  $('#timer3').hidden = false;
  askLetter();
}
function askLetter() {
  const t = st.idx === 0 ? '¿Con qué letra empieza el abecedario?' : '¿Qué letra sigue después de la ' + L[st.idx - 1][0] + '?';
  say(t); APP.say(st.idx === 0 ? t : '¿Qué letra sigue después de la ' + L[st.idx - 1][1] + '?');
}
function hideChoices() { $('#letters3').innerHTML = ''; choices = [] }
function placeChoices() {}
function gateRect() {
  // rectángulo de la puerta en pantalla (se acepta soltar la letra en cualquier parte)
  const g = st.gate.mesh, v = new THREE.Vector3(), rc = R.r.domElement.getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of [[-PATH_W / 2, 0], [PATH_W / 2, 0], [-PATH_W / 2, g.H], [PATH_W / 2, g.H]]) {
    v.set(x, y, st.gate.z).project(R.cam);
    const sx = rc.left + (v.x + 1) / 2 * rc.width, sy = rc.top + (1 - v.y) / 2 * rc.height;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  return { x0, y0, x1, y1 };
}
function dragable(el) {
  let id = null, ox = 0, oy = 0, moved = false;
  el.addEventListener('pointerdown', e => { if (st.phase !== 'gate') return; id = e.pointerId; el.setPointerCapture(id); const r = el.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top; moved = false; el.classList.add('drag'); el.sx = e.clientX; el.sy = e.clientY; APP.sfx('grab', .35) });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (Math.hypot(e.clientX - el.sx, e.clientY - el.sy) > 8) moved = true;
    el.style.transform = `translate(${e.clientX - el.sx}px,${e.clientY - el.sy}px) scale(1.15)`;
  });
  const up = e => {
    if (e.pointerId !== id) return; id = null; el.classList.remove('drag');
    if (!moved) { el.style.transform = ''; APP.say(L[el.ch][1]); return }
    const g = gateRect(), m = 30, x = e.clientX, y = e.clientY;
    const on = x > g.x0 - m && x < g.x1 + m && y > g.y0 - m && y < g.y1 + m;
    if (!on) { el.style.transform = ''; APP.sfx('back', .3); return }
    if (el.ch === st.idx) openGate(el); else wrongLetter(el);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function wrongLetter(el) {
  const k = L[st.idx][0]; APP.S.errors2 = APP.S.errors2 || {}; APP.S.errors2[k] = (APP.S.errors2[k] || 0) + 1; APP.save();
  APP.sfx('bad', .5); monkeyCall(); look(1);
  el.classList.add('shake'); later(() => { el.classList.remove('shake'); el.style.transform = '' }, 450);
  APP.say('Esa es la ' + L[el.ch][1]);
  st.left = Math.max(.5, st.left - WRONG_S);
}
function openGate(el) {
  st.phase = 'open'; st.gate.open = true; $('#timer3').hidden = true;
  choices.forEach(c => { if (c !== el) c.classList.add('gone') });
  el.classList.add('into');
  APP.sfx('cheer', .75); later(() => APP.sfx('kids', .55, .97 + Math.random() * .08), 250);
  later(() => APP.say(L[st.idx][1]), 1300);
  say(['¡Muy bien!', '¡Eso es!', '¡Genial!', '¡La puerta se abrió!'][Math.floor(Math.random() * 4)]);
  later(afterOpen, 1700);
}
function afterOpen() {
    hideChoices();
    st.idx++; drawStrip(); APP.S.casa2 = Math.max(APP.S.casa2 || 0, st.idx); APP.save();
    if (st.idx >= N) return win();
    const z0 = st.gate.z; R.scene.remove(st.gate.mesh); st.gate = null; st.gateGap = 0;
    buildSegment(st.idx, z0);
    st.mz = Math.max(st.mz, st.pz + 6);                     // el mono se queda un poco atrás
    st.phase = 'run'; say('¡Corre! ¡Que no te alcance!');
}
function updTimer() {
  const f = Math.max(0, st.left) / GATE_S, el = $('#timer3');
  el.style.setProperty('--f', f.toFixed(3)); el.textContent = Math.ceil(Math.max(0, st.left));
  el.classList.toggle('hurry', st.left < 8);
}

// ---------- Atrapado ----------
function caught() {
  if (st.phase === 'caught') return;
  st.phase = 'caught'; musicStop(); hideChoices(); $('#timer3').hidden = true;
  monkeyCall(); APP.sfx('bad', .5); APP.say('¡Te atrapé!'); say('¡Uy! ¡El mono te atrapó!');
  st.mz = st.pz + 1.1; st.my = 1.2; st.vz = 0;
  R.P.hat.position.y = 1.6; R.P.hat.rotation.z = -1.2;
  later(() => { st.my = 0 }, 300);
  later(showAnswer, 1700);
}
function showAnswer() {
  const c = $('#card3'), L0 = L[st.idx];
  c.querySelector('img').src = 'img3d/b3_' + st.idx + '.png';
  c.querySelector('p').textContent = 'La letra que seguía era la ' + L0[0];
  c.hidden = false; say('');
  APP.say('La letra que seguía era la ' + L0[1]);
  later(() => { c.hidden = true; retry() }, 3800);
}
function retry() {
  // vuelve a empezar desde la última puerta alcanzada
  st.tries++;
  const i = st.idx;
  reset(i);
  say('¡Otra vez!'); countdown(() => { startRun(); say('¡Corre! ¡Que no te alcance!') });
}

// ---------- Final ----------
function win() {
  st.phase = 'win'; musicStop(); APP.S.done2 = true; APP.save();
  say('¡Escapaste del mono! ¡Sabes todo el abecedario!');
  R.scene.remove(st.gate.mesh); st.gate = null;
  st.mz = st.pz + 14;
  APP.sfx('tada', .7); later(() => { APP.sfx('win', .7); APP.sfx('kids', .6) }, 250);
  APP.say('¡Escapaste del mono! ¡Sabes todo el abecedario!');
  const jump = () => { if (st.phase !== 'win') return; if (st.py <= 0) st.vy = 8; later(jump, 700) }; jump();
  later(() => onDone(), 2600);
}

// ---------- API ----------
window.Juego2 = {
  start(cb) {
    onDone = cb || (() => {});
    boot(); resize(); musicLoad();
    reset(0); st.paused = false; st.musicOff = false;
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
    say('Usa la palanca para correr y el botón para saltar');
    APP.say('Usa la palanca para correr y el botón para saltar');
    st.countT = later(() => { if (st.phase === 'intro') countdown(startRun) }, 2600);
    return Promise.resolve();
  },
  // la app pasa a segundo plano (botón de inicio, otra app, pantalla apagada): todo se congela
  pause() {
    if (!st || st.paused) return;
    st.paused = true; clearLater(); $('#count3').hidden = true; musicStop(); cancelAnimationFrame(raf);
  },
  // al volver: cuenta 3-2-1 y sigue donde estaba
  resume() {
    if (!st || !st.paused || st.musicOff) return;
    st.paused = false; input.x = input.y = 0; input.jump = false;
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
    const ph = st.phase;
    if (ph === 'run' || ph === 'gate') countdown(() => { st.phase = ph; musicPlay(); if (ph === 'gate') askLetter() });
    else if (ph === 'count') countdown(st.countThen || startRun);
    else if (ph === 'intro') countdown(startRun);
    else if (ph === 'open') { afterOpen(); if (st.phase === 'run') countdown(() => { st.phase = 'run'; musicPlay() }) }
    else if (ph === 'caught') showAnswer();
    else if (ph === 'win') onDone();
  },
  stop() { musicStop(); clearLater(); if (st) { st.paused = true; st.musicOff = true } $('#count3').hidden = true; cancelAnimationFrame(raf) },
  _st: () => st, _R: () => R, _input: input,
  _debug: { caught: () => caught(), gate: () => { st.pz = st.gate.z + 3; st.mz = st.pz + 7; st.mx = st.px; R.cam.position.z = st.mz + 6 }, hit: () => hit({}) }
};
