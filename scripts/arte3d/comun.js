// Utilidades compartidas para generar el arte 3D con Three.js.
import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './addons/RoomEnvironment.js';
export { THREE };

export const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setClearColor(0x000000, 0);
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .95;
r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);
const ENV = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;

export function stage() {
  const sc = new THREE.Scene(); sc.environment = ENV;
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 5, 6); sc.add(key);
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.4); rim.position.set(-4, 3, -4); sc.add(rim);
  sc.add(new THREE.HemisphereLight(0xffffff, 0xa8c79a, .6));
  return sc;
}
export const S = new THREE.SphereGeometry(1, 64, 48);
export const std = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .45, clearcoat: .35, clearcoatRoughness: .4, ...o });
export function mk(g, m, p, s, par, part) { const o = new THREE.Mesh(g, m); o.position.set(...p); if (s) o.scale.set(...s); par.add(o); if (part) o.userData.part = part; return o; }
export function pivot(p, par) { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; }
// tubo redondeado entre dos puntos (brazos, piernas)
export function limb(a, b, rad, mat, par, part) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 8, 24), mat);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  par.add(m); if (part) m.userData.part = part; return m;
}

// Renderiza cada parte por separado con la misma cámara (520x520).
// occluders: qué partes tapan (solo profundidad) a cada parte.
export function renderParts(root, piv, parts, occluders, { fit, cy, cx = 0, prefix, SZ = 520, yaw = 0 }) {
  r.setSize(SZ, SZ);
  const sc = stage(); sc.add(root);
  root.rotation.y = yaw;
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 100);
  const d = fit / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
  cam.position.set(cx, cy + d * .08, d); cam.lookAt(cx, cy, 0); cam.updateMatrixWorld(); root.updateMatrixWorld(true);
  const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o) });
  meshes.forEach(m => { m.userData.mat = m.material });
  const occl = new THREE.MeshBasicMaterial({ colorWrite: false });
  const out = {};
  for (const part of parts) {
    const oc = occluders[part] || [];
    meshes.forEach(m => {
      const p = m.userData.part;
      if (p === part) { m.visible = true; m.material = m.userData.mat; m.renderOrder = 1; }
      else if (oc.includes(p)) { m.visible = true; m.material = occl; m.renderOrder = 0; }
      else m.visible = false;
    });
    r.render(sc, cam); out[prefix + part] = r.domElement.toDataURL('image/png');
  }
  const px = {};
  for (const k in piv) {
    const v = piv[k].clone().applyMatrix4(root.matrixWorld).project(cam);
    px[k] = [+((v.x + 1) / 2).toFixed(4), +((1 - v.y) / 2).toFixed(4)];
  }
  sc.remove(root);
  return { out, px };
}

// Foto de un objeto en un lienzo W x H, encuadrado a "fit" unidades de alto.
export function shot(obj, fit, W = 320, H = 320, { cy = 0, cx = 0, tilt = .08 } = {}) {
  r.setSize(W, H);
  const sc = stage(); sc.add(obj);
  const cam = new THREE.PerspectiveCamera(24, W / H, .1, 100);
  const d = fit / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
  cam.position.set(cx, cy + d * tilt, d); cam.lookAt(cx, cy, 0);
  r.render(sc, cam); return r.domElement.toDataURL('image/png');
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
