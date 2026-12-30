/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Recorrido Premium del Pase (juego/pase.js)
 *
 *  Regla: con dinero real nunca se compra azar, ni directa ni indirectamente.
 *  Por eso el recorrido Premium solo da cartas con nombre, a la vista antes de
 *  comprar: nada de sobres, y tampoco gemas ni monedas, porque abren sobres.
 *  Todas estas cartas se consiguen también jugando.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  // Nivel → carta de los niveles destacados
  const HITOS = { 1: 156, 5: 94, 10: 204, 15: 78, 20: 62, 25: 224, 30: 65, 35: 9, 40: 67, 45: 213, 50: 1 };
  const IMPARES = [96, 119, 72, 27, 69, 81, 52, 54, 145, 189, 128, 144, 38, 131, 183, 33, 50, 146, 193]; // una copia
  const PARES = [18, 83, 85, 209, 157, 159, 91, 100, 75, 88, 17, 10, 222, 216, 218, 221, 217, 127, 12, 166]; // dos copias
  const NIVELES = {};
  let a = 0; let b = 0;
  for (let n = 1; n <= 50; n++) {
    if (HITOS[n]) NIVELES[n] = [HITOS[n]];
    else if (n % 2) NIVELES[n] = [IMPARES[a++]];
    else { const id = PARES[b++]; NIVELES[n] = [id, id]; }
  }
  /** Recompensa Premium de un nivel, con el formato de BP_LEVELS. */
  function premio(n, CARDS) {
    const ids = NIVELES[n]; const c = CARDS.find((x) => x.id === ids[0]);
    const Z = root.DAL_RAREZAS; const rarity = Z.de(c.id);
    const clase = { monster: 'Monstruo', spell: 'Magia', trap: 'Trampa' }[c.type];
    return { type: 'cards', ids, rarity, label: c.name + (ids.length > 1 ? ` ×${ids.length}` : ''), desc: `${clase} · ${Z.nombre(rarity)}` };
  }
  root.DAL_PASE = { NIVELES, premio };
})(typeof window !== 'undefined' ? window : globalThis);
