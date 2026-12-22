// Música de persecución en bucle, compuesta con ZzFX (MIT). 150 bpm, 4 compases.
globalThis.AudioContext = class { constructor(){ this.sampleRate=44100 } };
const { ZZFX } = await import('./package/ZzFX.js');
import fs from 'fs';
const SR=44100; ZZFX.sampleRate=SR;
const B=(...p)=>ZZFX.buildSamples(...p), hz=n=>440*2**((n-69)/12);
const bpm=150, beat=60/bpm, bars=4, LEN=Math.round(bars*4*beat*SR);
const out=new Float32Array(LEN);
const add=(t,s,g=1)=>{const o=Math.round(t*SR);for(let i=0;i<s.length;i++)out[(o+i)%LEN]+=s[i]*g};
const kick=B(1,0,110,0,.02,.12,0,1,-6,0,0,0,0,0,0,0,0,1,0,0);
const snare=B(.6,0,200,0,.01,.1,4,1,0,0,0,0,0,2,0,0,0,1,0,0);
const hat=B(.25,0,4000,0,0,.03,4,1,0,0,0,0,0,9,0,0,0,1,0,0);
const bass=n=>B(.7,0,hz(n),.005,.05,.08,2,1.5,0,0,0,0,0,0,0,0,0,.6,0,0);
const lead=n=>B(.35,0,hz(n),.005,.04,.06,2,1,0,0,0,0,0,0,0,0,0,.7,0,0);
// acordes: Am F G E
const roots=[45,41,43,40];
for(let b=0;b<bars;b++){
  const t0=b*4*beat, r=roots[b];
  for(let q=0;q<4;q++){ add(t0+q*beat, q%2?snare:kick, q%2?.6:.9); }
  for(let e=0;e<8;e++){ add(t0+e*beat/2, hat, .5); add(t0+e*beat/2, bass(e%4===3?r+7:(e%2?r+12:r)), .55); }
  // melodía traviesa: carrera ascendente y respuesta
  const m = b<3 ? [r+24,r+27,r+28,r+31, r+28,r+27,r+24,-1] : [64,65,66,67, 68,69,70,71];
  m.forEach((n,k)=>{ if(n>0) add(t0+k*beat/2, lead(n), .45) });
}
let mx=0;for(const v of out)mx=Math.max(mx,Math.abs(v));const k=.8/mx;
const buf=Buffer.alloc(44+LEN*2);
buf.write('RIFF',0);buf.writeUInt32LE(36+LEN*2,4);buf.write('WAVE',8);buf.write('fmt ',12);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(SR,24);buf.writeUInt32LE(SR*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(LEN*2,40);
for(let i=0;i<LEN;i++)buf.writeInt16LE(Math.max(-1,Math.min(1,out[i]*k))*32767|0,44+i*2);
fs.writeFileSync('persecucion.wav',buf);console.log('ok',(LEN/SR).toFixed(2)+'s');
