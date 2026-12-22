// Casa 2 · Persecución en la selva (Phaser 4).
// El pingüino corre, un mono lo persigue. Toca para saltar troncos, desliza hacia abajo para agacharse.
// En cada barrera de bambú: arrastrar a la cerradura la letra que sigue del abecedario (3 opciones, 30 s).
// Si el mono lo alcanza, dice qué letra seguía y se retoma desde esa misma barrera.
window.Juego2 = (() => {
  const APP = window.APP;
  const { L, N } = APP;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const R = 2;
  const GATE_S = 30, WRONG_S = 6;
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

  class Casa2 extends Phaser.Scene {
    constructor() { super('casa2') }
    preload() {
      ['star_01', 'star_02', 'star_03', 'spark_01'].forEach(k => this.load.image(k, 'kenney/fx/' + k + '.png'));
      this.load.image('cross', 'kenney/ui/red_cross.png');
    }
    create() {
      sc = this;
      for (const k in imgs) if (!this.textures.exists(k)) this.textures.addImage(k, imgs[k]);
      this.cameras.main.setZoom(DPR).setOrigin(0, 0);
      this.input.dragDistanceThreshold = 8;
      this.input.topOnly = true;

      const ts = (k, d) => this.add.tileSprite(0, 0, 10, 10, k).setOrigin(0, 0).setDepth(d);
      this.far = ts('j_far', 0); this.mid = ts('j_mid', 1); this.ground = ts('j_ground', 3); this.front = ts('j_front', 30); this.vines = ts('j_vines', 2);

      // Pingüino explorador
      const part = (c, k, ox = .5, oy = .5) => { const im = this.add.image((ox - .5) * 240, (oy - .5) * 260, k).setOrigin(ox, oy).setScale(1 / R); c.add(im); return im };
      const pc = this.add.container(0, 0).setDepth(12);
      this.p = { c: pc, footR: part(pc, 'p_footR', 146 / 240, 236 / 260), wingL: part(pc, 'p_wingL', 56 / 240, 142 / 260), footL: part(pc, 'p_footL', 94 / 240, 236 / 260), body: part(pc, this.textures.exists('p_body_nf') ? 'p_body_nf' : 'p_body'), eyes: part(pc, 'p_eyes', .5, 116 / 260), happy: part(pc, 'p_happy', .5, 116 / 260).setVisible(false), beak: part(pc, 'p_beak', .5, 130 / 260), hat: part(pc, 'p_safari'), wingR: part(pc, 'p_wingR', 184 / 240, 142 / 260) };
      // Mono
      const mc = this.add.container(0, 0).setDepth(11);
      this.m = { c: mc, tail: part(mc, 'm_tail', 150 / 240, 196 / 260), armB: part(mc, 'm_armB', 160 / 240, 150 / 260), body: part(mc, 'm_body'), arm: part(mc, 'm_arm', 80 / 240, 150 / 260), head: part(mc, 'm_head', .5, 130 / 260) };

      // HUD: tira del abecedario y globo
      this.strip = this.add.container(0, 0).setDepth(40);
      this.bub = this.add.container(0, 0).setDepth(41);
      this.bubG = this.add.graphics(); this.bubT = this.add.text(0, 0, '', { ...font('600'), color: '#1d2a44' }).setOrigin(0, .5).setResolution(DPR * 1.5);
      this.spk = this.add.image(0, 0, 'speaker').setScale(.7 / R);
      this.bub.add([this.bubG, this.bubT, this.spk]);
      this.bub.setInteractive(new Phaser.Geom.Rectangle(0, 0, 10, 10), Phaser.Geom.Rectangle.Contains);
      this.bub.on('pointerdown', (p, x, y, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); if (this.phase === 'gate') askLetter() });
      this.tip = this.add.image(0, 0, 'hand').setDepth(42).setVisible(false);

      this.stars = this.add.particles(0, 0, 'star_01', { lifespan: 800, speed: { min: 80, max: 230 }, scale: { start: .32, end: 0 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, tint: [0xffe066, 0xffffff, 0xff9fe0, 0x9ff3ff], emitting: false }).setDepth(45);
      this.leaves = this.add.particles(0, 0, 'leaf', { lifespan: 1200, speed: { min: 60, max: 200 }, angle: { min: 200, max: 340 }, gravityY: 300, rotate: { min: 0, max: 360 }, scale: { min: .5, max: .9 }, emitting: false }).setDepth(44);
      this.confetti = this.add.particles(0, 0, 'confetti', { lifespan: 3200, speedY: { min: 120, max: 260 }, speedX: { min: -60, max: 60 }, rotate: { start: 0, end: 540 }, scale: { min: .22, max: .42 }, tint: [0xff6b5b, 0xffbf1f, 0x2ea4e6, 0x43b83f, 0x8a63f0, 0xff8fb0], gravityY: 60, emitting: false }).setDepth(46);
      this.bad = this.add.graphics().setDepth(43);
      this.dust = this.add.particles(0, 0, 'dust', { lifespan: 450, speedX: { min: -160, max: -90 }, speedY: { min: -40, max: -10 }, scale: { start: .35, end: .05 }, alpha: { start: .8, end: 0 }, emitting: false }).setDepth(11);

      // Controles: tocar = saltar, deslizar abajo = agacharse
      this.input.on('pointerdown', (p, over) => { if (over && over.length) return; this.down = { x: p.x, y: p.y, t: this.time.now } });
      this.input.on('pointerup', (p) => {
        const d = this.down; this.down = null; if (!d || this.phase !== 'run') return;
        const dy = (p.y - d.y) / DPR; dy > 34 ? duck() : jump();
      });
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
    Object.assign(sc, { ph, gy, top, land, px: Math.round(W * (land ? .42 : .45)) });
    const fit = (t, y, h, texH) => { t.setPosition(0, y).setSize(W, h); t.setTileScale(h / (texH * R)) };
    fit(sc.far, gy - H * .5, H * .5, 300); fit(sc.mid, gy - H * .52, H * .55, 360); fit(sc.vines, top - 10, Math.min(H * .22, 200), 220);
    fit(sc.ground, gy - 14, H - gy + 14, 200); fit(sc.front, H - Math.min(H * .12, 110), Math.min(H * .12, 110), 130);
    sc.p.c.setScale(ph / 260); sc.m.c.setScale(ph * .95 / 260);
    sc.p.c.x = sc.px; sc.pBase = gy - ph * .5 + 4; if (!sc.jumping) sc.p.c.y = sc.pBase;
    sc.mBase = gy - ph * .95 * .5 + 4;
    drawStrip(); drawBubble();
    if (sc.gate) placeGateStuff();
    sc.obs.forEach(o => { o.img.setY(o.type === 'log' ? gy - ph * .22 : gy - ph * 1.2).setDisplaySize(o.type === 'log' ? ph * 1.05 : ph * 1.9, o.type === 'log' ? ph * .52 : ph * .8) });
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
      const done = i < sc.idx;
      const g = sc.add.graphics();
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
  function runAnim(on) {
    const { p, m } = sc;
    [p.c, p.wingL, p.wingR, p.footL, p.footR, p.body, m.c, m.arm, m.armB, m.tail].forEach(o => sc.tweens.killTweensOf(o));
    p.footL.setPosition((94 / 240 - .5) * 240, (236 / 260 - .5) * 260); p.footR.setPosition((146 / 240 - .5) * 240, (236 / 260 - .5) * 260); p.footL.angle = p.footR.angle = 0; p.body.y = 0;
    sc.running = !!on;
    sc.jumping = false; sc.ducking = false; p.c.setScale(sc.ph / 260); p.c.y = sc.pBase;
    p.wingL.angle = p.wingR.angle = 0; p.c.angle = 0; m.arm.angle = m.armB.angle = m.tail.angle = 0;
    if (!on) return;
    sc.tweens.add({ targets: p.wingL, angle: 30, duration: 160, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: p.wingR, angle: -30, duration: 160, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: p.c, angle: { from: 4, to: 9 }, duration: 160, yoyo: true, repeat: -1 });
    const fy = (236 / 260 - .5) * 260;
    sc.tweens.add({ targets: p.footL, y: { from: fy, to: fy - 26 }, angle: { from: 0, to: -22 }, duration: 160, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: p.footR, y: { from: fy - 26, to: fy }, angle: { from: -22, to: 0 }, duration: 160, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: p.body, y: { from: 0, to: -12 }, duration: 160, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: m.arm, angle: { from: -40, to: 40 }, duration: 200, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: m.armB, angle: { from: 40, to: -40 }, duration: 200, yoyo: true, repeat: -1 });
    sc.tweens.add({ targets: m.tail, angle: { from: -12, to: 12 }, duration: 300, yoyo: true, repeat: -1 });
  }
  function happy(ms = 1000) { const { eyes, happy: h } = sc.p; eyes.setVisible(false); h.setVisible(true); sc.time.delayedCall(ms, () => { eyes.setVisible(true); h.setVisible(false) }) }
  function jump() {
    if (sc.jumping || sc.ducking) return; sc.jumping = true; hideTip();
    APP.sfx('mix', .4, 1.4);
    sc.tweens.add({ targets: sc.p.c, y: sc.pBase - sc.ph * 1.05, duration: 330, ease: 'Quad.out', yoyo: true, onComplete: () => { sc.jumping = false; sc.p.c.y = sc.pBase } });
  }
  function duck() {
    if (sc.jumping || sc.ducking) return; sc.ducking = true; hideTip();
    APP.sfx('back', .35);
    const k = sc.ph / 260;
    sc.tweens.add({ targets: sc.p.c, scaleY: k * .55, y: sc.pBase + sc.ph * .22, duration: 110, hold: 700, yoyo: true, onComplete: () => { sc.ducking = false; sc.p.c.setScale(k); sc.p.c.y = sc.pBase } });
  }
  function monkeyX(gap) { return sc.px - sc.ph * .62 - Math.max(0, gap) * (sc.px - sc.ph * 1.05) }

  // ---------- Bucle ----------
  function tick(dt) {
    if (!sc || !sc.p || sc.paused) return;
    const v = sc.speed;
    if (sc.phase === 'run' || sc.phase === 'win') {
      const sh = (t, f) => { t.tilePositionX += v * dt * f / t.tileScaleX };
      sh(sc.far, .12); sh(sc.mid, .35); sh(sc.vines, .5); sh(sc.ground, 1); sh(sc.front, 1.3);
    }
    if (sc.phase === 'run' && !sc.jumping && !calm()) { sc.dustT = (sc.dustT || 0) - dt; if (sc.dustT <= 0) { sc.dustT = .14; sc.dust.explode(1, sc.px - sc.ph * .2, sc.gy - 4) } }
    if (sc.phase === 'run') {
      sc.gap = Math.min(1, sc.gap + .03 * dt);
      sc.seg -= v * dt;
      if (sc.spawn.length && sc.seg <= sc.spawn[0]) spawnObstacle(sc.spawn.shift());
      if (sc.seg <= 0 && !sc.gate) spawnGate();
      sc.obs.forEach(o => { o.img.x -= v * dt; if (!o.hit && Math.abs(o.img.x - sc.px) < sc.ph * .38) collide(o); if (!o.hit && !o.tipped && sc.tipsLeft[o.type] > 0 && o.img.x - sc.px < sc.ph * 2.6) showTip(o) });
      sc.obs = sc.obs.filter(o => { if (o.img.x < -sc.ph * 2) { o.img.destroy(); return false } return true });
      if (sc.gate) { sc.gate.c.x -= v * dt; if (sc.gate.c.x <= sc.px + sc.ph * 1.45) startGate() }
    }
    if (sc.phase === 'gate') {
      sc.left -= dt;
      sc.gapVis = sc.gap0 * Math.max(0, sc.left / GATE_S);
      if (sc.left <= 0) caught();
    } else sc.gapVis = sc.gap;
    if (sc.phase !== 'caught' && sc.phase !== 'win') {
      const tx = monkeyX(sc.gapVis);
      sc.m.c.x += (tx - sc.m.c.x) * Math.min(1, dt * 6);
      sc.m.c.y = sc.mBase + (sc.phase === 'run' ? Math.sin(sc.time.now / 90) * 4 : 0);
    }
  }

  // ---------- Obstáculos ----------
  function spawnObstacle(at) {
    const type = sc.idx < 3 ? 'log' : (Math.random() < .5 ? 'log' : 'branch');
    const img = sc.add.image(sc.W + sc.ph * 1.5, 0, type).setDepth(13);
    const o = { img, type, hit: false };
    img.setY(type === 'log' ? sc.gy - sc.ph * .22 : sc.gy - sc.ph * 1.2).setDisplaySize(type === 'log' ? sc.ph * 1.05 : sc.ph * 1.9, type === 'log' ? sc.ph * .52 : sc.ph * .8);
    sc.obs.push(o);
  }
  function collide(o) {
    const up = sc.pBase - sc.p.c.y;
    const ok = o.type === 'log' ? up > sc.ph * .4 : sc.ducking;
    if (ok) { if (o.img.x < sc.px) { o.hit = 'ok' } return }
    if (Math.abs(o.img.x - sc.px) > sc.ph * .3) return;
    o.hit = true; hideTip();
    sc.gap = Math.max(0, sc.gap - .34);
    APP.sfx('bad', .5);
    sc.tweens.add({ targets: sc.p.c, angle: -25, duration: 120, yoyo: true });
    sc.cameras.main.shake(180, .004);
    if (o.type === 'branch') sc.leaves.explode(8, o.img.x, o.img.y);
    if (sc.gap <= 0.02) caught();
  }
  function showTip(o) {
    o.tipped = true; sc.tipsLeft[o.type]--;
    sc.tip.setTexture(o.type === 'log' ? 'hand' : 'arrowDown').setDisplaySize(sc.ph * .6, sc.ph * .6).setPosition(sc.px + sc.ph * .2, sc.pBase - sc.ph * 1.15).setVisible(true);
    sc.tweens.add({ targets: sc.tip, scale: { from: sc.tip.scale * 1.15, to: sc.tip.scale }, duration: 300, yoyo: true, repeat: 4 });
    const t = o.type === 'log' ? '¡Toca para saltar!' : '¡Desliza hacia abajo para agacharte!';
    say(t); APP.say(t);
  }
  function hideTip() { if (sc.tip.visible) { sc.tip.setVisible(false); sc.tweens.killTweensOf(sc.tip) } }

  // ---------- Barreras ----------
  function newSegment(len = 6.5, obstacles = true) {
    sc.seg = sc.speed * len;
    sc.spawn = obstacles ? [sc.seg * .68, sc.seg * .3].slice(0, sc.idx < 2 ? 1 : 2) : [];
    sc.phase = 'run'; runAnim(true); say('');
  }
  function spawnGate() {
    const c = sc.add.container(sc.W + sc.ph * 2, 0).setDepth(10);
    const posts = sc.add.image(0, 0, 'gate_posts'), bars = sc.add.image(0, 0, 'gate_bars');
    c.add([bars, posts]); sc.gate = { c, posts, bars };
    sizeGate();
  }
  function sizeGate() { const g = sc.gate, h = sc.ph * 1.9, w = h * 220 / 300; g.posts.setDisplaySize(w, h); g.bars.setDisplaySize(w, h); g.c.y = sc.gy - h / 2 + 4; g.h = h; g.w = w }
  function lockXY() { const g = sc.gate; return [g.c.x, g.c.y - g.h / 2 + g.h * 143 / 300] }
  function startGate() {
    sc.phase = 'gate'; runAnim(false); hideTip();
    sc.gap0 = Math.max(.35, sc.gap); sc.left = GATE_S;
    sc.tweens.add({ targets: sc.m.head, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1 });
    const i = sc.idx, pool = [];
    for (let d = -3; d <= 3; d++) { const k = i + d; if (d && k >= 0 && k < N) pool.push(k) }
    pool.sort(() => Math.random() - .5);
    const opts = [i, pool[0], pool[1]].sort(() => Math.random() - .5);
    sc.choices = opts.map((k, j) => {
      const col = COLS[k % COLS.length];
      const c = sc.add.container(0, 0).setDepth(20).setSize(10, 10);
      const img = sc.add.image(0, 0, 'block_' + col), txt = sc.add.text(0, 0, L[k][0], { ...font(), color: TXT[col] }).setOrigin(.5).setResolution(DPR * 1.5).setShadow(0, 2, 'rgba(0,0,0,.22)', 0, false, true);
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
    if (sc.phase === 'gate' && sc.gate.c.x !== sc.px + sc.ph * 1.45) sc.gate.c.x = sc.px + sc.ph * 1.45;
    const n = (sc.choices || []).length, right = sc.gate.c.x - sc.gate.w / 2 - 10, left = 10;
    let s = Math.min(sc.ph * .72, 96, (right - left) / (n + (n - 1) * .35 + .2));
    const gap = s * .35, cx = (left + right) / 2, y = sc.gy - sc.ph * 1.25 - s * 1.1;
    (sc.choices || []).forEach((c, j) => {
      c.home = [cx - ((n - 1) * (s + gap)) / 2 + j * (s + gap), Math.max(sc.top + sc.stripH + sc.bubH + 20 + s / 2, y)];
      c.img.setDisplaySize(s, s); c.txt.setFontSize(Math.round(s * .56)).setY(-s * .05); c.setSize(s, s);
      if (c.input) c.input.hitArea.setTo(0, 0, s, s);
      if (!c.busy) c.setPosition(...c.home);
    });
  }
  function askLetter() {
    const q = sc.idx === 0 ? '¿Con qué letra empieza el abecedario?' : '¿Qué letra sigue después de la ' + L[sc.idx - 1][1] + '?';
    say(sc.idx === 0 ? '¿Con qué letra empieza el abecedario?' : '¿Qué letra sigue después de la ' + L[sc.idx - 1][0] + '?');
    APP.say(q);
  }
  function tapLetter(c) { if (sc.phase !== 'gate') return; APP.say(c.ch === 0 ? 'a' : L[c.ch][1]); sc.tweens.add({ targets: c, scale: { from: 1.15, to: 1 }, duration: 240, ease: 'Back.out' }) }
  function dropLetter(c, p) {
    sc.tweens.add({ targets: c, scale: 1, duration: 120 });
    if (sc.phase !== 'gate') return;
    const [lx, ly] = lockXY(), near = Math.hypot(p.worldX - lx, p.worldY - ly) < sc.ph * .75;
    if (!near) { c.setDepth(20); sc.tweens.add({ targets: c, x: c.home[0], y: c.home[1], duration: 300, ease: 'Back.out' }); APP.sfx('back', .3); return }
    if (c.ch === sc.idx) openGate(c); else wrongLetter(c, lx, ly);
  }
  function wrongLetter(c, lx, ly) {
    const k = L[sc.idx][0]; APP.S.errors2 = APP.S.errors2 || {}; APP.S.errors2[k] = (APP.S.errors2[k] || 0) + 1; APP.save();
    APP.sfx('bad', .5);
    const x = sc.add.image(lx, ly, 'cross').setDepth(42).setScale(.4);
    sc.tweens.add({ targets: x, scale: 1.2, duration: 200, ease: 'Back.out', yoyo: true, hold: 250, onComplete: () => x.destroy() });
    sc.tweens.add({ targets: c, angle: { from: -14, to: 14 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { c.angle = 0; sc.tweens.add({ targets: c, x: c.home[0], y: c.home[1], duration: 320, ease: 'Back.out' }) } });
    APP.say('Esa es la ' + L[c.ch][1]);
    sc.left = Math.max(.5, sc.left - WRONG_S);
    sc.tweens.add({ targets: sc.m.c, y: sc.mBase - sc.ph * .5, duration: 180, yoyo: true, ease: 'Quad.out' });
  }
  function openGate(c) {
    sc.phase = 'open'; sc.tweens.killTweensOf(sc.m.head); sc.m.head.angle = 0;
    const [lx, ly] = lockXY();
    sc.choices.forEach(o => { o.disableInteractive(); if (o !== c) sc.tweens.add({ targets: o, scale: 0, alpha: 0, duration: 250 }) });
    sc.tweens.add({ targets: c, x: lx, y: ly, scale: .5, duration: 260, ease: 'Quad.in', onComplete: () => {
      c.destroy(); if (!calm()) { sc.stars.explode(14, lx, ly); sc.leaves.explode(10, lx, ly - sc.ph * .4) }
      sc.tweens.add({ targets: sc.gate.bars, y: -sc.gate.h * 1.05, duration: 600, ease: 'Back.in' });
    } });
    APP.sfx('cheer', .75); sc.time.delayedCall(250, () => APP.sfx('kids', .55, .97 + Math.random() * .08));
    sc.time.delayedCall(1300, () => APP.say(sc.idx === 0 ? 'a' : L[sc.idx][1]));
    happy(1200);
    say(['¡Muy bien!', '¡Eso es!', '¡Genial!', '¡La puerta se abrió!'][Math.floor(Math.random() * 4)]);
    sc.time.delayedCall(1900, () => {
      sc.choices.forEach(o => o.destroy()); sc.choices = [];
      sc.idx++; drawStrip(); APP.S.casa2 = Math.max(APP.S.casa2 || 0, sc.idx); APP.save();
      const g = sc.gate; sc.gate = null;
      sc.tweens.add({ targets: g.c, x: -sc.ph * 3, duration: Math.max(600, (g.c.x + sc.ph * 3) / sc.speed * 1000), onComplete: () => g.c.destroy() });
      sc.gap = Math.min(1, sc.gapVis + .25);
      if (sc.idx >= N) win(); else newSegment();
    });
  }

  // ---------- Atrapado ----------
  function caught() {
    if (sc.phase === 'caught') return;
    sc.phase = 'caught'; runAnim(false); hideTip();
    sc.choices && sc.choices.forEach(o => o.disableInteractive());
    const { p, m } = sc;
    sc.tweens.add({ targets: m.c, x: sc.px - sc.ph * .35, y: sc.mBase - sc.ph * .6, duration: 280, ease: 'Quad.out', yoyo: false, onComplete: () => {
      sc.tweens.add({ targets: m.c, y: sc.mBase - sc.ph * .1, duration: 200, ease: 'Quad.in' });
      // el mono le quita el sombrero
      sc.tweens.add({ targets: p.hat, y: p.hat.y - 200, angle: 200, duration: 520, ease: 'Quad.out', yoyo: true, hold: 1200 });
      sc.tweens.add({ targets: m.arm, angle: -150, duration: 200, yoyo: true, hold: 900 });
      sc.tweens.add({ targets: p.c, angle: { from: -6, to: 6 }, duration: 90, yoyo: true, repeat: 7, onComplete: () => p.c.angle = 0 });
    } });
    APP.sfx('bad', .5); APP.say('¡Te atrapé!'); say('¡Uy! ¡El mono te atrapó!');
    sc.time.delayedCall(1800, showAnswer);
  }
  function showAnswer() {
    const L0 = L[sc.idx], s = Math.min(sc.ph * 1.2, 150), y = sc.H * .45;
    const card = sc.add.container(sc.W / 2, y).setDepth(60);
    const bg = sc.add.graphics().fillStyle(0x1d2a44, .2).fillRoundedRect(-150 + 4, -s * .9 + 6, 300, s * 1.9, 26).fillStyle(0xffffff, 1).fillRoundedRect(-150, -s * .9, 300, s * 1.9, 26);
    const col = COLS[sc.idx % COLS.length];
    const img = sc.add.image(0, -s * .1, 'block_' + col).setDisplaySize(s, s);
    const t = sc.add.text(0, -s * .16, L0[0], { ...font(), color: TXT[col], fontSize: Math.round(s * .58) + 'px' }).setOrigin(.5).setResolution(DPR * 1.5);
    const cap = sc.add.text(0, s * .62, 'La letra que seguía era la ' + L0[0], { ...font('600'), color: '#1d2a44', fontSize: '20px', align: 'center', wordWrap: { width: 270 } }).setOrigin(.5).setResolution(DPR * 1.5);
    card.add([bg, img, t, cap]); card.setScale(0);
    sc.tweens.add({ targets: card, scale: 1, duration: 420, ease: 'Back.out' });
    say('');
    APP.say('La letra que seguía era la ' + (sc.idx === 0 ? 'a' : L0[1]));
    sc.time.delayedCall(3800, () => sc.tweens.add({ targets: card, scale: 0, duration: 250, onComplete: () => { card.destroy(); retry() } }));
  }
  function retry() {
    // Se retoma desde la misma barrera: el mono vuelve atrás
    sc.obs.forEach(o => o.img.destroy()); sc.obs = [];
    sc.choices && sc.choices.forEach(o => o.destroy()); sc.choices = [];
    if (sc.gate) { sc.gate.c.destroy(); sc.gate = null }
    sc.p.hat.y = 0; sc.p.hat.angle = 0; sc.m.arm.angle = 0;
    sc.gap = 1; sc.m.c.x = -sc.ph;
    newSegment(2.2, false);
  }

  // ---------- Final ----------
  function win() {
    sc.phase = 'win'; say('¡Escapaste del mono! ¡Sabes todo el abecedario!');
    APP.S.done2 = true; APP.save();
    sc.tweens.add({ targets: sc.p.c, x: sc.W + sc.ph * 2, duration: 2600, ease: 'Quad.in' });
    sc.time.delayedCall(600, () => {
      runAnim(false);
      const m = sc.m; m.c.x = Math.max(m.c.x, sc.ph);
      sc.tweens.add({ targets: m.c, y: sc.mBase - sc.ph * .5, duration: 260, yoyo: true, repeat: 5, ease: 'Quad.out' });
      sc.tweens.add({ targets: [m.arm, m.armB], angle: { from: -120, to: -150 }, duration: 160, yoyo: true, repeat: 9 });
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
    (sc.obs || []).forEach(o => o.img.destroy()); sc.obs = [];
    (sc.choices || []).forEach(o => o.destroy()); sc.choices = [];
    if (sc.gate) { sc.gate.c.destroy(); sc.gate = null }
    Object.assign(sc, { idx: 0, gap: 1, gapVis: 1, speed: 0, jumping: false, ducking: false, tipsLeft: { log: 3, branch: 3 }, paused: false });
    sc.p.c.angle = 0; sc.p.hat.y = 0; sc.p.hat.angle = 0; sc.p.eyes.setVisible(true); sc.p.happy.setVisible(false);
    layout();
    sc.speed = Math.max(170, Math.min(300, sc.W * .42));
    sc.m.c.x = -sc.ph;
    say('¡Corre, pingüino! ¡El mono te persigue!');
    APP.say('¡Corre! ¡El mono te persigue! Toca para saltar los troncos.');
    newSegment(4, true); say('¡Corre, pingüino! ¡El mono te persigue!');
  }

  function boot() {
    if (game) return Promise.resolve();
    return Promise.all([loadArt(), document.fonts ? document.fonts.load('700 40px Fredoka').catch(() => {}) : 0]).then(() => new Promise(res => {
      ready = res;
      const W = window.innerWidth, H = window.innerHeight;
      game = new Phaser.Game({ type: Phaser.AUTO, parent: 'phaser2', transparent: true, banner: false,
        scale: { mode: Phaser.Scale.NONE, width: W * DPR, height: H * DPR, zoom: 1 / DPR }, render: { antialias: true }, scene: Casa2 });
      window.addEventListener('resize', () => {
        if (!game) return; const w = window.innerWidth, h = window.innerHeight;
        game.scale.resize(w * DPR, h * DPR); game.scale.setZoom(1 / DPR); if (sc) sc.cameras.main.setSize(w * DPR, h * DPR);
      });
    }));
  }
  return {
    start(cb) { onDone = cb || (() => {}); return boot().then(() => { game.loop.wake && game.loop.wake(); reset() }) },
    stop() { if (sc) sc.paused = true; if (game) game.loop.sleep && game.loop.sleep() },
    _sc: () => sc
  };
})();
