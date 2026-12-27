/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Renovación de pantallas (av/pantallas.js)
 *
 *  Capa de presentación no invasiva para 5 pantallas del juego:
 *    1. Campaña (mapa visual con 10 territorios, jefes, candados y progreso)
 *    2. Misiones Diarias (recompensas ilustradas y temporizador sin parpadeo)
 *    3. Pase de Batalla (recorrido visual de 50 niveles, gratuito/premium, sin pagos)
 *    4. Ranking (11 insignias heráldicas originales y escalera de divisiones)
 *    5. Tienda (sobres común/élite/premium ilustrados y gemas/monedas/XP/trofeos
 *       diferenciados, sin activar pagos)
 *
 *  - Conserva motor, reglas, estadísticas, catálogo y persistencia intactos.
 *  - Sin emojis como arte final: solo SVG originales e ilustraciones WebP locales.
 *  - Desactivar con ?av=0 (o localStorage.dal_av_off = '1').
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

  const PACK_ART = {
    common: 'av/pantallas-img/sobre-comun.webp',
    rare: 'av/pantallas-img/sobre-elite.webp',
    elite: 'av/pantallas-img/sobre-elite.webp',
    premium: 'av/pantallas-img/sobre-premium.webp',
    legendary: 'av/pantallas-img/sobre-premium.webp',
  };
  const MAP_IMG = 'av/pantallas-img/mapa-campana.webp';

  // Coordenadas (%) de los 10 territorios sobre av/pantallas-img/mapa-campana.webp
  const WORLD_COORDS = [
    { x: 17, y: 34, biome: 'dawn',     col: '#F4B942' }, // 1. Tierras del Amanecer
    { x: 39, y: 29, biome: 'forest',   col: '#55D67B' }, // 2. Bosque de las Sombras
    { x: 59, y: 28, biome: 'volcano',  col: '#FF6B3D' }, // 3. Cráter de Fuego
    { x: 81, y: 28, biome: 'ice',      col: '#7CD4FF' }, // 4. Tundra Helada
    { x: 15, y: 72, biome: 'ocean',    col: '#3FA7FF' }, // 5. Abismo Marino
    { x: 34, y: 60, biome: 'machine',  col: '#D8B36A' }, // 6. Ciudadela Mecánica
    { x: 51, y: 57, biome: 'desert',   col: '#E8A838' }, // 7. Desierto Maldito
    { x: 60, y: 79, biome: 'grave',    col: '#B57BFF' }, // 8. Cementerio Eterno
    { x: 72, y: 52, biome: 'chaos',    col: '#F04E6E' }, // 9. Montañas del Caos
    { x: 86, y: 72, biome: 'dark',     col: '#A855F7' }, // 10. Reino de la Oscuridad
  ];

  // ── Iconografía SVG original (cero emojis como arte final) ──────────
  const ICONS = {
    gem: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 20,8 17,22 7,22 4,8" fill="currentColor" opacity=".24"/><polygon points="12,2 20,8 12,22 4,8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 8h16M12 2l-3 6 3 14 3-14-3-6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 2"/><path d="M12 7.5v9M9.5 10.5L12 8l2.5 2.5M9.5 13.5L12 16l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    xp: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 15.5,8.5 22,12 15.5,15.5 12,22 8.5,15.5 2,12 8.5,8.5" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1M12 14v4M8 20h8M10 18h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18L5 8l5 4 2-6 2 6 5-4 2 10H3z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 20h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9.5C7.4 20.2 4 17 4 12V6l8-3z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 7v10M8.5 11h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    sword: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5l5 5-9.5 9.5-5.5.5.5-5.5 9.5-9.5z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 7l5 5M4 20l3-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    boss: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a7 7 0 0 1 14 0v5l-2.5 2V20h-9v-3L5 15v-5z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 8L2 4l4 2M19 8l3-4-4 2M9 12h1.5M13.5 12H15M10 17v3M14 17v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.2l2.7 2.8 5.5-5.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M12 10v10M12 10c-2.5 0-4.5-1.2-4.5-3a2 2 0 0 1 3.7-1c.5.8.8 2.2.8 4zm0 0c2.5 0 4.5-1.2 4.5-3a2 2 0 0 0-3.7-1c-.5.8-.8 2.2-.8 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.5"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h11a2 2 0 0 1 2 2v10a4 4 0 0 1-4 4H6a2 2 0 0 1-2-2V7a3 3 0 0 1 3-3z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.7"/><path d="M9 9h7M9 13h7M9 17h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/><polygon points="12,7.5 15,12 12,16.5 9,12" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l1.5-5h13L20 9v11H4V9z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 9h16M9 13a3 3 0 0 0 6 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    trap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17l3-8 3 6 2-7 2 7 3-6 3 8H4z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 20h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 4 6 6.5 6 11a6 6 0 1 1-12 0c0-2.5 1.3-4.6 2.8-6.4.2 1.8 1.2 2.9 2.2 3.4-.4-2.5 0-5.4 1-8z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.7"/><path d="M12 10.5v6M12 7.5h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    // Emblemas de biomas (10 territorios)
    dawn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18M6 17a6 6 0 0 1 12 0" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 4v3M5.5 7.5l2 2M18.5 7.5l-2 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    forest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l6 8h-3.5l4.5 6H5l4.5-6H6l6-8z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 17v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    volcano: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l6-11h6l6 11H3z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 9c0-2 1-3.5 2-5 1 1.5 2 3 2 5M11 13l1 3 1.5-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    ice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ocean: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 16c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    machine: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    desert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19L9 8l5 7 3-4 5 8H2z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="17.5" cy="6.5" r="2" fill="currentColor"/></svg>',
    grave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20v-9a5 5 0 0 1 10 0v9H7z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.7"/><path d="M4 20h16M12 9v5M10 11h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    chaos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20L8.5 7l4 6.5L16 8l6 12H2z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 2l-1.5 4h3L11.5 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="currentColor" opacity=".26" stroke="currentColor" stroke-width="1.8"/><circle cx="14.5" cy="10.5" r="5" fill="#120b1d"/></svg>',
  };

  function icon(name) {
    return ICONS[name] || ICONS.spark;
  }

  // ── 11 Insignias Heráldicas Originales de Ranking (SVG puro) ────────
  function rankBadgeSvg(rank) {
    const id = rank && typeof rank.id === 'number' ? rank.id : 0;
    const tier = Math.min(5, Math.floor(id / 2)); // 0:Bronce 1:Plata 2:Oro 3:Platino 4:Diamante 5:Leyenda
    const sub = id === 10 ? 3 : (id % 2) + 1;     // estrellas: 1, 2 o 3 (Leyenda)
    const pals = [
      ['#E6A266', '#9A5420', '#4A2308'], // Bronce
      ['#E8EFF7', '#94A3B8', '#3B4554'], // Plata
      ['#FFE48A', '#D4AF37', '#6B4E08'], // Oro
      ['#D9F2FF', '#6BB8F2', '#1B4B72'], // Platino
      ['#98F5FF', '#00B4E6', '#0A3E66'], // Diamante
      ['#FFE088', '#FF512F', '#5E0B1A'], // Leyenda
    ];
    const [hi, mid, lo] = pals[tier];
    const uid = 'rk' + id + '_' + sub;
    const wings = tier >= 3
      ? `<path d="M10 34L2 24l12 2M54 34L62 24l-12 2" fill="none" stroke="${hi}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
    const crown = tier >= 4
      ? `<path d="M21 15l3-7 8 4 8-4 3 7z" fill="${hi}" stroke="${lo}" stroke-width="1.4" stroke-linejoin="round"/>`
      : '';
    const inner = tier === 5
      ? `<polygon points="32,20 39,30 32,44 25,30" fill="${hi}" stroke="${lo}" stroke-width="1.5"/><circle cx="32" cy="31" r="3" fill="${mid}"/>`
      : tier >= 3
        ? `<polygon points="32,21 41,31 32,43 23,31" fill="${hi}" opacity=".85" stroke="${lo}" stroke-width="1.4"/>`
        : `<path d="M32 22l7 10-7 10-7-10z" fill="${hi}" opacity=".78" stroke="${lo}" stroke-width="1.4"/>`;
    const stars = Array.from({ length: sub }, (_, i) => {
      const cx = 32 + (i - (sub - 1) / 2) * 10;
      return `<circle cx="${cx}" cy="52" r="2.6" fill="${hi}" stroke="${lo}" stroke-width="1"/>`;
    }).join('');
    return `<svg viewBox="0 0 64 64" role="img" aria-label="${esc(rank ? rank.name : 'Rango')}">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${hi}"/>
          <stop offset=".55" stop-color="${mid}"/>
          <stop offset="1" stop-color="${lo}"/>
        </linearGradient>
      </defs>
      ${wings}${crown}
      <path d="M32 8l20 8v18c0 13-8.5 21-20 25C20.5 55 12 47 12 34V16L32 8z" fill="url(#${uid})" stroke="${hi}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M32 13l15 6v14c0 10-6.2 16-15 19.5C23.2 49 17 43 17 33V19l15-6z" fill="rgba(12,8,20,.45)" stroke="${hi}" stroke-opacity=".5" stroke-width="1.2"/>
      ${inner}${stars}
    </svg>`;
  }

  // Clúster de gemas para la vitrina informativa de Tienda (sin pagos)
  function gemClusterSvg(tierIdx) {
    const count = Math.min(4, tierIdx + 1);
    const items = [];
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) / 2) * 11;
      const sc = i === Math.floor(count / 2) ? 1.05 : 0.82;
      items.push(`<g transform="translate(${24 + dx} 24) scale(${sc}) translate(-12 -12)">
        <polygon points="12,2 20,8 17,22 7,22 4,8" fill="currentColor" opacity=".26"/>
        <polygon points="12,2 20,8 12,22 4,8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </g>`);
    }
    return `<svg viewBox="0 0 48 48" aria-hidden="true">${items.join('')}</svg>`;
  }

  // Mapa de tipo de misión -> icono SVG original
  const MISSION_ICON = {
    wins: 'sword', summons: 'spark', traps: 'trap', spells: 'spark',
    kills: 'boss', sacs: 'flame', winhard: 'crown', draws: 'card',
    arena: 'forest', survive: 'shield', camp: 'map',
  };

  function stripLeadingEmoji(text) {
    return String(text || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  }

  // Probabilidades reales de cada sobre (juego/rarezas.js)
  function oddsHtml(packType) {
    const R = root.DAL_RAREZAS;
    if (!R) return '';
    const o = R.probabilidades(packType === 'rare' ? 'elite' : packType);
    return `<details class="avp-odds"><summary>Probabilidades</summary><p><b>Primera carta:</b> ${esc(o.primera)}</p><p><b>Cada una de las demás:</b> ${esc(o.resto)}</p>${o.tema ? `<p><b>De este reino:</b> ${o.tema} % de probabilidad en cada carta. Las otras son de fuera del reino.</p>` : ''}</details>`;
  }

  // Sobres temáticos: uno por reino activo, con monedas o gemas ganadas jugando
  const PRECIO_REINO = { gems: 300, coins: 750 };
  function sobresReinoHtml() {
    const N = root.DAL_REINOS;
    const A = root.DAL_ARTE;
    if (!N || !A) return '';
    const cartas = getEngine().cards;
    return `<div class="avp-sec-title">${icon('card')}<span>Sobres de los Reinos</span></div>
      <div class="avp-packs-grid">${N.REINOS.map((r) => `<article class="avp-pack-card" style="--pk-col:${r.borde};">
        <div class="avp-pack-art avp-pack-reino">
          <img src="${PACK_ART.common}" alt="" width="256" height="340" decoding="async">
          <span class="avp-pack-sello" aria-hidden="true">${A.cardArt(cartas.find((c) => c.id === r.insignia), { tag: 'sr-' + r.id })}</span>
        </div>
        <div class="avp-pack-info">
          <div class="avp-pack-name"><span>${esc(r.nombre)}</span></div>
          <div class="avp-pack-desc">5 cartas · 1 Poco común o Rara</div>
          <div class="avp-pack-detail">Sobre todo cartas de ${esc(N.HABITATS[r.habitat].nombre)} · Sin Épicas ni Legendarias</div>
          ${oddsHtml(r.id)}
          <div class="avp-pack-pagos">
            <button type="button" class="avp-btn avp-pack-buy avp-curr-gem" onclick="buyPack('${r.id}',${PRECIO_REINO.gems},'gems')">${icon('gem')}<span>${PRECIO_REINO.gems} Gemas</span></button>
            <button type="button" class="avp-btn avp-pack-buy avp-curr-coin" onclick="buyPack('${r.id}',${PRECIO_REINO.coins},'coins')">${icon('coin')}<span>${PRECIO_REINO.coins} Monedas</span></button>
          </div>
        </div>
      </article>`).join('')}</div>`;
  }

  function rarMeta(rarity) {
    const map = {
      legendary: { label: 'Legendaria', col: '#F2CA50' },
      epic:      { label: 'Épica',      col: '#FF9A1A' },
      rare:      { label: 'Rara',       col: '#4FA3FF' },
      uncommon:  { label: 'Poco común', col: '#3FBF6F' },
      common:    { label: 'Común',      col: '#A8B2C4' },
    };
    return map[rarity] || map.common;
  }

  // ── API testeable (Node y navegador) ────────────────────────────────
  const PUBLIC_API = {
    version: '1.0.0',
    PACK_ART,
    MAP_IMG,
    WORLD_COORDS,
    ICONS,
    icon,
    rankBadgeSvg,
    gemClusterSvg,
    stripLeadingEmoji,
    rarMeta,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PUBLIC_API;
  if (root && typeof root === 'object') root.DAL_PANTALLAS = PUBLIC_API;

  // En Node sin DOM de juego, solo exportamos la API
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  let off = false;
  try {
    off = new URLSearchParams(location.search).get('av') === '0'
      || localStorage.getItem('dal_av_off') === '1';
  } catch (e) { /* sin almacenamiento */ }
  if (off) return;

  document.documentElement.classList.add('av-on');

  // Marca y limpia encabezados (sin emojis) de las 5 pantallas asignadas
  const SCREEN_HEADERS = [
    ['scr-campaign',      'map',    'Campaña'],
    ['scr-dailymissions', 'scroll', 'Misiones Diarias'],
    ['scr-battlepass',    'crown',  'Pase de Batalla'],
    ['scr-ranking',       'trophy', 'Clasificación'],
    ['scr-shop',          'shop',   'Tienda'],
  ];

  function enhanceHeaders() {
    SCREEN_HEADERS.forEach(([id, icoName, title]) => {
      const scr = document.getElementById(id);
      if (!scr) return;
      scr.classList.add('avp-screen');
      const ht = scr.querySelector('.ds-htitle');
      if (ht && !ht.dataset.avpHdr) {
        ht.dataset.avpHdr = '1';
        ht.innerHTML = `${icon(icoName)}<span>${esc(title)}</span>`;
      }
    });

    // Reemplaza los emojis de los contadores del header de Tienda preservando #shopGems y #shopCoins
    const shopGems = document.getElementById('shopGems');
    if (shopGems && shopGems.parentElement && !shopGems.parentElement.dataset.avpCurr) {
      const p = shopGems.parentElement;
      p.dataset.avpCurr = '1';
      p.className = 'avp-curr avp-curr-gem';
      p.removeAttribute('style');
      p.innerHTML = `${icon('gem')}<span id="shopGems">${esc(shopGems.textContent)}</span>`;
    }
    const shopCoins = document.getElementById('shopCoins');
    if (shopCoins && shopCoins.parentElement && !shopCoins.parentElement.dataset.avpCurr) {
      const p = shopCoins.parentElement;
      p.dataset.avpCurr = '1';
      p.className = 'avp-curr avp-curr-coin';
      p.removeAttribute('style');
      p.innerHTML = `${icon('coin')}<span id="shopCoins">${esc(shopCoins.textContent)}</span>`;
    }

    // Tabs del Pase sin emojis
    const tf = document.getElementById('bpTabFree');
    if (tf && !tf.dataset.avpTab) {
      tf.dataset.avpTab = '1';
      tf.innerHTML = `${icon('shield')}<span>Gratuito</span>`;
    }
    const tp = document.getElementById('bpTabPrem');
    if (tp && !tp.dataset.avpTab) {
      tp.dataset.avpTab = '1';
      tp.innerHTML = `${icon('crown')}<span>Premium</span>`;
    }
  }
  enhanceHeaders();

  // Envoltura segura: llama primero a la función original para mantener estado/persistencia
  function wrap(name, after) {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      const res = orig.apply(this, arguments);
      try { after.call(this, res, arguments); } catch (e) {
        if (window.DAL_AV && Array.isArray(window.DAL_AV.errores)) {
          window.DAL_AV.errores.push('pantallas:' + name + ':' + e.message);
        }
      }
      return res;
    };
    window[name]._avpOrig = orig;
  }

  // Helpers seguros para leer variables globales del motor (let/const en index.html)
  function getEngine() {
    return {
      worlds: typeof CAMPAIGN_WORLDS !== 'undefined' ? CAMPAIGN_WORLDS : (root.CAMPAIGN_WORLDS || []),
      campState: typeof CAMPAIGN_STATE !== 'undefined' ? CAMPAIGN_STATE : (root.CAMPAIGN_STATE || {}),
      ranks: typeof RANKS !== 'undefined' ? RANKS : (root.RANKS || []),
      getRank: typeof getRank === 'function' ? getRank : ((pts) => ({ id: 0, name: 'Bronce I', minPts: 0, maxPts: 299, color: '#cd7f32' })),
      player: typeof PLAYER !== 'undefined' ? PLAYER : (root.PLAYER || { gems: 0, coins: 0, rankPts: 0, wins: 0, losses: 0 }),
      missionPool: typeof MISSION_POOL !== 'undefined' ? MISSION_POOL : (root.MISSION_POOL || []),
      dailyState: typeof DAILY_STATE !== 'undefined' ? DAILY_STATE : (root.DAILY_STATE || { date: '', missions: [] }),
      bpLevels: typeof BP_LEVELS !== 'undefined' ? BP_LEVELS : (root.BP_LEVELS || []),
      bpState: typeof BP_STATE !== 'undefined' ? BP_STATE : (root.BP_STATE || { xp: 0, premium: false, claimed: {} }),
      bpTab: typeof BP_TAB !== 'undefined' ? BP_TAB : (root.BP_TAB || 'prem'),
      bpSeason: typeof BP_SEASON !== 'undefined' ? BP_SEASON : 1,
      bpWin: typeof BP_XP_PER_WIN !== 'undefined' ? BP_XP_PER_WIN : 150,
      bpLoss: typeof BP_XP_PER_LOSS !== 'undefined' ? BP_XP_PER_LOSS : 50,
      bpCamp: typeof BP_XP_PER_CAMP !== 'undefined' ? BP_XP_PER_CAMP : 300,
      getBPLevel: typeof getBPLevel === 'function' ? getBPLevel : (() => 0),
      getBPXPForLevel: typeof getBPXPForLevel === 'function' ? getBPXPForLevel : ((lv) => lv * 200),
      cardCopies: typeof CARD_COPIES !== 'undefined' ? CARD_COPIES : (root.CARD_COPIES || {}),
      cards: typeof CARDS !== 'undefined' ? CARDS : (root.CARDS || []),
      totalUnlocked: typeof totalUnlocked === 'function' ? totalUnlocked : (() => 0),
    };
  }

  // ══════════════════════════════════════════════════════════════════
  //  1. CAMPAÑA — Mapa visual interactivo + territorios + jefes
  // ══════════════════════════════════════════════════════════════════
  let selectedWorldIdx = null;

  function pickDefaultWorld(worlds, campState, rankId) {
    let best = 0;
    for (let i = 0; i < worlds.length; i++) {
      const w = worlds[i];
      if (rankId < w.unlockRank) break;
      const done = w.levels.every((lv) => campState[lv.id] === 'completed');
      best = i;
      if (!done) return i;
    }
    return best;
  }

  function renderCampaignUI() {
    enhanceHeaders();
    const list = document.getElementById('campaignList');
    if (!list) return;
    const eng = getEngine();
    const worlds = eng.worlds;
    if (!worlds.length) return;
    const rank = eng.getRank(eng.player.rankPts || 0);
    const totalDone = Object.values(eng.campState).filter((s) => s === 'completed').length;

    const prog = document.getElementById('campProgress');
    if (prog) prog.innerHTML = `${icon('trophy')}<span>${totalDone}/50</span>`;

    if (selectedWorldIdx === null || selectedWorldIdx < 0 || selectedWorldIdx >= worlds.length) {
      selectedWorldIdx = pickDefaultWorld(worlds, eng.campState, rank.id);
    }

    // Rutas SVG conectando los 10 territorios sobre el mapa
    const lineSegments = [];
    for (let i = 0; i < worlds.length - 1; i++) {
      const a = WORLD_COORDS[i] || { x: 10 + i * 8, y: 50 };
      const b = WORLD_COORDS[i + 1] || { x: 18 + i * 8, y: 50 };
      const segUnlocked = rank.id >= worlds[i + 1].unlockRank;
      lineSegments.push(
        `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${segUnlocked ? '#F2CA50' : 'rgba(207,195,221,.35)'}" stroke-width="${segUnlocked ? '0.7' : '0.45'}" stroke-dasharray="${segUnlocked ? '1.8 1.2' : '1 1.6'}" stroke-linecap="round"/>`
      );
    }

    const pinsHtml = worlds.map((w, idx) => {
      const coord = WORLD_COORDS[idx] || { x: 50, y: 50, biome: 'map', col: w.border || '#F2CA50' };
      const unlocked = rank.id >= w.unlockRank;
      const wp = w.levels.filter((lv) => eng.campState[lv.id] === 'completed').length;
      const done = wp === w.levels.length;
      const sel = idx === selectedWorldIdx;
      const pinIcon = done ? icon('check') : !unlocked ? icon('lock') : icon(coord.biome);
      const cls = `avp-map-pin${sel ? ' is-selected' : ''}${done ? ' is-done' : ''}${!unlocked ? ' is-locked' : ''}`;
      return `<button type="button" class="${cls}" data-avp-world="${idx}" style="left:${coord.x}%;top:${coord.y}%;--pin-col:${coord.col};" aria-label="Territorio ${w.world}: ${esc(w.name)}${!unlocked ? ' (Bloqueado)' : ''}" aria-pressed="${sel ? 'true' : 'false'}">
        ${pinIcon}<span class="avp-pin-num">${w.world}</span>
      </button>`;
    }).join('');

    const stripHtml = worlds.map((w, idx) => {
      const coord = WORLD_COORDS[idx] || { biome: 'map' };
      const unlocked = rank.id >= w.unlockRank;
      const wp = w.levels.filter((lv) => eng.campState[lv.id] === 'completed').length;
      const done = wp === w.levels.length;
      const sel = idx === selectedWorldIdx;
      const cls = `avp-world-pill${sel ? ' is-selected' : ''}${done ? ' is-done' : ''}${!unlocked ? ' is-locked' : ''}`;
      return `<button type="button" class="${cls}" data-avp-world="${idx}">
        ${!unlocked ? icon('lock') : done ? icon('check') : icon(coord.biome)}
        <span>${w.world}. ${esc(w.name)}</span>
        <span>(${wp}/${w.levels.length})</span>
      </button>`;
    }).join('');

    const w = worlds[selectedWorldIdx];
    const wc = WORLD_COORDS[selectedWorldIdx] || { biome: 'map', col: w.border || '#F2CA50' };
    const wu = rank.id >= w.unlockRank;
    const wp = w.levels.filter((lv) => eng.campState[lv.id] === 'completed').length;
    const reqRank = eng.ranks[w.unlockRank] ? eng.ranks[w.unlockRank].name : ('Rango ' + w.unlockRank);

    const levelsHtml = w.levels.map((lv, lIdx) => {
      const st = eng.campState[lv.id] || 'locked';
      const locked = !wu || st === 'locked';
      const done = st === 'completed';
      const isBoss = lIdx === w.levels.length - 1;
      const diffLbl = { easy: 'FÁCIL', medium: 'MEDIO', hard: 'DIFÍCIL' }[lv.diff] || String(lv.diff || '').toUpperCase();
      const diffCls = 'avp-diff avp-diff-' + (lv.diff || 'easy');
      const nodeIco = done ? icon('check') : locked ? icon('lock') : isBoss ? icon('boss') : icon('sword');

      const rw = lv.reward || {};
      const rewards = [];
      if (rw.gems) rewards.push(`<span class="avp-curr avp-curr-gem">${icon('gem')}+${rw.gems}</span>`);
      if (rw.coins) rewards.push(`<span class="avp-curr avp-curr-coin">${icon('coin')}+${rw.coins}</span>`);
      if (rw.cards) {
        const rm = rarMeta(rw.rarity);
        rewards.push(`<span class="avp-curr avp-curr-card">${icon('card')}+${rw.cards} ${esc(rm.label)}</span>`);
      }

      if (isBoss && root.DAL_CAMPANA) rewards.push(`<span class="dal-frag">${done ? 'Fragmento obtenido' : 'Fragmento del Sello'}</span>`);

      const actionBtn = locked
        ? `<button type="button" class="avp-btn avp-btn-muted" disabled>${icon('lock')}<span>Bloqueado</span></button>`
        : `<button type="button" class="avp-btn ${done ? 'avp-btn-emerald' : 'avp-btn-gold'}" onclick="startCampaignLevel(${lv.id})">${done ? icon('sword') : icon(isBoss ? 'boss' : 'sword')}<span>${done ? 'Repetir' : isBoss ? 'Desafiar Jefe' : 'Batallar'}</span></button>`;

      return `<div class="avp-level${isBoss ? ' is-boss' : ''}${done ? ' is-done' : ''}${locked ? ' is-locked' : ''}">
        <div class="avp-lv-node" aria-hidden="true">${nodeIco}</div>
        <div class="avp-lv-info">
          <div class="avp-lv-head">
            <span class="avp-lv-name">${esc(lv.name)}</span>
            ${isBoss ? '<span class="avp-boss-tag">Jefe de territorio</span>' : ''}
          </div>
          <div class="avp-lv-desc">${esc(lv.desc)}</div>
          <div class="avp-lv-tags">
            <span class="${diffCls}">${esc(diffLbl)}</span>
            <span class="avp-lp-tag">${lv.lp} LP</span>
          </div>
        </div>
        <div class="avp-lv-right">
          <div class="avp-lv-rewards">${rewards.join('')}</div>
          ${actionBtn}
        </div>
      </div>`;
    }).join('');

    list.innerHTML = `<div class="avp-wrap">
      <div class="avp-map-card">
        <div class="avp-map-stage">
          <img class="avp-map-img" src="${MAP_IMG}" alt="Mapa visual de los 10 territorios de campaña" decoding="async">
          <div class="avp-map-vig"></div>
          <svg class="avp-map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lineSegments.join('')}</svg>
          ${pinsHtml}
        </div>
        <div class="avp-map-caption">
          <span class="avp-map-badge">${icon('map')}<span>Territorio ${w.world} de ${worlds.length}: ${esc(w.name)}</span></span>
          <span class="avp-map-badge">${icon('trophy')}<span>Progreso global ${totalDone}/50</span></span>
        </div>
      </div>
      ${root.DAL_CAMPANA ? root.DAL_CAMPANA.panel() : ''}
      <div class="avp-world-strip" role="tablist" aria-label="Territorios de campaña">${stripHtml}</div>
      <section class="avp-territory" style="--t-col:${wc.col};">
        <div class="avp-territory-hd">
          <div class="avp-territory-crest" aria-hidden="true">${icon(wc.biome)}</div>
          <div class="avp-territory-meta">
            <div class="avp-territory-name">${w.world}. ${esc(w.name)}</div>
            <div class="avp-territory-desc">${esc(w.desc)}</div>
            <div class="avp-bar-track"><div class="avp-bar-fill" style="width:${Math.round((wp / w.levels.length) * 100)}%;--bar-a:${wc.col};--bar-b:#FFE088;"></div></div>
          </div>
          ${!wu
            ? `<div class="avp-territory-lock">${icon('lock')}<span>Requiere ${esc(reqRank)}</span></div>`
            : `<span class="avp-curr avp-curr-trophy">${icon('trophy')}<span>${wp}/${w.levels.length} niveles</span></span>`}
        </div>
        ${root.DAL_HISTORIA && root.DAL_HISTORIA.leidas(selectedWorldIdx).length ? `<button type="button" class="dal-hist-leer" onclick="DAL_HISTORIA.releer(${selectedWorldIdx})">Releer el capítulo ${w.world}</button>` : ''}
        <div class="avp-levels">${levelsHtml}</div>
      </section>
    </div>`;

    list.querySelectorAll('[data-avp-world]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-avp-world'));
        if (Number.isInteger(idx) && idx >= 0 && idx < worlds.length) {
          selectedWorldIdx = idx;
          renderCampaignUI();
        }
      });
    });
  }

  wrap('renderCampaign', () => { renderCampaignUI(); if (root.DAL_HISTORIA) root.DAL_HISTORIA.alAbrirCampana(); });

  // ══════════════════════════════════════════════════════════════════
  //  2. MISIONES DIARIAS — Recompensas ilustradas y reloj estable
  // ══════════════════════════════════════════════════════════════════
  let lastMissionSig = '';

  function formatMidnightCountdown() {
    const now = new Date();
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(0, midnight - now);
    const hh = String(Math.floor(diff / 3600000)).padStart(2, '0');
    const mm = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    const ss = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function renderDailyMissionsUI() {
    enhanceHeaders();
    const list = document.getElementById('dailyList');
    if (!list) return;
    const eng = getEngine();
    const missions = eng.dailyState.missions || [];
    const clock = formatMidnightCountdown();

    const timer = document.getElementById('dailyTimer');
    if (timer) timer.innerHTML = `${icon('clock')}<span>${clock}</span>`;

    // Firma estructural para no reconstruir el DOM cada segundo cuando solo cambia el reloj
    const sig = eng.dailyState.date + '|' + missions.map((m) => `${m.missionId}:${m.progress || 0}:${m.completed ? 1 : 0}:${m.rewardClaimed ? 1 : 0}`).join(',');
    const existingClock = list.querySelector('.avp-ms-clock');
    if (sig === lastMissionSig && existingClock) {
      existingClock.textContent = clock;
      return;
    }
    lastMissionSig = sig;

    let totalGems = 0;
    let doneCount = 0;
    missions.forEach((ms) => {
      const def = eng.missionPool.find((m) => m.id === ms.missionId);
      if (def && def.reward) totalGems += def.reward.gems || 0;
      if (ms.completed) doneCount++;
    });

    const cardsHtml = missions.map((ms, idx) => {
      const def = eng.missionPool.find((m) => m.id === ms.missionId);
      if (!def) return '';
      const pct = Math.min(100, Math.round(((ms.progress || 0) / def.goal) * 100));
      const done = Boolean(ms.completed);
      const claimed = Boolean(ms.rewardClaimed);
      const icoKey = done ? 'check' : (MISSION_ICON[def.type] || 'scroll');
      const rw = def.reward || {};
      const rm = rarMeta(rw.rarity || 'common');

      const cardReward = rw.cards
        ? `<div class="avp-reward-tile">
            <div class="avp-reward-art is-card" style="border-color:${rm.col};color:${rm.col};" aria-hidden="true">${icon('card')}</div>
            <div><div class="avp-reward-val">+${rw.cards} Carta</div><div class="avp-reward-lbl" style="color:${rm.col};">${esc(rm.label)}</div></div>
          </div>`
        : '';

      const action = done && !claimed
        ? `<button type="button" class="avp-btn avp-btn-emerald" onclick="claimMissionReward(${idx})">${icon('gift')}<span>Reclamar recompensa</span></button>`
        : claimed
          ? `<span class="avp-curr avp-curr-xp">${icon('check')}<span>Reclamada</span></span>`
          : `<span class="avp-curr avp-curr-trophy">${icon('sword')}<span>En progreso</span></span>`;

      return `<article class="avp-ms-card${done ? ' is-done' : ''}${claimed ? ' is-claimed' : ''}">
        <div class="avp-ms-top">
          <div class="avp-ms-ico" aria-hidden="true">${icon(icoKey)}</div>
          <div>
            <div class="avp-ms-name">${esc(def.name)}</div>
            <div class="avp-ms-desc">${esc(def.desc)}</div>
          </div>
        </div>
        <div class="avp-ms-rewards">
          <div class="avp-reward-tile">
            <div class="avp-reward-art is-gem" aria-hidden="true">${icon('gem')}</div>
            <div><div class="avp-reward-val">+${rw.gems || 0}</div><div class="avp-reward-lbl">Gemas</div></div>
          </div>
          ${cardReward}
        </div>
        <div class="avp-ms-foot">
          <div class="avp-ms-prog-row">
            <span>Progreso</span>
            <span>${ms.progress || 0} / ${def.goal}</span>
          </div>
          <div class="avp-bar-track" style="margin-top:0;"><div class="avp-bar-fill" style="width:${pct}%;--bar-a:${done ? '#2FB56E' : '#D4AF37'};--bar-b:${done ? '#79F5B1' : '#FFE088'};"></div></div>
          <div style="display:flex;justify-content:flex-end;margin-top:2px;">${action}</div>
        </div>
      </article>`;
    }).join('');

    list.innerHTML = `<div class="avp-wrap">
      <div class="avp-ms-hero">
        <div>
          <div class="avp-ms-hero-title">Contratos del Día</div>
          <div class="avp-ms-hero-sub">Se renuevan a medianoche · Próximo reinicio en <strong class="avp-ms-clock">${clock}</strong></div>
        </div>
        <div class="avp-ms-hero-stats">
          <span class="avp-curr avp-curr-gem">${icon('gem')}<span>${totalGems} Gemas hoy</span></span>
          <span class="avp-curr avp-curr-xp">${icon('check')}<span>${doneCount}/${missions.length} completadas</span></span>
        </div>
      </div>
      <div class="avp-ms-grid">${cardsHtml}</div>
    </div>`;
  }

  wrap('renderDailyMissions', renderDailyMissionsUI);

  // ══════════════════════════════════════════════════════════════════
  //  3. PASE DE BATALLA — Recorrido visual de 50 niveles (sin pagos)
  // ══════════════════════════════════════════════════════════════════
  function renderBPHeaderAndFooter() {
    enhanceHeaders();
    const xpBar = document.getElementById('bpXPBar');
    const buyBar = document.getElementById('bpBuyBar');
    const eng = getEngine();
    const currentLv = eng.getBPLevel();
    const currentXP = eng.bpState.xp || 0;
    const nextLvXP = currentLv < 50 ? eng.getBPXPForLevel(currentLv + 1) : eng.getBPXPForLevel(50);
    const prevLvXP = currentLv > 0 ? eng.getBPXPForLevel(currentLv) : 0;
    const denom = Math.max(1, nextLvXP - prevLvXP);
    const pct = currentLv >= 50 ? 100 : Math.min(100, Math.max(0, Math.round(((currentXP - prevLvXP) / denom) * 100)));

    if (xpBar) {
      xpBar.innerHTML = `<div class="avp-bp-head">
        <div class="avp-bp-top">
          <div class="avp-bp-lvbox">
            <div class="avp-bp-lvnum">${currentLv}</div>
            <div class="avp-bp-lvlbl">NIVEL</div>
          </div>
          <div class="avp-bp-xpmeta">
            <div class="avp-bp-xprow">
              <span class="avp-curr avp-curr-xp">${icon('xp')}<span>${currentXP.toLocaleString()} XP</span></span>
              <span>${currentLv < 50 ? 'Siguiente: ' + nextLvXP.toLocaleString() + ' XP (Nv. ' + (currentLv + 1) + ')' : 'Nivel máximo alcanzado'}</span>
            </div>
            <div class="avp-bar-track"><div class="avp-bar-fill" style="width:${pct}%;--bar-a:#2FB56E;--bar-b:#79F5B1;"></div></div>
          </div>
        </div>
        <div class="avp-bp-sources">
          <span class="avp-curr avp-curr-xp">${icon('sword')}<span>Victoria +${eng.bpWin} XP</span></span>
          <span class="avp-curr avp-curr-card">${icon('shield')}<span>Derrota +${eng.bpLoss} XP</span></span>
          <span class="avp-curr avp-curr-trophy">${icon('map')}<span>Campaña +${eng.bpCamp} XP</span></span>
          <span class="avp-curr ${eng.bpState.premium ? 'avp-curr-trophy' : 'avp-curr-gem'}">${icon(eng.bpState.premium ? 'crown' : 'shield')}<span>${eng.bpState.premium ? 'Premium activo' : 'Pase Gratuito'} · Temporada ${eng.bpSeason}</span></span>
        </div>
      </div>`;
    }

    if (buyBar) {
      if (!eng.bpState.premium) {
        // Sin activar pagos reales ni simulación que regale el Pase Premium
        buyBar.innerHTML = `<div class="avp-bp-footer">
          <div>
            <div style="font:700 13px/1.2 'Cinzel',serif;color:var(--avp-gold-hi);display:flex;align-items:center;gap:6px;">
              <span style="width:15px;height:15px;display:inline-flex;">${icon('crown')}</span>
              <span>Pase Premium · Temporada ${eng.bpSeason}</span>
            </div>
            <div style="font:500 12px/1.25 'Rajdhani',sans-serif;color:var(--avp-muted);margin-top:2px;">
              Recorrido completo de 50 niveles · Pagos desactivados en esta demo
            </div>
          </div>
          <button type="button" class="avp-btn avp-btn-muted" disabled aria-disabled="true">
            ${icon('lock')}<span>Próximamente (sin pagos)</span>
          </button>
        </div>`;
      } else {
        buyBar.innerHTML = `<div class="avp-bp-footer" style="justify-content:center;">
          <span class="avp-curr avp-curr-trophy">${icon('crown')}<span>Pase Premium activo · Temporada ${eng.bpSeason}</span></span>
        </div>`;
      }
    }
  }

  function renderBPLevelsUI() {
    enhanceHeaders();
    const list = document.getElementById('bpLevelList');
    if (!list) return;
    const eng = getEngine();
    const currentLv = eng.getBPLevel();
    const isPrem = Boolean(eng.bpState.premium);
    const tab = eng.bpTab === 'free' ? 'free' : 'prem';

    const jumps = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50]].map(([a, b]) => {
      const inRange = (currentLv + 1) >= a && (currentLv + 1) <= b;
      return `<button type="button" class="avp-bp-jump-btn${inRange ? ' is-active' : ''}" data-avp-bp-jump="${a}">Nv. ${a}–${b}</button>`;
    }).join('');

    const nodesHtml = eng.bpLevels.map((lv, idx) => {
      const unlocked = idx < currentLv;
      const isCurrent = idx === currentLv;
      const reward = tab === 'free' ? lv.free : lv.premium;
      const key = `${idx}_${tab}`;
      const claimed = Boolean(eng.bpState.claimed && eng.bpState.claimed[key]);
      const canClaim = unlocked && !claimed && (tab === 'free' || isPrem);
      const isMilestone = lv.level === 1 || lv.level === 25 || lv.level === 50 || lv.level % 10 === 0;
      const cleanLabel = stripLeadingEmoji(reward.label);

      const artHtml = reward.type === 'pack'
        ? `<img src="${PACK_ART[reward.packType] || PACK_ART.common}" alt="${esc(cleanLabel)}" loading="lazy" decoding="async">`
        : icon('gem');

      const desc = reward.desc
        ? esc(reward.desc)
        : (reward.type === 'gems' ? `${reward.amount} Gemas para la Tienda` : 'Recompensa de nivel');

      const statusHtml = canClaim
        ? `<button type="button" class="avp-btn avp-btn-gold" onclick="claimBPReward(${idx},'${tab}')">${icon('gift')}<span>Reclamar</span></button>`
        : claimed
          ? `<span class="avp-bp-status is-claimed">${icon('check')}<span>Reclamado</span></span>`
          : (tab === 'prem' && !isPrem)
            ? `<span class="avp-bp-status">${icon('lock')}<span>Premium</span></span>`
            : `<span class="avp-bp-status">${icon('lock')}<span>Nv. ${lv.level}</span></span>`;

      return `<div class="avp-bp-node${unlocked ? ' is-unlocked' : ''}${isCurrent ? ' is-current' : ''}${isMilestone ? ' is-milestone' : ''}${!unlocked && !isCurrent ? ' is-locked' : ''}" data-avp-bp-lv="${lv.level}">
        <div class="avp-bp-lv">
          <div>${lv.level}</div>
          <div class="avp-bp-xp-sub">${lv.xpRequired} XP</div>
        </div>
        <div class="avp-bp-art" aria-hidden="true">${artHtml}</div>
        <div class="avp-bp-body">
          <div class="avp-bp-title">
            <span>${esc(cleanLabel)}</span>
            ${isMilestone ? `<span class="avp-milestone-tag">${lv.level === 50 ? 'Gran Premio' : 'Hito'}</span>` : ''}
          </div>
          <div class="avp-bp-sub">${desc}</div>
        </div>
        ${statusHtml}
      </div>`;
    }).join('');

    list.innerHTML = `<div class="avp-wrap">
      <div class="avp-bp-jumps" aria-label="Saltar a bloque de niveles">${jumps}</div>
      <div class="avp-bp-track" aria-label="Recorrido de 50 niveles del Pase de Batalla">${nodesHtml}</div>
    </div>`;

    list.querySelectorAll('[data-avp-bp-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetLv = btn.getAttribute('data-avp-bp-jump');
        const node = list.querySelector(`[data-avp-bp-lv="${targetLv}"]`);
        if (node && typeof node.scrollIntoView === 'function') {
          node.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  wrap('renderBattlePass', () => {
    renderBPHeaderAndFooter();
    renderBPLevelsUI();
  });
  wrap('renderBPLevels', renderBPLevelsUI);
  wrap('setBPTab', () => {
    const eng = getEngine();
    const tf = document.getElementById('bpTabFree');
    const tp = document.getElementById('bpTabPrem');
    if (tf) tf.setAttribute('aria-selected', eng.bpTab === 'free' ? 'true' : 'false');
    if (tp) tp.setAttribute('aria-selected', eng.bpTab === 'prem' ? 'true' : 'false');
  });

  // ══════════════════════════════════════════════════════════════════
  //  4. RANKING — 11 Insignias originales y liga de divisiones
  // ══════════════════════════════════════════════════════════════════
  function renderRankingUI() {
    enhanceHeaders();
    const el = document.getElementById('rankingContent');
    if (!el) return;
    const eng = getEngine();
    const pts = eng.player.rankPts || 0;
    const ranks = eng.ranks;
    const rank = eng.getRank(pts);
    const nextRank = ranks[Math.min(rank.id + 1, ranks.length - 1)] || rank;
    const isMax = rank.id >= ranks.length - 1;
    const progress = isMax ? 100 : Math.min(100, Math.max(0, Math.round(((pts - rank.minPts) / Math.max(1, nextRank.minPts - rank.minPts)) * 100)));
    const wins = eng.player.wins || 0;
    const losses = eng.player.losses || 0;
    const wr = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;

    const ladderHtml = ranks.map((r) => {
      const isCurrent = r.id === rank.id;
      const isReached = pts >= r.minPts;
      const pill = isCurrent
        ? `<span class="avp-rk-pill is-cur">${icon('trophy')}<span>Actual</span></span>`
        : isReached
          ? `<span class="avp-rk-pill is-ok">${icon('check')}<span>Alcanzado</span></span>`
          : `<span class="avp-rk-pill is-lock">${icon('lock')}<span>${r.minPts} pts</span></span>`;
      return `<div class="avp-rk-row${isCurrent ? ' is-current' : ''}${!isReached ? ' is-locked' : ''}" style="--rk-col:${r.color};">
        <div class="avp-rk-emblem-sm">${rankBadgeSvg(r)}</div>
        <div>
          <div class="avp-rk-name">${esc(r.name)}</div>
          <div class="avp-rk-range">${r.minPts} – ${r.maxPts >= 99999 ? '∞' : r.maxPts} puntos</div>
        </div>
        ${pill}
      </div>`;
    }).join('');

    el.innerHTML = `<div class="avp-wrap">
      <section class="avp-rk-hero" style="--rk-col:${rank.color};">
        <div class="avp-rk-emblem-lg">${rankBadgeSvg(rank)}</div>
        <div>
          <div class="avp-rk-title">${esc(rank.name)}</div>
          <div class="avp-rk-pts">${icon('trophy')}<span>${pts.toLocaleString()} puntos</span></div>
          ${!isMax
            ? `<div style="margin-top:10px;">
                <div style="display:flex;justify-content:space-between;font:600 11px/1.1 'Rajdhani',sans-serif;color:var(--avp-muted);">
                  <span>${esc(rank.name)}</span>
                  <span>Faltan ${Math.max(0, nextRank.minPts - pts)} pts para ${esc(nextRank.name)}</span>
                </div>
                <div class="avp-bar-track"><div class="avp-bar-fill" style="width:${progress}%;--bar-a:${rank.color};--bar-b:${nextRank.color};"></div></div>
              </div>`
            : `<div style="margin-top:10px;"><span class="avp-curr avp-curr-trophy">${icon('crown')}<span>Rango máximo alcanzado</span></span></div>`}
        </div>
        <div class="avp-rk-stats">
          <div class="avp-stat-box"><div class="avp-stat-val" style="color:#6AF0A5;">${wins}</div><div class="avp-stat-lbl">Victorias</div></div>
          <div class="avp-stat-box"><div class="avp-stat-val" style="color:#FF7B88;">${losses}</div><div class="avp-stat-lbl">Derrotas</div></div>
          <div class="avp-stat-box"><div class="avp-stat-val" style="color:var(--avp-gold-hi);">${wr}%</div><div class="avp-stat-lbl">Ratio</div></div>
        </div>
      </section>

      <div class="avp-sec-title">${icon('crown')}<span>Divisiones de la Liga (${ranks.length})</span></div>
      <div class="avp-rk-grid">${ladderHtml}</div>

      <div class="avp-sec-title">${icon('sword')}<span>Puntos por Batalla</span></div>
      <div class="avp-pts-table">
        <div class="avp-pts-item"><span class="avp-pts-lbl">Victoria · IA Fácil</span><span class="avp-pts-val" style="color:#6AF0A5;">+24 pts</span></div>
        <div class="avp-pts-item"><span class="avp-pts-lbl">Victoria · IA Media</span><span class="avp-pts-val" style="color:#6AF0A5;">+30 pts</span></div>
        <div class="avp-pts-item"><span class="avp-pts-lbl">Victoria · IA Difícil</span><span class="avp-pts-val" style="color:#6AF0A5;">+39 pts</span></div>
        <div class="avp-pts-item"><span class="avp-pts-lbl">Derrota · Fácil / Media / Difícil</span><span class="avp-pts-val" style="color:#FF7B88;">-12 / -15 / -19 pts</span></div>
      </div>
    </div>`;
  }

  wrap('renderRanking', renderRankingUI);

  // ══════════════════════════════════════════════════════════════════
  //  5. TIENDA — Sobres ilustrados y 4 divisas diferenciadas (sin pagos)
  // ══════════════════════════════════════════════════════════════════
  function syncShopCounters() {
    const eng = getEngine();
    const gEl = document.getElementById('shopGems');
    const cEl = document.getElementById('shopCoins');
    if (gEl) gEl.textContent = (eng.player.gems || 0).toLocaleString();
    if (cEl) cEl.textContent = (eng.player.coins || 0).toLocaleString();
    const wGem = document.getElementById('avpWalletGems');
    const wCoin = document.getElementById('avpWalletCoins');
    if (wGem) wGem.textContent = (eng.player.gems || 0).toLocaleString();
    if (wCoin) wCoin.textContent = (eng.player.coins || 0).toLocaleString();
  }

  function renderShopUI() {
    enhanceHeaders();
    const scroll = document.getElementById('shopScroll');
    if (!scroll) return;
    const eng = getEngine();
    syncShopCounters();

    const rank = eng.getRank(eng.player.rankPts || 0);
    const bpLv = eng.getBPLevel();

    const packs = [
      {
        name: 'Sobre Común', cost: 200, packType: 'common', currency: 'gems',
        col: '#A8B2C4', art: PACK_ART.common,
        desc: '5 cartas · 1 Poco común o mejor',
        detail: 'Sin Épicas ni Legendarias · Se adquiere con Gemas',
        tag: 'GEMAS',
      },
      {
        name: 'Sobre Común', cost: 500, packType: 'common', currency: 'coins',
        col: '#F4B942', art: PACK_ART.common,
        desc: '5 cartas · 1 Poco común o mejor',
        detail: 'Se adquiere con Monedas de Campaña',
        tag: 'MONEDAS',
      },
      {
        name: 'Sobre Élite', cost: 400, packType: 'rare', currency: 'gems',
        col: '#4FA3FF', art: PACK_ART.elite,
        desc: '5 cartas · 1 Rara o Épica',
        detail: 'Sin Legendarias · Ideal para reforzar mazos',
        tag: 'ÉLITE',
      },
      {
        name: 'Sobre Premium', cost: 900, packType: 'premium', currency: 'gems',
        col: '#F2CA50', art: PACK_ART.premium,
        desc: '5 cartas · 1 Épica o Legendaria',
        detail: 'El único sobre de la tienda con Legendarias',
        tag: 'EXCLUSIVO',
      },
    ];

    const gemTiers = [
      { name: 'Gemas Inicio',   amount: 500 },
      { name: 'Gemas Estándar', amount: 1200 },
      { name: 'Gemas Plus',     amount: 3500 },
      { name: 'Gemas Mega',     amount: 8000 },
    ];

    scroll.innerHTML = `<div class="avp-wrap">
      <!-- Economía del Duelista: 4 recursos claramente diferenciados -->
      <div class="avp-wallet" aria-label="Recursos del jugador">
        <div class="avp-wallet-item">
          <div class="avp-wallet-ico avp-curr-gem" aria-hidden="true">${icon('gem')}</div>
          <div><div class="avp-wallet-val" id="avpWalletGems">${(eng.player.gems || 0).toLocaleString()}</div><div class="avp-wallet-lbl">Gemas</div></div>
        </div>
        <div class="avp-wallet-item">
          <div class="avp-wallet-ico avp-curr-coin" aria-hidden="true">${icon('coin')}</div>
          <div><div class="avp-wallet-val" id="avpWalletCoins">${(eng.player.coins || 0).toLocaleString()}</div><div class="avp-wallet-lbl">Monedas</div></div>
        </div>
        <div class="avp-wallet-item">
          <div class="avp-wallet-ico avp-curr-xp" aria-hidden="true">${icon('xp')}</div>
          <div><div class="avp-wallet-val">${(eng.bpState.xp || 0).toLocaleString()} XP</div><div class="avp-wallet-lbl">Pase Nv.${bpLv}</div></div>
        </div>
        <div class="avp-wallet-item">
          <div class="avp-wallet-ico avp-curr-trophy" aria-hidden="true">${icon('trophy')}</div>
          <div><div class="avp-wallet-val">${(eng.player.rankPts || 0).toLocaleString()}</div><div class="avp-wallet-lbl">${esc(rank.name)}</div></div>
        </div>
      </div>

      <!-- Acceso directo al Pase de Batalla (sin activar pagos) -->
      <button type="button" class="avp-bp-promo" onclick="goTo('battlepass')">
        <div class="avp-bp-promo-ico" aria-hidden="true">${icon('crown')}</div>
        <div style="flex:1;min-width:180px;">
          <div style="font:700 14px/1.2 'Cinzel',serif;color:var(--avp-gold-hi);">Pase de Batalla — Temporada ${eng.bpSeason}</div>
          <div style="font:500 12px/1.3 'Rajdhani',sans-serif;color:var(--avp-muted);margin-top:2px;">Recorrido de 50 niveles · Sobres y gemas por progreso en duelo</div>
        </div>
        <span class="avp-curr avp-curr-trophy">${icon('xp')}<span>Ver recorrido</span></span>
      </button>

      <div class="avp-sec-title">${icon('card')}<span>Sobres de Cartas</span></div>
      <div class="avp-packs-grid">
        ${packs.map((p) => {
          const isCoins = p.currency === 'coins';
          const currCls = isCoins ? 'avp-curr-coin' : 'avp-curr-gem';
          const currIco = isCoins ? icon('coin') : icon('gem');
          const currName = isCoins ? 'Monedas' : 'Gemas';
          return `<article class="avp-pack-card" style="--pk-col:${p.col};">
            <div class="avp-pack-art">
              <img src="${p.art}" alt="${esc(p.name)}" width="256" height="340" decoding="async">
            </div>
            <div class="avp-pack-info">
              <div class="avp-pack-name"><span>${esc(p.name)}</span><span class="avp-pack-tag">${esc(p.tag)}</span></div>
              <div class="avp-pack-desc">${esc(p.desc)}</div>
              <div class="avp-pack-detail">${esc(p.detail)}</div>
              ${oddsHtml(p.packType)}
              <button type="button" class="avp-btn avp-pack-buy ${currCls}" onclick="buyPack('${p.packType}',${p.cost},'${p.currency}')">
                ${currIco}<span>Abrir · ${p.cost} ${currName}</span>
              </button>
            </div>
          </article>`;
        }).join('')}
      </div>

      ${sobresReinoHtml()}

      <div class="avp-odds-pase"><b>Sobre Legendario</b> · solo como recompensa del Pase de Batalla ${oddsHtml('legendary')}</div>

      <div class="avp-sec-title">${icon('gem')}<span>Vitrina de Gemas</span></div>
      <div class="avp-nopay-banner" role="note">
        ${icon('info')}
        <span><strong>Pagos desactivados en esta demo:</strong> no se realizan cargos reales. Consigue Gemas y Monedas jugando Campaña, Misiones Diarias y el Pase de Batalla.</span>
      </div>
      <div class="avp-gems-grid">
        ${gemTiers.map((g, idx) => `<div class="avp-gem-pack" aria-disabled="true">
          ${gemClusterSvg(idx)}
          <div class="avp-gem-pack-amt">${g.amount.toLocaleString()}</div>
          <div class="avp-gem-pack-nm">${esc(g.name)}</div>
          <span class="avp-gem-pack-st">Sin pagos activos</span>
        </div>`).join('')}
      </div>
    </div>`;
  }

  wrap('renderShop', renderShopUI);
  wrap('buyPack', syncShopCounters);

  // Mejora el overlay de resultado de sobre de Tienda para mostrar arte real (cero emojis)
  wrap('showPackResult', function (res, args) {
    const cards = args[0] || [];
    const ARTE = window.DAL_ARTE;
    if (!ARTE || !cards.length) return;
    const overlays = document.body.children;
    const ov = overlays[overlays.length - 1];
    if (!ov || ov.tagName !== 'DIV') return;
    const eng = getEngine();
    ov.innerHTML = `
      <div style="font:900 18px/1.2 'Cinzel Decorative',serif;color:var(--avp-gold-hi);letter-spacing:.12em;text-align:center;">Cartas Obtenidas</div>
      <div class="avp-pack-res-grid">
        ${cards.map((c, i) => {
          const rm = rarMeta(c.rarity);
          const copies = eng.cardCopies[c.id] || 1;
          return `<div class="avp-pack-res-card" style="--rc:${rm.col};">
            <div class="avp-pack-res-art">${ARTE.cardArt(c, { tag: 'shp' + i })}</div>
            <div class="avp-pack-res-nm">${esc(c.name)}</div>
            <div class="avp-pack-res-rar">${esc(rm.label)}${copies > 1 ? ' · ×' + copies : ''}</div>
          </div>`;
        }).join('')}
      </div>
      <div style="font:600 12px/1.2 'Rajdhani',sans-serif;color:var(--avp-muted);">Álbum: ${eng.totalUnlocked()} / ${eng.cards.length} cartas únicas</div>
      <button type="button" class="avp-btn avp-btn-gold" onclick="this.parentElement.remove();if(typeof renderAlbum==='function')renderAlbum();">Continuar</button>
    `;
  });
})(typeof window !== 'undefined' ? window : globalThis);
