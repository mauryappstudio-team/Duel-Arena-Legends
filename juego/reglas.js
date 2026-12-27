/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Reglas del tablero (juego/reglas.js)
 *
 *  Una sola definición de movimiento, ataque y sacrificios para el jugador
 *  y para la IA. Funciones puras: no tocan el estado ni el DOM.
 *
 *  MOVIMIENTO  1 paso; hasta 2 si el monstruo EMPIEZA en su hábitat. Cada
 *              paso es ortogonal y toda casilla intermedia debe estar libre.
 *  ATAQUE      un rival en la 1.ª casilla; si el monstruo EMPIEZA en su
 *              hábitat, también en la 2.ª. Para llegar a la 2.ª avanza por una
 *              casilla intermedia libre (puede doblar). Nunca en diagonal ni a
 *              una 3.ª. Las magias que dan pasos no aumentan el alcance.
 *  EXCEPCIONES solo las que escribe la carta (ver ESPECIAL).
 *
 *  Tablero t = { ocup, ids, terreno }, con clave = fila*7 + columna:
 *    ocup[k]    'yo' | 'rival' (relativo a quien mira)
 *    ids[k]     id del monstruo visible, 'avatar', 'trampa' o 'campo' propios.
 *               Una carta rival boca abajo no aparece: no se puede consultar.
 *    terreno[k] objeto terreno
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const N = 7;
  const ORTO = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const clave = (r, c) => r * N + c;
  // Efecto vigente: el propio, o el que copió Espectro del Caos
  const ef = (card) => card.ef || card.id;
  const dentro = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

  // Cartas cuyo texto concede una excepción
  const ESPECIAL = {
    actuaDosVecesEnHabitat: 8, // Bestia Salvaje: mueve y ataca el mismo turno
    tiroAvatar: [13, 94],      // Elfo Arquero, Cóndor: al avatar, en línea recta y despejada
    dosPasosSiempre: 18,       // Grifo Dorado
    actuaDosVeces: 26,         // Duende Veloz
    atraviesaRivales: 28,      // Fantasma Menor
    tresEnLinea: 72,           // Elemental de Viento
    muro: 76,                  // Centinela de Hierro: nadie pasa por sus casillas contiguas
    diagonal: 87,              // Espectro Nocturno
    diagonalEnHabitat: 115,    // Monje Errante
    cruzaTrampas: 116,         // Cuervos Oscuros
    golpeADos: 119,            // Pez Espada
    saltaAliado: 164,          // Pegaso Negro
    guardaespaldas: 175,       // Escudero Fiel
    soloMonstruos: 6,          // Caballero Oscuro: su doble ataque no alcanza al avatar
    infranqueable: 27,         // Tortuga Arcana: nadie pasa a través de su casilla
    ocupaCaidos: 93,           // Jinete Espectral: casilla de un aliado caído este turno
    frena: 204,                // Guardián de la Fosa: los rivales contiguos dan un paso como máximo
    intercambia: 174,          // Pixie Traviesa: cambia de sitio con un aliado contiguo
  };

  // Qué amplía cada excepción. `ataque`: golpea más lejos de lo normal.
  // `movimiento`: solo da o abre pasos; su ataque es el de cualquier monstruo.
  // `turno`: mueve y ataca, o ataca dos veces, con el alcance normal.
  // `limita`: restringe a los rivales. Las magias de pasos (Viento Favorable,
  // Impulso, Marea Alta) son de movimiento.
  const CLASES = {
    ataque: [119, 13, 94],
    movimiento: [18, 72, 87, 115, 28, 116, 164, 93, 174],
    turno: [8, 26, 6],
    limita: [76, 27, 204, 175],
  };

  // Sacrificios por nivel: el índice es el nivel. 'nueva' es la regla del juego
  // desde el 24/12/2026 (1-4: 0, 5-6: 1, 7-8: 2, 9-10: 3). Los nombres no coinciden
  // con los de la versión de prueba, así las partidas guardadas toman la nueva.
  const SACRIFICIOS = {
    nueva: [0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3],
    anterior: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 3],
  };
  function sacrificios(card, regla) {
    if (!card || card.type !== 'monster') return 0;
    return (SACRIFICIOS[regla] || SACRIFICIOS.nueva)[Math.min(10, Math.max(1, card.lv || 1))];
  }

  /** Lo que `j` puede saber del tablero. */
  function tablero(G, j) {
    const t = { ocup: {}, ids: {}, terreno: [], bloqueo: G._bloqueo ? clave(G._bloqueo.r, G._bloqueo.c) : -1, caidos: (G.caidos && G.caidos[j]) || [] };
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const k = clave(r, c); const p = G.board[r][c].piece;
        t.terreno[k] = G.board[r][c].terrain;
        if (!p) continue;
        const mio = p.player === j;
        t.ocup[k] = mio ? 'yo' : 'rival';
        if (p.type === 'avatar') t.ids[k] = 'avatar';
        else if (p.type === 'monster') { if (mio || !p.facedown || p.asomada) t.ids[k] = ef(p.card); } else if (mio) t.ids[k] = p.card.type === 'trap' ? 'trampa' : 'campo';
      }
    }
    return t;
  }

  const enHabitat = (card, terr) => !!(card && card.type === 'monster' && terr && card.habitat === terr.id);

  // ¿Hay un Guardián de la Fosa rival, a la vista, junto a esa casilla?
  const frenado = (t, r, c, dueno) => ORTO.some(([x, y]) => { const k = clave(r + x, c + y); return dentro(r + x, c + y) && t.ocup[k] && t.ocup[k] !== dueno && t.ids[k] === ESPECIAL.frena; });

  /** Pasos de la pieza que está en (r,c). Avatares y cartas de campo: 1. */
  function pasos(t, card, r, c) {
    if (!card || card.type !== 'monster') return 1;
    return ef(card) === ESPECIAL.dosPasosSiempre || enHabitat(card, t.terreno[clave(r, c)]) ? 2 : 1;
  }

  /**
   * Destinos de la pieza de `dueno` ('yo' | 'rival') en (r,c).
   * op: { extra: pasos añadidos por una magia, quieto: no puede moverse }
   * Devuelve [{ r, c, caminos: [[{r,c}…]…], revela }]; todos los caminos de un
   * destino tienen el mismo largo y terminan en él.
   */
  function movimientos(t, r, c, card, dueno, op = {}) {
    if (op.quieto) return [];
    const esMon = !!card && card.type === 'monster';
    const id = esMon ? ef(card) : 0;
    const lento = esMon && frenado(t, r, c, dueno);
    const total = lento ? 1 : pasos(t, card, r, c) + (esMon ? op.extra || 0 : 0);
    const enemigo = dueno === 'yo' ? 'rival' : 'yo';
    const libre = (a, b) => dentro(a, b) && !t.ocup[clave(a, b)] && clave(a, b) !== t.bloqueo;
    const junto = (a, b) => ORTO.some(([x, y]) => dentro(a + x, b + y) && t.ocup[clave(a + x, b + y)] === enemigo && t.ids[clave(a + x, b + y)] === ESPECIAL.muro);
    const pasable = (a, b) => {
      if (!dentro(a, b) || junto(a, b)) return false;
      const k = clave(a, b);
      if (k === t.bloqueo) return false;
      if (!t.ocup[k]) return true;
      if (id === ESPECIAL.atraviesaRivales) return t.ocup[k] === enemigo && typeof t.ids[k] === 'number' && t.ids[k] !== ESPECIAL.infranqueable;
      if (id === ESPECIAL.cruzaTrampas) return t.ocup[k] === dueno && t.ids[k] === 'trampa';
      return false;
    };
    const out = new Map();
    const anota = (camino, revela) => {
      const f = camino[camino.length - 1]; const k = clave(f.r, f.c); const v = out.get(k);
      if (!v || camino.length < v.caminos[0].length) out.set(k, { r: f.r, c: f.c, caminos: [camino], revela });
      else if (camino.length === v.caminos[0].length) { v.caminos.push(camino); v.revela = v.revela && revela; }
    };
    const andar = (camino, a, b) => {
      for (const [x, y] of ORTO) {
        const nr = a + x; const nc = b + y;
        if (!dentro(nr, nc) || (nr === r && nc === c) || camino.some((p) => p.r === nr && p.c === nc)) continue;
        const sig = camino.concat({ r: nr, c: nc });
        if (libre(nr, nc)) anota(sig, sig.length > 1);
        if (sig.length < total && pasable(nr, nc)) andar(sig, nr, nc);
      }
    };
    andar([], r, c);

    const recta = (dirs, largo, revela) => dirs.forEach(([x, y]) => {
      const camino = [];
      for (let i = 1; i <= largo; i++) {
        const nr = r + x * i; const nc = c + y * i;
        if (!libre(nr, nc)) return;
        camino.push({ r: nr, c: nc });
        anota(camino.slice(), revela && i > 1);
        if (!pasable(nr, nc)) return;
      }
    });
    if (lento) return [...out.values()];
    if (id === ESPECIAL.tresEnLinea) recta(ORTO, 3, true);
    if (id === ESPECIAL.diagonal) recta(DIAG, 2, false);
    if (id === ESPECIAL.diagonalEnHabitat && enHabitat(card, t.terreno[clave(r, c)])) recta(DIAG, 2, false);
    if (id === ESPECIAL.saltaAliado) {
      ORTO.forEach(([x, y]) => {
        if (dentro(r + x, c + y) && t.ocup[clave(r + x, c + y)] === dueno && libre(r + 2 * x, c + 2 * y)) anota([{ r: r + x, c: c + y }, { r: r + 2 * x, c: c + 2 * y }], true);
      });
    }
    if (id === ESPECIAL.ocupaCaidos && dueno === 'yo') (t.caidos || []).forEach((p) => { if (libre(p.r, p.c)) anota([{ r: p.r, c: p.c }], false); });
    if (id === ESPECIAL.intercambia) {
      ORTO.forEach(([x, y]) => {
        const a = r + x; const b = c + y;
        if (dentro(a, b) && t.ocup[clave(a, b)] === dueno && typeof t.ids[clave(a, b)] === 'number') out.set(clave(a, b), { r: a, c: b, caminos: [[{ r: a, c: b }]], revela: false, cambio: true });
      });
    }
    return [...out.values()];
  }

  /**
   * Casillas con un rival al que la pieza puede atacar: [{ r, c, lejos, caminos }]
   * caminos: solo a dos casillas; cada uno es [intermedia, objetivo].
   * lejos: ataque a distancia de una carta especial; el atacante no avanza.
   * op.quieto: no puede dar pasos (ya se movió o está frenada), alcance 1.
   */
  function ataques(t, r, c, card, dueno, op = {}) {
    const enemigo = dueno === 'yo' ? 'rival' : 'yo';
    const id = card && card.type === 'monster' ? ef(card) : 0;
    const es = (a, b) => dentro(a, b) && t.ocup[clave(a, b)] === enemigo;
    // Escudero Fiel visible junto a su avatar: no se le puede atacar
    const protegido = (a, b) => t.ids[clave(a, b)] === 'avatar'
      && (id === ESPECIAL.soloMonstruos || ORTO.some(([x, y]) => es(a + x, b + y) && t.ids[clave(a + x, b + y)] === ESPECIAL.guardaespaldas));
    const out = [];
    ORTO.forEach(([x, y]) => {
      if (es(r + x, c + y)) { if (!protegido(r + x, c + y)) out.push({ r: r + x, c: c + y, lejos: false }); return; }
      const alcance = id === ESPECIAL.golpeADos ? 2 : ESPECIAL.tiroAvatar.includes(id) ? N : 1;
      for (let i = 1; i <= alcance; i++) {
        const a = r + x * i; const b = c + y * i;
        if (!dentro(a, b)) return;
        if (!t.ocup[clave(a, b)]) continue;
        const que = t.ids[clave(a, b)];
        const vale = id === ESPECIAL.golpeADos ? typeof que === 'number' : que === 'avatar' && !protegido(a, b);
        if (es(a, b) && vale) out.push({ r: a, c: b, lejos: true });
        return;
      }
    });
    if (op.quieto || !enHabitat(card, t.terreno[clave(r, c)]) || frenado(t, r, c, dueno)) return out;
    const muro = (a, b) => ORTO.some(([x, y]) => es(a + x, b + y) && t.ids[clave(a + x, b + y)] === ESPECIAL.muro);
    const dos = new Map();
    ORTO.forEach(([x, y]) => {
      const a = r + x; const b = c + y; const k = clave(a, b);
      if (!dentro(a, b) || t.ocup[k] || k === t.bloqueo || muro(a, b)) return;
      ORTO.forEach(([z, w]) => {
        const f = a + z; const g = b + w; const q = clave(f, g);
        if (!es(f, g) || protegido(f, g) || out.some((o) => o.r === f && o.c === g)) return;
        const camino = [{ r: a, c: b }, { r: f, c: g }];
        if (dos.has(q)) dos.get(q).caminos.push(camino); else dos.set(q, { r: f, c: g, lejos: false, caminos: [camino] });
      });
    });
    return out.concat([...dos.values()]);
  }

  /** ¿La carta permite mover y atacar en el mismo turno? */
  function actuaDosVeces(card, habitat) {
    return !!card && (ef(card) === ESPECIAL.actuaDosVeces || (ef(card) === ESPECIAL.actuaDosVecesEnHabitat && !!habitat));
  }

  const API = { N, ORTO, ef, ESPECIAL, CLASES, SACRIFICIOS, clave, dentro, sacrificios, tablero, enHabitat, frenado, pasos, movimientos, ataques, actuaDosVeces };
  root.DAL_REGLAS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
