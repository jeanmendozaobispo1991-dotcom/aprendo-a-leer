// Arte de la Casa 2 (selva), dibujo original en SVG.
window.ARTE2 = (() => {
  const svg = (w, h, body, defs = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
  const A = {};
  const canopy = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .7}" cy="${y + r * .3}" r="${r * .75}" fill="${c}"/><circle cx="${x + r * .7}" cy="${y + r * .25}" r="${r * .8}" fill="${c}"/>`;

  // Fondo lejano: copas de árboles claras (se repite en horizontal)
  let far = '';
  for (let i = 0; i < 9; i++) { const x = i * 100, y = 120 + (i % 3) * 25; far += `<rect x="${x - 6}" y="${y}" width="12" height="${300 - y}" fill="#7fbf93"/>` + canopy(x, y, 54 + (i % 2) * 10, '#9ad6a8') }
  A.j_far = [svg(800, 300, far + `<rect y="250" width="800" height="50" fill="#8ccf9c"/>`), 800, 300];

  // Árboles medios con lianas
  let mid = '';
  [[60, 70], [250, 40], [430, 90], [620, 55], [760, 80]].forEach(([x, y], i) => {
    mid += `<path d="M${x - 14} 360 L${x - 9} ${y + 40} L${x + 9} ${y + 40} L${x + 14} 360 Z" fill="#7a5233"/><path d="M${x - 4} 360 L${x - 2} ${y + 60}" stroke="#5e3d25" stroke-width="3"/>`;
    mid += canopy(x, y + 20, 66, i % 2 ? '#3a9c62' : '#43a86a') + canopy(x + 10, y + 4, 40, '#56bb7a');
    mid += `<path d="M${x + 30} ${y + 60} Q${x + 44} ${y + 140} ${x + 32} ${y + 210}" fill="none" stroke="#2f8a4f" stroke-width="4"/><ellipse cx="${x + 34}" cy="${y + 120}" rx="9" ry="5" fill="#4cb963" transform="rotate(30 ${x + 34} ${y + 120})"/>`;
  });
  A.j_mid = [svg(800, 360, mid), 800, 360];

  // Lianas colgando desde arriba
  let vines = '';
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 70, l = 90 + (i % 3) * 50;
    vines += `<path d="M${x} -5 Q${x + 14} ${l / 2} ${x} ${l}" fill="none" stroke="#2f8a4f" stroke-width="5"/>`;
    for (let k = 1; k < 4; k++) vines += `<ellipse cx="${x + 8}" cy="${k * l / 4}" rx="11" ry="6" fill="#4cb963" transform="rotate(${k % 2 ? 25 : -25} ${x + 8} ${k * l / 4})"/>`;
  }
  A.j_vines = [svg(420, 220, `<rect width="420" height="26" fill="#2f8a4f"/>` + canopy(60, 10, 30, '#3a9c62') + canopy(220, 6, 34, '#43a86a') + canopy(360, 12, 28, '#3a9c62') + vines), 420, 220];

  // Suelo: pasto arriba y camino de tierra
  A.j_ground = [svg(400, 200,
    `<rect y="14" width="400" height="186" fill="#d39a5e"/>
     <path d="M0 18 Q25 4 50 16 T100 14 T150 18 T200 12 T250 18 T300 13 T350 17 T400 14 V30 H0Z" fill="#4cb963"/>
     <path d="M0 26 H400" stroke="#3a9c52" stroke-width="4"/>
     <ellipse cx="60" cy="90" rx="22" ry="7" fill="#c08850"/><ellipse cx="230" cy="130" rx="30" ry="8" fill="#c08850"/><ellipse cx="340" cy="70" rx="16" ry="5" fill="#c08850"/>
     <ellipse cx="140" cy="60" rx="9" ry="6" fill="#a8a29a"/><ellipse cx="300" cy="170" rx="11" ry="7" fill="#a8a29a"/>`), 400, 200];

  // Hojas grandes en primer plano (abajo)
  let front = '';
  for (let i = 0; i < 7; i++) {
    const x = i * 90 + 20;
    front += `<path d="M${x} 130 Q${x - 30} 60 ${x + 10} 10 Q${x + 40} 70 ${x} 130Z" fill="${i % 2 ? '#2a7d47' : '#36975a'}"/><path d="M${x} 128 Q${x + 2} 70 ${x + 8} 18" stroke="#1f6a3a" stroke-width="2" fill="none"/>`;
  }
  A.j_front = [svg(630, 130, front), 630, 130];

  // Obstáculos
  A.log = [svg(160, 80,
    `<ellipse cx="80" cy="74" rx="70" ry="6" fill="#000" opacity=".15"/>
     <rect x="16" y="20" width="124" height="50" rx="24" fill="#8a5a33"/>
     <path d="M30 32 H120 M36 46 H126 M30 58 H110" stroke="#6e4527" stroke-width="3" stroke-linecap="round"/>
     <ellipse cx="136" cy="45" rx="16" ry="25" fill="#e0b07a" stroke="#8a5a33" stroke-width="3"/>
     <ellipse cx="136" cy="45" rx="9" ry="15" fill="none" stroke="#c48d55" stroke-width="2.5"/><ellipse cx="136" cy="45" rx="3" ry="6" fill="#c48d55"/>
     <path d="M60 20 Q64 6 74 4 Q72 14 66 20Z" fill="#4cb963"/>`), 160, 80];
  A.branch = [svg(280, 120,
    `<path d="M280 30 Q170 22 40 34 Q20 36 16 30 Q30 18 60 20 Q170 12 280 18Z" fill="#7a5233"/>
     <path d="M200 26 L190 6 M120 26 L132 4" stroke="#7a5233" stroke-width="6" stroke-linecap="round"/>
     ${[50, 90, 130, 170, 210, 250].map((x, i) => `<ellipse cx="${x}" cy="${48 + (i % 2) * 14}" rx="15" ry="24" fill="${i % 2 ? '#3fa35f' : '#4cb963'}"/><path d="M${x} 34 V${70 + (i % 2) * 14}" stroke="#2f8a4f" stroke-width="2"/>`).join('')}
     ${canopy(120, 8, 12, '#56bb7a')}`), 280, 120];

  // Puerta de bambú con cerradura (el agujero de la llave está en 110,150)
  const bamboo = (x, y1, y2, w = 18) => `<rect x="${x - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" rx="7" fill="#d9c45c"/><rect x="${x - w / 2 + 3}" y="${y1}" width="4" height="${y2 - y1}" fill="#efe08a" opacity=".8"/>` +
    [0, 1, 2, 3, 4].map(k => `<rect x="${x - w / 2 - 1}" y="${y1 + (y2 - y1) * (k + .5) / 5}" width="${w + 2}" height="5" rx="2" fill="#b39a3a"/>`).join('');
  A.gate_posts = [svg(220, 300, `<ellipse cx="110" cy="294" rx="104" ry="7" fill="#000" opacity=".15"/>` + bamboo(16, 10, 296, 26) + bamboo(204, 10, 296, 26) +
    `<path d="M4 14 Q110 -6 216 14" stroke="#2f8a4f" stroke-width="7" fill="none"/>` + [30, 80, 140, 190].map(x => `<ellipse cx="${x}" cy="12" rx="12" ry="7" fill="#4cb963"/>`).join('')), 220, 300];
  A.gate_bars = [svg(220, 300, [50, 82, 138, 170].map(x => bamboo(x, 20, 290, 16)).join('') +
    [70, 230].map(y => `<rect x="24" y="${y}" width="172" height="14" rx="6" fill="#c9b24a"/>`).join('') +
    `<rect x="78" y="112" width="64" height="76" rx="14" fill="#ffcf3f" stroke="#c98f00" stroke-width="4"/>
     <circle cx="110" cy="143" r="22" fill="#5a3a12"/><circle cx="110" cy="143" r="16" fill="#3a240a"/>
     <path d="M104 150 L100 172 H120 L116 150Z" fill="#3a240a"/>`), 220, 300];

  // Mono por piezas (marco 240x260, como el pingüino)
  const M = (b) => [svg(240, 260, b), 240, 260];
  A.m_tail = M(`<path d="M150 196 Q210 200 214 150 Q216 112 188 112 Q168 114 172 134 Q176 148 190 142" fill="none" stroke="#8a5a3c" stroke-width="15" stroke-linecap="round"/>`);
  A.m_body = M(`<ellipse cx="98" cy="242" rx="24" ry="11" fill="#8a5a3c"/><ellipse cx="146" cy="242" rx="24" ry="11" fill="#8a5a3c"/>
    <path d="M86 236 L92 196 M150 236 L144 196" stroke="#8a5a3c" stroke-width="22" stroke-linecap="round"/>
    <ellipse cx="120" cy="176" rx="52" ry="56" fill="#8a5a3c"/><ellipse cx="120" cy="186" rx="32" ry="38" fill="#f2c896"/>`);
  A.m_arm = M(`<path d="M80 150 Q56 178 62 214" fill="none" stroke="#8a5a3c" stroke-width="18" stroke-linecap="round"/><circle cx="62" cy="218" r="13" fill="#f2c896"/>`);
  A.m_armB = M(`<path d="M160 150 Q184 178 178 214" fill="none" stroke="#7a4d32" stroke-width="18" stroke-linecap="round"/><circle cx="178" cy="218" r="13" fill="#e8b97f"/>`);
  A.m_head = M(`<circle cx="58" cy="78" r="24" fill="#8a5a3c"/><circle cx="58" cy="78" r="14" fill="#f2c896"/>
    <circle cx="182" cy="78" r="24" fill="#8a5a3c"/><circle cx="182" cy="78" r="14" fill="#f2c896"/>
    <circle cx="120" cy="80" r="56" fill="#8a5a3c"/>
    <path d="M120 66 Q100 40 82 58 Q66 76 80 102 Q92 128 120 130 Q148 128 160 102 Q174 76 158 58 Q140 40 120 66Z" fill="#f2c896"/>
    <circle cx="101" cy="78" r="9" fill="#2a1a10"/><circle cx="139" cy="78" r="9" fill="#2a1a10"/><circle cx="104" cy="75" r="3" fill="#fff"/><circle cx="142" cy="75" r="3" fill="#fff"/>
    <ellipse cx="114" cy="98" rx="3" ry="2.5" fill="#5a3a26"/><ellipse cx="126" cy="98" rx="3" ry="2.5" fill="#5a3a26"/>
    <path d="M102 108 Q120 124 138 108" fill="#c0504d" stroke="#5a3a26" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="88" cy="102" rx="8" ry="5" fill="#ff9fa8" opacity=".7"/><ellipse cx="152" cy="102" rx="8" ry="5" fill="#ff9fa8" opacity=".7"/>
    <path d="M110 26 Q120 12 128 26" fill="none" stroke="#8a5a3c" stroke-width="6" stroke-linecap="round"/>`);

  // Sombrero de explorador para el pingüino (tapa el gorro de lana)
  A.p_safari = [svg(240, 260,
    `<ellipse cx="120" cy="98" rx="98" ry="17" fill="#b8955a"/>
     <path d="M44 96 Q46 12 120 8 Q194 12 196 96 Z" fill="#e2c98f"/>
     <path d="M46 86 Q120 70 194 86 L195 96 Q120 80 45 96 Z" fill="#7a5a2e"/>
     <path d="M70 40 Q96 20 128 18" stroke="#f3e2b8" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
     <circle cx="120" cy="10" r="7" fill="#b8955a"/>`), 240, 260];

  // Patas separadas para animar la carrera (el cuerpo sin patas se arma desde el arte de la Casa 1)
  A.p_footL = [svg(240, 260, `<ellipse cx="94" cy="246" rx="28" ry="11" fill="#ff9d2e"/><ellipse cx="88" cy="243" rx="12" ry="4" fill="#ffc27a"/>`), 240, 260];
  A.p_footR = [svg(240, 260, `<ellipse cx="146" cy="246" rx="28" ry="11" fill="#f08a1c"/>`), 240, 260];
  A.dust = [svg(40, 40, `<circle cx="20" cy="20" r="16" fill="#e8c59a"/><circle cx="14" cy="16" r="6" fill="#f3dcbc"/>`), 40, 40];
  A.leaf = [svg(28, 20, `<ellipse cx="14" cy="10" rx="13" ry="7" fill="#4cb963"/><path d="M2 10 H26" stroke="#2f8a4f" stroke-width="2"/>`), 28, 20];
  A.hand = [svg(64, 64, `<circle cx="32" cy="32" r="30" fill="#fff" opacity=".9"/><path d="M28 48 V20 a5 5 0 0 1 10 0 V34 l8 2 a5 5 0 0 1 4 6 l-3 10 H30 Z" fill="#ffcf9e" stroke="#8a5a3c" stroke-width="2.5" stroke-linejoin="round"/>`), 64, 64];
  A.arrowDown = [svg(64, 64, `<circle cx="32" cy="32" r="30" fill="#fff" opacity=".9"/><path d="M32 14 V46 M20 36 L32 48 L44 36" stroke="#2e9bd6" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`), 64, 64];
  if (window.ARTE && window.ARTE.p_body) {
    const [b, w, h] = window.ARTE.p_body;
    A.p_body_nf = [b.replace(/<ellipse cx="94" cy="246"[^>]*\/><ellipse cx="146" cy="246"[^>]*\/>/, ''), w, h];
  }
  return A;
})();
