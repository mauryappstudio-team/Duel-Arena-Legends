/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Reinos, disponibilidad y barajas (juego/reinos.js)
 *
 *  Decide qué parte del catálogo se puede conseguir hoy, a qué reino
 *  pertenece cada carta, las cuatro barajas iniciales y el reparto de
 *  terrenos. No cambia estadísticas ni efectos, ni borra cartas: lo que
 *  no está disponible queda guardado hasta abrir su reino.
 *
 *  Abrir un reino nuevo: ponerle activo:true en HABITATS. Sus cartas
 *  entran solas en sobres y recompensas, y su terreno en los tableros.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const HABITATS = {
    ocean: { nombre: 'Océano', activo: true }, volcano: { nombre: 'Volcán', activo: true },
    forest: { nombre: 'Bosque', activo: true }, mountain: { nombre: 'Montaña', activo: true },
    dark: { nombre: 'Oscuridad', activo: false }, earth: { nombre: 'Tierra', activo: false }, prairie: { nombre: 'Pradera', activo: false },
  };

  // Cartas que pueden decidir solas un duelo: fuera de las barajas iniciales y
  // de los sobres corrientes. Se consiguen al llegar a RANGO_AVANZADAS jugando,
  // o antes en sobres premium.
  const AVANZADAS = [29, 30, 31, 34, 39, 46, 47, 121, 122, 123, 124, 141, 142, 182, 187, 200];
  const RANGO_AVANZADAS = 4; // Oro I

  // mazo: 40 cartas. reserva: las otras 10 de la colección inicial. { id: copias }
  const REINOS = [
    { id: 'reino_oceano', habitat: 'ocean', nombre: 'Imperio del Océano', ico: '🌊', borde: '#2aa9e0', fondo: 'linear-gradient(135deg,#00182e,#00456b)', insignia: 63,
      lema: 'Quien domina la marea decide dónde se combate.', estilo: 'Control y movilidad',
      fuertes: ['Aturde y congela a quien la ataca', 'Muros que cierran el paso', 'Mueve y frena a los monstruos rivales'], ejemplos: [61, 65, 85],
      mazo: { 90: 2, 119: 2, 85: 2, 163: 1, 27: 1, 110: 1, 157: 1, 18: 1, 156: 2, 158: 2, 75: 1, 10: 1, 78: 1, 8: 1, 36: 1, 44: 1, 45: 1, 140: 1, 35: 1, 40: 1, 129: 1, 60: 1, 57: 1, 192: 1, 50: 1, 152: 1, 201: 1, 202: 1, 203: 2, 204: 1, 216: 1, 217: 1, 13: 1, 94: 1 },
      reserva: { 173: 1, 75: 1, 105: 1, 110: 1, 72: 1, 181: 1, 37: 1, 146: 1, 155: 1, 202: 1 } },
    { id: 'reino_fuego', habitat: 'volcano', nombre: 'Imperio del Fuego', ico: '🔥', borde: '#ff6a2b', fondo: 'linear-gradient(135deg,#2a0600,#6b1c00)', insignia: 1,
      lema: 'Golpea primero y no dejes nada en pie.', estilo: 'Ofensiva y daño adicional',
      fuertes: ['Dragones que se refuerzan entre sí', 'Daño extra al avatar rival', 'Destruye cartas ocultas'], ejemplos: [96, 69, 80],
      mazo: { 112: 2, 178: 2, 120: 2, 96: 3, 117: 1, 26: 1, 15: 2, 9: 1, 69: 2, 88: 1, 12: 1, 80: 1, 166: 1, 35: 1, 42: 1, 45: 1, 135: 1, 44: 1, 40: 1, 51: 1, 147: 1, 194: 1, 150: 1, 197: 1, 206: 1, 208: 1, 209: 1, 207: 1, 205: 1, 218: 1, 219: 1, 172: 1, 185: 1 },
      reserva: { 9: 1, 15: 1, 19: 1, 13: 1, 22: 1, 33: 1, 129: 1, 55: 1, 57: 1, 208: 1 } },
    { id: 'reino_bosque', habitat: 'forest', nombre: 'Guardianes del Bosque', ico: '🌿', borde: '#5fc24a', fondo: 'linear-gradient(135deg,#04170a,#14501f)', insignia: 74,
      lema: 'El bosque se cura, espera y devuelve cada golpe.', estilo: 'Recuperación y cooperación',
      fuertes: ['Recupera puntos de vida', 'Veneno que desgasta al rival', 'Trampas y refuerzos entre aliados'], ejemplos: [167, 8, 91],
      mazo: { 114: 1, 174: 1, 26: 1, 13: 2, 19: 2, 83: 2, 91: 2, 88: 1, 100: 2, 165: 1, 167: 1, 8: 1, 74: 1, 82: 1, 36: 1, 130: 1, 41: 1, 44: 1, 185: 1, 33: 1, 132: 1, 52: 1, 56: 1, 151: 1, 197: 1, 192: 1, 210: 2, 211: 2, 212: 2, 213: 1, 220: 1, 221: 1 },
      reserva: { 106: 1, 174: 1, 165: 1, 180: 1, 18: 1, 136: 1, 184: 1, 195: 1, 58: 1, 212: 1 } },
    { id: 'reino_montana', habitat: 'mountain', nombre: 'Guardianes de la Montaña', ico: '⛰️', borde: '#a9c4dc', fondo: 'linear-gradient(135deg,#0d1722,#3a5068)', insignia: 82,
      lema: 'La montaña no se mueve: se mueve quien la ataca.', estilo: 'Resistencia y control',
      fuertes: ['Hielo que inmoviliza', 'Defensas altas', 'Guerreros y alados que resisten'], ejemplos: [78, 157, 62],
      mazo: { 117: 1, 172: 1, 177: 2, 115: 2, 180: 2, 18: 2, 89: 1, 94: 1, 157: 1, 27: 1, 17: 1, 7: 1, 10: 1, 72: 2, 81: 1, 168: 1, 78: 1, 82: 1, 32: 1, 132: 1, 140: 1, 45: 1, 44: 1, 36: 1, 33: 1, 193: 1, 59: 1, 54: 1, 60: 1, 144: 1, 215: 1, 214: 1, 222: 1, 223: 1, 159: 1 },
      reserva: { 164: 1, 89: 1, 22: 1, 83: 1, 183: 1, 128: 1, 56: 1, 58: 1, 214: 1, 215: 1 } },
  ];

  // ── Magias y trampas: clase según lo que hace el código, no por su nombre ──
  // Especializada: su efecto mira el hábitat (campo `clan`, juego/cartas.js).
  // En las demás, la afinidad solo dice qué reino les saca más partido.
  const COMBINACION = [37, 131, 184, 139, 38, 126, 185, 30, 122, 127, 186, 199, 190, 191, 143];
  const AFINIDAD = {
    ocean: [37, 45, 50, 57, 60, 131, 139, 140, 146, 152, 155, 181, 196, 198],
    volcano: [31, 33, 34, 35, 38, 40, 41, 51, 55, 58, 125, 129, 135, 147, 150, 185, 194],
    forest: [36, 42, 52, 56, 127, 130, 136, 143, 151, 184, 191, 192, 195, 197],
    mountain: [32, 48, 54, 59, 128, 132, 144, 148, 183, 188, 189, 193],
  };
  function clase(card) {
    if (card.type === 'monster') return 'monstruo';
    if (card.clan) return 'especializada';
    return COMBINACION.includes(card.id) ? 'combinacion' : 'universal';
  }
  const afinidad = (card) => (card.type === 'monster' ? card.habitat : card.clan || Object.keys(AFINIDAD).find((h) => AFINIDAD[h].includes(card.id)) || null);
  const reinoDe = (card) => REINOS.find((r) => r.habitat === afinidad(card)) || null;

  /** 'lanzamiento' | 'progresion' | 'reserva' */
  function disponibilidad(card) {
    if (card.type === 'monster' && card.habitat && !(HABITATS[card.habitat] || {}).activo) return 'reserva';
    return AVANZADAS.includes(card.id) ? 'progresion' : 'lanzamiento';
  }
  /** ¿Puede salir ahora como recompensa o en un sobre? op: { rango, premium } */
  function obtenible(card, op = {}) {
    const d = disponibilidad(card);
    return d === 'lanzamiento' || (d === 'progresion' && (!!op.premium || (op.rango || 0) >= RANGO_AVANZADAS));
  }

  const lista = (o) => Object.entries(o).flatMap(([id, n]) => Array(n).fill(Number(id)));
  const porId = (id) => REINOS.find((r) => r.id === id) || null;

  // Las barajas de los reinos se suman a las antiguas, que siguen sirviendo a
  // quien ya tenía una partida y a la campaña.
  function preparar(DECKS) {
    REINOS.slice().reverse().forEach((r) => DECKS.unshift({ id: r.id, name: r.nombre, ico: r.ico, color: r.fondo, border: r.borde, desc: r.lema, meta: r.estilo, reino: true, cardIds: lista(r.mazo), coleccion: lista(r.mazo).concat(lista(r.reserva)) }));
  }
  /** Mazo del rival: un reino distinto al del jugador */
  function rival(idJugador, azar = Math.random) {
    const l = REINOS.filter((r) => r.id !== idJugador);
    return l[Math.floor(azar() * l.length)].id;
  }
  // La campaña ya indicaba un mazo por nivel, pero el motor no lo usaba
  const CAMPANA = { dragons: 'reino_fuego', nature: 'reino_bosque', machines: 'reino_montana', ocean: 'reino_oceano' };
  const mazoCampana = (id, arenaId) => CAMPANA[id] || (arenaId === 'dark' ? id : 'reino_fuego');

  // ── Tableros: siempre iguales al girarlos 180°, para que nadie tenga ventaja ──
  function mezclar(a, azar) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const TABLEROS = {
    // Terrenos sueltos, en cantidades iguales
    mosaico: (t, azar) => { const p = mezclar(Array.from({ length: 24 }, (_, i) => t[i % t.length]), azar); return (i) => p[i]; },
    // Cuatro comarcas por mitad, cada una de un terreno
    comarcas: (t, azar) => {
      const s = mezclar([[0, 1], [0, 5], [2, 1], [2, 5]].map(([r, c]) => [r + Math.floor(azar() * 2), c + Math.floor(azar() * 2) - 1]), azar);
      return (i) => { const r = Math.floor(i / 7), c = i % 7; let m = 0; s.forEach((x, k) => { if (Math.hypot(x[0] - r, x[1] - c) < Math.hypot(s[m][0] - r, s[m][1] - c)) m = k; }); return t[m % t.length]; };
    },
    // Franjas en diagonal
    veredas: (t) => (i) => t[Math.floor((Math.floor(i / 7) + (i % 7)) / 2) % t.length],
  };
  function tablero(arena, azar = Math.random) {
    const activos = Object.keys(HABITATS).filter((h) => HABITATS[h].activo);
    const main = arena.mainTerrain;
    if (main && !(HABITATS[main] || {}).activo) return null; // zona de un reino reservado: reparto anterior
    const tipos = Object.keys(TABLEROS); const tipo = tipos[Math.floor(azar() * tipos.length)];
    const t = mezclar(activos.slice(), azar); let v;
    do { // ningún terreno presente se queda con menos de 6 casillas de las 49
      const f = TABLEROS[tipo](t, azar); v = Array.from({ length: 24 }, (_, i) => f(i));
    } while (t.slice(0, 4).some((x) => v.filter((y) => y === x).length < 3));
    if (main) { // zona temática: 11 de 24 casillas por mitad son del terreno principal
      const falta = 11 - v.filter((x) => x === main).length;
      mezclar(v.map((x, i) => i).filter((i) => v[i] !== main), azar).slice(0, Math.max(0, falta)).forEach((i) => { v[i] = main; });
    }
    const filas = Array.from({ length: 7 }, () => Array(7));
    for (let i = 0; i < 24; i++) { filas[Math.floor(i / 7)][i % 7] = v[i]; filas[6 - Math.floor(i / 7)][6 - (i % 7)] = v[i]; }
    filas[3][3] = main || t[Math.floor(azar() * t.length)];
    return filas;
  }

  /** Estadísticas y consejos de un mazo. Los consejos orientan: no impiden jugar. */
  function analizar(cartas, sacrificios) {
    const a = { total: cartas.length, monster: 0, spell: 0, trap: 0, niveles: [0, 0, 0, 0], sacrificio: 0, habitat: {}, rareza: {}, avisos: [] };
    cartas.forEach((c) => {
      a[c.type]++; a.rareza[c.rarity] = (a.rareza[c.rarity] || 0) + 1;
      if (c.type !== 'monster') return;
      const n = sacrificios(c); a.niveles[Math.min(3, n)]++; if (n) a.sacrificio++;
      a.habitat[c.habitat] = (a.habitat[c.habitat] || 0) + 1;
    });
    if (a.total !== 40) a.avisos.push(a.total < 40 ? `Faltan ${40 - a.total} cartas para poder jugarlo.` : `Sobran ${a.total - 40} cartas.`);
    if (a.total >= 20) {
      const libres = a.monster - a.sacrificio;
      if (libres < a.total * 0.3) a.avisos.push('Pocos monstruos sin sacrificio: puedes quedarte sin invocar.');
      if (a.sacrificio > a.total * 0.3) a.avisos.push('Muchos monstruos piden sacrificios.');
      if (a.monster < a.total * 0.45) a.avisos.push('Pocos monstruos para defender tu avatar.');
      if (!a.trap) a.avisos.push('No llevas trampas.');
      if (!a.spell) a.avisos.push('No llevas magias.');
      if (a.monster && Object.keys(a.habitat).length > 4) a.avisos.push('Muchos hábitats distintos: aprovecharás menos el +20 % del terreno.');
    }
    return a;
  }

  const API = { HABITATS, REINOS, AVANZADAS, RANGO_AVANZADAS, COMBINACION, AFINIDAD, clase, afinidad, reinoDe, disponibilidad, obtenible, porId, lista, preparar, rival, mazoCampana, tablero, analizar };
  root.DAL_REINOS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
