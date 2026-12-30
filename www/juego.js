// Casa 1 · El abecedario, hecho con Phaser 4.
// Reglas: despertar las letras congeladas, se mezclan, la A vuelve sola,
// "Busca la letra B", línea verde si acierta, roja si no y la letra regresa sola.
window.Juego = (() => {
  const APP = window.APP;
  const { L, N } = APP;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const R = 2; // rasterizado del arte
  const COLS = ['red', 'yellow', 'blue', 'green', 'purple'];
  const TXT = { red: '#ffffff', yellow: '#7a4a00', blue: '#ffffff', green: '#ffffff', purple: '#ffffff' };
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } };
  let game = null, sc = null, ready = null, imgs = null, onDone = () => {};

  function loadArt() {
    if (imgs) return Promise.resolve(imgs);
    const A = window.ARTE, out = {};
    return Promise.all(Object.keys(A).map(k => new Promise(res => {
      const [s, w, h] = A[k];
      const big = s.replace(`width="${w}" height="${h}"`, `width="${w * R}" height="${h * R}"`);
      const im = new Image();
      im.onload = () => { out[k] = im; res() };
      im.onerror = () => res();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(big);
    }))).then(() => (imgs = out));
  }

  class Casa1 extends Phaser.Scene {
    constructor() { super('casa1') }
    preload() {
      ['star_01', 'star_02', 'star_03', 'spark_01'].forEach(k => this.load.image(k, 'kenney/fx/' + k + '.png'));
      this.load.image('check', 'kenney/ui/green_checkmark.png');
      this.load.image('cross', 'kenney/ui/red_cross.png');
      // Arte 3D (Three.js, scripts/arte3d): pingüino por partes y fichas de letras
      ['body', 'wingL', 'wingR', 'eyes', 'happy', 'beak'].forEach(k => this.load.image('p3_' + k, 'img3d/p3_' + k + '.png'));
      L.forEach((_, i) => { this.load.image('b3_' + i, 'img3d/b3_' + i + '.png'); this.load.image('i3_' + i, 'img3d/i3_' + i + '.png') });
    }
    create() {
      sc = this;
      for (const k in imgs) if (!this.textures.exists(k)) this.textures.addImage(k, imgs[k]);
      this.cameras.main.setZoom(DPR).setOrigin(0, 0);
      this.input.dragDistanceThreshold = 8;
      this.input.topOnly = true;

      // Fondo
      this.clouds = [0, 1, 2].map(i => {
        const c = this.add.image(-200, 0, 'cloud').setScale(.42 / R + i * .06 / R).setAlpha(.95).setDepth(0);
        c.speed = 6 + i * 3; return c;
      });
      this.mount = this.add.image(0, 0, 'mountains').setOrigin(0, 1).setDepth(1);
      this.field = this.add.image(0, 0, 'snowfield').setOrigin(0, 0).setDepth(2);
      this.pines = [this.add.image(0, 0, 'pine').setOrigin(.5, 1).setDepth(3), this.add.image(0, 0, 'pine').setOrigin(.5, 1).setDepth(3)];
      this.panel = this.add.graphics().setDepth(4);
      this.glow = this.add.graphics().setDepth(5);
      this.rail = this.add.graphics().setDepth(6);
      this.bad = this.add.graphics().setDepth(41);

      // Casillas
      this.slots = L.map(() => this.add.image(0, 0, 'slot').setDepth(5));

      // Pingüino
      const pg = this.add.container(0, 0).setDepth(12);
      // todas las partes miden 520 px (260 unidades) y comparten el mismo encuadre
      const part = (k, ox = .5, oy = .5) => {
        const im = this.add.image((ox - .5) * 260, (oy - .5) * 260, k).setOrigin(ox, oy).setScale(1 / R);
        pg.add(im); return im;
      };
      this.p = {
        c: pg,
        wingL: part('p3_wingL', .2807, .4877),
        wingR: part('p3_wingR', .7193, .4877),
        body: part('p3_body', .5, .9),
        eyes: part('p3_eyes', .5, .328),
        happy: part('p3_happy', .5, .328).setVisible(false),
        beak: part('p3_beak', .5, .3775)
      };
      this.tweens.add({ targets: this.p.body, scaleY: { from: 1 / R, to: .975 / R }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const blink = () => {
        this.tweens.add({ targets: this.p.eyes, scaleY: .08 / R, duration: 80, yoyo: true });
        this.time.delayedCall(2200 + Math.random() * 2800, blink);
      };
      this.time.delayedCall(1500, blink);

      // Globo de diálogo
      this.bub = this.add.container(0, 0).setDepth(13);
      this.bubG = this.add.graphics();
      this.bubT = this.add.text(0, 0, '', { fontFamily: 'Fredoka, system-ui, sans-serif', fontStyle: '600', color: '#1d2a44', wordWrap: { width: 200 } }).setOrigin(0, .5).setResolution(DPR * 1.5);
      this.bubL = this.add.text(0, 0, '', { fontFamily: 'Fredoka, system-ui, sans-serif', fontStyle: '700', color: '#1d2a44' }).setOrigin(.5).setResolution(DPR * 1.5);
      this.spk = this.add.image(0, 0, 'speaker').setScale(.8 / R);
      this.bub.add([this.bubG, this.bubT, this.bubL, this.spk]);
      this.bub.setInteractive(new Phaser.Geom.Rectangle(0, 0, 10, 10), Phaser.Geom.Rectangle.Contains);
      this.bub.on('pointerdown', () => { if (this.phase === 'play' || this.phase === 'wait') { APP.say('Busca la letra ' + L[this.next][1]); talk(1100); pointAt() } });

      // Partículas
      this.shards = this.add.particles(0, 0, 'shard', { lifespan: 650, speed: { min: 120, max: 300 }, angle: { min: 0, max: 360 }, scale: { start: .3, end: .05 }, rotate: { min: 0, max: 360 }, gravityY: 600, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(40);
      this.stars = this.add.particles(0, 0, 'star_01', { lifespan: 800, speed: { min: 80, max: 220 }, scale: { start: .32, end: 0 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, tint: [0xffe066, 0xffffff, 0xff9fe0, 0x9ff3ff], emitting: false }).setDepth(40);
      this.confetti = this.add.particles(0, 0, 'confetti', { lifespan: 3200, speedY: { min: 120, max: 260 }, speedX: { min: -60, max: 60 }, rotate: { start: 0, end: 540 }, scale: { min: .22, max: .42 }, tint: [0xff6b5b, 0xffbf1f, 0x2ea4e6, 0x43b83f, 0x8a63f0, 0xff8fb0], gravityY: 60, emitting: false }).setDepth(45);
      this.snowRect = new Phaser.Geom.Rectangle(0, -20, 400, 1);
      this.snow = this.add.particles(0, 0, 'flake', { lifespan: 16000, speedY: { min: 16, max: 42 }, speedX: { min: -12, max: 12 }, scale: { min: .2 / R * 2, max: .55 / R * 2 }, alpha: { min: .45, max: .9 }, frequency: 320, emitZone: { type: 'random', source: this.snowRect } }).setDepth(20);

      // Letras
      this.tiles = L.map(([ch, nm], i) => {
        const col = COLS[i % COLS.length];
        const c = this.add.container(0, 0).setDepth(10).setSize(48, 48);
        const shadow = this.add.ellipse(0, 0, 10, 4, 0x1d2a44, .16);
        const img = this.add.image(0, 0, 'i3_' + i);
        // la letra ya viene dentro de la ficha 3D; el texto queda oculto
        const txt = this.add.text(0, 0, ch, { fontFamily: 'Fredoka, system-ui, sans-serif', fontStyle: '700', color: '#5aa6cf' }).setOrigin(.5).setVisible(false);
        const chk = this.add.image(0, 0, 'check').setVisible(false);
        c.add([shadow, img, txt, chk]);
        const t = { i, ch, nm, col, c, shadow, img, txt, chk, state: 'frozen', fx: .5, fy: .5 };
        c.t = t;
        return t;
      });

      this.input.on('gameobjectdown', (p, obj) => { if (obj.t) down(obj.t) });
      this.input.on('gameobjectup', (p, obj) => { if (obj.t && !obj.t.dragged && this.phase !== 'wake') tap(obj.t) });
      this.input.on('dragstart', (p, obj) => { const t = obj.t; if (!t || t.state !== 'loose' || this.phase !== 'play') return; t.dragged = true; t.state = 'drag'; obj.setDepth(30); this.tweens.add({ targets: obj, scale: 1.15, duration: 120 }); APP.sfx('grab', .35) });
      this.input.on('drag', (p, obj, x, y) => { if (obj.t && obj.t.state === 'drag') obj.setPosition(x, y) });
      this.input.on('dragend', (p, obj) => { if (obj.t && obj.t.state === 'drag') drop(obj.t, p) });

      this.scale.on('resize', () => layout());
      this.events.on('update', (time, dt) => {
        const W = this.W || 400;
        this.clouds.forEach(c => { c.x += c.speed * dt / 1000; if (c.x > W + 140) c.x = -140 });
      });
      ready && ready();
    }
  }

  // ---------- Disposición ----------
  function headerBottom() { const h = document.querySelector('#game .gh'); return h ? h.getBoundingClientRect().bottom : 70 }
  function layout() {
    if (!sc || !sc.tiles) return;
    const W = window.innerWidth, H = window.innerHeight;
    sc.W = W; sc.H = H;
    const top = headerBottom() + 4, pad = 12, bottomSafe = 14;
    const land = W > H * 1.1, big = Math.min(W, H) >= 600;
    sc.land = land;
    const cols = land ? 9 : (W < 520 ? 7 : 9), rows = Math.ceil(N / cols);
    const gap = W < 400 ? 6 : big ? 10 : 8, rgap = gap + 8, smax = big ? 104 : 60;
    let ph, s, boardTop, bh, trayTop, need, tc, left = 0, rx = pad, rw = W - 2 * pad;
    if (land) {
      left = Math.min(360, W * .3); rx = pad + left + 16; rw = W - rx - pad;
      ph = Math.min(big ? 230 : 140, (H - top) * .42, left * .72);
      s = Math.floor(Math.min(smax, (rw - 20 - (cols - 1) * gap) / cols));
    } else {
      ph = Math.max(84, Math.min(big ? 210 : 140, H * (big ? .17 : .15)));
      s = Math.floor(Math.min(smax, (W - 2 * pad - 20 - (cols - 1) * gap) / cols));
    }
    for (let k = 0; k < 40; k++) {
      boardTop = land ? top + 6 : top + ph + 14;
      bh = rows * s + (rows - 1) * rgap + 20;
      trayTop = boardTop + bh + 26;
      tc = Math.max(2, Math.floor(rw / (s + 12)));
      need = Math.ceil(N / tc) * (s + 12) + 24;
      if (H - bottomSafe - trayTop >= need || s <= 34) break;
      if (!land && ph > 84 && ph > s * 1.6) ph -= 8; else s -= 2;
    }
    sc.s = s; sc.cols = cols;
    const bw = cols * s + (cols - 1) * gap;
    const bx = rx + (rw - bw) / 2, by = boardTop + 10;
    sc.slotXY = i => [bx + (i % cols) * (s + gap) + s / 2, by + Math.floor(i / cols) * (s + rgap) + s / 2];
    sc.board = { x: bx - 10, y: boardTop, w: bw + 20, h: bh };
    sc.tray = { x: rx, y: trayTop + 8, w: rw, h: Math.max(120, H - bottomSafe - trayTop - 8) };

    // fondo
    sc.mount.setPosition(0, trayTop + 10).setDisplaySize(W, Math.min(240, trayTop - top));
    sc.field.setPosition(0, trayTop - 34).setDisplaySize(W, H - trayTop + 40);
    sc.pines[0].setPosition(22, trayTop + 8).setScale(.42 / R * 2 * .5);
    sc.pines[1].setPosition(W - 20, trayTop + 2).setScale(.34 / R * 2 * .5);
    sc.clouds.forEach((c, i) => { c.y = top + 20 + i * (ph * .35); if (c.x < -200) c.x = (i + .3) * W / 3 });
    sc.snowRect.width = W;
    sc.panel.clear().fillStyle(0xffffff, .42).fillRoundedRect(sc.board.x, sc.board.y, sc.board.w, sc.board.h, 22)
      .lineStyle(3, 0xffffff, .9).strokeRoundedRect(sc.board.x, sc.board.y, sc.board.w, sc.board.h, 22);
    sc.slots.forEach((im, i) => { const [x, y] = sc.slotXY(i); im.setPosition(x, y).setDisplaySize(s, s) });

    // pingüino y globo
    let bx0, by0, bw0, bh0;
    if (land) {
      sc.p.c.setPosition(pad + left / 2, top + ph / 2 + 10).setScale(ph / 236);
      bw0 = left - 4; bh0 = Math.min(big ? 150 : 110, (H - top) * .26);
      bx0 = pad; by0 = top + ph + 34; sc.tail = 'up';
    } else {
      sc.p.c.setPosition(pad + ph * .46, top + ph / 2 + 2).setScale(ph / 236);
      bx0 = pad + ph * .98; bw0 = W - bx0 - pad; bh0 = Math.min(ph * .78, big ? 140 : 96);
      by0 = top + ph * .5 - bh0 / 2 - 4; sc.tail = 'left';
    }
    sc.p.c.baseY = sc.p.c.y;
    sc.bub.setPosition(bx0, by0);
    sc.bubW = bw0; sc.bubH = bh0;
    sc.bub.input.hitArea.setTo(0, 0, bw0, bh0);
    drawBubble();

    // letras
    sc.tiles.forEach(t => {
      t.img.setDisplaySize(s, s);
      t.txt.setFontSize(Math.round(s * .56)).setY(-s * .05);
      t.shadow.setSize(s * .9, s * .22).setY(s * .48);
      t.chk.setDisplaySize(s * .42, s * .4).setPosition(s * .38, -s * .4);
      t.c.setSize(s, s);
      if (t.c.input) t.c.input.hitArea.setTo(0, 0, s, s);
      if (t.state !== 'drag') place(t, false);
    });
    drawRail(); drawGlow();
  }

  function trayXY(t) { const r = sc.tray, s = sc.s; return [r.x + s / 2 + t.fx * Math.max(0, r.w - s), r.y + s / 2 + t.fy * Math.max(0, r.h - s - 6)] }
  function place(t, anim = true, dur = 520, delay = 0) {
    const [x, y] = t.state === 'loose' ? trayXY(t) : sc.slotXY(t.i);
    sc.tweens.killTweensOf(t.c, ['x', 'y']);
    if (!anim) { t.c.setPosition(x, y); return }
    sc.tweens.add({ targets: t.c, x, y, duration: dur, delay, ease: 'Back.out' });
  }

  // ---------- Globo ----------
  function drawBubble() {
    const g = sc.bubG, w = sc.bubW, h = sc.bubH, showSpk = sc.phase === 'play' || sc.phase === 'wait';
    g.clear();
    g.fillStyle(0x1d2a44, .12).fillRoundedRect(3, 5, w, h, 20);
    g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, w, h, 20);
    if (sc.tail === 'up') g.fillTriangle(w * .38, 2, w * .5, -20, w * .6, 2); else g.fillTriangle(2, h * .45, -16, h * .62, 6, h * .7);
    g.lineStyle(3, 0xbfd6f2, 1).strokeRoundedRect(0, 0, w, h, 20);
    const sp = showSpk ? Math.min(76, h * .62) : 0;
    sc.spk.setVisible(showSpk).setDisplaySize(sp, sp).setPosition(14 + sp / 2, h / 2);
    const hasL = !!sc.bubL.text;
    sc.bubL.setFontSize(Math.round(h * .5)).setPosition(w - 18 - h * .25, h / 2).setVisible(hasL);
    const tx = 14 + (sp ? sp + 10 : 4);
    sc.bubT.setPosition(tx, h / 2).setWordWrapWidth(w - tx - 12 - (hasL ? h * .6 : 0));
    let fs = Math.max(16, Math.min(34, Math.round(h * .27)));
    sc.bubT.setFontSize(fs);
    while (sc.bubT.height > h - 10 && fs > 13) sc.bubT.setFontSize(--fs);
  }
  function say(text, letter = '') {
    sc.bubT.setText(text); sc.bubL.setText(letter); drawBubble();
    sc.tweens.add({ targets: sc.bub, scale: { from: .92, to: 1 }, duration: 260, ease: 'Back.out' });
  }

  // ---------- Pingüino ----------
  function talk(ms = 1000) { const b = sc.p.beak; sc.tweens.killTweensOf(b); b.setScale(1 / R); sc.tweens.add({ targets: b, scaleY: .55 / R, duration: 110, yoyo: true, repeat: Math.max(1, Math.round(ms / 240)) }) }
  function wings(a = 38, rep = 3) {
    const { wingL, wingR } = sc.p; sc.tweens.killTweensOf([wingL, wingR]); wingL.angle = 0; wingR.angle = 0;
    sc.tweens.add({ targets: wingL, angle: a, duration: 140, yoyo: true, repeat: rep });
    sc.tweens.add({ targets: wingR, angle: -a, duration: 140, yoyo: true, repeat: rep });
  }
  function happy() {
    if (!sc) return; const { c, eyes, happy: h } = sc.p;
    eyes.setVisible(false); h.setVisible(true); wings(42, 3);
    sc.tweens.add({ targets: c, y: c.baseY - 22, duration: 180, yoyo: true, ease: 'Quad.out' });
    sc.time.delayedCall(1100, () => { eyes.setVisible(true); h.setVisible(false) });
  }
  function think() {
    const { c, wingL, wingR } = sc.p; sc.tweens.killTweensOf([wingL, wingR]);
    sc.tweens.add({ targets: c, angle: { from: 0, to: -8 }, duration: 260, yoyo: true, hold: 500, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: [wingL, wingR], angle: 0, duration: 100 });
  }
  function pointAt() { const w = sc.p.wingR; sc.tweens.killTweensOf(w); sc.tweens.add({ targets: w, angle: -58, duration: 220, yoyo: true, hold: 700, ease: 'Back.out' }) }
  function celebrate() {
    const { c } = sc.p; let n = 0;
    const jump = () => { if (n++ > 3) return; happy(); sc.time.delayedCall(420, jump) };
    jump();
    sc.tweens.add({ targets: c, angle: 360, duration: 700, delay: 900, onComplete: () => c.angle = 0 });
  }

  // ---------- Efectos ----------
  function crack(t) {
    if (!calm()) sc.shards.explode(12, t.c.x, t.c.y);
    t.img.setTexture('b3_' + t.i).setDisplaySize(sc.s, sc.s);
    sc.tweens.add({ targets: t.c, scale: { from: 1.28, to: 1 }, duration: 380, ease: 'Back.out' });
  }
  function starBurst(x, y, n = 12) { if (!calm()) { sc.stars.setTexture(['star_01', 'star_02', 'star_03', 'spark_01'][n % 4]); sc.stars.explode(n, x, y) } }
  function drawRail() {
    const g = sc.rail; g.clear(); if (!sc.tiles) return;
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        const [x1, y] = sc.slotXY(run[0]), [x2] = sc.slotXY(run[run.length - 1]), yy = y + sc.s / 2 + 5;
        g.lineStyle(7, 0x2fbf5b, 1).lineBetween(x1, yy, x2, yy);
        g.fillStyle(0x2fbf5b, 1).fillCircle(x1, yy, 3.5).fillCircle(x2, yy, 3.5);
      }
      run = [];
    };
    for (const t of sc.tiles) {
      if (t.state !== 'placed') break;
      if (run.length && Math.floor(t.i / sc.cols) !== Math.floor(run[0] / sc.cols)) flush();
      run.push(t.i);
    }
    flush();
  }
  function drawGlow() {
    const g = sc.glow; g.clear();
    if (sc.phase !== 'play' && sc.phase !== 'wait' || sc.next >= N) return;
    const [x, y] = sc.slotXY(sc.next), s = sc.s;
    g.lineStyle(5, 0xffbf1f, 1).strokeRoundedRect(x - s / 2 - 3, y - s / 2 - 3, s + 6, s + 6, 14);
    g.fillStyle(0xffe066, .35).fillRoundedRect(x - s / 2, y - s / 2, s, s, 12);
  }
  function badLine(x1, y1, x2, y2) {
    const g = sc.bad; g.clear().setAlpha(1).lineStyle(6, 0xe5484d, 1);
    const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.floor(d / 16));
    for (let k = 0; k < n; k++) { const a = k / n, b = Math.min(1, (k + .55) / n); g.lineBetween(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b) }
    sc.tweens.add({ targets: g, alpha: 0, delay: 650, duration: 450 });
    if (!calm()) {
      const x = sc.add.image(x2, y2, 'cross').setDepth(42).setScale(.4);
      sc.tweens.add({ targets: x, scale: 1.25, duration: 200, ease: 'Back.out', yoyo: true, hold: 300, onComplete: () => sc.tweens.add({ targets: x, alpha: 0, y: y2 - 12, duration: 300, onComplete: () => x.destroy() }) });
    }
  }

  // ---------- Juego ----------
  function down(t) {
    APP.unlock && APP.unlock();
    if (t.bouncing) { stopBounce(t, false); sc.tweens.add({ targets: t.c, scale: 1.12, duration: 100, yoyo: true }) }
    t.dragged = false;
    if (sc.phase === 'wake') {
      if (t.state === 'frozen') {
        t.state = 'awake'; crack(t); APP.sfx('wake', .7, .85 + t.i * .015); APP.say(t.nm); talk(400);
        if (++sc.awake === N) { sc.phase = 'mix'; sc.time.delayedCall(900, mix) }
      } else { tap(t) }
    }
  }
  function tap(t) {
    if (t.state === 'frozen') return;
    APP.say(t.nm);
    sc.tweens.add({ targets: t.c, scale: { from: 1.15, to: 1 }, duration: 260, ease: 'Back.out' });
  }
  function mix() {
    say('¡Uy! ¡Las letras se mezclan!'); wings(30, 1);
    const r = sc.tray, c = Math.max(2, Math.floor(r.w / (sc.s + 12))), rows = Math.max(2, Math.ceil(N / c));
    const cells = [...Array(c * rows).keys()].sort(() => Math.random() - .5);
    const j = () => (Math.random() - .5) * .3, cl = x => Math.max(0, Math.min(1, x));
    sc.tiles.forEach((t, k) => {
      t.fx = cl((cells[k] % c + j()) / (c - 1)); t.fy = cl((Math.floor(cells[k] / c) + j()) / (rows - 1));
      sc.time.delayedCall(k * 70, () => {
        t.state = 'loose';
        const [x, y] = trayXY(t);
        sc.tweens.add({ targets: t.c, x, y, duration: 650, ease: 'Cubic.out' });
        sc.tweens.add({ targets: t.c, angle: { from: (Math.random() - .5) * 120, to: (Math.random() - .5) * 10 }, duration: 650, ease: 'Back.out' });
        APP.sfx('mix', .35, .8 + Math.random() * .5);
      });
    });
    sc.time.delayedCall(N * 70 + 900, () => {
      const a = sc.tiles[0]; a.state = 'placed'; a.c.angle = 0; place(a); a.chk.setVisible(true);
      sc.time.delayedCall(480, () => { APP.say('a'); APP.sfx('ok', .6); starBurst(a.c.x, a.c.y, 10); happy(); say('¡La A ya está en su casa!') });
      sc.next = 1;
      sc.time.delayedCall(1900, ask);
    });
  }
  // ---------- Pista: la letra que sigue rebota de un lado a otro ----------
  const WAIT_MS = 10000;
  function armHint() { if (sc.hintTimer) sc.hintTimer.remove(false); sc.hintTimer = sc.time.delayedCall(WAIT_MS, () => { if (sc.phase === 'play') startBounce(sc.tiles[sc.next], true) }) }
  function startBounce(t, remind) {
    if (!t || t.state !== 'loose' || t.bouncing) return;
    t.bouncing = true; t.dir = 1; t.c.setDepth(25);
    if (t.c.input) t.c.input.hitArea.setTo(-sc.s * .35, -sc.s * .6, sc.s * 1.7, sc.s * 1.9);
    if (remind) { APP.say('Busca la letra ' + t.nm); talk(1100); pointAt() }
    hop(t);
  }
  function hop(t) {
    if (!t.bouncing || t.state !== 'loose') return;
    const s = sc.s, [hx, hy] = trayXY(t), r = sc.tray;
    t.dir = -t.dir;
    const tx = Math.max(r.x + s / 2, Math.min(r.x + r.w - s / 2, hx + t.dir * s * .55));
    sc.tweens.add({ targets: t.c, x: tx, angle: t.dir * 10, duration: 440, ease: 'Sine.inOut' });
    sc.tweens.add({ targets: t.c, y: hy - s * .95, duration: 220, ease: 'Quad.out', yoyo: true, onComplete: () => {
      if (!t.bouncing) return;
      APP.boing();
      sc.tweens.add({ targets: t.c, scaleY: .78, scaleX: 1.18, duration: 70, yoyo: true, ease: 'Quad.out', onComplete: () => { t.c.setScale(1); t.resting = true; sc.time.delayedCall(420, () => { t.resting = false; hop(t) }) } });
    } });
  }
  function stopBounce(t, goHome = true) {
    if (!t || !t.bouncing) return;
    t.bouncing = false; sc.tweens.killTweensOf(t.c); t.c.setScale(1); t.c.angle = 0; t.c.setDepth(10);
    if (t.c.input) t.c.input.hitArea.setTo(0, 0, sc.s, sc.s);
    if (goHome && t.state === 'loose') place(t, true, 300);
  }

  function ask() {
    sc.phase = 'play'; sc.misses = 0;
    sc.tiles.forEach(t => stopBounce(t));
    armHint();
    say('Busca la letra');
    APP.say('Busca la letra ' + L[sc.next][1]); talk(1200); pointAt(); drawGlow();
    sc.tiles.forEach(t => { if (t.state === 'loose' && t.c.input) sc.input.setDraggable(t.c, true) });
  }
  function drop(t, p) {
    sc.tweens.add({ targets: t.c, scale: 1, duration: 120 });
    t.c.setDepth(10);
    const b = sc.board, x = p.worldX, y = p.worldY, inB = x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 20 && y < b.y + b.h + 20;
    if (!inB) { t.state = 'loose'; place(t); APP.sfx('back', .3); if (t.i === sc.next) armHint(); return }
    if (t.i === sc.next) right(t); else wrong(t, x, y);
  }
  function right(t) {
    stopBounce(t, false); if (sc.hintTimer) sc.hintTimer.remove(false);
    t.state = 'placed'; t.c.angle = 0;
    sc.input.setDraggable(t.c, false);
    place(t, true, 380);
    sc.time.delayedCall(300, () => { t.chk.setVisible(true); const [x, y] = sc.slotXY(t.i); starBurst(x, y, 12); drawRail() });
    APP.sfx('cheer', .75); sc.time.delayedCall(250, () => APP.sfx('kids', .55, .97 + Math.random() * .08)); sc.time.delayedCall(1500, () => APP.say(t.nm)); happy();
    sc.next++; sc.phase = 'wait'; drawGlow();
    if (sc.next === N) sc.time.delayedCall(900, finish);
    else { say(['¡Muy bien!', '¡Eso es!', '¡Genial!', '¡Bien hecho!'][Math.floor(Math.random() * 4)]); sc.time.delayedCall(2400, ask) }
  }
  function wrong(t, x, y) {
    armHint();
    const k = L[sc.next][0]; APP.S.errors[k] = (APP.S.errors[k] || 0) + 1; APP.save(); sc.misses++;
    const [x1, y1] = sc.slotXY(sc.next - 1);
    badLine(x1, y1, x, y); APP.sfx('bad', .5); think();
    sc.tweens.add({ targets: t.c, angle: { from: -14, to: 14 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => t.c.angle = 0 });
    sc.time.delayedCall(280, () => { t.state = 'loose'; place(t); APP.sfx('back', .4); APP.say('Esa es la ' + t.nm); say('Esa es la ' + t.ch + '. ¡Intenta otra vez!') });
    if (sc.misses >= 3) startBounce(sc.tiles[sc.next], false);
  }
  function finish() {
    sc.phase = 'done'; APP.S.done = true; APP.save(); drawGlow();
    say('¡Lo lograste! ¡Ordenaste todo el abecedario!');
    sc.tiles.forEach((t, k) => sc.tweens.add({ targets: t.c, y: t.c.y - 14, duration: 180, yoyo: true, delay: k * 50, ease: 'Quad.out', onStart: () => { if (k % 3 === 0) starBurst(t.c.x, t.c.y, 4) } }));
    sc.time.delayedCall(N * 50 + 200, () => {
      APP.sfx('tada', .7); sc.time.delayedCall(250, () => APP.sfx('win', .7));
      if (!calm()) { sc.confetti.setPosition(0, -10); for (let i = 0; i < 6; i++) sc.time.delayedCall(i * 160, () => sc.confetti.explode(22, Math.random() * sc.W, -10)) }
      celebrate(); APP.say('¡Muy bien! Ordenaste todo el abecedario.'); onDone();
    });
  }
  let readTok = 0;
  function readAll() {
    const tok = ++readTok; let i = 0;
    const step = () => {
      if (tok !== readTok || i >= N || !sc) return;
      const t = sc.tiles[i];
      sc.tweens.add({ targets: t.c, scale: { from: 1.3, to: 1 }, duration: 420, ease: 'Back.out' });
      APP.say(t.nm, () => { i++; setTimeout(step, 120) }); talk(400);
    };
    step();
  }

  function reset() {
    readTok++;
    sc.tweens.killAll(); sc.time.removeAllEvents(); sc.hintTimer = null;
    sc.phase = 'wake'; sc.awake = 0; sc.next = 0; sc.misses = 0;
    sc.p.c.angle = 0; sc.p.eyes.setVisible(true); sc.p.happy.setVisible(false); sc.p.wingL.angle = 0; sc.p.wingR.angle = 0;
    sc.tweens.add({ targets: sc.p.body, scaleY: { from: 1 / R, to: .975 / R }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const blink = () => { if (!sc) return; sc.tweens.add({ targets: sc.p.eyes, scaleY: .08 / R, duration: 80, yoyo: true }); sc.time.delayedCall(2200 + Math.random() * 2800, blink) };
    sc.time.delayedCall(1500, blink);
    sc.tiles.forEach(t => {
      t.state = 'frozen'; t.bouncing = false; t.c.angle = 0; t.c.setScale(1).setDepth(10);
      t.img.setTexture('i3_' + t.i);
      t.chk.setVisible(false);
      if (!t.c.input) t.c.setInteractive({ useHandCursor: true });
      sc.input.setDraggable(t.c, false);
    });
    sc.bad.clear();
    layout();
    say('¡Hola! Toca cada letra para despertarla');
    sc.time.delayedCall(200, () => { wings(34, 2); talk(1300) });
  }

  function boot() {
    if (game) return Promise.resolve();
    return Promise.all([loadArt(), document.fonts ? document.fonts.load('700 40px Fredoka').catch(() => {}) : 0]).then(() => new Promise(res => {
      ready = res;
      const W = window.innerWidth, H = window.innerHeight;
      game = new Phaser.Game({
        type: Phaser.AUTO, parent: 'phaser', transparent: true, banner: false,
        scale: { mode: Phaser.Scale.NONE, width: W * DPR, height: H * DPR, zoom: 1 / DPR },
        render: { antialias: true, roundPixels: false },
        input: { activePointers: 2 },
        scene: Casa1
      });
      window.addEventListener('resize', () => {
        if (!game) return;
        const w = window.innerWidth, h = window.innerHeight;
        game.scale.resize(w * DPR, h * DPR); game.scale.setZoom(1 / DPR);
        if (sc) sc.cameras.main.setSize(w * DPR, h * DPR);
      });
    }));
  }

  return {
    start(cb) { onDone = cb || (() => {}); return boot().then(() => { game.loop.wake && game.loop.wake(); reset() }) },
    stop() { readTok++; if (game) game.loop.sleep && game.loop.sleep() },
    pause() { readTok++; if (game) game.loop.sleep && game.loop.sleep() },
    resume() { if (game) game.loop.wake && game.loop.wake() },
    readAll, _sc: () => sc,
    refreshHint() {}
  };
})();
