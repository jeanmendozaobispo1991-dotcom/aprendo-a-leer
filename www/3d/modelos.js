// Modelos 3D de la Casa 2 (persecución en la selva), hechos con Three.js.
// Todos miran hacia -z (hacia el fondo de la pantalla).
import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry } from '../addons/RoundedBoxGeometry.js';
export { THREE };

const S = new THREE.SphereGeometry(1, 32, 24);
export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
function mk(g, m, p, s, par) { const o = new THREE.Mesh(g, m); o.position.set(...p); if (s) o.scale.set(...s); o.castShadow = true; par.add(o); return o; }
function pivot(p, par) { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; }
function facing(g, dir) { g.lookAt(g.position.clone().add(new THREE.Vector3(...dir))); }
function limb(a, b, rad, mat, par) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 6, 16), mat);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true; par.add(m); return m;
}
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- PINGÜINO EXPLORADOR ----------------
// Se arma mirando a +x y se gira para que mire a -z.
export function penguin() {
  const navy = std(0x1d2a48, { roughness: .45 }), white = std(0xfbfdff, { roughness: .6 }), orange = std(0xff9a1f, { roughness: .45 }),
    black = std(0x0d0f16, { roughness: .2 }), scarfM = std(0xff6b5b, { roughness: .8 }), stripe = std(0xffe2a8, { roughness: .8 }),
    khaki = std(0xe2c98f, { roughness: .8 }), brim = std(0xd4b476, { roughness: .8 }), band = std(0x7a5a2e, { roughness: .7 }),
    pink = std(0xff8fa3, { roughness: .8 });
  const root = new THREE.Group(), inner = pivot([0, 0, 0], root); inner.rotation.y = Math.PI / 2;
  const body = pivot([0, 0, 0], inner);
  mk(S, navy, [0, 1.0, 0], [.82, 1.02, .8], body);
  mk(S, white, [.3, .92, 0], [.58, .8, .62], body);
  const head = pivot([.12, 2.0, 0], body);
  mk(S, navy, [0, 0, 0], [.7, .66, .66], head);
  mk(S, white, [.46, -.03, .2], [.26, .32, .26], head);
  mk(S, white, [.46, -.03, -.2], [.26, .32, .26], head);
  mk(S, pink, [.5, -.18, .38], [.08, .055, .05], head); mk(S, pink, [.5, -.18, -.38], [.08, .055, .05], head);
  const eyes = { eye: new THREE.Group(), scared: new THREE.Group() };
  head.add(eyes.eye, eyes.scared); eyes.scared.visible = false;
  for (const z of [.22, -.22]) {
    const e = pivot([.68, .04, z], eyes.eye); facing(e, [1, 0, z * 1.6]);
    mk(S, black, [0, 0, 0], [.085, .12, .05], e); mk(S, white, [.025, .045, .04], [.03, .03, .02], e);
    const s = pivot([.68, .05, z], eyes.scared); facing(s, [1, 0, z * 1.6]);
    mk(S, white, [0, 0, 0], [.12, .14, .05], s); mk(S, black, [0, -.01, .045], [.045, .055, .02], s);
    mk(new RoundedBoxGeometry(.2, .04, .03, 2, .015), black, [0, .19, .03], null, s).rotation.z = z > 0 ? .35 : -.35;
  }
  const bk = mk(new THREE.ConeGeometry(.12, .34, 24), orange, [.84, -.13, 0], [1, 1, .75], head); bk.rotation.z = -Math.PI / 2 - .12;
  const hat = pivot([-.02, .5, 0], head); hat.rotation.z = -.1;
  mk(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), khaki, [0, 0, 0], [.56, .44, .54], hat);
  mk(new THREE.CylinderGeometry(.57, .57, .1, 32), band, [0, .05, 0], null, hat);
  mk(new THREE.CylinderGeometry(.9, .92, .05, 40), brim, [0, 0, 0], null, hat);
  mk(new THREE.TorusGeometry(.6, .14, 14, 36), scarfM, [.06, 1.6, 0], [1, 1, .95], body).rotation.x = Math.PI / 2;
  for (const a of [0, 1.2, 2.4, 3.6, 4.8]) mk(new THREE.TorusGeometry(.14, .03, 6, 16), stripe, [.06 + Math.cos(a) * .6, 1.6, Math.sin(a) * .57], null, body).rotation.y = -a;
  const scarf = pivot([-.5, 1.62, 0], body);
  for (const [i, x] of [[0, -.3], [1, -.72]]) {
    mk(new RoundedBoxGeometry(.48, .24, .07, 2, .03), scarfM, [x, -.08 - i * .1, 0], null, scarf).rotation.z = .2 + i * .12;
    mk(new THREE.BoxGeometry(.05, .245, .075), stripe, [x + .1, -.08 - i * .1, 0], null, scarf).rotation.z = .2 + i * .12;
  }
  const wings = [];
  for (const s of [1, -1]) {
    const w = pivot([.02, 1.5, s * .7], body);
    mk(S, navy, [-.06, -.42, s * .02], [.24, .55, .1], w).rotation.z = .3;
    w.rotation.x = s * .15; wings.push(w);
  }
  const feet = [];
  for (const z of [.3, -.3]) { const f = pivot([.12, .07, z], inner); mk(S, orange, [.14, 0, 0], [.36, .1, .2], f); f.base = f.position.clone(); feet.push(f); }
  return { root, inner, body, head, eyes, hat, scarf, wings, feet };
}

// ---------------- MONO ----------------
export function monkey() {
  const brown = std(0x8a5a3c, { roughness: .75 }), dark = std(0x6e4630, { roughness: .75 }), tan = std(0xf2c896, { roughness: .7 }),
    tanL = std(0xf7d9ae, { roughness: .7 }), pinkM = std(0xff9fa8, { roughness: .8 }), black = std(0x1a120c, { roughness: .2 }),
    white = std(0xffffff, { roughness: .3 }), mouth = std(0x5a2a20, { roughness: .6 });
  const root = new THREE.Group(), inner = pivot([0, 0, 0], root); inner.rotation.y = Math.PI / 2;
  const body = pivot([0, 0, 0], inner);
  const torso = pivot([0, 0, 0], body); torso.rotation.z = -.18;
  mk(S, brown, [0, 1.0, 0], [.55, .7, .46], torso);
  mk(S, tan, [.3, .95, 0], [.3, .5, .36], torso);
  const head = pivot([.3, 1.55, 0], body);
  mk(S, brown, [.12, .38, 0], [.5, .48, .46], head);
  mk(S, tan, [.42, .36, 0], [.28, .32, .36], head);
  mk(S, tanL, [.6, .2, 0], [.22, .19, .27], head);
  mk(S, black, [.8, .26, .06], [.025, .025, .02], head); mk(S, black, [.8, .26, -.06], [.025, .025, .02], head);
  mk(new THREE.TorusGeometry(.12, .025, 8, 16, Math.PI * .9), mouth, [.74, .14, 0], null, head).rotation.set(0, Math.PI / 2, Math.PI + .2);
  for (const z of [.15, -.15]) {
    const e = pivot([.62, .47, z], head); facing(e, [1, 0, z * 3]);
    mk(S, white, [0, 0, 0], [.09, .11, .05], e); mk(S, black, [.02, -.01, .04], [.05, .065, .02], e);
    mk(new RoundedBoxGeometry(.14, .035, .03, 2, .015), dark, [-.01, .14, .02], null, e).rotation.z = z > 0 ? -.25 : .25;
  }
  for (const z of [.44, -.44]) { mk(S, brown, [.02, .42, z], [.15, .17, .06], head); mk(S, pinkM, [.04, .42, z * 1.08], [.09, .11, .03], head); }
  for (const [x, a] of [[.05, .3], [.15, -.1], [-.05, .7]]) mk(new THREE.ConeGeometry(.07, .2, 12), brown, [x, .86, 0], null, head).rotation.z = a;
  const arms = [], legs = [];
  for (const [z, m] of [[.36, brown], [-.36, dark]]) { const p = pivot([.18, 1.38, z], body); limb([0, 0, 0], [.26, -.68, 0], .085, m, p); mk(S, tan, [.28, -.76, 0], [.12, .11, .1], p); arms.push(p); }
  for (const [z, m] of [[.22, brown], [-.22, dark]]) { const p = pivot([-.04, .56, z], inner); limb([0, 0, 0], [.04, -.44, 0], .1, m, p); mk(S, tan, [.14, -.5, 0], [.2, .075, .12], p); legs.push(p); }
  const tail = pivot([-.45, .72, 0], body);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-.35, .08, 0), V(-.6, .45, 0), V(-.48, .85, 0), V(-.2, .86, 0), V(-.18, .62, 0), V(-.32, .58, 0)]);
  mk(new THREE.TubeGeometry(curve, 48, .055, 10), brown, [0, 0, 0], null, tail);
  return { root, inner, body, head, arms, legs, tail };
}

// ---------------- SELVA ----------------
const trunkM = std(0x7a5233, { roughness: .9 }), leafMs = [0x2f8a4f, 0x3fa35f, 0x4cb963, 0x2a7a46].map(c => std(c, { roughness: .8 }));
export function tree(r) {
  const g = new THREE.Group(), h = 4 + r() * 5;
  const t = mk(new THREE.CylinderGeometry(.22, .4, h, 8), trunkM, [0, h / 2, 0], null, g);
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const s = 1.4 + r() * 1.4;
    mk(new THREE.IcosahedronGeometry(1, 1), leafMs[Math.floor(r() * 4)], [(r() - .5) * 2, h + (r() - .3) * 1.6, (r() - .5) * 2], [s, s * .8, s], g);
  }
  return g;
}
export function palm(r) {
  const g = new THREE.Group(), h = 4 + r() * 3, lean = (r() - .5) * .4;
  const t = mk(new THREE.CylinderGeometry(.16, .26, h, 8), std(0x9a7448, { roughness: .9 }), [0, h / 2, 0], null, g); t.rotation.z = lean;
  const top = pivot([-Math.sin(lean) * h / 2 * 1.9, h, 0], g);
  for (let i = 0; i < 7; i++) {
    const leaf = mk(new THREE.SphereGeometry(1, 10, 6), leafMs[i % 4], [0, 0, 0], [1.6, .08, .35], top);
    leaf.rotation.y = i / 7 * Math.PI * 2; leaf.rotation.z = -.35; leaf.position.set(Math.cos(i / 7 * Math.PI * 2) * 1.1, -.15, -Math.sin(i / 7 * Math.PI * 2) * 1.1);
  }
  return g;
}
export function bush(r) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const s = .5 + r() * .5; mk(new THREE.IcosahedronGeometry(1, 1), leafMs[Math.floor(r() * 4)], [(r() - .5) * 1.2, s * .6, (r() - .5) * .8], [s, s * .8, s], g); }
  return g;
}
export function log(width) {
  const g = new THREE.Group();
  const bark = std(0x7a5233, { roughness: .9 }), cap = std(0xd8a86a, { roughness: .8 }), moss = std(0x4cb963, { roughness: 1 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.45, .48, width, 20), [bark, cap, cap]); c.rotation.z = Math.PI / 2; c.position.y = .45; c.castShadow = true; g.add(c);
  const r = rng(Math.round(width * 100));
  for (let i = 0; i < 8; i++) mk(S, moss, [(r() - .5) * width * .9, .88, (r() - .5) * .4], [.3, .05, .2], g);
  const m = pivot([width * .3, .9, .1], g);
  mk(new THREE.CylinderGeometry(.05, .06, .16, 10), std(0xfff3dc), [0, .06, 0], null, m);
  mk(new THREE.SphereGeometry(.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xe5484d, { roughness: .5 }), [0, .13, 0], [1, .8, 1], m);
  return g;
}
export function rock(r) {
  const g = new THREE.Group(), s = .9 + r() * .5;
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * (.85 + r() * .3), pos.getY(i) * (.85 + r() * .3), pos.getZ(i) * (.85 + r() * .3));
  geo.computeVertexNormals();
  mk(geo, std(0x8f9aa0, { roughness: .9, flatShading: true }), [0, s * .7, 0], [s * 1.2, s, s], g);
  mk(S, std(0x4cb963, { roughness: 1 }), [0, s * 1.55, 0], [s * .6, .1, s * .5], g);
  g.size = s * 1.2;
  return g;
}
function bamboo(h, rad, mat, nodeMat) {
  const g = new THREE.Group();
  mk(new THREE.CylinderGeometry(rad, rad, h, 14), mat, [0, 0, 0], null, g);
  const n = Math.max(2, Math.round(h / .6));
  for (let i = 0; i <= n; i++) mk(new THREE.TorusGeometry(rad * 1.02, rad * .15, 6, 14), nodeMat, [0, -h / 2 + i * h / n, 0], null, g).rotation.x = Math.PI / 2;
  return g;
}
// puerta de bambú que cruza el camino (ancho w); bars sube al abrirse
export function gate(w) {
  const cane = std(0xd9b44a, { roughness: .45 }), caneD = std(0xc29a2c, { roughness: .45 }), node = std(0x8a6a1c, { roughness: .6 }),
    gold = std(0xffcf3f, { roughness: .25, metalness: .6 }), goldD = std(0xc98f00, { roughness: .3, metalness: .6 }), hole = std(0x3a240a);
  const g = new THREE.Group(), bars = new THREE.Group(), H = 4.2;
  for (const x of [-w / 2, w / 2]) { const p = bamboo(H + .6, .28, cane, node); p.position.set(x, (H + .6) / 2, 0); g.add(p); }
  const top = bamboo(w + .8, .22, cane, node); top.rotation.z = Math.PI / 2; top.position.set(0, H + .2, 0); g.add(top);
  for (let x = -w / 2 + .5; x < w / 2 - .2; x += .55) { const b = bamboo(H, .12, cane, node); b.position.set(x, H / 2, 0); bars.add(b); }
  for (const y of [1.0, 3.2]) { const b = bamboo(w - .2, .1, caneD, node); b.rotation.z = Math.PI / 2; b.position.set(0, y, .12); bars.add(b); }
  const lock = pivot([0, 2.1, .3], bars);
  mk(new RoundedBoxGeometry(.9, .8, .3, 3, .1), gold, [0, -.1, 0], null, lock);
  mk(new THREE.TorusGeometry(.28, .08, 10, 24, Math.PI), goldD, [0, .3, 0], null, lock);
  mk(new THREE.CylinderGeometry(.1, .1, .05, 16), hole, [0, -.05, .16], null, lock).rotation.x = Math.PI / 2;
  mk(new THREE.BoxGeometry(.08, .22, .05), hole, [0, -.2, .16], null, lock);
  g.add(bars); g.bars = bars; g.lock = lock; g.H = H;
  return g;
}
