/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Decisiones de la IA (juego/ia.js)
 *
 *  Funciones puras: reciben una VISTA del duelo y devuelven una decisión.
 *  No tocan el tablero ni el DOM; index.html ejecuta lo que se decide aquí.
 *
 *  Información legítima: vista() es el único lugar que lee el estado real.
 *  De las cartas boca abajo del jugador solo entrega la casilla: ni nombre,
 *  ni tipo, ni ATK/DEF, ni modo. Tampoco entrega su mano ni su mazo, solo
 *  cuántas cartas tienen. Las decisiones no pueden usar lo que no está ahí.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const R = root.DAL_REGLAS || require('./reglas.js');
  const { N, clave, dentro } = R;
  const CARDINALES = R.ORTO;
  const ATK_AVATAR = 500;
  const DEF_OCULTA = 1400; // supuesto fijo sobre una carta que no se conoce
  const LP_MAX = 4000;
  const MAX_CAMPO = 5;

  // Valor de cada trampa para la IA. Las que faltan (Niebla, Multiplicada,
  // Pacto con el Diablo, Bomba Mágica) no le dan ventaja y no las coloca.
  const VALOR_TRAMPA = {
    negate: 900, bottomless: 850, judgment: 500, pit: 700, abyss: 650, freeze: 600, web: 600, mirrorDmg: 800, thorns: 600, reflect: 650,
    blockDirect: 550, lightBarrier: 500, timeLoop: 600, mirror: 450, negate1: 500, weaken800: 550, gravityTrap: 500, masterTrap: 450,
    id51: 500, id58: 300, id147: 550, id150: 450, id151: 350, id197: 250, swapStats: 350, redirect: 300, darkVortex: 400, iceStorm: 400,
    noAtk: 350, pushBack: 350, slip: 300, slow: 250, interrupt: 400, dmgMirror: 450, quake: 300, warCry: 200, fakeTrap: 300, fieldCollapse: 250, whirlTrap: 580, roots: 580, geyser: 320, avalanche: 330, mineField: 200, echo: 200,
  };
  // Actúan desde cualquier casilla: se guardan lejos del rival
  const A_DISTANCIA = ['bottomless', 'mirrorDmg', 'thorns', 'reflect', 'blockDirect', 'lightBarrier', 'timeLoop', 'mirror', 'negate1', 'swapStats', 'redirect'];

  const dist = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);

  function vista(G, enHabitat) {
    const E = root.DAL_EFECTOS; // valores vigentes: hábitat, refuerzos y efectos de cartas a la vista
    // El tablero que la IA puede ver: sin identidad de las cartas ocultas rivales
    const { ocup, ids, terreno } = R.tablero(G, 'p2');
    const v = {
      dificultad: G.difficulty,
      noInvocar: !!G.p2NoSummon,
      yo: { lp: G.p2LP, pos: { ...G.p2Pos }, mano: G.p2Hand.slice(), mazo: (G.p2Deck || []).length, tumba: (G.p2Grave || []).slice(), escudo: !!(G.p2Shield || G.p2Fuerza), extra: (G.p2TailWind ? 1 : 0) + (G.p2ExtraMove ? 1 : 0), marea: !!G.p2Marea, mons: [], campo: G.p2Field.map((f) => ({ r: f.r, c: f.c, card: f.card })) },
      rival: { lp: G.p1LP, pos: { ...G.p1Pos }, visibles: [], ocultas: [], cartasEnMano: G.p1Hand.length, tumba: (G.p1Grave || []).slice() },
      ocup, ids, terreno,
    };
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const celda = G.board[r][c];
        const p = celda.piece;
        if (!p || p.type === 'avatar') continue;
        if (p.player === 'p2') {
          if (p.type !== 'monster') continue;
          const m = G.p2Mons.find((x) => x.r === r && x.c === c);
          if (!m) continue;
          v.yo.mons.push({
            r, c, card: p.card, mode: p.mode, oculto: !!p.facedown,
            puede: !m.acted && !p.acted && !(p.frozen > 0), lento: p.slowed > 0, movio: !!p.movio, sinAtaque: !!p.ataco || p.sinAtacar > 0,
            atk: E.valorAtk(G, p, r, c, { ataca: true, turno: 'p2' }),
          });
        } else {
          if (p.type === 'monster' && (!p.facedown || p.asomada)) {
            const atk = E.valorAtk(G, p, r, c, { ataca: true, turno: 'p1', soloVistos: true });
            v.rival.visibles.push({
              r, c, card: { ...p.card }, mode: p.mode, atk, lento: p.slowed > 0,
              // valor con el que resiste un ataque ahora, en el turno de la IA
              resiste: E.resiste(G, p, r, c, { turno: 'p2', soloVistos: true }),
              congelado: p.frozen > 0 || p.sinAtacar > 1,
            });
          } else {
            // `sabe`: tipo de una carta que un efecto le reveló este turno
            const f = G.p1Field.find((x) => x.r === r && x.c === c && x.revealed);
            v.rival.ocultas.push(f ? { r, c, sabe: f.card.type } : { r, c });
          }
        }
      }
    }
    v.enHabitat = enHabitat;
    return v;
  }

  const con = (v, ocup, ids) => ({ ocup: ocup || v.ocup, ids: ids || v.ids, terreno: v.terreno });

  // ¿Puede el monstruo visible `e` atacar esa casilla en su próximo turno?
  // Mover y atacar son acciones distintas: solo cuenta el movimiento de las
  // cartas que pueden hacer ambas cosas.
  function alcanza(t, e, celda) {
    const da = (r, c, tt, quieto) => R.ataques(tt, r, c, e.card, 'rival', { quieto }).some((x) => x.r === celda.r && x.c === celda.c);
    if (da(e.r, e.c, t, e.lento)) return true;
    if (e.lento || !R.actuaDosVeces(e.card, R.enHabitat(e.card, t.terreno[clave(e.r, e.c)]))) return false;
    return R.movimientos(t, e.r, e.c, e.card, 'rival').some((m) => {
      const oc = { ...t.ocup }; delete oc[clave(e.r, e.c)]; oc[clave(m.r, m.c)] = 'rival';
      return da(m.r, m.c, { ...t, ocup: oc }, true);
    });
  }

  // Daño que el rival VISIBLE puede hacer el próximo turno en una casilla.
  // `que`: qué habrá ahí ('avatar' o el id de un monstruo)
  function amenaza(v, celda, ocup, que) {
    const t = con(v, ocup, que === undefined ? v.ids : { ...v.ids, [clave(celda.r, celda.c)]: que });
    let total = 0; let max = 0;
    v.rival.visibles.forEach((e) => {
      if (e.congelado) return;
      if (alcanza(t, e, celda)) { total += e.atk; max = Math.max(max, e.atk); }
    });
    return { total, max };
  }

  function costoAmenaza(v, celda, ocup) {
    const t = amenaza(v, celda, ocup, 'avatar').total;
    const ocultasCerca = v.rival.ocultas.filter((o) => dist(o, celda) === 1).length;
    return (t >= v.yo.lp ? 100000 : 0) + t * 2 + ocultasCerca * 150;
  }

  // Casillas legales para colocar: junto al avatar, luego radio 2, luego cualquiera (igual que el jugador)
  function casillasColocar(v) {
    const { r, c } = v.yo.pos;
    const libre = (nr, nc) => dentro(nr, nc) && !v.ocup[clave(nr, nc)];
    const lista = (f) => { const o = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (f(Math.max(Math.abs(i - r), Math.abs(j - c))) && libre(i, j)) o.push({ r: i, c: j }); return o; };
    for (const f of [(d) => d === 1, (d) => d === 2, () => true]) { const o = lista(f); if (o.length) return o; }
    return [];
  }

  // Cuánto protege una casilla: cercanía al avatar propio en la dirección del peligro
  function valorGuardia(v, celda) {
    const peligros = v.rival.visibles.concat(v.rival.ocultas, [v.rival.pos]);
    const p = peligros.sort((a, b) => dist(a, v.yo.pos) - dist(b, v.yo.pos))[0];
    return dist(v.yo.pos, p) - dist(celda, p);
  }

  // ── Avatar: atacar, retirarse o acompañar ─────────────────────────
  function decidirAvatar(v) {
    const { pos, lp } = v.yo;
    const opciones = [{ tipo: 'quieto', r: pos.r, c: pos.c }];
    CARDINALES.forEach(([dr, dc]) => {
      const r = pos.r + dr; const c = pos.c + dc;
      if (!dentro(r, c)) return;
      if (!v.ocup[clave(r, c)]) opciones.push({ tipo: 'mover', r, c });
      else if (v.rival.pos.r === r && v.rival.pos.c === c) opciones.push({ tipo: 'atacar', r, c, bono: v.rival.lp <= ATK_AVATAR ? 1e6 : 700 });
      else {
        const e = v.rival.visibles.find((x) => x.r === r && x.c === c);
        if (e && ATK_AVATAR > e.resiste) opciones.push({ tipo: 'atacar', r, c, avanza: true, bono: 500 });
      }
    });
    const ideal = lp <= LP_MAX / 2 ? 6 : 4; // con pocos LP se mantiene lejos
    const puntuar = (o) => {
      const fin = o.tipo === 'atacar' && !o.avanza ? pos : { r: o.r, c: o.c };
      const oc = { ...v.ocup }; delete oc[clave(pos.r, pos.c)]; oc[clave(fin.r, fin.c)] = 'yo';
      const cercania = Math.min(6, ...v.rival.visibles.concat(v.rival.ocultas).map((e) => dist(e, fin)));
      const guardias = v.yo.mons.filter((m) => dist(m, fin) <= 2).length;
      return (o.bono || 0) - costoAmenaza(v, fin, oc) - Math.abs(dist(fin, v.rival.pos) - ideal) * 20
        + (lp <= LP_MAX / 2 ? cercania * 40 : cercania * 5) + guardias * 25;
    };
    return mejor(opciones, puntuar);
  }

  function mejor(lista, f) {
    let b = null; let s = -Infinity;
    lista.forEach((x) => { const p = f(x); if (p > s) { s = p; b = x; } });
    return b;
  }

  // ── Magias ────────────────────────────────────────────────────────
  // Cuándo conviene cada una. En Fácil la IA solo usa las más sencillas; en
  // Normal deja las tácticas; en Difícil las usa todas.
  const FACILES = ['draw', 'draw2', 'luckyDraw', 'revive', 'shield', 'catapult', 'discard', 'noSummon'];
  const TACTICAS = ['tide', 'stealPower', 'crystalize', 'bloodPact', 'swapLP', 'returnAll', 'teleport', 'tailwind', 'extraMove', 'whirlwind', 'soulMirror', 'changeTerrain', 'alertReveal', 'revealTraps', 'forceShield', 'massSummon', 'weaken', 'paralyze'];
  const sabe = (v, s) => (v.dificultad === 'easy' ? FACILES.includes(s) : v.dificultad === 'hard' || !TACTICAS.includes(s));
  const muertos = (v) => v.yo.tumba.filter((c) => c.type === 'monster');
  const amenazan = (v) => v.rival.visibles.filter((e) => !e.congelado && alcanza(con(v), e, v.yo.pos));
  const tope = (v) => Math.max(0, ...v.rival.visibles.map((e) => e.atk));
  // Con `n` ATK más, el más fuerte gana un combate que ahora pierde, o golpea al avatar
  const remata = (v, n) => { const m = fuerte(v); return !!m && m.puede && objetivos(v, m).some((o) => o.tipo === 'avatar' || (o.tipo === 'visible' && m.atk <= o.e.resiste && m.atk + n > o.e.resiste)); };
  const clan = (v, h) => v.yo.mons.filter((m) => m.card.habitat === h);
  const ganaCon = (v, l, n) => l.some((m) => m.puede && objetivos(v, m).some((o) => o.tipo === 'avatar' || (o.tipo === 'visible' && m.atk <= o.e.resiste && m.atk + n > o.e.resiste)));
  const USO = {
    tide: (v) => !v.yo.marea && clan(v, 'ocean').filter((m) => m.puede && dist(m, v.rival.pos) > 2).length >= 1,
    fury: (v) => ganaCon(v, clan(v, 'volcano'), 300), sap: (v) => { const n = Math.min(600, 150 * clan(v, 'forest').length); return n >= 300 && LP_MAX - v.yo.lp >= n; },
    bastion: (v) => { const l = clan(v, 'mountain').filter((m) => !m.oculto); return l.length >= 2 || ganaCon(v, l, 200); },
    double: (v) => remata(v, fuerte(v) ? fuerte(v).card.atk : 0), powerPotion: (v) => remata(v, 600), stealPower: (v) => remata(v, 1600),
    weaken: (v) => { const t = v.rival.visibles.slice().sort((a, b) => b.card.atk - a.card.atk)[0]; return !!t && t.mode === 'atk' && v.yo.mons.some((m) => m.puede && m.atk <= t.resiste && m.atk > t.resiste - 500 && objetivos(v, m).some((o) => o.e === t)); },
    catapult: (v) => { const m = fuerte(v); return !!m && (m.card.atk >= 1600 || v.rival.lp <= m.card.atk / 2); },
    revive: (v) => v.yo.mons.length < MAX_CAMPO && muertos(v).some((c) => c.atk >= 1300), revive3: (v) => v.yo.mons.length <= MAX_CAMPO - 2 && muertos(v).length >= 2,
    shield: (v, p) => p > 0 && !v.yo.escudo, forceShield: (v, p) => p > 0 && !v.yo.escudo, noSummon: (v) => v.rival.cartasEnMano > 0,
    draw: (v) => v.yo.mazo > 3, draw2: (v) => v.yo.mazo > 4 && v.yo.mano.length < 7, luckyDraw: (v) => v.yo.mazo > 3, discard: (v) => v.rival.cartasEnMano > 0,
    massSummon: (v) => !v.noInvocar && v.yo.mons.length <= MAX_CAMPO - 3 && v.yo.mano.filter((c) => c.type === 'monster' && c.lv <= 3).length >= 2,
    revealTraps: (v) => v.rival.ocultas.length >= 2, alertReveal: (v) => v.rival.ocultas.length >= 2,
    defBarrier: (v) => v.rival.ocultas.length > 0 && v.yo.mons.filter((m) => m.mode === 'def').length >= 2,
    paralyze: (v) => amenazan(v).length > 0, whirlwind: (v) => amenazan(v).length > 0, crystalize: (v) => tope(v) >= 1800,
    bloodPact: (v) => v.yo.lp > 2200 && tope(v) >= 2200, swapLP: (v) => v.rival.lp - v.yo.lp >= 1000,
    returnAll: (v) => { const s = (l) => l.reduce((a, m) => a + m.card.atk, 0); return s(v.rival.visibles) > s(v.yo.mons) + 2000; },
    changeTerrain: (v) => v.yo.mons.filter((m) => !v.enHabitat(m.card, v.terreno[clave(m.r, m.c)])).length >= 2,
    extraMove: (v) => !v.yo.extra && v.yo.mons.some((m) => m.puede && m.mode === 'atk' && dist(m, v.rival.pos) > 2), tailwind: (v) => !v.yo.extra && v.yo.mons.filter((m) => m.puede && dist(m, v.rival.pos) > 2).length >= 2,
    teleport: (v) => destinoTeletransporte(v),
    soulMirror: (v) => { const u = v.rival.tumba.filter((c) => c.type === 'spell' && c.special !== 'soulMirror').pop(); return !!u && convieneMagia(v, u); },
  };
  // Lleva al más fuerte que pueda actuar junto al avatar rival, si no queda al alcance de algo peor
  function destinoTeletransporte(v) {
    const m = v.yo.mons.filter((x) => x.puede && x.mode === 'atk').sort((a, b) => b.atk - a.atk)[0];
    if (!m || dist(m, v.rival.pos) <= 2) return null;
    const l = CARDINALES.map(([a, b]) => ({ r: v.rival.pos.r + a, c: v.rival.pos.c + b })).filter((x) => dentro(x.r, x.c) && !v.ocup[clave(x.r, x.c)]);
    return l.length ? { de: { r: m.r, c: m.c }, ...mejor(l, (x) => -amenaza(v, x).max) } : null;
  }
  function convieneMagia(v, card) {
    const enPeligro = amenaza(v, v.yo.pos).total;
    if (card.type !== 'spell') return false;
    if (card.heal) return LP_MAX - v.yo.lp >= card.heal && (v.yo.lp <= 2200 || enPeligro >= v.yo.lp);
    if (card.destroyAll) return v.rival.visibles.length >= 2;
    if (card.aoe && card.dmg) return v.rival.visibles.length >= 2;
    if (card.dmg) return v.rival.lp <= card.dmg || v.dificultad !== 'easy';
    if (card.special === 'destroy1') {
      return v.rival.visibles.some((e) => e.atk >= 1800 || alcanza(con(v), e, v.yo.pos));
    }
    const f = USO[card.special]; // los cementerios son públicos; del rival solo se miran las cartas visibles
    return !!f && sabe(v, card.special) && !!f(v, enPeligro);
  }
  const fuerte = (v) => v.yo.mons.slice().sort((a, b) => b.card.atk - a.card.atk)[0];

  // Devuelve { card, desde:'mano'|'campo', r, c } o null
  function decidirMagia(v) {
    const c = v.yo.mano.find((x) => convieneMagia(v, x));
    if (c) return { card: c, desde: 'mano' };
    const f = v.yo.campo.find((x) => convieneMagia(v, x.card));
    return f ? { card: f.card, desde: 'campo', r: f.r, c: f.c } : null;
  }

  // ── Invocación ────────────────────────────────────────────────────
  function decidirInvocacion(v, sacrificios) {
    if (v.noInvocar) return null;
    const porValor = v.yo.mons.slice().sort((a, b) => Math.max(a.card.atk, a.card.def) - Math.max(b.card.atk, b.card.def));
    const cands = v.yo.mano.filter((c) => c.type === 'monster').map((card) => {
      const n = sacrificios(card);
      if (porValor.length < n || porValor.length - n >= MAX_CAMPO) return null;
      const sac = porValor.slice(0, n);
      const coste = sac.reduce((s, m) => s + Math.max(m.card.atk, m.card.def), 0) * (v.dificultad === 'easy' ? 0.4 : 0.6);
      return { card, sac, neto: Math.max(card.atk, card.def) - coste };
    }).filter((x) => x && (x.neto > 0 || !x.sac.length));
    const el = mejor(cands, (x) => x.neto);
    if (!el) return null;
    const { card, sac } = el;
    // Las casillas de los sacrificados quedan libres antes de colocar
    const w = { ...v, ocup: { ...v.ocup } };
    sac.forEach((m) => delete w.ocup[clave(m.r, m.c)]);
    const enemigoFuerte = Math.max(0, ...v.rival.visibles.map((e) => e.atk));
    const defiende = card.def > card.atk || (card.atk < enemigoFuerte && card.def >= card.atk * 0.8) || (v.yo.lp <= 1500 && !sac.length);
    const celda = mejor(casillasColocar(w), (x) => {
      const oc = { ...w.ocup, [clave(x.r, x.c)]: 'yo' };
      const hab = v.enHabitat(card, v.terreno[clave(x.r, x.c)]) ? 220 : 0;
      const riesgo = amenaza(w, x, oc, R.ef(card)).max > (defiende ? card.def : card.atk) ? 350 : 0;
      return hab + valorGuardia(v, x) * 90 - riesgo - costoAmenaza(w, v.yo.pos, oc) * 0.5;
    });
    return celda ? { card, sac: sac.map((m) => ({ r: m.r, c: m.c })), modo: defiende ? 'def' : 'atk', r: celda.r, c: celda.c } : null;
  }

  // ── Trampas y señuelos ────────────────────────────────────────────
  const trampaUtil = (c) => c.type === 'trap' && valorTrampa(c) > 0;
  function valorTrampa(c) { return VALOR_TRAMPA[c.special || 'id' + c.id] || 0; }

  function decidirCampo(v) {
    if (v.yo.campo.length >= MAX_CAMPO) return [];
    const celdas = casillasColocar(v).sort((a, b) => valorGuardia(v, b) - valorGuardia(v, a));
    const out = [];
    const trampa = v.yo.mano.filter(trampaUtil).sort((a, b) => valorTrampa(b) - valorTrampa(a))[0];
    if (trampa && celdas.length > 1) out.push({ card: trampa, uso: 'trampa', ...(A_DISTANCIA.includes(trampa.special) ? celdas.pop() : celdas.splice(Math.max(0, trampa.clan ? celdas.slice(0, 4).findIndex((x) => v.terreno[clave(x.r, x.c)].id === trampa.clan) : 0), 1)[0]) }); // la de un reino, sobre su terreno
    // Señuelo: una magia que ahora no sirve se coloca boca abajo como falsa trampa
    const senuelos = v.yo.campo.filter((f) => f.card.type === 'spell').length;
    if (v.dificultad !== 'easy' && senuelos < 2 && v.yo.campo.length + out.length < MAX_CAMPO && celdas.length > 1) {
      const s = v.yo.mano.find((c) => c.type === 'spell' && !convieneMagia(v, c) && !(c.dmg && !c.aoe));
      if (s) out.push({ card: s, uso: 'senuelo', ...celdas.shift() });
    }
    return out;
  }

  // ── Monstruos ─────────────────────────────────────────────────────
  // Fuerza de m y resistencia de e entre sí (Cazador de Dragones dobla ante dragones)
  function duelo(m, e) {
    const caza = (a, b) => R.ef(a) === 169 && b.monType === 'dragon';
    if (caza(m.card, e.card)) return [e.card.lv <= 6 ? 1e5 : m.atk * 2, e.resiste];
    if (caza(e.card, m.card)) return [m.atk, m.card.lv <= 6 ? 1e5 : e.resiste * 2];
    return [m.atk, e.resiste];
  }
  function objetivos(v, m) {
    if (m.sinAtaque) return [];
    return R.ataques(con(v), m.r, m.c, m.card, 'yo', { quieto: m.lento || m.movio })
      .map((x) => {
        if (v.rival.pos.r === x.r && v.rival.pos.c === x.c) return { ...x, tipo: 'avatar' };
        const e = v.rival.visibles.find((y) => y.r === x.r && y.c === x.c);
        return e ? { ...x, tipo: 'visible', e } : { ...x, tipo: 'oculta', sabe: (v.rival.ocultas.find((y) => y.r === x.r && y.c === x.c) || {}).sabe };
      });
  }

  // azar (0-1): cuántas veces toma su segunda mejor opción según la dificultad
  const ERROR = { easy: 0.7, medium: 0.45, hard: 0 };
  function decidirMonstruo(v, m, azar = 1) {
    if (!m || !m.puede) return null;
    const peligroAvatar = costoAmenaza(v, v.yo.pos);
    const valor = Math.max(m.card.atk, m.card.def);
    const ops = [];
    const roces = (k) => k.reduce((s, p) => s + v.rival.ocultas.filter((o) => o.sabe !== 'spell' && dist(o, p) === 1).length, 0);
    objetivos(v, m).forEach((o) => {
      let p;
      if (o.tipo === 'avatar') p = m.atk >= v.rival.lp ? 1e7 : 900 + m.atk;
      else if (o.tipo === 'visible') {
        const amenazaAvatar = !o.e.congelado && alcanza(con(v), o.e, v.yo.pos);
        const [mio, suyo] = duelo(m, o.e);
        if (mio > suyo) p = 500 + o.e.atk * 0.6 + (amenazaAvatar ? 2500 : 0);
        else if (mio === suyo) p = o.e.atk - valor + (amenazaAvatar ? 2000 : 0);
        else p = m.atk - Math.min(suyo, 9999) - valor;
      } else p = (m.atk - DEF_OCULTA) * 0.5 + (dist(o, v.yo.pos) <= 1 ? 250 : 0) + (o.sabe === 'spell' ? 300 : o.sabe === 'trap' ? -400 : 0);
      // Entre rutas al mismo objetivo, la que roza menos cartas ocultas
      const camino = o.caminos && mejor(o.caminos, (k) => -roces(k.slice(0, -1)));
      ops.push({ tipo: 'atacar', r: o.r, c: o.c, camino, p });
    });

    const vencibles = v.rival.visibles.filter((e) => { const [x, y] = duelo(m, e); return x > y; });
    const cerca = vencibles.sort((a, b) => dist(a, m) - dist(b, m))[0];
    const meta = cerca && dist(cerca, m) < dist(v.rival.pos, m) ? cerca : v.rival.pos;
    // Con pocos LP se quedan de guardia los dos más cercanos al avatar; el
    // resto sale a presionar. Quedarse quieto cuando va perdiendo no ayuda.
    const perdiendo = v.yo.lp <= 1200 || v.rival.lp - v.yo.lp >= 1000;
    const guardias = v.yo.mons.slice().sort((a, b) => dist(a, v.yo.pos) - dist(b, v.yo.pos)).slice(0, 2);
    // Solo hay de quién defenderse si un rival visible está a 4 casillas o
    // una carta oculta a 2; si no, también los guardianes avanzan.
    const acecho = v.rival.visibles.some((e) => !e.congelado && dist(e, v.yo.pos) <= 4) || v.rival.ocultas.some((o) => dist(o, v.yo.pos) <= 2);
    const defensor = acecho && (m.card.def > m.card.atk || (v.yo.lp <= 1200 && guardias.some((g) => g.r === m.r && g.c === m.c)));
    const celdas = [{ r: m.r, c: m.c, quieto: true, roce: 0 }]
      .concat(R.movimientos(con(v), m.r, m.c, m.card, 'yo', { quieto: m.lento || m.movio, extra: v.yo.extra + (v.yo.marea && m.card.habitat === 'ocean' ? 1 : 0) }).map((x) => {
        // Entre rutas iguales, la que roza menos cartas ocultas
        const camino = mejor(x.caminos, (k) => -roces(k));
        return { r: x.r, c: x.c, camino, dos: x.revela, roce: roces(camino) };
      }));
    celdas.forEach((x) => {
      const oc = { ...v.ocup }; delete oc[clave(m.r, m.c)]; oc[clave(x.r, x.c)] = 'yo';
      const golpe = amenaza(v, x, oc, R.ef(m.card)).max;
      const aguante = Math.max(m.card.def, m.mode === 'atk' ? m.card.atk : 0);
      let p = (peligroAvatar - costoAmenaza(v, v.yo.pos, oc)) * 0.8; // cortar el paso hacia el avatar
      if (golpe > aguante) p -= 500 + valor * 0.2; // retirarse de quien lo destruiría
      p -= dist(x, meta) * (defensor ? 5 : 60);
      if (defensor) p += valorGuardia(v, x) * 25 - Math.max(0, dist(x, v.yo.pos) - 1) * 80;
      if (x.quieto && perdiendo && peligroAvatar < 100000) p -= defensor ? 30 : 90;
      p -= x.roce * (v.dificultad === 'easy' ? 0 : 35); // cada carta oculta puede ser una trampa
      if (m.oculto && x.dos) p -= 120; // avanzar 2 casillas lo revela
      if (v.enHabitat(m.card, v.terreno[clave(x.r, x.c)])) p += 40;
      ops.push({ tipo: x.quieto ? 'quieto' : 'mover', r: x.r, c: x.c, dos: x.dos, camino: x.camino, p, golpe });
    });
    const ordenadas = ops.sort((a, b) => b.p - a.p);
    const el = azar < (ERROR[v.dificultad] || 0) && ordenadas[1] ? ordenadas[1] : ordenadas[0];
    if (el.tipo !== 'atacar') {
      // Postura al terminar: defensa si ahí lo pueden destruir en ataque y su DEF es mejor
      el.modo = m.oculto ? 'def' : (el.golpe >= m.card.atk && m.card.def > m.card.atk) ? 'def' : 'atk';
    }
    return el;
  }

  const API = { vista, amenaza, objetivos, casillasColocar, decidirAvatar, decidirMagia, convieneMagia, destinoTeletransporte, decidirInvocacion, decidirCampo, decidirMonstruo, trampaUtil };
  root.DAL_IA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
