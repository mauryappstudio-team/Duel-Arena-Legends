/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Arte original procedural (capa audiovisual v0.1)
 *
 *  Genera ilustraciones vectoriales (SVG) originales para cada carta a
 *  partir de los datos del catálogo ACTUAL (`CARDS` de index.html):
 *  monType -> silueta, bg/hábitat -> paleta, rareza -> aura/corona,
 *  id -> variaciones deterministas (cuernos, ojos, crestas).
 *
 *  - No lee ni modifica estadísticas, reglas ni el catálogo.
 *  - Sin dependencias, sin red, sin imágenes externas: todo es SVG en línea.
 *  - Funciona en el navegador (window.DAL_ARTE) y en Node (module.exports)
 *    para poder probarlo con `node --test av/test/`.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  // [cuerpo, sombra, acento, ojos/brillo]
  const PAL = {
    'bg-fire':        ['#e2571f', '#6e1705', '#ffc63a', '#fff3a6'],
    'bg-ice':         ['#86d6f4', '#1c5a86', '#eafcff', '#ffffff'],
    'bg-dark':        ['#5d3d93', '#1b0e33', '#c58dff', '#ff5ad9'],
    'bg-phoenix':     ['#ff9b1c', '#8a2a00', '#ffe066', '#fffbe0'],
    'bg-warrior':     ['#b58c3c', '#4a3110', '#f3d47a', '#ffffff'],
    'bg-knight':      ['#c27a2a', '#4a2408', '#ffcf7a', '#ffffff'],
    'bg-zombie':      ['#73a35c', '#1f3a17', '#cdf28c', '#ff4646'],
    'bg-demon':       ['#c4262b', '#3d0507', '#ff9b3c', '#ffee55'],
    'bg-void':        ['#4c2ba0', '#0e0630', '#9d7cff', '#00ffd5'],
    'bg-beast':       ['#8d6c3a', '#2f2410', '#dbb46b', '#ffcc33'],
    'bg-machine':     ['#71899a', '#243440', '#bcd5e2', '#66ffff'],
    'bg-mage':        ['#6c3cb7', '#1f0d40', '#d2aaff', '#77ffff'],
    'bg-magic-spell': ['#7c4dff', '#1a0b4a', '#c9b6ff', '#ffffff'],
    'bg-trap-art':    ['#c22646', '#3a0612', '#ff8a5c', '#ffe0a0'],
  };
  const PAL_DEF = ['#7a7f8c', '#22252c', '#d0d4dc', '#ffffff'];

  const RAR = {
    legendary: { col: '#ffd700', aura: 0.75, crown: true },
    epic:      { col: '#ff9a1a', aura: 0.55, crown: false },
    rare:      { col: '#4f93ff', aura: 0.35, crown: false },
    common:    { col: '#9aa3b5', aura: 0.0,  crown: false },
  };

  // Fondos de escena por hábitat (afinidad)
  const SCENE = {
    prairie:  ['#2f5d1c', '#8fc25a', '#e9f5c0'],
    forest:   ['#0f3a22', '#2f7d4a', '#a9e3b0'],
    mountain: ['#3b4250', '#8a94a6', '#e6ebf2'],
    ocean:    ['#0b3157', '#1f75b8', '#a7e0ff'],
    dark:     ['#160a2a', '#3e1f6b', '#b48cff'],
    volcano:  ['#3a0b05', '#a8301a', '#ffb347'],
    earth:    ['#3d2a14', '#9b6b35', '#f0cf94'],
    ice:      ['#103a52', '#4fb3d9', '#eaffff'],
  };

  const TYPE_LABEL = {
    dragon: 'Dragón', beast: 'Bestia', warrior: 'Guerrero', spellcaster: 'Hechicero',
    zombie: 'No-muerto', fiend: 'Demonio', winged: 'Alado', rock: 'Roca',
    aqua: 'Acuático', machine: 'Máquina',
  };

  // Generador determinista por id (mulberry32)
  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // ── Siluetas por tipo (viewBox 0 0 100 100, mirando a la derecha) ──
  // Cada función recibe (p = paleta, v = variación, k = prefijo de ids)
  const BODY = {
    dragon(p, v, k) {
      const horns = v.n(2) ? `<path d="M70 22 L76 8 L74 24 Z M64 22 L66 9 L69 23 Z" fill="${p[2]}"/>` : `<path d="M68 22 Q80 10 84 16 Q76 16 72 25 Z" fill="${p[2]}"/>`;
      return `
      <path d="M22 70 Q4 74 6 90 Q14 78 26 80 Z" fill="${p[1]}"/>
      <path d="M40 46 L8 20 L18 44 L4 42 L22 60 Z" fill="${p[1]}" opacity=".9"/>
      <path d="M40 46 L16 26 L24 46 L12 46 L28 60 Z" fill="url(#${k}w)"/>
      <ellipse cx="46" cy="66" rx="26" ry="16" fill="url(#${k}b)"/>
      <path d="M56 58 Q62 34 70 26 L80 30 Q70 40 66 62 Z" fill="url(#${k}b)"/>
      <path d="M66 22 Q80 18 92 26 Q86 32 78 32 L94 36 Q84 42 72 36 Q64 32 66 22 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.2"/>
      ${horns}
      <circle cx="77" cy="26" r="2.4" fill="${p[3]}" class="av-eye"/>
      <path d="M34 78 L30 92 L38 92 Z M56 78 L54 92 L62 92 Z" fill="${p[1]}"/>
      <path d="M40 62 Q46 72 58 66" stroke="${p[2]}" stroke-width="1.4" fill="none" opacity=".7"/>
      <path class="av-breath" d="M94 36 Q100 34 100 30 Q104 36 100 42 Z" fill="${p[2]}" opacity=".0"/>`;
    },
    beast(p, v, k) {
      const mane = v.n(2) ? `<path d="M58 40 Q52 52 60 62 Q64 50 70 46 Z" fill="${p[1]}"/>` : '';
      return `
      <path d="M18 56 Q4 44 8 34 Q14 48 24 52 Z" fill="${p[1]}"/>
      <ellipse cx="44" cy="62" rx="26" ry="13" fill="url(#${k}b)"/>
      ${mane}
      <path d="M62 52 Q66 36 80 36 Q92 38 94 48 L84 52 Q80 58 70 60 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.2"/>
      <path d="M70 38 L72 24 L78 36 Z M78 37 L84 26 L85 40 Z" fill="${p[1]}"/>
      <path d="M86 50 L94 48 L90 54 Z" fill="${p[3]}" opacity=".9"/>
      <circle cx="80" cy="44" r="2.2" fill="${p[3]}" class="av-eye"/>
      <rect x="26" y="70" width="6" height="18" rx="2" fill="${p[1]}"/>
      <rect x="36" y="70" width="6" height="18" rx="2" fill="${p[0]}"/>
      <rect x="52" y="70" width="6" height="18" rx="2" fill="${p[1]}"/>
      <rect x="62" y="68" width="6" height="20" rx="2" fill="${p[0]}"/>
      <path d="M30 56 Q44 50 58 56" stroke="${p[2]}" stroke-width="1.3" fill="none" opacity=".6"/>`;
    },
    warrior(p, v, k) {
      const plume = v.n(2) ? `<path d="M50 14 Q60 4 68 10 Q58 12 54 20 Z" fill="${p[2]}"/>` : '';
      return `
      ${plume}
      <path d="M38 40 L62 40 L66 74 L34 74 Z" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.2"/>
      <path d="M40 16 Q50 8 60 16 L62 34 Q50 40 38 34 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.4"/>
      <rect x="42" y="24" width="16" height="3.4" rx="1.5" fill="${p[3]}" class="av-eye"/>
      <path d="M34 42 L26 60 L32 62 L40 46 Z" fill="${p[1]}"/>
      <path d="M38 74 L36 92 L44 92 L48 74 Z M52 74 L56 92 L64 92 L62 74 Z" fill="${p[1]}"/>
      <g class="av-weapon"><path d="M66 44 L84 14 L88 16 L71 47 Z" fill="${p[2]}"/><rect x="62" y="44" width="12" height="3" rx="1.5" transform="rotate(-30 68 46)" fill="${p[1]}"/></g>
      <g class="av-shield"><path d="M22 46 Q22 38 32 38 Q42 38 42 46 Q42 62 32 70 Q22 62 22 46 Z" fill="${p[1]}" stroke="${p[2]}" stroke-width="1.6"/><circle cx="32" cy="52" r="4" fill="${p[2]}"/></g>`;
    },
    spellcaster(p, v, k) {
      const orb = v.n(2) ? p[3] : p[2];
      return `
      <path d="M50 30 L72 90 L28 90 Z" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.2"/>
      <path d="M36 12 Q50 2 64 16 L60 34 Q50 40 40 34 Z" fill="${p[1]}"/>
      <ellipse cx="50" cy="28" rx="7" ry="5" fill="#0c0618"/>
      <circle cx="47" cy="28" r="1.5" fill="${p[3]}" class="av-eye"/><circle cx="53" cy="28" r="1.5" fill="${p[3]}" class="av-eye"/>
      <path d="M42 50 Q50 58 58 50" stroke="${p[2]}" stroke-width="1.6" fill="none"/>
      <rect x="74" y="22" width="3" height="68" rx="1.5" fill="${p[1]}"/>
      <circle cx="75.5" cy="20" r="7" fill="${orb}" class="av-orb"/>
      <circle cx="75.5" cy="20" r="11" fill="${orb}" opacity=".25" class="av-orb"/>
      <path d="M60 50 L74 40" stroke="${p[0]}" stroke-width="5" stroke-linecap="round"/>`;
    },
    zombie(p, v, k) {
      return `
      <path d="M40 36 Q36 60 40 76 L60 76 Q62 58 58 36 Z" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.2"/>
      <path d="M44 48 H56 M44 54 H56 M45 60 H55" stroke="${p[1]}" stroke-width="1.6"/>
      <ellipse cx="50" cy="26" rx="11" ry="12" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.4"/>
      <circle cx="45" cy="25" r="2.8" fill="${p[3]}" class="av-eye"/><circle cx="55" cy="25" r="2.2" fill="${p[3]}" class="av-eye"/>
      <path d="M44 33 L47 31 L50 34 L53 31 L56 33" stroke="${p[1]}" stroke-width="1.2" fill="none"/>
      <path d="M58 40 L82 46 L84 42 L86 48 L82 50 L58 46 Z" fill="${p[0]}"/>
      <path d="M42 40 L22 52 L20 48 L18 54 L24 56 L42 46 Z" fill="${p[1]}"/>
      <path d="M42 76 L38 92 L46 92 L48 76 Z M54 76 L58 92 L64 90 L60 76 Z" fill="${p[1]}"/>
      ${v.n(2) ? `<path d="M40 14 L36 6 M50 13 L50 4 M58 15 L64 7" stroke="${p[1]}" stroke-width="1.6"/>` : ''}`;
    },
    fiend(p, v, k) {
      return `
      <path d="M36 44 L8 26 L14 50 L4 52 L30 62 Z M64 44 L92 26 L86 50 L96 52 L70 62 Z" fill="${p[1]}" opacity=".95"/>
      <path d="M36 40 Q50 34 64 40 L68 76 L32 76 Z" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.2"/>
      <ellipse cx="50" cy="28" rx="12" ry="11" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.4"/>
      <path d="M40 22 Q30 10 34 2 Q38 14 44 18 Z M60 22 Q70 10 66 2 Q62 14 56 18 Z" fill="${p[2]}"/>
      <path d="M43 26 L48 28 L43 30 Z M57 26 L52 28 L57 30 Z" fill="${p[3]}" class="av-eye"/>
      <path d="M43 34 Q50 40 57 34" stroke="${p[3]}" stroke-width="1.4" fill="none"/>
      <path d="M36 76 L32 92 L42 92 L46 76 Z M54 76 L58 92 L68 92 L64 76 Z" fill="${p[1]}"/>
      <path d="M64 70 Q84 76 80 90 Q88 84 86 74" stroke="${p[1]}" stroke-width="2.4" fill="none"/>`;
    },
    winged(p, v, k) {
      return `
      <path d="M46 50 Q24 20 2 24 Q18 30 20 40 Q8 40 4 48 Q22 48 30 58 Z" fill="url(#${k}w)"/>
      <path d="M54 50 Q76 20 98 24 Q82 30 80 40 Q92 40 96 48 Q78 48 70 58 Z" fill="url(#${k}w)" opacity=".85"/>
      <ellipse cx="50" cy="58" rx="12" ry="18" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.2"/>
      <circle cx="50" cy="36" r="9" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.4"/>
      <path d="M50 38 L62 42 L50 46 Z" fill="${p[2]}"/>
      <circle cx="53" cy="34" r="2" fill="${p[3]}" class="av-eye"/>
      ${v.n(2) ? `<path d="M46 28 Q48 16 56 20 Q52 24 50 30 Z" fill="${p[2]}"/>` : ''}
      <path d="M42 74 L36 92 L48 86 L50 76 L52 86 L64 92 L58 74 Z" fill="${p[2]}" opacity=".9"/>`;
    },
    rock(p, v, k) {
      return `
      <path d="M30 34 L70 32 L76 70 L24 72 Z" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.6"/>
      <path d="M38 12 L62 12 L66 32 L34 34 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.6"/>
      <rect x="40" y="20" width="6" height="4" fill="${p[3]}" class="av-eye"/><rect x="54" y="20" width="6" height="4" fill="${p[3]}" class="av-eye"/>
      <path d="M24 36 L10 40 L8 66 L22 66 Z M76 36 L90 40 L92 66 L78 66 Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="1"/>
      <path d="M30 72 L28 92 L46 92 L46 72 Z M54 72 L54 92 L72 92 L70 72 Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="1"/>
      <path d="M40 44 L50 54 L60 44 M50 54 L50 64" stroke="${p[3]}" stroke-width="2" fill="none" class="av-rune"/>
      <path d="M32 40 L44 38 M60 60 L70 58" stroke="${p[1]}" stroke-width="1.2"/>`;
    },
    aqua(p, v, k) {
      return `
      <path d="M10 84 Q30 74 50 84 T90 84 L90 96 L10 96 Z" fill="${p[1]}" opacity=".55"/>
      <path d="M18 80 Q20 58 40 60 Q60 62 58 44 Q56 30 70 24" stroke="url(#${k}b)" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M30 64 L26 52 L36 60 Z M48 58 L50 46 L56 56 Z" fill="${p[2]}"/>
      <path d="M62 18 Q80 12 92 22 Q86 30 74 30 Q64 30 62 18 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.2"/>
      <path d="M66 16 L62 6 L72 14 Z" fill="${p[2]}"/>
      <circle cx="80" cy="20" r="2.2" fill="${p[3]}" class="av-eye"/>
      <path d="M86 26 L92 30" stroke="${p[1]}" stroke-width="1.2"/>
      ${v.n(2) ? `<circle cx="20" cy="40" r="2" fill="${p[3]}" opacity=".6"/><circle cx="26" cy="32" r="1.4" fill="${p[3]}" opacity=".5"/>` : ''}`;
    },
    machine(p, v, k) {
      return `
      <rect x="32" y="36" width="36" height="34" rx="4" fill="url(#${k}b)" stroke="${p[1]}" stroke-width="1.6"/>
      <rect x="38" y="14" width="24" height="20" rx="3" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.6"/>
      <rect x="42" y="21" width="16" height="4" rx="2" fill="${p[3]}" class="av-eye"/>
      <path d="M50 14 L50 6" stroke="${p[2]}" stroke-width="2"/><circle cx="50" cy="5" r="2" fill="${p[3]}"/>
      <rect x="20" y="40" width="10" height="26" rx="3" fill="${p[1]}"/><rect x="70" y="40" width="10" height="26" rx="3" fill="${p[1]}"/>
      <rect x="36" y="70" width="10" height="22" rx="2" fill="${p[1]}"/><rect x="54" y="70" width="10" height="22" rx="2" fill="${p[1]}"/>
      <circle cx="50" cy="52" r="6" fill="${p[3]}" class="av-rune"/>`;
    },
  };

  // Arte de magias y trampas: sellos y glifos originales
  function sigil(card, p, v) {
    const isTrap = card.type === 'trap';
    const n = 5 + v.n(4);
    let rays = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = 50 + Math.cos(a) * 30, y = 52 + Math.sin(a) * 30;
      rays += `<line x1="50" y1="52" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${p[2]}" stroke-width="1.2" opacity=".55"/>`;
    }
    if (isTrap) {
      return `
      <circle cx="50" cy="52" r="34" fill="none" stroke="${p[1]}" stroke-width="3" stroke-dasharray="6 4"/>
      ${rays}
      <path d="M22 60 L30 44 L36 58 L44 40 L50 58 L56 40 L64 58 L70 44 L78 60 Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="1.4"/>
      <path d="M22 60 L78 60 L72 74 L28 74 Z" fill="${p[1]}"/>
      <circle cx="50" cy="52" r="5" fill="${p[3]}" class="av-orb"/>`;
    }
    return `
      <g class="av-spin"><circle cx="50" cy="52" r="34" fill="none" stroke="${p[2]}" stroke-width="1.6" stroke-dasharray="2 5"/>
      <polygon points="50,20 77,68 23,68" fill="none" stroke="${p[2]}" stroke-width="1.4" opacity=".8"/>
      <polygon points="50,84 23,36 77,36" fill="none" stroke="${p[0]}" stroke-width="1.4" opacity=".8"/></g>
      ${rays}
      <circle cx="50" cy="52" r="12" fill="${p[0]}" class="av-orb"/>
      <circle cx="50" cy="52" r="6" fill="${p[3]}"/>`;
  }

  function variations(id) {
    const r = rng(id || 1);
    return { n: (k) => Math.floor(r() * k), f: r };
  }

  /** SVG de ilustración completa (con escena), para cartas de mano, sobres y álbum. */
  // ── Ilustraciones realistas (muestra v0.2, generadas con Gemini/Nano Banana) ──
  // Solo reemplazan la imagen: nombre, ATK/DEF, nivel, rareza y efecto siguen
  // saliendo del catálogo del motor. Cartas sin ilustración usan el SVG.
  const REAL = { 1: 'dragon', 2: 'fenix', 3: 'lich', 4: 'golem', 8: 'bestia', 63: 'kraken',
    // v0.3: mazo Imperio Dragón (Gemini / Nano Banana), archivo c<id>.webp
    9: 'c9', 12: 'c12', 15: 'c15', 67: 'c67', 69: 'c69', 78: 'c78', 80: 'c80', 96: 'c96', 157: 'c157', 166: 'c166',
    // v0.5: héroes de los demás mazos (Gemini / Nano Banana, 2026-12-19)
    5: 'c5', 7: 'c7', 61: 'c61', 64: 'c64', 65: 'c65', 71: 'c71', 72: 'c72', 74: 'c74', 79: 'c79', 82: 'c82', 167: 'c167', 169: 'c169' };
  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)
  Object.assign(REAL, {
    10: 'c10',
    13: 'c13',
    17: 'c17',
    18: 'c18',
    19: 'c19',
    22: 'c22',
    26: 'c26',
    27: 'c27',
    29: 'c29',
    30: 'c30',
    33: 'c33',
    35: 'c35',
    36: 'c36',
    38: 'c38',
    40: 'c40',
    44: 'c44',
    45: 'c45',
    46: 'c46',
    47: 'c47',
    50: 'c50',
    52: 'c52',
    54: 'c54',
    56: 'c56',
    60: 'c60',
    62: 'c62',
    66: 'c66',
    68: 'c68',
    75: 'c75',
    80: 'c80v2',
    81: 'c81',
    83: 'c83',
    85: 'c85',
    88: 'c88',
    89: 'c89',
    90: 'c90',
    91: 'c91',
    94: 'c94',
    100: 'c100',
    105: 'c105',
    106: 'c106',
    110: 'c110',
    112: 'c112',
    114: 'c114',
    115: 'c115',
    117: 'c117',
    119: 'c119',
    120: 'c120',
    121: 'c121',
    122: 'c122',
    123: 'c123',
    124: 'c124',
    127: 'c127',
    128: 'c128',
    129: 'c129',
    131: 'c131',
    132: 'c132',
    140: 'c140',
    141: 'c141',
    142: 'c142',
    144: 'c144',
    145: 'c145',
    146: 'c146',
    156: 'c156',
    158: 'c158',
    159: 'c159',
    163: 'c163',
    164: 'c164',
    165: 'c165',
    168: 'c168',
    169: 'c169v2',
    172: 'c172',
    173: 'c173',
    174: 'c174',
    177: 'c177',
    178: 'c178',
    180: 'c180',
    182: 'c182',
    183: 'c183',
    185: 'c185',
    189: 'c189',
    192: 'c192',
    193: 'c193',
    197: 'c197',
  });
  // rutina-diaria: fin
  const REAL_DIR = 'av/img/cartas/';
  const REAL_MIN_DIR = 'av/img/cartas/min/';
  // Muestra de dirección artística familiar (2026-12-20), pendiente de aprobación de Mauricio.
  // Solo se ve con ?arte=familiar en la URL; sin ese parámetro el juego usa el arte actual.
  const FAMILIAR = { 3: 'lich', 5: 'c5', 9: 'c9', 64: 'c64' };
  const FAMILIAR_DIR = 'docs/direccion-artistica/muestra/'; // fuera de la caché sin conexión a propósito
  const usarFamiliar = (() => {
    try { return typeof location !== 'undefined' && /(?:^|[?&])arte=familiar(?:&|$)/.test(location.search); } catch (e) { return false; }
  })();
  function realSrc(card) {
    if (!card) return null;
    if (usarFamiliar && FAMILIAR[card.id]) return FAMILIAR_DIR + FAMILIAR[card.id] + '.webp';
    return REAL[card.id] ? REAL_DIR + REAL[card.id] + '.webp' : null;
  }
  function realMinSrc(card) {
    if (!card) return null;
    if (usarFamiliar && FAMILIAR[card.id]) return FAMILIAR_DIR + 'min/' + FAMILIAR[card.id] + '.webp';
    return REAL[card.id] ? REAL_MIN_DIR + REAL[card.id] + '.webp' : null;
  }

  function cardArt(card, opts = {}) {
    if (!card) return '';
    const src = realSrc(card);
    if (src) {
      return `<img class="av-art av-art-real rar-${esc(card.rarity || 'common')}" src="${src}" alt="${esc(card.name)}" decoding="async" draggable="false">`;
    }
    const k = 'av' + (card.id || 0) + (opts.tag || '');
    const p = PAL[card.bg] || PAL_DEF;
    const v = variations(card.id);
    const rar = RAR[card.rarity] || RAR.common;
    const scene = SCENE[card.habitat] || (card.type === 'monster' ? SCENE.earth : null);
    const isMon = card.type === 'monster';
    const tmpl = BODY[card.monType] || BODY.machine;
    const sky = scene ? scene : [p[1], p[0], p[2]];
    const ground = isMon ? `<path d="M0 84 Q25 ${78 + v.n(6)} 50 82 T100 ${80 + v.n(6)} L100 100 L0 100 Z" fill="${sky[0]}" opacity=".9"/>` : '';
    const aura = rar.aura > 0 ? `<circle cx="50" cy="54" r="40" fill="url(#${k}a)" class="av-aura"/>` : '';
    const crown = rar.crown ? `<path d="M40 6 L44 0 L48 5 L50 -1 L52 5 L56 0 L60 6 Z" fill="${rar.col}" transform="translate(0 2)"/>` : '';
    const body = isMon ? tmpl(p, v, k) : sigil(card, p, v);
    return `<svg class="av-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(card.name)}">
      <defs>
        <linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".65" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}" stop-opacity=".6"/></linearGradient>
        <linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[2]}"/><stop offset=".35" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient>
        <linearGradient id="${k}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[0]}" stop-opacity=".85"/></linearGradient>
        <radialGradient id="${k}a"><stop offset="0" stop-color="${rar.col}" stop-opacity="${rar.aura}"/><stop offset="1" stop-color="${rar.col}" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="100" height="100" fill="url(#${k}s)"/>
      ${aura}${ground}
      <g class="av-body">${body}</g>
      ${crown}
    </svg>`;
  }

  /** SVG de la figura sola (sin escena), para la pieza del tablero. */
  function figure(card, opts = {}) {
    if (!card) return '';
    const src = realMinSrc(card);
    if (src) {
      // Ficha-retrato sobre el tablero: miniatura 192x256, marco según rareza, recorte en el rostro
      return `<div class="av-token rar-${esc(card.rarity || 'common')}"><img src="${src}" width="192" height="256" alt="" decoding="async" draggable="false"></div>`;
    }
    const k = 'fg' + (card.id || 0) + (opts.tag || '');
    const p = PAL[card.bg] || PAL_DEF;
    const v = variations(card.id);
    const rar = RAR[card.rarity] || RAR.common;
    const tmpl = BODY[card.monType] || BODY.machine;
    const body = card.type === 'monster' ? tmpl(p, v, k) : sigil(card, p, v);
    return `<svg class="av-fig-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[2]}"/><stop offset=".35" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient>
        <linearGradient id="${k}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[0]}" stop-opacity=".85"/></linearGradient>
      </defs>
      <ellipse cx="50" cy="93" rx="30" ry="5" fill="#000" opacity=".45"/>
      <g class="av-body" ${rar.aura ? `style="filter:drop-shadow(0 0 3px ${rar.col})"` : ''}>${body}</g>
    </svg>`;
  }

  /** Líderes (avatares) originales. */
  function leader(player) {
    const p1 = player === 'p1';
    const c = p1 ? ['#2f7bff', '#0b2a66', '#9fd0ff', '#ffffff'] : ['#d02840', '#4a0612', '#ff9c7a', '#ffe36e'];
    return `<svg class="av-fig-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="93" rx="30" ry="5" fill="#000" opacity=".45"/>
      <path d="M50 26 L78 92 L22 92 Z" fill="${c[1]}"/>
      <path d="M50 30 L70 90 L30 90 Z" fill="${c[0]}"/>
      <path d="M36 52 L64 52 L60 60 L40 60 Z" fill="${c[2]}"/>
      <circle cx="50" cy="22" r="11" fill="${c[1]}" stroke="${c[2]}" stroke-width="1.6"/>
      <circle cx="46" cy="22" r="1.8" fill="${c[3]}" class="av-eye"/><circle cx="54" cy="22" r="1.8" fill="${c[3]}" class="av-eye"/>
      ${p1
        ? '<path d="M38 14 L42 2 L46 12 L50 0 L54 12 L58 2 L62 14 Z" fill="#ffd700"/>'
        : '<path d="M40 16 Q30 4 36 0 Q38 10 44 12 Z M60 16 Q70 4 64 0 Q62 10 56 12 Z" fill="#ffd700"/>'}
      <rect x="76" y="24" width="3" height="66" rx="1.5" fill="${c[1]}"/>
      <circle cx="77.5" cy="22" r="6" fill="${c[2]}" class="av-orb"/>
    </svg>`;
  }

  // Caché: el SVG de una carta no cambia durante la partida
  function memo(fn, kind) {
    const cache = new Map();
    return function (a, opts = {}) {
      const key = kind + (a && typeof a === 'object' ? a.id + '|' + a.name : a) + '|' + (opts.tag || '');
      let v = cache.get(key);
      if (v === undefined) { v = fn(a, opts); cache.set(key, v); }
      return v;
    };
  }
  const API = { cardArt: memo(cardArt, 'c'), figure: memo(figure, 'f'), leader: memo(leader, 'l'), realSrc, realMinSrc, REAL, PAL, SCENE, TYPE_LABEL, _BODY_TYPES: Object.keys(BODY) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.DAL_ARTE = API;
})(typeof window !== 'undefined' ? window : globalThis);
