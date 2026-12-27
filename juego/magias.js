/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Magias (juego/magias.js)
 *
 *  Un solo código para todas las magias, las lance el jugador (p1) o la IA (p2).
 *  impide(j, card)     motivo por el que no puede usarse ahora, o ''
 *  lanzar(j, card, fin) la resuelve y llama a fin(mensaje); fin(null) = el
 *                      jugador no eligió objetivo y conserva la carta.
 *  Cuando la carta dice «a elección», el jugador elige en una ventana y la IA
 *  toma el monstruo visible más fuerte. Las cartas ocultas no se nombran.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const T = () => root.DAL_TRAMPAS; const E = () => root.DAL_EFECTOS; const R = root.DAL_REGLAS;
  const H = () => root.DAL_HISTORIAL;
  const otro = (j) => (j === 'p1' ? 'p2' : 'p1'); const yo = (j) => j === 'p1';
  const mons = (j) => G[j + 'Mons'];
  const pieza = (r, c) => (R.dentro(r, c) ? G.board[r][c].piece : null);
  const libre = (r, c) => R.dentro(r, c) && !G.board[r][c].piece;
  const de = (m) => pieza(m.r, m.c);
  const oculto = (m) => { const p = de(m); return !!p && p.facedown && !p.asomada; };
  const nom = (j, m) => (!yo(j) || !oculto(m) ? m.card.name : 'un monstruo oculto');
  // Turnos de v contados desde el turno de quien lanza (se descuentan al empezar el del jugador)
  const tur = (v, n) => n + (yo(v) ? 1 : 0);
  function durar(m, v, campo, n) { const p = de(m); p[campo] = Math.max(p[campo] || 0, tur(v, n)); p[campo + 'En'] = yo(v) ? G.turnNum : undefined; }
  const muertos = (j) => G[j + 'Grave'].filter((k) => k.type === 'monster').sort((a, b) => b.atk - a.atk);
  const ultimaMagia = (j) => G[j + 'Grave'].filter((k) => k.type === 'spell' && k.special !== 'soulMirror').pop();
  const reforzar = (m, n) => { m.boosted = (m.boosted || 0) + n; const p = de(m); if (p) p.boosted = (p.boosted || 0) + n; };

  // Elige un monstruo de `d`. Un solo candidato no abre ventana.
  function escoger(j, d, card, lista, cb) {
    const vis = lista.slice().sort((a, b) => oculto(a) - oculto(b) || b.card.atk - a.card.atk);
    if (!yo(j) || vis.length === 1) { cb(vis[0]); return; }
    E().elegir(card.name, d === j ? 'Elige uno de tus monstruos.' : 'Elige un monstruo rival.', vis.map((m) => ({
      txt: d !== j && oculto(m) ? `Carta boca abajo (fila ${m.r + 1}, columna ${m.c + 1})` : `${m.card.name} (${m.card.atk} / ${m.card.def})`, v: m })), cb);
  }
  function huecoCerca(j) {
    const a = G[j + 'Pos']; let b = null;
    for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) { const n = Math.abs(r - a.r) + Math.abs(c - a.c); if (libre(r, c) && (!b || n < b.n)) b = { r, c, n }; }
    return b;
  }
  function revivir(j, k, op) {
    const x = huecoCerca(j); const g = G[j + 'Grave']; const i = g.lastIndexOf(k);
    if (!x || i < 0 || mons(j).length >= MAX_MONSTERS) return false;
    g.splice(i, 1);
    const card = { ...k }; delete card.ef; if (op.mitad) { card.atk = Math.floor(card.atk / 2); card.def = Math.floor(card.def / 2); }
    const p = makeMonsterPiece(j, card, op.modo);
    if (op.modo === 'atk') revelarPieza(p); else { p.facedown = true; p.acted = true; }
    G.board[x.r][x.c].piece = p;
    mons(j).push({ card, r: x.r, c: x.c, mode: op.modo, acted: op.modo !== 'atk' });
    return true;
  }
  function robar(j, n) { let k = 0; while (k < n && G[j + 'Deck'].length) { G[j + 'Hand'].push(G[j + 'Deck'].shift()); k++; } return k; }

  // Terreno: dura el turno. Se guarda el original de cada casilla.
  function cambiarTerreno(r, c, id) {
    const x = G.board[r][c]; G.terrenoAntes = G.terrenoAntes || [];
    if (!G.terrenoAntes.some((t) => t.r === r && t.c === c)) G.terrenoAntes.push({ r, c, t: x.terrain });
    x.terrain = TERRAINS.find((t) => t.id === id);
  }
  function devolverTerreno() { (G.terrenoAntes || []).forEach(({ r, c, t }) => { G.board[r][c].terrain = t; }); G.terrenoAntes = null; G.terrenoPend = null; }

  function impide(j, card) {
    const o = otro(j); const s = card.special; const rivales = E().objetivosMagia(o, card).length;
    if (card.id === 121 && G[o + 'LP'] < 1000) return 'No puede usarse si el rival tiene menos de 1000 LP.';
    if (['teleport', 'double', 'catapult', 'powerPotion', 'extraMove', 'tailwind'].includes(s) && !mons(j).length) return 'Necesitas un monstruo tuyo en el tablero.';
    if ((['destroy1', 'weaken', 'paralyze', 'crystalize', 'stealPower', 'whirlwind', 'bloodPact'].includes(s) || card.aoe || card.destroyAll) && !rivales) return 'No hay monstruos rivales a los que afecte.';
    if (s === 'bloodPact' && G[j + 'LP'] <= 1000) return 'Necesitas más de 1000 LP.';
    if (['revive', 'revive3'].includes(s)) {
      if (!muertos(j).length) return 'No hay monstruos en tu cementerio.';
      if (mons(j).length >= MAX_MONSTERS) return `Ya tienes ${MAX_MONSTERS} monstruos en el tablero.`;
    }
    if (['draw', 'draw2', 'luckyDraw'].includes(s) && !G[j + 'Deck'].length) return 'No quedan cartas en tu mazo.';
    if (s === 'discard' && !G[o + 'Hand'].length) return 'El rival no tiene cartas en la mano.';
    if (s === 'returnAll' && !mons(j).length && !rivales) return 'No hay monstruos en el tablero.';
    if (card.clan && !delClan(j, card).length) return `Necesitas un monstruo tuyo de ${TERRAINS.find((t) => t.id === card.clan).name}${s === 'bastion' ? ' boca arriba' : ''} en el tablero.`;
    if (s === 'sap' && G[j + 'LP'] >= START_LP) return 'Ya tienes todos tus LP.';
    if (s === 'soulMirror') { const u = ultimaMagia(o); return u ? impide(j, u) : 'El rival todavía no ha usado magias.'; }
    return '';
  }

  // Magias de un reino: solo cuentan los monstruos de su hábitat
  const delClan = (j, card) => mons(j).filter((m) => m.card.habitat === card.clan && (card.special !== 'bastion' || !de(m).facedown));

  // x = { j, o, card, obj: monstruos rivales afectables, mio: propios, fin }
  const HACER = {
    shield: (x) => { G[x.j + 'Shield'] = true; return 'avatar protegido hasta el próximo turno'; },
    forceShield: (x) => { G[x.j + 'Fuerza'] = true; return 'el próximo ataque será bloqueado y costará 200 LP'; },
    noSummon: (x) => { if (yo(x.o)) G.p1NoSummonNext = true; else G.p2NoSummon = true; return 'el adversario no podrá invocar en su próximo turno'; },
    draw: (x) => `${robar(x.j, 1)} carta robada`,
    draw2: (x) => `${robar(x.j, 2)} cartas robadas`,
    luckyDraw: (x) => {
      robar(x.j, 1); const k = G[x.j + 'Hand'][G[x.j + 'Hand'].length - 1];
      if (k.type !== 'monster' || k.lv > 3) return yo(x.j) ? `robas ${k.name}` : '1 carta robada';
      gratis(x.j, 1); return yo(x.j) ? `robas ${k.name} y puedes invocarlo gratis` : '1 carta robada y una invocación más';
    },
    massSummon: (x) => { gratis(x.j, 2); return 'dos invocaciones más de nivel 3 o menor este turno'; },
    discard: (x) => { const h = G[x.o + 'Hand']; const k = h.splice(Math.floor(Math.random() * h.length), 1)[0]; G[x.o + 'Grave'].push(k); return `una carta descartada: ${k.name}`; },
    revealTraps: (x) => (revelar(x.o) ? 'cartas ocultas a la vista este turno' : 'la Niebla Espesa las oculta'),
    alertReveal: (x) => { const v = revelar(x.o); G[x.o + 'NoTrap'] = true; return `${v ? 'cartas ocultas a la vista y ' : ''}trampas bloqueadas este turno`; },
    defBarrier: (x) => { G[x.j + 'DefBarrier'] = 2; return 'los monstruos en Defensa no sufren trampas durante 2 turnos'; },
    extraMove: (x) => { G[x.j + 'ExtraMove'] = true; return 'un monstruo puede moverse una casilla más'; },
    tailwind: (x) => { G[x.j + 'TailWind'] = true; return 'todos sus monstruos pueden moverse una casilla más'; },
    tide: (x) => { G[x.j + 'Marea'] = true; return 'sus monstruos de Océano pueden moverse una casilla más'; },
    fury: (x) => { const l = delClan(x.j, x.card); l.forEach((m) => reforzar(m, 300)); return `+300 ATK a ${l.length} ${l.length === 1 ? 'monstruo' : 'monstruos'} de Volcán este turno`; },
    sap: (x) => { sfx('heal'); return `${E().curar(x.j, Math.min(600, 150 * delClan(x.j, x.card).length))} LP recuperados`; },
    bastion: (x) => { const l = delClan(x.j, x.card); l.forEach((m) => ['atk', 'def'].forEach((d) => T().cambiar(de(m), m, d, 200, { j: x.o, n: 1 }))); return `+200 ATK y DEF a ${l.length} ${l.length === 1 ? 'monstruo' : 'monstruos'} de Montaña`; },
    swapLP: (x) => { const t = G[x.j + 'LP']; T().ponerLP(x.j, G[x.o + 'LP'], { clase: 'intercambio' }); T().ponerLP(x.o, t, { clase: 'intercambio' }); return `LP intercambiados: ${G.p1LP} tuyos y ${G.p2LP} del rival`; },
    returnAll: (x) => {
      x.obj.concat(mons(x.j)).forEach((m) => { const p = de(m); G.board[m.r][m.c].piece = null; G[p.player + 'Hand'].push(CARDS.find((k) => k.id === m.card.id) || m.card); });
      G[x.j + 'Mons'] = []; G[x.o + 'Mons'] = mons(x.o).filter((m) => !x.obj.includes(m)); return 'los monstruos vuelven a las manos';
    },
    revive: (x) => { const k = muertos(x.j)[0]; return revivir(x.j, k, { modo: 'atk' }) ? `${k.name} vuelve en Ataque` : 'no hay espacio'; },
    revive3: (x) => { const n = muertos(x.j).slice(0, 3).filter((k) => revivir(x.j, k, { modo: 'def', mitad: true })).length; return `${n} ${n === 1 ? 'monstruo vuelve' : 'monstruos vuelven'} con la mitad de su fuerza`; },
    stealPower: (x) => {
      const t = x.obj.slice().sort((a, b) => oculto(a) - oculto(b) || b.card.atk - a.card.atk)[0];
      T().cambiar(de(t), t, 'atk', -800, { j: x.j, n: 1 }); mons(x.j).forEach((m) => reforzar(m, 800)); return `${nom(x.j, t)} pierde 800 ATK y los monstruos propios los ganan este turno`;
    },
    whirlwind: (x) => {
      let n = 0;
      x.obj.forEach((m) => { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]].find(([a, b]) => libre(m.r + a, m.c + b)); if (!d) return; const p = de(m); G.board[m.r][m.c].piece = null; m.r += d[0]; m.c += d[1]; G.board[m.r][m.c].piece = p; n++; });
      return `${n} monstruos desplazados`;
    },
    bloodPact: (x) => {
      const t = x.obj.slice().sort((a, b) => oculto(a) - oculto(b) || b.card.atk - a.card.atk)[0]; const n = nom(x.j, t);
      T().quitarLP(x.j, 1000, { clase: 'costo' }); if (!G.gameOver && de(t)) destroyPiece(x.o, t.r, t.c); sfx('destroy'); return `1000 LP a cambio de destruir ${n}`;
    },
    destroy1: (x) => elegir(x, x.o, x.obj, (m) => { const n = nom(x.j, m); const d = Math.floor(m.card.atk / 2); destroyPiece(x.o, m.r, m.c); sfx('destroy'); T().quitarLP(x.o, d, { formula: `mitad de ${m.card.atk} ATK` }); return `${n} destruido y ${d} de daño`; }),
    catapult: (x) => elegir(x, x.j, mons(x.j), (m) => { const d = Math.floor(m.card.atk / 2); T().quitarLP(x.o, d, { formula: `mitad de ${m.card.atk} ATK` }); return `${nom(x.o, m)} dispara ${d} de daño`; }),
    double: (x) => elegir(x, x.j, mons(x.j), (m) => { reforzar(m, m.card.atk); return `${nom(x.o, m)} duplica su ATK este turno`; }),
    powerPotion: (x) => elegir(x, x.j, mons(x.j), (m) => { reforzar(m, 600); return `${nom(x.o, m)} gana 600 ATK este turno`; }),
    weaken: (x) => elegir(x, x.o, x.obj, (m) => { T().cambiar(de(m), m, 'atk', -500, { j: x.j, n: 1 }); return `${nom(x.j, m)} pierde 500 ATK este turno`; }),
    paralyze: (x) => elegir(x, x.o, x.obj, (m) => { durar(m, x.o, 'slowed', 1); return `${nom(x.j, m)} no podrá moverse en su próximo turno`; }),
    crystalize: (x) => elegir(x, x.o, x.obj, (m) => {
      const n = nom(x.j, m); const p = de(m); m.mode = 'def'; p.mode = 'def'; p.facedown = true; p.cristal = true;
      durar(m, x.o, 'sinAtacar', 2); return `${n} pasa a Defensa boca abajo y no puede cambiar durante 2 turnos`;
    }),
    changeTerrain: (x) => {
      if (yo(x.j)) {
        const ids = [...new Set(G.board.flat().map((q) => q.terrain.id))];
        E().elegir(x.card.name, '¿En qué terreno conviertes hasta 3 casillas este turno?', ids.map((id) => ({ txt: TERRAINS.find((t) => t.id === id).name, v: id })), (id) => {
          if (!id) { x.fin(null); return; }
          x.fin('toca hasta 3 casillas'); G.terrenoPend = { id, quedan: 3 }; resaltarTerreno();
        });
        return undefined;
      }
      // La IA pone en su hábitat a los monstruos que están fuera de él
      const cu = {}; mons(x.j).forEach((m) => { if (G.board[m.r][m.c].terrain.id !== m.card.habitat) (cu[m.card.habitat] = cu[m.card.habitat] || []).push(m); });
      const [id, l] = Object.entries(cu).sort((a, b) => b[1].length - a[1].length)[0] || [null, []];
      l.slice(0, 3).forEach((m) => cambiarTerreno(m.r, m.c, id)); return `${Math.min(3, l.length)} casillas cambian de terreno este turno`;
    },
    teleport: (x) => {
      if (yo(x.j)) { x.fin('elige un monstruo'); pedirTeletransporte(); return undefined; }
      const d = root.DAL_IA.destinoTeletransporte(root.DAL_IA.vista(G, inHabitat)); if (!d) return 'sin destino útil';
      const m = mons(x.j).find((q) => q.r === d.de.r && q.c === d.de.c); const p = de(m);
      G.board[m.r][m.c].piece = null; m.r = d.r; m.c = d.c; G.board[d.r][d.c].piece = p; m.acted = false; p.acted = false; return `${nom(x.o, m)} cambia de lugar`;
    },
    soulMirror: (x) => { const u = { ...ultimaMagia(x.o) }; lanzar(x.j, u, (m) => x.fin(m === null ? null : `copia ${u.name}: ${m}`)); return undefined; },
  };
  function elegir(x, d, lista, f) { escoger(x.j, d, x.card, lista, (m) => H().con(x.suceso, () => x.fin(m && de(m) ? f(m) : null))); return undefined; }
  function gratis(j, n) { if (yo(j)) G.massSummonActive = (G.massSummonActive || 0) + n; else G.p2Gratis = (G.p2Gratis || 0) + n; }
  function revelar(o) { if (!T().revelarCampo(o)) return false; mons(o).forEach((m) => { const p = de(m); if (p && p.facedown) p.asomada = true; }); return true; }
  function resaltarTerreno() {
    const t = G.terrenoPend; if (!t) return;
    G.highlights = []; for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) if (G.board[r][c].terrain.id !== t.id) G.highlights.push({ r, c, type: 'hl-move' });
    renderBoard(); setCtx(`Toca ${t.quedan === 1 ? 'una casilla' : `hasta ${t.quedan} casillas`} para cambiar su terreno`); showBtn('btnCancel', true);
  }
  // Toque en el tablero con Cambio de Terreno en curso. true: lo atendió
  function tocar(r, c) {
    const t = G.terrenoPend; if (!t) return false;
    if (G.board[r][c].terrain.id === t.id) return true;
    cambiarTerreno(r, c, t.id); if (--t.quedan > 0) resaltarTerreno(); else { G.terrenoPend = null; cancelSelection(); }
    return true;
  }

  function lanzar(j, card, final) {
    const s = H().ev('magia', { carta: H().carta(j, card), condicion: card.effect });
    H().con(s, () => resolver(j, card, (m) => { s.resultado = m === null ? 'No se usó: conserva la carta' : m; final(m); }, s));
  }
  function resolver(j, card, final, suceso) {
    // Sacerdotisa de la Llama: cada magia de daño propia le devuelve LP a su dueño
    const fin = (msg) => { const n = card.dmg && msg !== null && !G.gameOver ? mons(j).filter((m) => R.ef(m.card) === 209).length : 0; final(n ? `${msg} · Sacerdotisa de la Llama: +${E().curar(j, 100 * n, H().carta(j, mons(j).find((m) => R.ef(m.card) === 209).card), 'Al usar una magia de daño')} LP` : msg); };
    const o = otro(j); const obj = E().objetivosMagia(o, card); const mas = card.dmg ? E().masDano(j) : 0;
    if (card.heal) { const a = G[j + 'LP']; const n = T().ponerLP(j, Math.max(a, Math.min(START_LP, a + card.heal)), { clase: 'curacion', bruto: card.heal }); sfx('heal'); fin(`${n} LP recuperados`); return; }
    if (card.destroyAll) {
      obj.forEach((m) => destroyPiece(o, m.r, m.c)); sfx('destroy'); const d = obj.length ? card.dmg * obj.length + mas : 0;
      T().quitarLP(o, d, { formula: calculo(card, obj.length, mas) }); fin(`${obj.length} monstruos destruidos y ${d} de daño`); return;
    }
    if (card.aoe) {
      let n = 0;
      obj.forEach((m) => {
        spawnDmgFx(m.r, m.c, card.dmg, o);
        if (card.dmg > E().resiste(G, de(m), m.r, m.c)) { destroyPiece(o, m.r, m.c); n++; } else if (card.id === 125 && de(m)) durar(m, o, 'sinAtacar', 1); // Tormenta de Arena
      });
      T().quitarLP(o, obj.length ? card.dmg * obj.length + mas : 0, { formula: calculo(card, obj.length, mas) }); sfx(n ? 'destroy' : 'spell'); fin(`${card.dmg} de daño a cada monstruo${n ? ` y ${n} destruidos` : ''}`); return;
    }
    if (card.dmg) { T().quitarLP(o, card.dmg + mas, { formula: calculo(card, 1, mas) }); sfx('spell'); fin(`${card.dmg + mas} de daño directo`); return; }
    sfx('spell', { reino: card.clan });
    const m = HACER[card.special]({ j, o, card, obj, fin, suceso });
    if (m !== undefined) fin(m);
  }

  const calculo = (card, n, mas) => `${card.dmg}${n > 1 ? ` × ${n} monstruos` : ''}${mas ? ` + ${mas} de magos aliados` : ''}`;

  // Un ataque de v contra quien tiene Escudo de Fuerza. true: bloqueado
  function bloquea(v) {
    const o = otro(v); if (!G[o + 'Fuerza']) return false;
    G[o + 'Fuerza'] = false; setBlog('🛡 ESCUDO DE FUERZA', '¡Ataque bloqueado! El atacante pierde 200 LP.', 'bb-info'); T().quitarLP(v, 200, { por: H().carta(o, CARDS.find((k) => k.special === 'forceShield')), efecto: 'Ataque bloqueado' });
    updateHUD(); if (G[v + 'LP'] <= 0) endGame(o); return true;
  }
  function finTurno(j) { devolverTerreno(); G[j + 'TailWind'] = false; G[j + 'ExtraMove'] = false; G[j + 'Marea'] = false; if (!yo(j)) G.p2Gratis = 0; G[otro(j) + 'Shield'] = false; }

  const API = { HACER, impide, lanzar, bloquea, tocar, finTurno, ultimaMagia };
  root.DAL_MAGIAS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
