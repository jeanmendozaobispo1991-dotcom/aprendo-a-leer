// Arte del juego dibujado en SVG (original, sin licencias de terceros).
// Cada entrada: [svg, ancho, alto]. Se rasteriza al doble para que se vea nítido.
window.ARTE = (() => {
  const C = {
    red: ['#ff8a7a', '#ef5546', '#bf3a2e'],
    yellow: ['#ffe066', '#ffbf1f', '#d08f00'],
    blue: ['#6fd0ff', '#2ea4e6', '#1b77b5'],
    green: ['#8be886', '#43b83f', '#2b8b2b'],
    purple: ['#c3a6ff', '#8a63f0', '#6443c6']
  };
  const svg = (w, h, body, defs = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
  const A = {};

  for (const k in C) {
    const [a, b, c] = C[k];
    A['block_' + k] = [svg(128, 128,
      `<rect x="6" y="16" width="116" height="108" rx="26" fill="${c}"/>
       <rect x="6" y="4" width="116" height="106" rx="26" fill="url(#g)"/>
       <path d="M24 22 Q32 13 48 13 H80 Q96 13 104 22" stroke="#fff" stroke-opacity=".55" stroke-width="7" fill="none" stroke-linecap="round"/>
       <circle cx="22" cy="34" r="5" fill="#fff" fill-opacity=".55"/>`,
      `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`), 128, 128];
  }

  A.ice = [svg(128, 128,
    `<rect x="6" y="16" width="116" height="108" rx="20" fill="#86c9ec"/>
     <rect x="6" y="4" width="116" height="106" rx="20" fill="url(#i)" stroke="#fff" stroke-width="4"/>
     <path d="M20 30 L44 16 M18 52 L32 43 M86 98 L108 84 M98 106 L110 98" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
     <path d="M72 18 l6 14 l-10 10 l8 12" stroke="#a6dcf5" stroke-width="3" fill="none"/>`,
    `<linearGradient id="i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6fdff"/><stop offset=".55" stop-color="#c8eeff"/><stop offset="1" stop-color="#95d6f6"/></linearGradient>`), 128, 128];

  A.slot = [svg(128, 128,
    `<rect x="7" y="7" width="114" height="114" rx="24" fill="#fff" fill-opacity=".5" stroke="#8fb8e3" stroke-width="5" stroke-dasharray="16 10"/>
     <rect x="14" y="14" width="100" height="10" rx="5" fill="#6f95c9" fill-opacity=".14"/>`), 128, 128];

  A.shard = [svg(32, 32, `<path d="M4 26 L16 2 L28 20 Z" fill="#dff6ff" stroke="#fff" stroke-width="2"/><path d="M16 2 L18 22" stroke="#9fd8f5" stroke-width="2"/>`), 32, 32];
  A.flake = [svg(24, 24, `<circle cx="12" cy="12" r="9" fill="url(#f)"/>`,
    `<radialGradient id="f"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`), 24, 24];
  A.confetti = [svg(16, 10, `<rect width="16" height="10" rx="2" fill="#fff"/>`), 16, 10];
  A.speaker = [svg(64, 64,
    `<circle cx="32" cy="32" r="30" fill="#ffbf1f"/><circle cx="32" cy="32" r="30" fill="none" stroke="#d08f00" stroke-width="3"/>
     <path d="M14 26h8l10-8v28l-10-8h-8z" fill="#1d2a44"/>
     <path d="M38 24a10 10 0 0 1 0 16M43 19a17 17 0 0 1 0 26" fill="none" stroke="#1d2a44" stroke-width="4" stroke-linecap="round"/>`), 64, 64];
  A.cloud = [svg(240, 120,
    `<path d="M40 100 Q8 100 12 76 Q16 54 44 58 Q48 26 84 28 Q104 6 136 22 Q168 10 182 42 Q222 40 226 72 Q230 100 196 100 Z" fill="#fff" fill-opacity=".95"/>
     <path d="M40 100 H196 Q214 100 220 88 Q160 96 40 92 Z" fill="#dbeeff" fill-opacity=".9"/>`), 240, 120];
  A.mountains = [svg(800, 300,
    `<path d="M0 300 L0 170 L90 90 L160 150 L250 60 L350 160 L430 110 L520 40 L620 150 L700 100 L800 150 L800 300 Z" fill="#c4d4f4"/>
     <path d="M250 60 L285 96 L268 92 L250 104 L232 92 L216 96 Z M520 40 L560 82 L540 78 L520 92 L500 78 L482 84 Z M90 90 L118 116 L100 112 L88 120 L72 106 Z" fill="#fff"/>
     <path d="M0 300 L0 210 L120 150 L230 200 L330 140 L460 210 L580 150 L700 200 L800 170 L800 300 Z" fill="#a9bfee"/>`), 800, 300];
  A.snowfield = [svg(800, 600,
    `<path d="M0 70 Q90 20 200 52 T420 46 T620 58 T800 38 V600 H0 Z" fill="url(#s)"/>
     <path d="M0 70 Q90 20 200 52 T420 46 T620 58 T800 38" fill="none" stroke="#fff" stroke-width="8"/>
     <ellipse cx="160" cy="260" rx="120" ry="18" fill="#cfe4fb" opacity=".6"/><ellipse cx="610" cy="420" rx="150" ry="20" fill="#cfe4fb" opacity=".6"/>`,
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6eaff"/></linearGradient>`), 800, 600];
  A.pine = [svg(90, 130,
    `<rect x="40" y="104" width="10" height="20" rx="3" fill="#8a5a33"/>
     <path d="M45 6 L78 56 H60 L84 92 H62 L88 112 H2 L28 92 H6 L30 56 H12 Z" fill="#2f9e6a"/>
     <path d="M45 6 L60 30 Q45 26 30 30 Z M30 56 Q45 50 60 56 L66 64 Q45 58 24 64 Z M28 92 Q45 86 62 92 L70 100 Q45 94 20 100 Z" fill="#fff"/>`), 90, 130];

  // Pingüino por piezas, todas en el mismo marco 240x260 para que encajen.
  const P = (body) => [svg(240, 260, body), 240, 260];
  A.p_body = P(`
    <ellipse cx="94" cy="246" rx="28" ry="11" fill="#ff9d2e"/><ellipse cx="146" cy="246" rx="28" ry="11" fill="#ff9d2e"/>
    <ellipse cx="120" cy="150" rx="90" ry="98" fill="#23315e"/>
    <ellipse cx="120" cy="176" rx="62" ry="70" fill="#fff"/>
    <circle cx="97" cy="114" r="33" fill="#fff"/><circle cx="143" cy="114" r="33" fill="#fff"/>
    <ellipse cx="78" cy="138" rx="11" ry="7" fill="#ff8fb0" opacity=".8"/><ellipse cx="162" cy="138" rx="11" ry="7" fill="#ff8fb0" opacity=".8"/>
    <path d="M40 100 Q44 32 120 28 Q196 32 200 100 Q120 80 40 100Z" fill="#3fb6e8"/>
    <path d="M36 104 Q120 78 204 104 L201 88 Q120 62 39 88Z" fill="#ffd84d"/>
    <circle cx="120" cy="26" r="17" fill="#fff"/>
    <path d="M46 162 Q120 188 194 162 L196 180 Q120 208 44 180Z" fill="#ff6b5b"/>
    <path d="M150 182 L172 232 L152 238 L138 188Z" fill="#ff6b5b"/>
    <path d="M68 170 L71 188 M98 178 L99 196 M128 180 L128 198 M158 176 L156 194" stroke="#ffd84d" stroke-width="6"/>`);
  A.p_eyes = P(`<circle cx="100" cy="116" r="12" fill="#1b2340"/><circle cx="140" cy="116" r="12" fill="#1b2340"/>
    <circle cx="104" cy="111" r="4.5" fill="#fff"/><circle cx="144" cy="111" r="4.5" fill="#fff"/>`);
  A.p_happy = P(`<path d="M88 120 Q100 103 112 120 M128 120 Q140 103 152 120" stroke="#1b2340" stroke-width="7" fill="none" stroke-linecap="round"/>`);
  A.p_beak = P(`<path d="M106 130 Q120 122 134 130 Q128 144 120 148 Q112 144 106 130Z" fill="#ff9d2e"/><path d="M108 131 Q120 126 132 131" stroke="#e07a12" stroke-width="3" fill="none"/>`);
  A.p_wingL = P(`<path d="M50 134 Q8 178 22 228 Q34 232 46 216 Q60 182 64 150Z" fill="#1b2650"/>`);
  A.p_wingR = P(`<path d="M190 134 Q232 178 218 228 Q206 232 194 216 Q180 182 176 150Z" fill="#1b2650"/>`);
  return A;
})();
