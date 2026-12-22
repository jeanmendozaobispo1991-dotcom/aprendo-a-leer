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

  // ---- Personajes de perfil (miran a la derecha, hacia donde corren) ----
  const F = (b) => [svg(240, 260, b), 240, 260];
  // Pingüino
  A.pp_footB = F(`<ellipse cx="104" cy="244" rx="26" ry="10" fill="#e07a12"/>`);
  A.pp_footF = F(`<ellipse cx="140" cy="246" rx="28" ry="10" fill="#ff9d2e"/><ellipse cx="148" cy="243" rx="12" ry="4" fill="#ffc27a"/>`);
  A.pp_scarf = F(`<path d="M86 150 Q60 146 34 158 Q20 164 8 158 Q22 176 40 172 Q62 166 86 166Z" fill="#ff6b5b"/><path d="M48 158 L52 170 M28 162 L30 172" stroke="#ffd84d" stroke-width="5"/>`);
  A.pp_body = F(`<path d="M120 46 Q190 50 196 140 Q200 222 128 236 Q58 240 50 160 Q44 66 120 46Z" fill="#23315e"/>
    <path d="M150 92 Q192 110 188 170 Q184 222 138 230 Q108 232 104 196 Q120 150 150 92Z" fill="#fff"/>
    <circle cx="156" cy="104" r="30" fill="#fff"/>
    <ellipse cx="172" cy="128" rx="10" ry="6" fill="#ff8fb0" opacity=".85"/>
    <path d="M84 146 Q130 166 190 146 L192 164 Q130 186 82 164Z" fill="#ff6b5b"/><path d="M106 156 L108 172 M136 162 L136 178 M166 158 L164 174" stroke="#ffd84d" stroke-width="5"/>`);
  A.pp_eye = F(`<circle cx="164" cy="102" r="11" fill="#1b2340"/><circle cx="168" cy="98" r="4" fill="#fff"/>`);
  A.pp_happy = F(`<path d="M152 106 Q164 90 176 106" stroke="#1b2340" stroke-width="6" fill="none" stroke-linecap="round"/>`);
  A.pp_scared = F(`<circle cx="164" cy="100" r="14" fill="#fff" stroke="#1b2340" stroke-width="3"/><circle cx="160" cy="100" r="6" fill="#1b2340"/>`);
  A.pp_beak = F(`<path d="M182 108 L220 118 L182 130 Z" fill="#ff9d2e"/><path d="M184 119 L214 119" stroke="#e07a12" stroke-width="3"/>`);
  A.pp_wing = F(`<path d="M108 128 Q78 160 70 206 Q84 210 98 194 Q118 166 124 136Z" fill="#1b2650"/>`);
  A.pp_hat = F(`<path d="M62 70 Q66 6 124 4 Q182 8 186 70 Z" fill="#e2c98f"/>
    <path d="M64 60 Q124 48 186 60 L186 70 Q124 58 63 70Z" fill="#7a5a2e"/>
    <ellipse cx="128" cy="72" rx="96" ry="12" fill="#b8955a"/>
    <path d="M86 28 Q106 14 132 12" stroke="#f3e2b8" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>`);
  A.pp_sweat = F(`<path d="M104 60 Q96 74 104 80 Q112 74 104 60Z" fill="#9fdcff" stroke="#5bb6e8" stroke-width="2"/>`);
  // Mono
  A.pm_tail = F(`<path d="M84 176 Q34 182 28 140 Q24 108 50 106 Q70 108 64 128 Q60 140 48 134" fill="none" stroke="#8a5a3c" stroke-width="14" stroke-linecap="round"/>`);
  A.pm_legB = F(`<path d="M110 186 L102 236" stroke="#6e4630" stroke-width="20" stroke-linecap="round"/><ellipse cx="108" cy="242" rx="20" ry="9" fill="#6e4630"/>`);
  A.pm_armB = F(`<path d="M138 128 Q170 132 192 120" fill="none" stroke="#6e4630" stroke-width="16" stroke-linecap="round"/><circle cx="196" cy="118" r="11" fill="#e8b97f"/>`);
  A.pm_body = F(`<ellipse cx="120" cy="162" rx="46" ry="52" fill="#8a5a3c" transform="rotate(14 120 162)"/><ellipse cx="136" cy="170" rx="24" ry="34" fill="#f2c896" transform="rotate(14 136 170)"/>`);
  A.pm_legF = F(`<path d="M126 192 L136 238" stroke="#8a5a3c" stroke-width="20" stroke-linecap="round"/><ellipse cx="144" cy="244" rx="21" ry="9" fill="#8a5a3c"/>`);
  A.pm_head = F(`<circle cx="114" cy="74" r="17" fill="#8a5a3c"/><circle cx="114" cy="74" r="9" fill="#f2c896"/>
    <circle cx="150" cy="80" r="44" fill="#8a5a3c"/>
    <path d="M140 52 Q172 40 192 62 Q206 82 196 104 Q184 124 158 120 Q138 116 140 92 Q130 70 140 52Z" fill="#f2c896"/>
    <ellipse cx="166" cy="72" rx="9" ry="10" fill="#fff"/><circle cx="170" cy="73" r="6" fill="#2a1a10"/><circle cx="172" cy="70" r="2" fill="#fff"/>
    <path d="M152 56 Q166 50 180 58" stroke="#5a3a26" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="196" cy="90" rx="3" ry="2.5" fill="#5a3a26"/>
    <path d="M168 102 Q186 118 198 102 Q186 108 168 102Z" fill="#c0504d" stroke="#5a3a26" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M176 104 L180 110 L184 104" fill="#fff"/>
    <ellipse cx="152" cy="98" rx="8" ry="5" fill="#ff9fa8" opacity=".7"/>
    <path d="M140 38 Q150 26 158 38" fill="none" stroke="#8a5a3c" stroke-width="6" stroke-linecap="round"/>`);
  A.pm_armF = F(`<path d="M132 132 Q172 140 204 130" fill="none" stroke="#8a5a3c" stroke-width="17" stroke-linecap="round"/><circle cx="208" cy="128" r="12" fill="#f2c896"/><path d="M212 120 l8 -6 M214 128 l10 -2 M212 136 l8 4" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/>`);
  A.banana = [svg(64, 40, `<path d="M6 10 Q30 40 58 14 Q60 22 52 28 Q30 44 8 20Z" fill="#ffd84d" stroke="#c99a00" stroke-width="2.5"/><path d="M56 12 l6 -6" stroke="#6e4630" stroke-width="4" stroke-linecap="round"/>`), 64, 40];

  // ---- Terreno: río, abismo y puente ----
  A.river = [svg(200, 400, `<rect x="0" y="0" width="200" height="400" fill="#5bb6e8"/>
    <rect x="0" y="0" width="200" height="18" fill="#9fdcff"/>
    <path d="M20 40 q14 -8 28 0 M90 70 q14 -8 28 0 M140 34 q14 -8 28 0 M40 110 q14 -8 28 0 M120 140 q14 -8 28 0" stroke="#d8f2ff" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M0 0 Q14 30 10 400 L0 400Z M200 0 Q186 30 190 400 L200 400Z" fill="#b07a45"/>
    <path d="M0 0 H20 Q14 8 6 10 Z M200 0 H180 Q186 8 194 10Z" fill="#4cb963"/>`), 200, 400];
  A.chasm = [svg(200, 400, `<defs><linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a5a"/><stop offset="1" stop-color="#140f1e"/></linearGradient></defs>
    <rect width="200" height="400" fill="url(#ch)"/>
    <path d="M0 0 L22 0 Q14 60 26 120 Q16 200 24 400 L0 400Z" fill="#8a5a33"/><path d="M200 0 L178 0 Q186 60 174 120 Q184 200 176 400 L200 400Z" fill="#7a4d2b"/>
    <path d="M0 0 H24 L18 8 H0Z M200 0 H176 L182 8 H200Z" fill="#4cb963"/>
    <path d="M60 300 q10 -20 20 0 M120 340 q10 -20 20 0" stroke="#3a2d48" stroke-width="6" fill="none"/>`), 200, 400];
  A.mark = [svg(48, 64, `<rect x="16" y="4" width="16" height="38" rx="8" fill="#ff5a4e" stroke="#fff" stroke-width="3"/><circle cx="24" cy="54" r="8" fill="#ff5a4e" stroke="#fff" stroke-width="3"/>`), 48, 64];
  A.danger = [svg(200, 400, `<defs><radialGradient id="dg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#ff3b30" stop-opacity="0"/><stop offset=".85" stop-color="#ff3b30" stop-opacity=".45"/><stop offset="1" stop-color="#e0261c" stop-opacity=".85"/></radialGradient></defs><rect width="200" height="400" fill="url(#dg)"/>`), 200, 400];
  A.streak = [svg(64, 6, `<rect width="64" height="6" rx="3" fill="#fff"/>`), 64, 6];
  A.drop = [svg(20, 24, `<path d="M10 2 Q2 14 4 18 Q10 26 16 18 Q18 14 10 2Z" fill="#9fdcff"/>`), 20, 24];
  if (window.ARTE && window.ARTE.p_body) {
    const [b, w, h] = window.ARTE.p_body;
    A.p_body_nf = [b.replace(/<ellipse cx="94" cy="246"[^>]*\/><ellipse cx="146" cy="246"[^>]*\/>/, ''), w, h];
  }
  return A;
})();
