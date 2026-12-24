/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Rarezas y sobres (juego/rarezas.js)
 *
 *  Cinco rarezas, asignadas por lo que hace cada carta y no por su nivel.
 *  Las cartas que no están en las listas son comunes. Las probabilidades de
 *  SOBRES son las que usa el juego y las que muestra la tienda.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const ORDEN = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  const INFO = {
    legendary: { nombre: 'Legendaria', plural: 'Legendarias', color: '#ffd700' },
    epic: { nombre: 'Épica', plural: 'Épicas', color: '#ff9900' },
    rare: { nombre: 'Rara', plural: 'Raras', color: '#4488ff' },
    uncommon: { nombre: 'Poco común', plural: 'Poco comunes', color: '#3fbf6f' },
    common: { nombre: 'Común', plural: 'Comunes', color: '#9aa3b5' },
  };
  const LISTAS = {
    legendary: [1, 2, 3, 29, 63, 224],
    epic: [5, 30, 46, 47, 61, 62, 64, 65, 66, 67, 121, 122, 123, 124, 141, 187, 200, 204],
    rare: [4, 6, 7, 8, 9, 31, 32, 34, 39, 48, 49, 68, 74, 78, 79, 80, 82, 84, 94, 125, 126, 133, 142, 156, 158, 165, 167, 168, 177, 182, 188, 203, 213],
    uncommon: [10, 11, 12, 17, 18, 27, 33, 38, 50, 52, 53, 54, 69, 70, 71, 72, 73, 75, 76, 77, 81, 83, 85, 87, 88, 91, 95, 96, 97, 99, 100, 119,
      127, 128, 129, 130, 131, 143, 144, 145, 146, 157, 159, 160, 166, 169, 170, 181, 183, 186, 189, 193, 209, 216, 217, 218, 221, 222],
  };
  const DE = {}; Object.entries(LISTAS).forEach(([r, l]) => l.forEach((id) => { DE[id] = r; }));
  const de = (id) => DE[id] || 'common';
  /** Pone la rareza nueva; `rarityBase` guarda la original para los efectos que dependían de ella. */
  function aplicar(CARDS) { CARDS.forEach((c) => { if (!c.rarityBase) c.rarityBase = c.rarity; c.rarity = de(c.id); }); }

  // Porcentajes por carta. La primera carta de cada sobre es la garantizada.
  const SOBRES = {
    common: { nombre: 'Sobre Común', primera: { rare: 10, uncommon: 90 }, resto: { rare: 2, uncommon: 20, common: 78 } },
    elite: { nombre: 'Sobre Élite', primera: { epic: 10, rare: 90 }, resto: { rare: 10, uncommon: 45, common: 45 } },
    // Uno por reino (tipo 'reino_…'): `tema` es el % de cartas de ese reino; el resto son de fuera de él.
    reino: { nombre: 'Sobre de reino', primera: { rare: 30, uncommon: 70 }, resto: { rare: 4, uncommon: 26, common: 70 }, tema: 80 },
    premium: { nombre: 'Sobre Premium', primera: { legendary: 20, epic: 80 }, resto: { epic: 7, rare: 38, uncommon: 55 }, avanzadas: true },
    legendary: { nombre: 'Sobre Legendario', primera: { legendary: 100 }, resto: { epic: 40, rare: 60 }, avanzadas: true },
  };
  // Al ganar un duelo: tres cartas de `cada`, y una rara extra algunas veces.
  const DUELO = { cartas: 3, cada: { uncommon: 25, common: 75 }, rara: 15 };
  function sortear(tabla, azar) {
    let x = azar() * 100; const l = Object.entries(tabla);
    for (const [r, p] of l) { x -= p; if (x < 0) return r; }
    return l[l.length - 1][0];
  }
  /** Carta de esa rareza; si hoy no hay ninguna, de la más cercana por debajo y luego por encima. */
  function carta(r, pozo, azar, sin = []) {
    const i = ORDEN.indexOf(r);
    for (const q of [...ORDEN.slice(i), ...ORDEN.slice(0, i).reverse()]) {
      const todas = pozo(q); const l = todas.filter((c) => !sin.includes(c)); const de_ = l.length ? l : todas;
      if (de_.length) return de_[Math.floor(azar() * de_.length)];
    }
    return null;
  }
  const esReino = (tipo) => /^reino_/.test(tipo);
  const tabla = (tipo) => (esReino(tipo) ? SOBRES.reino : SOBRES[tipo] || SOBRES.common);
  function abrir(tipo, n, pozo, azar = Math.random) {
    const s = tabla(tipo); const p = (r) => pozo(r, !!s.avanzadas); const sale = [];
    const suyo = (c) => (root.DAL_REINOS.reinoDe(c) || {}).id === tipo;
    for (let i = 0; i < n; i++) {
      const r = sortear(i ? s.resto : s.primera, azar); let q = p;
      if (esReino(tipo)) {
        const dentro = azar() * 100 < s.tema; const f = (x) => p(x).filter((c) => suyo(c) === dentro);
        if (f(r).length) q = f; // si no hay ninguna de esa rareza, sale una general
      }
      const c = carta(r, q, azar, sale); if (c) sale.push(c);
    }
    return sale;
  }
  function premioDuelo(pozo, azar = Math.random) {
    const sale = []; const saca = (r) => { const c = carta(r, pozo, azar, sale); if (c) sale.push(c); };
    for (let i = 0; i < DUELO.cartas; i++) saca(sortear(DUELO.cada, azar));
    if (azar() * 100 < DUELO.rara) saca('rare');
    return sale;
  }
  const texto = (t) => ORDEN.filter((r) => t[r]).map((r) => `${INFO[r].nombre} ${t[r]} %`).join(' · ');
  const probabilidades = (tipo) => { const s = tabla(tipo); return { primera: texto(s.primera), resto: texto(s.resto), tema: esReino(tipo) ? s.tema : 0 }; };
  const nombre = (r) => (INFO[r] || INFO.common).nombre;
  const API = { ORDEN, INFO, LISTAS, SOBRES, DUELO, de, aplicar, carta, abrir, premioDuelo, probabilidades, nombre };
  root.DAL_RAREZAS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
