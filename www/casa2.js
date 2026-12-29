// Casa 2 · Persecución en la selva (Phaser 4).
// El pingüino corre de perfil y un mono lo persigue. Toca para saltar (troncos, ríos, abismos, cáscaras),
// desliza hacia abajo para agacharse (ramas). Hay puentes colgantes con una tabla rota.
// En cada barrera de bambú: arrastrar a la cerradura la letra que sigue del abecedario (3 opciones, 30 s).
// Si el mono lo alcanza, dice qué letra seguía y se retoma desde esa misma barrera.
window.Juego2 = (() => {
  const APP = window.APP;
  const { L, N } = APP;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const R = 2;
  const GATE_S = 30, WRONG_S = 6, JUMP_T = 450;
  const COLS = ['red', 'yellow', 'blue', 'green', 'purple'];
  const TXT = { red: '#fff', yellow: '#7a4a00', blue: '#fff', green: '#fff', purple: '#fff' };
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } };
  let game = null, sc = null, ready = null, imgs = null, onDone = () => {};

  function loadArt() {
    if (imgs) return Promise.resolve(imgs);
    const A = Object.assign({}, window.ARTE, window.ARTE2), out = {};
    return Promise.all(Object.keys(A).map(k => new Promise(res => {
      const [s, w, h] = A[k];
      const im = new Image();
      im.onload = () => { out[k] = im; res() }; im.onerror = () => res();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(`width="${w}" height="${h}"`, `width="${w * R}" height="${h * R}"`));
    }))).then(() => (imgs = out));
  }
  const font = (w = '700') => ({ fontFamily: 'Fredoka, system-ui, sans-serif', fontStyle: w });

  // ---------- Música de persecución (bucle que se acelera con el peligro) ----------
  const music = { buf: null, src: null, gain: null };
  function musicLoad() { const ac = APP.unlock(); if (!ac || music.loading) return; music.loading = fetch('kenney/sfx/persecucion.wav').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { music.buf = b }).catch(() => {}) }
  function musicPlay() {
    const ac = APP.unlock(); if (!ac) return; musicStop();
    const go = () => { if (!music.buf || !sc || sc.musicOff || music.src) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = music.buf; s.loop = true; g.gain.value = .32; s.connect(g).connect(ac.destination); s.start(); music.src = s; music.gain = g };
    music.buf ? go() : music.loading && music.loading.then(go);
  }
  function musicStop() { try { music.src && music.src.stop() } catch (e) {} music.src = null }
  function musicTempo(danger, quiet) { if (!music.src) return; try { music.src.playbackRate.value = 1 + danger * .2; music.gain.gain.value = quiet ? .16 : .32 } catch (e) {} }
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

  class Casa2 extends Phaser.Scene {
    constructor() { super('casa2') }
    preload() {
      ['star_01', 'star_02', 'star_03', 'spark_01'].forEach(k => this.load.image(k, 'kenney/fx/' + k + '.png'));
      this.load.image('cross', 'kenney/ui/red_cross.png');
      // Arte 3D (Three.js, scripts/arte3d/generar2.html)
      ['scarf', 'footB', 'body', 'footF', 'wing', 'eye', 'happy', 'scared', 'beak', 'hat', 'sweat'].forEach(k => this.load.image('pp3_' + k, 'img3d/pp3_' + k + '.png'));
      ['tail', 'legB', 'armB', 'body', 'legF', 'head', 'armF'].forEach(k => this.load.image('pm3_' + k, 'img3d/pm3_' + k + '.png'));
      ['log3', 'branch3', 'banana3', 'gate_posts3', 'gate_bars3'].forEach(k => this.load.image(k, 'img3d/' + k + '.png'));
      L.forEach((_, i) => this.load.image('b3_' + i, 'img3d/b3_' + i + '.png'));
    }
    create() {
      sc = this;
      for (const k in imgs) if (!this.textures.exists(k)) this.textures.addImage(k, imgs[k]);
      this.cameras.main.setZoom(DPR).setOrigin(0, 0);
      this.input.dragDistanceThreshold = 8;
      this.input.topOnly = true;
      this.dangerImg = this.add.image(0, 0, 'danger').setOrigin(0, 0).setDepth(39).setAlpha(0);

      const ts = (k, d) => this.add.tileSprite(0, 0, 10, 10, k).setOrigin(0, 0).setDepth(d);
      this.far = ts('j_far', 0); this.mid = ts('j_mid', 1); this.ground = ts('j_ground', 3); this.front = ts('j_front', 30); this.vines = ts('j_vines', 2);
      this.bridgeG = this.add.graphics().setDepth(6);

      // las partes 3D miden 520 px (260 unidades) y comparten encuadre; baseY sirve para el rebote al correr
      const part = (c, k, ox = .5, oy = .5) => { const im = this.add.image((ox - .5) * 260, (oy - .5) * 260, k).setOrigin(ox, oy).setScale(1 / R); im.baseY = im.y; c.add(im); return im };
      // Pingüino de perfil
      const pc = this.add.container(0, 0).setDepth(12);
      this.p = { c: pc,
        scarf: part(pc, 'pp3_scarf', 0.3763, 0.447), footB: part(pc, 'pp3_footB', 0.5597, 0.8602),
        body: part(pc, 'pp3_body'), footF: part(pc, 'pp3_footF', 0.4987, 0.8939), wing: part(pc, 'pp3_wing', 0.4251, 0.4967),
        eye: part(pc, 'pp3_eye', 0.6863, 0.335), happy: part(pc, 'pp3_happy', 0.6863, 0.335).setVisible(false), scared: part(pc, 'pp3_scared', 0.6863, 0.335).setVisible(false),
        beak: part(pc, 'pp3_beak', 0.7167, 0.3808), hat: part(pc, 'pp3_hat', 0.5257, 0.204), sweat: part(pc, 'pp3_sweat').setVisible(false) };
      this.mark = this.add.image(0, 0, 'mark').setDepth(41).setVisible(false);
      // Mono de perfil
      const mc = this.add.container(0, 0).setDepth(11);
      this.m = { c: mc, tail: part(mc, 'pm3_tail', 0.3836, 0.6915), legB: part(mc, 'pm3_legB', 0.5072, 0.7301), armB: part(mc, 'pm3_armB', 0.5745, 0.5098),
        body: part(mc, 'pm3_body'), legF: part(mc, 'pm3_legF', 0.471, 0.751), head: part(mc, 'pm3_head', 0.5803, 0.4713), armF: part(mc, 'pm3_armF', 0.519, 0.5266) };

      // HUD
      this.strip = this.add.container(0, 0).setDepth(40);
      this.bub = this.add.container(0, 0).setDepth(41);
      this.bubG = this.add.graphics(); this.bubT = this.add.text(0, 0, '', { ...font('600'), color: '#1d2a44' }).setOrigin(0, .5).setResolution(DPR * 1.5);
      this.spk = this.add.image(0, 0, 'speaker').setScale(.7 / R);
      this.bub.add([this.bubG, this.bubT, this.spk]);
      this.bub.setInteractive(new Phaser.Geom.Rectangle(0, 0, 10, 10), Phaser.Geom.Rectangle.Contains);
      this.bub.on('pointerdown', () => { if (this.phase === 'gate') askLetter() });
      this.tip = this.add.image(0, 0, 'hand').setDepth(42).setVisible(false);

      // Partículas
      this.stars = this.add.particles(0, 0, 'star_01', { lifespan: 800, speed: { min: 80, max: 230 }, scale: { start: .32, end: 0 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, tint: [0xffe066, 0xffffff, 0xff9fe0, 0x9ff3ff], emitting: false }).setDepth(45);
      this.leaves = this.add.particles(0, 0, 'leaf', { lifespan: 1200, speed: { min: 60, max: 200 }, angle: { min: 200, max: 340 }, gravityY: 300, rotate: { min: 0, max: 360 }, scale: { min: .5, max: .9 }, emitting: false }).setDepth(44);
      this.drops = this.add.particles(0, 0, 'drop', { lifespan: 700, speed: { min: 120, max: 260 }, angle: { min: 220, max: 320 }, gravityY: 700, scale: { min: .5, max: 1 }, emitting: false }).setDepth(44);
      this.confetti = this.add.particles(0, 0, 'confetti', { lifespan: 3200, speedY: { min: 120, max: 260 }, speedX: { min: -60, max: 60 }, rotate: { start: 0, end: 540 }, scale: { min: .22, max: .42 }, tint: [0xff6b5b, 0xffbf1f, 0x2ea4e6, 0x43b83f, 0x8a63f0, 0xff8fb0], gravityY: 60, emitting: false }).setDepth(46);
      this.dust = this.add.particles(0, 0, 'dust', { lifespan: 450, speedX: { min: -160, max: -90 }, speedY: { min: -40, max: -10 }, scale: { start: .35, end: .05 }, alpha: { start: .8, end: 0 }, emitting: false }).setDepth(11);
      this.streaks = this.add.particles(0, 0, 'streak', { lifespan: 500, speedX: { min: -900, max: -600 }, scaleX: { min: .6, max: 1.4 }, scaleY: .5, alpha: { start: .55, end: 0 }, emitting: false }).setDepth(29);

      // Controles
      this.input.on('pointerdown', (p, over) => { if (over && over.length) return; this.down = { x: p.x, y: p.y } });
      this.input.on('pointerup', (p) => { const d = this.down; this.down = null; if (!d || this.phase !== 'run') return; ((p.y - d.y) / DPR) > 34 ? duck() : jump() });
      this.input.on('gameobjectdown', (p, obj) => { if (obj.ch != null) tapLetter(obj) });
      this.input.on('dragstart', (p, obj) => { if (obj.ch == null || this.phase !== 'gate') return; obj.setDepth(35); this.tweens.add({ targets: obj, scale: 1.15, duration: 120 }); APP.sfx('grab', .35) });
      this.input.on('drag', (p, obj, x, y) => { if (obj.ch != null && this.phase === 'gate') obj.setPosition(x, y) });
      this.input.on('dragend', (p, obj) => { if (obj.ch != null) dropLetter(obj, p) });

      this.scale.on('resize', () => layout());
      this.events.on('update', (t, dt) => tick(Math.min(dt, 50) / 1000));
      ready && ready();
    }
  }

  // ---------- Disposición ----------
  function headerBottom() { const h = document.querySelector('#game2 .gh'); return h ? h.getBoundingClientRect().bottom : 70 }
  function layout() {
    if (!sc || !sc.p) return;
    const W = window.innerWidth, H = window.innerHeight; sc.W = W; sc.H = H;
    const top = headerBottom() + 4, land = W > H * 1.1;
    const ph = Math.max(80, Math.min(190, Math.min(H * (land ? .24 : .16), W * .28)));
    const gy = Math.round(H * (land ? .8 : .74));
    Object.assign(sc, { ph, gy, top, land, px: Math.round(W * (land ? .46 : .5)) });
    const fit = (t, y, h, texH) => { t.setPosition(0, y).setSize(W, h); t.setTileScale(h / (texH * R)) };
    fit(sc.far, gy - H * .5, H * .5, 300); fit(sc.mid, gy - H * .52, H * .55, 360); fit(sc.vines, top - 10, Math.min(H * .22, 200), 220);
    fit(sc.ground, gy - 14, H - gy + 14, 200); fit(sc.front, H - Math.min(H * .12, 110), Math.min(H * .12, 110), 130);
    sc.p.c.setScale(ph / PK); sc.m.c.setScale(ph * 1.05 / PK);
    sc.p.c.x = sc.px; sc.pBase = gy - ph * .5 + 6; sc.mBase = gy - ph * 1.05 * .5 + 6;
    sc.dangerImg.setDisplaySize(W, H);
    drawStrip(); drawBubble();
    if (sc.gate) placeGateStuff();
    sc.obs.forEach(o => { if (o.img) sizeObstacle(o) });
  }

  // ---------- HUD ----------
  function drawStrip() {
    const s = sc.strip; s.removeAll(true);
    const W = sc.W, per = W < 520 ? 14 : 27, rows = Math.ceil(N / per), d = Math.min(30, (W - 24) / per - 4);
    sc.stripH = rows * (d + 5);
    const pw = Math.min(W - 12, per * (d + 4) + 16);
    s.add(sc.add.graphics().fillStyle(0xffffff, .88).fillRoundedRect(W / 2 - pw / 2, sc.top - 2, pw, sc.stripH + 8, 16).lineStyle(2, 0x9fd6b0, 1).strokeRoundedRect(W / 2 - pw / 2, sc.top - 2, pw, sc.stripH + 8, 16));
    for (let i = 0; i < N; i++) {
      const r = Math.floor(i / per), c = i % per, n = Math.min(per, N - r * per);
      const x = W / 2 - (n * (d + 4)) / 2 + c * (d + 4) + d / 2, y = sc.top + 4 + r * (d + 5) + d / 2;
      const done = i < sc.idx, g = sc.add.graphics();
      g.fillStyle(done ? 0xffffff : 0x9fd6b0, done ? 1 : .55).fillCircle(x, y, d / 2);
      if (done) g.lineStyle(3, 0x43b83f, 1).strokeCircle(x, y, d / 2 - 1);
      s.add(g);
      if (done) s.add(sc.add.text(x, y, L[i][0], { ...font(), color: '#2b8b2b', fontSize: Math.round(d * .62) + 'px' }).setOrigin(.5).setResolution(DPR * 1.5));
    }
  }
  function drawBubble() {
    const w = Math.min(sc.W - 24, 560), h = Math.min(86, Math.max(60, sc.H * .085)), x = (sc.W - w) / 2, y = sc.top + sc.stripH + 16;
    sc.bub.setPosition(x, y); sc.bubW = w; sc.bubH = h; sc.bub.input.hitArea.setTo(0, 0, w, h);
    const g = sc.bubG; g.clear();
    g.fillStyle(0x1d2a44, .14).fillRoundedRect(3, 5, w, h, 20).fillStyle(0xffffff, 1).fillRoundedRect(0, 0, w, h, 20).lineStyle(3, 0x9fd6b0, 1).strokeRoundedRect(0, 0, w, h, 20);
    const showSpk = sc.phase === 'gate', sp = showSpk ? h * .7 : 0;
    sc.spk.setVisible(showSpk).setDisplaySize(sp, sp).setPosition(12 + sp / 2, h / 2);
    sc.bubT.setPosition(16 + (sp ? sp + 8 : 0), h / 2).setWordWrapWidth(w - 30 - sp);
    let fs = Math.max(15, Math.min(28, Math.round(h * .3))); sc.bubT.setFontSize(fs);
    while (sc.bubT.height > h - 8 && fs > 12) sc.bubT.setFontSize(--fs);
    sc.bub.setVisible(!!sc.bubT.text);
  }
  function say(text) { sc.bubT.setText(text); drawBubble(); if (text) sc.tweens.add({ targets: sc.bub, scale: { from: .94, to: 1 }, duration: 240, ease: 'Back.out' }) }

  // ---------- Personajes ----------
  const PK = 220; // escala de los personajes 3D (encuadre de 260 unidades)
  const P_FOOT = { B: [(0.5597 - .5) * 260, (0.8602 - .5) * 260], F: [(0.4987 - .5) * 260, (0.8939 - .5) * 260] };
  // partes que rebotan junto con el cuerpo al correr
  const P_BOB = ['body', 'eye', 'happy', 'scared', 'beak', 'hat', 'sweat', 'wing', 'scarf'], M_BOB = ['body', 'head', 'armF', 'armB', 'tail'];
  function runAnim(on) {
    const { p, m } = sc;
    [p.c, m.c, ...Object.values(p).filter(o => o && o.baseY !== undefined), ...Object.values(m).filter(o => o && o.baseY !== undefined)].forEach(o => sc.tweens.killTweensOf(o));
    p.footB.setPosition(...P_FOOT.B); p.footF.setPosition(...P_FOOT.F);
    [p.wing, p.footB, p.footF, p.scarf, m.armF, m.armB, m.legF, m.legB, m.tail, m.head].forEach(o => o.angle = 0);
    P_BOB.forEach(k => p[k].y = p[k].baseY); M_BOB.forEach(k => m[k].y = m[k].baseY); p.c.angle = 0; p.c.setScale(sc.ph / PK); sc.ducking = false;
    sc.running = !!on;
    if (!on) return;
    const t = 150;
    sc.tweens.add({ targets: p.c, angle: { from: 5, to: 9 }, duration: t, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: p.footF, x: { from: P_FOOT.F[0] + 14, to: P_FOOT.F[0] - 14 }, y: { from: P_FOOT.F[1], to: P_FOOT.F[1] - 22 }, angle: { from: 18, to: -12 }, duration: t, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: p.footB, x: { from: P_FOOT.B[0] - 14, to: P_FOOT.B[0] + 14 }, y: { from: P_FOOT.B[1] - 22, to: P_FOOT.B[1] }, angle: { from: -12, to: 18 }, duration: t, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    P_BOB.forEach(k => sc.tweens.add({ targets: p[k], y: { from: p[k].baseY, to: p[k].baseY - 12 }, duration: t, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
    sc.tweens.add({ targets: p.wing, angle: { from: -40, to: 25 }, duration: t, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: p.scarf, angle: { from: -12, to: 10 }, duration: 110, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: m.legF, angle: { from: -38, to: 34 }, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: m.legB, angle: { from: 34, to: -38 }, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: m.armF, angle: { from: -24, to: 12 }, duration: 170, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: m.armB, angle: { from: 18, to: -20 }, duration: 170, yoyo: true, repeat: -1 });
    M_BOB.forEach(k => sc.tweens.add({ targets: m[k], y: { from: m[k].baseY, to: m[k].baseY - 10 }, duration: 170, yoyo: true, repeat: -1 }));
    sc.tweens.add({ targets: m.tail, angle: { from: -14, to: 14 }, duration: 260, yoyo: true, repeat: -1 });
  }
  function face(k) { const { eye, happy, scared } = sc.p; eye.setVisible(k === 'eye'); happy.setVisible(k === 'happy'); scared.setVisible(k === 'scared') }
  function happy(ms = 1000) { face('happy'); sc.time.delayedCall(ms, () => face(sc.danger > .6 ? 'scared' : 'eye')) }
  function startle() {
    // el pingüino mira hacia atrás asustado
    const { p } = sc, k = sc.ph / PK, mw = sc.ph * .25, mh = sc.ph * .33;
    sc.mark.setPosition(sc.px + sc.ph * .1, sc.p.c.y - sc.ph * .85).setVisible(true).setDisplaySize(mw * .2, mh * .2);
    sc.tweens.add({ targets: sc.mark, displayWidth: mw, displayHeight: mh, duration: 220, ease: 'Back.out', hold: 600, onComplete: () => sc.mark.setVisible(false) });
    face('scared'); p.sweat.setVisible(true);
    if (!sc.ducking) sc.tweens.add({ targets: p.c, scaleX: -k, duration: 90, yoyo: true, hold: 260, onComplete: () => p.c.setScale(k) });
    sc.time.delayedCall(900, () => { p.sweat.setVisible(false); if (sc.phase === 'run') face(sc.danger > .6 ? 'scared' : 'eye') });
  }
  const jy = { v: 0 };
  function jump() {
    if (sc.jumping || sc.ducking || sc.fall) return; sc.jumping = true; hideTip();
    APP.sfx('mix', .4, 1.4);
    sc.tweens.add({ targets: jy, v: sc.ph * 1.05, duration: JUMP_T, ease: 'Quad.out', yoyo: true, onComplete: () => { sc.jumping = false; jy.v = 0; if (!calm()) sc.dust.explode(3, sc.px, sc.gy - 4) } });
  }
  function duck() {
    if (sc.jumping || sc.ducking || sc.fall) return; sc.ducking = true; hideTip();
    APP.sfx('back', .35);
    const k = sc.ph / PK;
    sc.tweens.add({ targets: sc.p.c, scaleY: k * .55, duration: 110, hold: 700, yoyo: true, onComplete: () => { sc.ducking = false; sc.p.c.setScale(k) } });
  }
  function monkeyX(gap) { return sc.px - sc.ph * .75 - Math.max(0, gap) * (sc.px - sc.ph * 1.15) }
  function groundOff(x) {
    const b = sc.bridge; if (!b) return 0;
    const t = (x - b.x0) / b.len; if (t <= 0 || t >= 1) return 0;
    return Math.sin(Math.PI * t) * (sc.ph * .32 + b.wob);
  }

  // ---------- Bucle ----------
  function tick(dt) {
    if (!sc || !sc.p || sc.paused) return;
    const v = sc.speed;
    if (sc.phase === 'run' || sc.phase === 'win') {
      const sh = (t, f) => { t.tilePositionX += v * dt * f / t.tileScaleX };
      sh(sc.far, .12); sh(sc.mid, .35); sh(sc.vines, .5); sh(sc.ground, 1); sh(sc.front, 1.3);
      if (!calm() && sc.phase === 'run') { sc.stT = (sc.stT || 0) - dt; if (sc.stT <= 0) { sc.stT = .12; const y0 = sc.top + sc.stripH + sc.bubH + 30; sc.streaks.explode(1, sc.W + 20, y0 + Math.random() * Math.max(10, sc.gy - y0 - 30)) } }
    }
    if (sc.phase === 'run') {
      sc.gap = Math.min(1, sc.gap + .03 * dt);
      sc.seg -= v * dt;
      if (sc.spawn.length && sc.seg <= sc.spawn[0].at) spawnObstacle(sc.spawn.shift().type);
      if (sc.seg <= 0 && !sc.gate && !sc.bridge) spawnGate();
      sc.obs.forEach(o => { if (!o.thrown) o.x -= v * dt; posObstacle(o); check(o) });
      sc.obs = sc.obs.filter(o => { if (o.x + (o.w || 0) < -sc.ph * 2) { o.img && o.img.destroy(); return false } return true });
      if (sc.bridge) { sc.bridge.x0 -= v * dt; if (sc.bridge.x0 + sc.bridge.len < -sc.ph * 2) sc.bridge = null }
      if (sc.gate) { sc.gate.c.x -= v * dt; if (sc.gate.c.x <= sc.px + sc.ph * 1.45) startGate() }
      // el mono hace jugadas para alcanzarlo
      sc.lunge -= dt;
      if (sc.lunge <= 0 && sc.idx >= 1 && !sc.gate && !sc.fall) { sc.lunge = 6 + Math.random() * 4; (sc.idx >= 6 && Math.random() < .45) ? throwBanana() : monkeyLunge() }
      if (!sc.jumping && !sc.fall && !calm()) { sc.dustT = (sc.dustT || 0) - dt; if (sc.dustT <= 0) { sc.dustT = .14; sc.dust.explode(1, sc.px - sc.ph * .2, sc.gy - 4 + groundOff(sc.px)) } }
    }
    if (sc.phase === 'gate') { sc.left -= dt; sc.gapVis = sc.gap0 * Math.max(0, sc.left / GATE_S); if (sc.left <= 0) caught() }
    else sc.gapVis = sc.gap;
    // peligro: viñeta roja, cara de susto, música más rápida
    sc.danger = Math.max(0, Math.min(1, (.45 - sc.gapVis) / .45));
    sc.dangerImg.setAlpha(sc.phase === 'win' ? 0 : sc.danger * (.75 + .25 * Math.sin(sc.time.now / 140)));
    musicTempo(sc.danger, sc.phase === 'gate');
    if (sc.phase === 'run' && sc.p.eye.visible && sc.danger > .6) face('scared');
    if (sc.phase === 'run' && sc.p.scared.visible && sc.danger < .3 && !sc.p.sweat.visible && !sc.fall) face('eye');
    if (sc.bridge) { const on = Math.abs(sc.px - (sc.bridge.x0 + sc.bridge.len / 2)) < sc.bridge.len / 2; sc.bridge.wob = on && !sc.jumping ? Math.sin(sc.time.now / 70) * sc.ph * .05 : sc.bridge.wob * .9; drawBridge() } else sc.bridgeG.clear();
    // posiciones verticales
    sc.p.c.y = sc.pBase - jy.v + groundOff(sc.px) + (sc.fallY || 0) + (sc.ducking ? sc.ph * .2 : 0);
    if (sc.phase !== 'caught' && sc.phase !== 'win') {
      const tx = monkeyX(sc.gapVis);
      sc.m.c.x += (tx - sc.m.c.x) * Math.min(1, dt * 5);
      sc.m.c.y = sc.mBase + groundOff(sc.m.c.x) - (sc.mJump || 0);
    }
  }

  // ---------- Obstáculos ----------
  const HOLE = { river: 1, chasm: 1, gapb: 1 };
  function pickTypes() {
    const i = sc.idx, pool = ['log'];
    if (i >= 2) pool.push('river');
    if (i >= 4) pool.push('branch');
    if (i >= 7) pool.push('chasm');
    return pool;
  }
  function spawnObstacle(type) {
    if (type === 'bridge') return spawnBridge();
    const o = { type, x: sc.W + sc.ph * 1.5, hit: false };
    if (type === 'log' || type === 'branch' || type === 'banana') o.img = sc.add.image(0, 0, type + '3').setDepth(13);
    else o.img = sc.add.image(0, 0, type).setOrigin(.5, 0).setDepth(4);
    sizeObstacle(o); posObstacle(o); sc.obs.push(o);
  }
  function sizeObstacle(o) {
    const ph = sc.ph;
    if (o.type === 'log') { o.w = ph * 1.05; o.img.setDisplaySize(o.w, ph * .52) }
    else if (o.type === 'banana') { o.w = ph * .5; o.img.setDisplaySize(o.w, ph * .32) }
    else if (o.type === 'branch') { o.w = ph * 1.9; o.img.setDisplaySize(o.w, ph * .8) }
    else if (o.type === 'river') { o.w = ph * .95; o.img.setDisplaySize(o.w, sc.H - sc.gy + 20) }
    else if (o.type === 'chasm') { o.w = o.bridge ? o.w : ph * 1.05; o.img.setDisplaySize(o.w, sc.H - sc.gy + 20) }
  }
  function posObstacle(o) {
    if (!o.img || o.thrown) return;
    const y = o.type === 'log' ? sc.gy - sc.ph * .22 : o.type === 'banana' ? sc.gy - sc.ph * .1 : o.type === 'branch' ? sc.gy - sc.ph * 1.2 : sc.gy - 14;
    o.img.setPosition(o.x, y);
  }
  function check(o) {
    if (o.hit || o.thrown) return;
    const dx = o.x - sc.px, up = jy.v, ph = sc.ph;
    if (o.type === 'log' || o.type === 'banana') {
      if (Math.abs(dx) < ph * .3) { if (up > ph * .38) { if (dx < 0) o.hit = 'ok' } else hit(o) }
    } else if (o.type === 'branch') {
      if (Math.abs(dx) < ph * .3) { if (sc.ducking) { if (dx < 0) o.hit = 'ok' } else hit(o) }
    } else if (HOLE[o.type]) {
      const half = o.w / 2 - ph * .16;
      if (Math.abs(dx) < half && up < ph * .12 && !sc.fall) fallIn(o);
      else if (dx < -half) o.hit = 'ok';
    }
    if (!o.hit && !o.tipped && sc.tipsLeft[tipKind(o.type)] > 0 && dx < ph * 2.8 && dx > 0) showTip(o);
  }
  const tipKind = t => t === 'branch' ? 'branch' : 'jump';
  function hit(o) {
    o.hit = true; hideTip();
    sc.gap = Math.max(0, sc.gap - .34);
    APP.sfx('bad', .5);
    if (o.type === 'banana') { sc.tweens.add({ targets: sc.p.c, angle: 360, duration: 500, onComplete: () => sc.p.c.angle = 0 }) }
    else sc.tweens.add({ targets: sc.p.c, angle: -25, duration: 120, yoyo: true });
    sc.cameras.main.shake(180, .004);
    if (o.type === 'branch') sc.leaves.explode(8, o.x, o.img.y);
    if (sc.gap <= .02) caught();
  }
  function fallIn(o) {
    o.hit = true; hideTip(); sc.fall = true;
    sc.gap = Math.max(0, sc.gap - .38);
    const deep = o.type === 'chasm' || o.type === 'gapb';
    APP.sfx('bad', .5);
    if (o.type === 'river') { sc.drops.explode(16, sc.px, sc.gy); APP.sfx('mix', .5, .6) }
    face('scared');
    const st = { v: 0 };
    sc.tweens.add({ targets: st, v: deep ? sc.ph * 1.4 : sc.ph * .35, duration: deep ? 380 : 200, ease: 'Quad.in', yoyo: true, hold: deep ? 250 : 120,
      onUpdate: () => { sc.fallY = st.v }, onComplete: () => { sc.fallY = 0; sc.fall = false; face('eye'); if (o.type === 'river') sc.drops.explode(8, sc.px, sc.gy) } });
    sc.cameras.main.shake(220, .006);
    if (sc.gap <= .02) sc.time.delayedCall(deep ? 600 : 300, caught);
  }
  function showTip(o) {
    o.tipped = true; sc.tipsLeft[tipKind(o.type)]--;
    const jumpy = tipKind(o.type) === 'jump';
    sc.tip.setTexture(jumpy ? 'hand' : 'arrowDown').setDisplaySize(sc.ph * .6, sc.ph * .6).setPosition(sc.px + sc.ph * .2, sc.pBase - sc.ph * 1.15).setVisible(true);
    sc.tweens.add({ targets: sc.tip, scale: { from: sc.tip.scale * 1.15, to: sc.tip.scale }, duration: 300, yoyo: true, repeat: 4 });
    const t = jumpy ? (o.type === 'river' ? '¡Salta el río!' : o.type === 'chasm' || o.type === 'gapb' ? '¡Salta el abismo!' : '¡Toca para saltar!') : '¡Desliza hacia abajo para agacharte!';
    say(t); APP.say(jumpy ? '¡Toca para saltar!' : '¡Desliza hacia abajo para agacharte!');
  }
  function hideTip() { if (sc.tip.visible) { sc.tip.setVisible(false); sc.tweens.killTweensOf(sc.tip) } }

  // Puente colgante con una tabla rota en el medio
  function spawnBridge() {
    const len = sc.ph * 6.5, x0 = sc.W + sc.ph;
    const ch = { type: 'chasm', bridge: true, x: x0 + len / 2, hit: 'ok', w: len, img: sc.add.image(0, 0, 'chasm').setOrigin(.5, 0).setDepth(4) };
    sizeObstacle(ch); posObstacle(ch); sc.obs.push(ch);
    const gw = sc.ph * .9;
    sc.obs.push({ type: 'gapb', x: x0 + len * .55, w: gw, hit: false });
    sc.bridge = { x0, len, wob: 0, gapAt: .55, gapW: gw };
    say('¡Un puente colgante! ¡Cuidado con la tabla rota!');
  }
  function drawBridge() {
    const b = sc.bridge, g = sc.bridgeG, ph = sc.ph, y0 = sc.gy - 6; g.clear();
    const gx0 = b.x0 + b.len * b.gapAt - b.gapW / 2, gx1 = gx0 + b.gapW;
    g.lineStyle(4, 0x8a6236, 1).beginPath();
    for (let k = 0; k <= 30; k++) { const x = b.x0 + b.len * k / 30, y = y0 + groundOff(x) - ph * .55; k ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.strokePath();
    for (let k = 0; k <= 12; k++) { const x = b.x0 + b.len * k / 12; g.lineStyle(2.5, 0x8a6236, 1).lineBetween(x, y0 + groundOff(x) - ph * .55, x, y0 + groundOff(x)) }
    const step = ph * .2;
    for (let x = b.x0 + step / 2; x < b.x0 + b.len; x += step) {
      if (x > gx0 && x < gx1) continue;
      const y = y0 + groundOff(x);
      g.fillStyle(0x6e4527, 1).fillRect(x - step * .42, y + 2, step * .84, ph * .1);
      g.fillStyle(0xb07a45, 1).fillRect(x - step * .42, y - 2, step * .84, ph * .08);
    }
    [b.x0, b.x0 + b.len].forEach(x => { g.fillStyle(0x7a5233, 1).fillRect(x - ph * .06, y0 - ph * .7, ph * .12, ph * .75); g.fillStyle(0x4cb963, 1).fillCircle(x, y0 - ph * .72, ph * .08) });
  }

  // El mono se impulsa para alcanzarlo
  function monkeyLunge() {
    monkeyCall(); startle();
    const msgs = ['¡Ji ji! ¡Ya te alcanzo!', '¡Uh uh ah ah!', '¡Corre, que te atrapo!'];
    say(msgs[Math.floor(Math.random() * msgs.length)]);
    sc.gap = Math.max(.08, sc.gap - .16);
    const st = { v: 0 }; sc.mJump = 0;
    sc.tweens.add({ targets: st, v: sc.ph * .9, duration: 300, ease: 'Quad.out', yoyo: true, onUpdate: () => { sc.mJump = st.v }, onComplete: () => { sc.mJump = 0; if (!calm()) sc.dust.explode(4, sc.m.c.x, sc.gy - 4) } });
    sc.tweens.add({ targets: sc.m.armF, angle: -70, duration: 200, yoyo: true, hold: 200 });
    sc.time.delayedCall(1800, () => { if (sc.phase === 'run') say('') });
  }
  // El mono lanza una cáscara de plátano por delante
  function throwBanana() {
    monkeyCall(); say('¡El mono lanzó un plátano! ¡Sáltalo!');
    const b = sc.add.image(sc.m.c.x + sc.ph * .4, sc.m.c.y - sc.ph * .3, 'banana3').setDepth(14).setDisplaySize(sc.ph * .5, sc.ph * .32);
    const o = { type: 'banana', x: b.x, hit: false, img: b, w: sc.ph * .5, thrown: true };
    sc.obs.push(o);
    sc.tweens.add({ targets: sc.m.armF, angle: -110, duration: 160, yoyo: true });
    const sx = b.x, sy = b.y, tx = sc.px + sc.ph * 3.2, ty = sc.gy - sc.ph * .1, st = { t: 0 };
    sc.tweens.add({ targets: st, t: 1, duration: 750, onUpdate: () => {
      const t = st.t; o.x = sx + (tx - sx) * t; b.x = o.x; b.y = sy + (ty - sy) * t - Math.sin(Math.PI * t) * sc.ph * 1.6; b.angle = t * 540;
    }, onComplete: () => { o.thrown = false; b.angle = 0 } });
  }

  // ---------- Barreras ----------
  function newSegment(len = 6.5, obstacles = true) {
    sc.seg = sc.speed * len;
    sc.spawn = [];
    if (obstacles) {
      const bridgeTurn = sc.idx >= 9 && sc.idx % 4 === 1;
      if (bridgeTurn) sc.spawn.push({ at: sc.seg * .92, type: 'bridge' });
      else {
        const pool = pickTypes(), n = sc.idx < 2 ? 1 : 2;
        [.68, .3].slice(0, n).forEach(f => sc.spawn.push({ at: sc.seg * f, type: pool[Math.floor(Math.random() * pool.length)] }));
      }
    }
    sc.phase = 'run'; runAnim(true); face('eye');
  }
  function spawnGate() {
    const c = sc.add.container(sc.W + sc.ph * 2, 0).setDepth(10);
    const posts = sc.add.image(0, 0, 'gate_posts3'), bars = sc.add.image(0, 0, 'gate_bars3');
    c.add([bars, posts]); sc.gate = { c, posts, bars };
    sizeGate();
  }
  function sizeGate() { const g = sc.gate, h = sc.ph * 1.9, w = h * 220 / 300; g.posts.setDisplaySize(w, h); g.bars.setDisplaySize(w, h); g.c.y = sc.gy - h / 2 + 4; g.h = h; g.w = w }
  function lockXY() { const g = sc.gate; return [g.c.x, g.c.y - g.h / 2 + g.h * 143 / 300] }
  function startGate() {
    sc.phase = 'gate'; runAnim(false); hideTip(); sc.tweens.killTweensOf(jy); jy.v = 0; sc.jumping = false;
    sc.gap0 = Math.max(.35, sc.gap); sc.left = GATE_S;
    sc.tweens.add({ targets: sc.m.head, angle: { from: -6, to: 6 }, duration: 500, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: sc.m.armF, angle: { from: -10, to: -40 }, duration: 400, yoyo: true, repeat: -1 });
    const i = sc.idx, pool = [];
    for (let d = -3; d <= 3; d++) { const k = i + d; if (d && k >= 0 && k < N) pool.push(k) }
    pool.sort(() => Math.random() - .5);
    const opts = [i, pool[0], pool[1]].sort(() => Math.random() - .5);
    sc.choices = opts.map((k, j) => {
      const col = COLS[k % COLS.length];
      const c = sc.add.container(0, 0).setDepth(20).setSize(10, 10);
      // ficha 3D con la letra (la misma de la Casa 1); el texto queda oculto
      const img = sc.add.image(0, 0, 'b3_' + k), txt = sc.add.text(0, 0, L[k][0], { ...font(), color: TXT[col] }).setOrigin(.5).setVisible(false);
      c.add([img, txt]); c.ch = k; c.img = img; c.txt = txt; c.j = j;
      c.setInteractive({ useHandCursor: true }); sc.input.setDraggable(c, true);
      c.setScale(0); sc.tweens.add({ targets: c, scale: 1, duration: 380, delay: j * 120, ease: 'Back.out' });
      return c;
    });
    placeGateStuff();
    askLetter();
  }
  function placeGateStuff() {
    if (!sc.gate) return; sizeGate();
    if (sc.phase === 'gate') sc.gate.c.x = sc.px + sc.ph * 1.45;
    const n = (sc.choices || []).length, right = sc.gate.c.x - sc.gate.w / 2 - 10, left = 10;
    const s = Math.min(sc.ph * .72, 96, (right - left) / (n + (n - 1) * .35 + .2));
    const gap = s * .35, cx = (left + right) / 2, y = sc.gy - sc.ph * 1.25 - s * 1.1;
    (sc.choices || []).forEach((c, j) => {
      c.home = [cx - ((n - 1) * (s + gap)) / 2 + j * (s + gap), Math.max(sc.top + sc.stripH + sc.bubH + 26 + s / 2, y)];
      c.img.setDisplaySize(s, s); c.txt.setFontSize(Math.round(s * .56)).setY(-s * .05); c.setSize(s, s);
      if (c.input) c.input.hitArea.setTo(0, 0, s, s);
      c.setPosition(...c.home);
    });
  }
  function askLetter() {
    say(sc.idx === 0 ? '¿Con qué letra empieza el abecedario?' : '¿Qué letra sigue después de la ' + L[sc.idx - 1][0] + '?');
    APP.say(sc.idx === 0 ? '¿Con qué letra empieza el abecedario?' : '¿Qué letra sigue después de la ' + L[sc.idx - 1][1] + '?');
  }
  function tapLetter(c) { if (sc.phase !== 'gate') return; APP.say(L[c.ch][1]); sc.tweens.add({ targets: c, scale: { from: 1.15, to: 1 }, duration: 240, ease: 'Back.out' }) }
  function dropLetter(c, p) {
    sc.tweens.add({ targets: c, scale: 1, duration: 120 });
    if (sc.phase !== 'gate') return;
    const [lx, ly] = lockXY(), g = sc.gate, m = c.displayWidth * .6;
    // vale soltarla en cualquier parte de la puerta (no solo justo en el candado), con el dedo o con la ficha encima
    const inGate = (x, y) => x > g.c.x - g.w / 2 - m && x < g.c.x + g.w / 2 + m && y > g.c.y - g.h / 2 - m && y < g.c.y + g.h / 2 + m;
    const near = inGate(p.worldX, p.worldY) || inGate(c.x, c.y) || Math.hypot(c.x - lx, c.y - ly) < sc.ph;
    if (!near) { c.setDepth(20); sc.tweens.add({ targets: c, x: c.home[0], y: c.home[1], duration: 300, ease: 'Back.out' }); APP.sfx('back', .3); return }
    if (c.ch === sc.idx) openGate(c); else wrongLetter(c, lx, ly);
  }
  function wrongLetter(c, lx, ly) {
    const k = L[sc.idx][0]; APP.S.errors2 = APP.S.errors2 || {}; APP.S.errors2[k] = (APP.S.errors2[k] || 0) + 1; APP.save();
    APP.sfx('bad', .5); monkeyCall();
    const x = sc.add.image(lx, ly, 'cross').setDepth(42).setScale(.4);
    sc.tweens.add({ targets: x, scale: 1.2, duration: 200, ease: 'Back.out', yoyo: true, hold: 250, onComplete: () => x.destroy() });
    sc.tweens.add({ targets: c, angle: { from: -14, to: 14 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { c.angle = 0; sc.tweens.add({ targets: c, x: c.home[0], y: c.home[1], duration: 320, ease: 'Back.out' }) } });
    APP.say('Esa es la ' + L[c.ch][1]);
    sc.left = Math.max(.5, sc.left - WRONG_S);
    const st = { v: 0 };
    sc.tweens.add({ targets: st, v: sc.ph * .6, duration: 180, yoyo: true, ease: 'Quad.out', onUpdate: () => { sc.mJump = st.v }, onComplete: () => sc.mJump = 0 });
    startle();
  }
  function openGate(c) {
    sc.phase = 'open'; sc.tweens.killTweensOf([sc.m.head, sc.m.armF]); sc.m.head.angle = 0; sc.m.armF.angle = 0;
    const [lx, ly] = lockXY();
    sc.choices.forEach(o => { o.disableInteractive(); if (o !== c) sc.tweens.add({ targets: o, scale: 0, alpha: 0, duration: 250 }) });
    sc.tweens.add({ targets: c, x: lx, y: ly, scale: .5, duration: 260, ease: 'Quad.in', onComplete: () => {
      c.destroy(); if (!calm()) { sc.stars.explode(14, lx, ly); sc.leaves.explode(10, lx, ly - sc.ph * .4) }
      sc.tweens.add({ targets: sc.gate.bars, y: -sc.gate.h * 1.05, duration: 600, ease: 'Back.in' });
    } });
    APP.sfx('cheer', .75); sc.time.delayedCall(250, () => APP.sfx('kids', .55, .97 + Math.random() * .08));
    sc.time.delayedCall(1300, () => APP.say(L[sc.idx][1]));
    happy(1200);
    say(['¡Muy bien!', '¡Eso es!', '¡Genial!', '¡La puerta se abrió!'][Math.floor(Math.random() * 4)]);
    sc.time.delayedCall(1900, () => {
      sc.choices.forEach(o => o.destroy()); sc.choices = [];
      sc.idx++; drawStrip(); APP.S.casa2 = Math.max(APP.S.casa2 || 0, sc.idx); APP.save();
      const g = sc.gate; sc.gate = null;
      sc.tweens.add({ targets: g.c, x: -sc.ph * 3, duration: Math.max(600, (g.c.x + sc.ph * 3) / sc.speed * 1000), onComplete: () => g.c.destroy() });
      sc.gap = Math.min(1, sc.gapVis + .25);
      if (sc.idx >= N) win(); else { newSegment(); say('¡Corre! ¡Que no te alcance!') }
    });
  }

  // ---------- Atrapado ----------
  function caught() {
    if (sc.phase === 'caught') return;
    sc.phase = 'caught'; runAnim(false); hideTip(); musicStop();
    sc.choices && sc.choices.forEach(o => o.disableInteractive());
    const { p, m } = sc;
    monkeyCall();
    sc.tweens.add({ targets: m.c, x: sc.px - sc.ph * .45, y: sc.mBase - sc.ph * .7, duration: 280, ease: 'Quad.out', onComplete: () => {
      sc.tweens.add({ targets: m.c, y: sc.mBase - sc.ph * .05, duration: 200, ease: 'Quad.in' });
      sc.tweens.add({ targets: p.hat, y: p.hat.y - 220, angle: -200, duration: 520, ease: 'Quad.out', yoyo: true, hold: 1200 });
      sc.tweens.add({ targets: m.armF, angle: -150, duration: 200, yoyo: true, hold: 900 });
      sc.tweens.add({ targets: p.c, angle: { from: -6, to: 6 }, duration: 90, yoyo: true, repeat: 7, onComplete: () => p.c.angle = 0 });
    } });
    face('scared'); APP.sfx('bad', .5); APP.say('¡Te atrapé!'); say('¡Uy! ¡El mono te atrapó!');
    sc.time.delayedCall(1800, showAnswer);
  }
  function showAnswer() {
    const L0 = L[sc.idx], s = Math.min(sc.ph * 1.2, 150), y = sc.H * .45;
    const card = sc.add.container(sc.W / 2, y).setDepth(60);
    const bg = sc.add.graphics().fillStyle(0x1d2a44, .2).fillRoundedRect(-150 + 4, -s * .9 + 6, 300, s * 1.9, 26).fillStyle(0xffffff, 1).fillRoundedRect(-150, -s * .9, 300, s * 1.9, 26);
    const col = COLS[sc.idx % COLS.length];
    const img = sc.add.image(0, -s * .1, 'b3_' + sc.idx).setDisplaySize(s, s);
    const t = sc.add.text(0, -s * .16, L0[0], { ...font(), color: TXT[col], fontSize: Math.round(s * .58) + 'px' }).setOrigin(.5).setVisible(false);
    const cap = sc.add.text(0, s * .62, 'La letra que seguía era la ' + L0[0], { ...font('600'), color: '#1d2a44', fontSize: '20px', align: 'center', wordWrap: { width: 270 } }).setOrigin(.5).setResolution(DPR * 1.5);
    card.add([bg, img, t, cap]); card.setScale(0);
    sc.tweens.add({ targets: card, scale: 1, duration: 420, ease: 'Back.out' });
    say('');
    APP.say('La letra que seguía era la ' + L0[1]);
    sc.time.delayedCall(3800, () => sc.tweens.add({ targets: card, scale: 0, duration: 250, onComplete: () => { card.destroy(); retry() } }));
  }
  function retry() {
    sc.obs.forEach(o => o.img && o.img.destroy()); sc.obs = []; sc.bridge = null;
    sc.choices && sc.choices.forEach(o => o.destroy()); sc.choices = [];
    if (sc.gate) { sc.gate.c.destroy(); sc.gate = null }
    sc.p.hat.y = sc.p.hat.baseY; sc.p.hat.angle = 0; sc.m.armF.angle = 0;
    sc.gap = 1; sc.m.c.x = -sc.ph; sc.lunge = 6; sc.fall = false; sc.fallY = 0;
    newSegment(2.2, false); musicPlay(); say('¡Otra vez! ¡Corre!');
  }

  // ---------- Final ----------
  function win() {
    sc.phase = 'win'; musicStop(); say('¡Escapaste del mono! ¡Sabes todo el abecedario!');
    APP.S.done2 = true; APP.save(); face('happy');
    sc.tweens.add({ targets: sc.p.c, x: sc.W + sc.ph * 2, duration: 2600, ease: 'Quad.in' });
    sc.time.delayedCall(600, () => {
      const m = sc.m;
      [m.legF, m.legB, m.tail, m.body].forEach(o => sc.tweens.killTweensOf(o));
      const st = { v: 0 };
      sc.tweens.add({ targets: st, v: sc.ph * .5, duration: 260, yoyo: true, repeat: 5, ease: 'Quad.out', onUpdate: () => { m.c.y = sc.mBase - st.v } });
      sc.tweens.add({ targets: [m.armF, m.armB], angle: { from: -90, to: -130 }, duration: 160, yoyo: true, repeat: 9 });
    });
    sc.time.delayedCall(800, () => {
      APP.sfx('tada', .7); sc.time.delayedCall(250, () => { APP.sfx('win', .7); APP.sfx('kids', .6) });
      if (!calm()) for (let i = 0; i < 6; i++) sc.time.delayedCall(i * 160, () => sc.confetti.explode(22, Math.random() * sc.W, -10));
      APP.say('¡Escapaste del mono! ¡Sabes todo el abecedario!');
    });
    sc.time.delayedCall(3200, () => { sc.speed = 0; onDone() });
  }

  function reset() {
    sc.tweens.killAll(); sc.time.removeAllEvents();
    (sc.obs || []).forEach(o => o.img && o.img.destroy()); sc.obs = []; sc.bridge = null;
    (sc.choices || []).forEach(o => o.destroy()); sc.choices = [];
    if (sc.gate) { sc.gate.c.destroy(); sc.gate = null }
    jy.v = 0;
    Object.assign(sc, { idx: 0, gap: 1, gapVis: 1, speed: 0, jumping: false, ducking: false, fall: false, fallY: 0, mJump: 0, lunge: 7, danger: 0, tipsLeft: { jump: 3, branch: 3 }, paused: false, musicOff: false });
    sc.p.c.angle = 0; sc.p.hat.y = sc.p.hat.baseY; sc.p.hat.angle = 0; face('eye'); sc.p.sweat.setVisible(false);
    layout();
    sc.speed = Math.max(170, Math.min(300, sc.W * .42));
    sc.m.c.x = -sc.ph;
    newSegment(4, true);
    say('¡Corre, pingüino! ¡El mono te persigue!');
    APP.say('¡Corre! ¡El mono te persigue! Toca para saltar los troncos.');
    musicPlay();
  }

  function boot() {
    musicLoad();
    if (game) return Promise.resolve();
    return Promise.all([loadArt(), document.fonts ? document.fonts.load('700 40px Fredoka').catch(() => {}) : 0]).then(() => new Promise(res => {
      ready = res;
      const W = window.innerWidth, H = window.innerHeight;
      game = new Phaser.Game({ type: Phaser.AUTO, parent: 'phaser2', transparent: true, banner: false,
        fps: { target: 60, smoothStep: true },
        scale: { mode: Phaser.Scale.NONE, width: W * DPR, height: H * DPR, zoom: 1 / DPR }, render: { antialias: true }, scene: Casa2 });
      window.addEventListener('resize', () => {
        if (!game) return; const w = window.innerWidth, h = window.innerHeight;
        game.scale.resize(w * DPR, h * DPR); game.scale.setZoom(1 / DPR); if (sc) sc.cameras.main.setSize(w * DPR, h * DPR);
      });
    }));
  }
  return {
    start(cb) { onDone = cb || (() => {}); return boot().then(() => { game.loop.wake && game.loop.wake(); reset() }) },
    stop() { musicStop(); if (sc) { sc.paused = true; sc.musicOff = true } if (game) game.loop.sleep && game.loop.sleep() },
    _sc: () => sc,
    _debug: { spawn: t => spawnObstacle(t), lunge: () => monkeyLunge(), banana: () => throwBanana(), caught: () => caught() }
  };
})();
