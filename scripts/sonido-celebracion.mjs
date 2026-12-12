// Uso: npm pack zzfx && tar xzf zzfx-*.tgz && node scripts/sonido-celebracion.mjs  (genera celebra_1..3.wav; luego convertir a mp3 en www/kenney/sfx/)
globalThis.AudioContext = class { constructor(){ this.sampleRate=44100 } };
// Compone sonidos de celebración con ZzFX (MIT, github.com/KilledByAPixel/ZzFX)
const { ZZFX } = await import('./package/ZzFX.js');
import fs from 'fs';
const SR = 44100; ZZFX.sampleRate = SR;
const b = (...p) => ZZFX.buildSamples(...p);
const note = n => 440 * 2 ** ((n - 69) / 12);
function mix(parts, dur) {
  const out = new Float32Array(Math.ceil(dur * SR));
  for (const [t, s, g = 1] of parts) { const o = Math.round(t * SR); for (let i = 0; i < s.length && o + i < out.length; i++) out[o + i] += s[i] * g; }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); const k = m > 0 ? .85 / m : 1;
  return out.map(v => v * k);
}
function wav(samples, file) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buf.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767 | 0, 44 + i * 2));
  fs.writeFileSync(file, buf);
}
// nota "campanita": triángulo con ataque corto, cola con tremolo suave
const bell = (n, len = .18, vol = 1) => b(vol, 0, note(n), .005, .04, len, 1, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, .8, .05, .08);
const sparkle = (n) => b(.5, 0, note(n), .002, .01, .12, 0, 1, 0, 0, note(n) * .5, .03, .03, 0, 0, 0, 0, .6, 0, 0);
const pop = () => b(.6, 0, 300, .001, .01, .06, 0, 1, 18, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0);
const sets = { celebra_1: [72, 76, 79, 84], celebra_2: [67, 71, 74, 79], celebra_3: [65, 69, 72, 77] };
for (const [name, ns] of Object.entries(sets)) {
  const parts = [[0, pop(), .5]];
  ns.forEach((n, i) => parts.push([.02 + i * .075, bell(n, i === 3 ? .5 : .16, i === 3 ? 1 : .8)]));
  parts.push([.02 + 3 * .075, bell(ns[1] + 12, .5, .5)]);
  parts.push([.34, sparkle(ns[3] + 12), .5], [.42, sparkle(ns[3] + 19), .4], [.5, sparkle(ns[3] + 24), .3]);
  wav(mix(parts, 1.05), name + '.wav');
}
console.log('ok');
