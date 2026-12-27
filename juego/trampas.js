/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Trampas (juego/trampas.js · orden 20261224-915)
 *
 *  Cada trampa hace lo que dice su carta, igual para el jugador y la IA.
 *  Usa el estado y las funciones del motor (index.html). Convenciones:
 *    o = dueño de la trampa · v = quien la activa (su rival)
 *  CUÁNDO se activa cada una (campo `en`):
 *    cerca    un MONSTRUO rival entra o pasa por una de las 4 casillas contiguas
 *             (arriba, abajo, izquierda, derecha; nunca en diagonal), o la ataca.
 *             También si ataca a una carta que está en una de esas 4 casillas:
 *             se activa antes del combate, aunque el atacante no la ocupe.
 *    ataque   un monstruo rival ataca, desde cualquier lugar del tablero
 *    directo  un monstruo rival ataca al avatar del dueño
 *    magia    el rival activa una magia (`tambienTrampa`: o una trampa)
 *    dano     el avatar del dueño recibe daño en combate
 *    muerte   un ataque rival destruye un monstruo del dueño
 *             `para: 1` = además interrumpe los pasos que le quedaban
 *    nunca    solo tiene efecto al ser destruida (Bomba Mágica)
 *  Daño a un monstruo: igual que Lluvia de Flechas; su dueño pierde esos LP y
 *  el monstruo se destruye si el daño supera el valor con el que resiste.
 *  Una trampa cuya condición no se cumple no se gasta.
 *  ACCIÓN: un movimiento o un ataque completo (pasos, combate y avance). Solo
 *  actúan las trampas que ya estaban al empezar, así una copia recién creada no
 *  vuelve a golpear en la misma acción. `frena` anula el ataque; reducir ATK,
 *  subir DEF o quitar LP no lo anulan: el combate sigue con los valores nuevos.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const CARD4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const otro = (j) => (j === 'p1' ? 'p2' : 'p1');
  const ef = (card) => card.ef || card.id; // efecto vigente (Espectro del Caos)
  const mons = (j) => G[j + 'Mons'];
  const campo = (j) => G[j + 'Field'];
  const en = (r, c) => (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE ? G.board[r][c] : null);
  const pieza = (r, c) => { const x = en(r, c); return x && x.piece; };
  const monDe = (p, r, c) => mons(p.player).find((m) => m.r === r && m.c === c);
  const vecinas = (r, c) => CARD4.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => en(a, b));
  const libres = (r, c) => vecinas(r, c).filter(([a, b]) => !pieza(a, b));
  const H = () => root.DAL_HISTORIAL;
  const est = () => (G.trampas = G.trampas || { sinMover: {}, anulado: {}, espejo: {}, niebla: {}, ultima: {}, temporales: [] });
  const clave = (card) => (card.special || 'id' + card.id);

  // ── LP ──────────────────────────────────────────────────────────────
  // Único lugar del juego que escribe LP durante un duelo: así cada cambio queda
  // una sola vez en el historial. info: { clase, por, efecto, formula, bruto }
  function ponerLP(j, valor, info) {
    const antes = G[j + 'LP'];
    G[j + 'LP'] = valor;
    H().lp(j, antes, valor, info);
    return valor - antes;
  }
  // Todo daño pasa por aquí: es el que otras cartas pueden devolver.
  // op: { combate, rebote, r, c } y, para el historial, { clase, por, efecto, formula }
  function quitarLP(j, n, op = {}) {
    if (!(n > 0)) return 0;
    const e = est();
    if (!op.rebote && e.espejo[j]) {
      const por = e.espejo[j]; e.espejo[j] = false;
      H().ev('efecto', { texto: `Espejo de Daño evita ${n} de daño y lo devuelve`, carta: por });
      setBlog('🪞 ESPEJO DE DAÑO', `¡${n} de daño devueltos a quien los causó!`, 'bb-trap');
      quitarLP(otro(j), n, { rebote: true, clase: 'reflejado', por, formula: `${n} de daño devuelto` });
      return 0;
    }
    ponerLP(j, Math.max(0, G[j + 'LP'] - n), { clase: op.clase || (op.combate ? 'combate' : 'efecto'), por: op.por, efecto: op.efecto, formula: op.formula, bruto: n });
    const p = op.r === undefined ? G[j + 'Pos'] : op;
    spawnDmgFx(p.r, p.c, n, j);
    // Si este golpe ya dejó a j en 0, el duelo terminó: su trampa no responde
    if (op.combate && !op.rebote && G[j + 'LP'] > 0) {
      const f = campo(j).find((x) => x.card.special === 'reflect');
      const s = f && puede(j) && H().ev('trampa', { carta: H().carta(j, f.card, f.r, f.c), condicion: f.card.effect });
      if (s && H().con(s, () => consumir(f, j, 'Devuelve el daño del combate'))) {
        H().con(s, () => quitarLP(otro(j), n, { rebote: true, clase: 'reflejado', formula: `${n} de daño recibido` }));
        setBlog('🔄 CONTRAGOLPE', `¡${n} de daño también para el rival!`, 'bb-trap');
      }
    }
    return n;
  }
  // Centinela de Pradera junto al avatar: no recibe daño de trampas
  function danoTrampa(v, n) {
    const a = G[v + 'Pos'];
    if (mons(v).some((m) => ef(m.card) === 113 && Math.abs(m.r - a.r) + Math.abs(m.c - a.c) === 1)) return 0;
    return quitarLP(v, n);
  }

  // ── Inmunidades escritas en las cartas ──────────────────────────────
  function inmune(p, r, c, card) {
    if (!p || p.type !== 'monster') return false;
    if (ef(p.card) === 5) return true; // Señor del Vacío
    if (p.mode === 'def' && G[p.player + 'DefBarrier'] > 0) return true; // Barrera de Energía
    if (card && card.dmg) {
      if (ef(p.card) === 92 && card.dmg < 400) return true; // Autómata de Guerra
      if (ef(p.card) === 110 && card.dmg < 300 && en(r, c).terrain.id === 'ocean') return true; // Tritón Joven
    }
    return false;
  }
  const afectables = (j, card) => mons(j).filter((m) => { const p = pieza(m.r, m.c); return p && p.type === 'monster' && !inmune(p, m.r, m.c, card); });

  function destruir(r, c, card) {
    const p = pieza(r, c);
    if (!p || p.type === 'avatar' || inmune(p, r, c, card)) return false;
    if (p.type === 'monster' && ef(p.card) === 65) return false; // Leviatán Eterno
    destroyPiece(p.player, r, c); sfx('destroy');
    return true;
  }
  function danar(r, c, n, card) {
    const p = pieza(r, c);
    if (!p || p.type !== 'monster' || inmune(p, r, c, card)) return;
    const resiste = p.mode === 'atk' ? p.card.atk : p.card.def;
    danoTrampa(p.player, n);
    if (n > resiste) destruir(r, c, card);
  }
  // Cambia ATK/DEF. Con `vence` se revierte al terminar ese turno.
  function cambiar(p, m, dato, delta, vence) {
    new Set([p && p.card, m && m.card].filter(Boolean)).forEach((card) => {
      const antes = card[dato];
      card[dato] = Math.max(0, antes + delta);
      if (vence) est().temporales.push({ card, dato, delta: card[dato] - antes, ...vence });
    });
  }
  // turnos = próximos turnos propios que pierde, además de lo que queda del actual
  function inmovilizar(p, m, turnos) { p.acted = true; if (m) m.acted = true; if (turnos) { p.frozen = Math.max(p.frozen || 0, turnos + 1); p.frozenEn = G.turnNum; } }
  function ponerCopia(o, card, r, c) {
    if (campo(o).length >= MAX_MONSTERS) return false;
    const k = { ...card };
    G.board[r][c].piece = makeFacedownPiece(o, k);
    campo(o).push({ card: k, r, c, revealed: false });
    return true;
  }
  function trasladar(p, m, r, c) { G.board[m.r][m.c].piece = null; G.board[r][c].piece = p; m.r = r; m.c = c; }

  // ── Efectos ─────────────────────────────────────────────────────────
  // x = { card, o, v, r, c (trampa), p, m, pr, pc (quien la activa) }
  // `monstruo`: solo la activa un monstruo. `hacer` devuelve el mensaje.
  // `frena`: el ataque o la acción en curso no continúa.
  const quieta = (x) => root.DAL_EFECTOS.firme(x.p, x.pr, x.pc);
  // Trampas de un reino: hacen más si están sobre su terreno
  const enCasa = (x) => en(x.r, x.c).terrain.id === x.card.clan;
  const atrapar = (txt) => (x) => { const n = enCasa(x) ? 2 : 1; inmovilizar(x.p, x.m, n); return `¡${txt} ${n} ${n === 1 ? 'turno' : 'turnos'}!`; };
  const T = {
    whirlTrap: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: atrapar('congelado') },
    roots: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: atrapar('atrapado') },
    geyser: { en: 'cerca', monstruo: 1, hacer: (x) => { const n = enCasa(x) ? 400 : 200; danar(x.pr, x.pc, n, { ...x.card, dmg: n }); return `¡${n} de daño al monstruo!`; } },
    avalanche: { en: 'cerca', monstruo: 1, hacer: (x) => { cambiar(x.p, x.m, 'atk', -300); if (enCasa(x)) x.detiene = true; return enCasa(x) ? `¡pierde 300 ATK! ${T.pushBack.hacer(x)}` : `¡${x.p.card.name} pierde 300 ATK!`; } },
    negate: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => (destruir(x.pr, x.pc, x.card) ? '¡monstruo destruido!' : 'el monstruo resiste, pero su acción se detiene') },
    noAtk: { en: 'cerca', monstruo: 1, frena: 1, hacer: (x) => { inmovilizar(x.p, x.m, 0); return '¡no puede atacar este turno!'; } },
    freeze: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => { const n = x.card.restaAtk || 0; if (n) cambiar(x.p, x.m, 'atk', -n); inmovilizar(x.p, x.m, 2); return `¡${n ? `pierde ${n} ATK y queda ` : ''}congelado 2 turnos!`; } },
    web: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => { inmovilizar(x.p, x.m, 2); return '¡atrapado 2 turnos!'; } },
    abyss: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => { inmovilizar(x.p, x.m, 3); return '¡encadenado 3 turnos!'; } },
    slow: { en: 'cerca', monstruo: 1, hacer: (x) => { x.p.slowed = 2; x.p.slowedEn = G.turnNum; return '¡no podrá moverse en su próximo turno!'; } },
    weaken800: { en: 'cerca', monstruo: 1, hacer: (x) => { cambiar(x.p, x.m, 'atk', -800); return `¡${x.p.card.name} pierde 800 ATK!`; } },
    gravityTrap: { en: 'cerca', monstruo: 1, hacer: (x) => { cambiar(x.p, x.m, 'atk', -500); cambiar(x.p, x.m, 'def', -500); return `¡${x.p.card.name} pierde 500 ATK y 500 DEF!`; } },
    id51: { en: 'cerca', monstruo: 1, hacer: (x) => `¡${danoTrampa(x.v, 500)} LP perdidos!` },
    id58: { en: 'cerca', monstruo: 1, hacer: (x) => { danar(x.pr, x.pc, 300, x.card); return '¡300 de daño al monstruo!'; } },
    id151: { en: 'cerca', monstruo: 1, frena: 1, hacer: (x) => { inmovilizar(x.p, x.m, 0); danar(x.pr, x.pc, 200, x.card); return '¡200 de daño y no puede atacar este turno!'; } },
    id147: { en: 'cerca', hacer: (x) => { danoTrampa(x.v, 400); cercanas(x).forEach(([r, c]) => { const p = pieza(r, c); if (p && p.player === x.v) danar(r, c, 200, x.card); }); return '¡400 de daño y 200 a cada monstruo contiguo!'; } },
    id150: { en: 'cerca', hacer: (x) => `¡${danoTrampa(x.v, mons(x.v).length >= 2 ? 600 : 300)} LP perdidos!` },
    id197: { en: 'cerca', si: (x) => cercanas(x).some(([r, c]) => { const p = pieza(r, c); return p && p.type === 'monster' && p.player === x.v; }), hacer: (x) => { cercanas(x).forEach(([r, c]) => danar(r, c, 150, x.card)); return '¡150 de daño a los monstruos contiguos!'; } },
    id55: { en: 'nunca' },
    quake: { en: 'cerca', si: (x) => afectables(x.v, x.card).length > 0, hacer: (x) => { afectables(x.v, x.card).forEach((m) => cambiar(pieza(m.r, m.c), m, 'def', -m.card.def, { j: x.o, n: 1 })); return '¡DEF rival a 0 hasta el fin del próximo turno del dueño!'; } },
    judgment: { en: 'cerca', si: (x) => mons(x.v).length >= 3, hacer: (x) => { const n = afectables(x.v, x.card).slice().filter((m) => destruir(m.r, m.c, x.card)).length; danoTrampa(x.v, 400 * n); return `¡${n} monstruos destruidos y ${400 * n} de daño!`; } },
    mineField: { en: 'cerca', hacer: (x) => { const b = CARDS.find((k) => k.id === 55); const n = libres(x.r, x.c).slice(0, 2).filter(([r, c]) => ponerCopia(x.o, b, r, c)).length; return `¡${n} Bombas Mágicas colocadas!`; } },
    multiTrap: { en: 'cerca', hacer: (x) => { const l = libres(x.r, x.c)[0]; return l && ponerCopia(x.o, x.card, l[0], l[1]) ? '¡aparece una copia en una casilla contigua!' : 'sin espacio para la copia'; } },
    darkVortex: { en: 'cerca', para: 1, si: (x) => afectables(x.v, x.card).length > 0, frena: 1, hacer: (x) => { afectables(x.v, x.card).forEach((m) => { const p = pieza(m.r, m.c); ponerEnDefensa(p); m.mode = 'def'; inmovilizar(p, m, 0); }); return '¡monstruos rivales en Defensa y sin acción este turno!'; } },
    iceStorm: { en: 'cerca', si: (x) => contiguosDe(x).length > 0, hacer: (x) => { const l = contiguosDe(x); l.forEach(([r, c]) => { const p = pieza(r, c); inmovilizar(p, monDe(p, r, c), 1); }); return `¡${l.length} congelados 1 turno!`; } },
    pushBack: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => { const d = x.previo || x; const r = x.pr + Math.sign(x.pr - d.r); const c = x.pc + Math.sign(x.pc - d.c); const ok = x.m && !quieta(x) && en(r, c) && !pieza(r, c); if (ok) trasladar(x.p, x.m, r, c); inmovilizar(x.p, x.m, 0); return ok ? '¡retrocede 1 casilla!' : '¡queda detenido!'; } },
    slip: { en: 'cerca', para: 1, monstruo: 1, frena: 1, hacer: (x) => { const l = libres(x.pr, x.pc); if (x.m && l.length && !quieta(x)) { const [r, c] = l[Math.floor(Math.random() * l.length)]; trasladar(x.p, x.m, r, c); } inmovilizar(x.p, x.m, 0); return '¡resbala y no puede atacar este turno!'; } },
    pit: { en: 'cerca', monstruo: 1, frena: 1, si: (x) => !quieta(x), hacer: (x) => { G.board[x.pr][x.pc].piece = null; G[x.v + 'Mons'] = mons(x.v).filter((m) => m !== x.m); G[x.v + 'Hand'].push(x.p.card); return `¡${x.p.card.name} vuelve a la mano de su dueño!`; } },
    fieldCollapse: { en: 'cerca', hacer: (x) => { let n = 0; vecinas(x.r, x.c).forEach(([r, c]) => { if (destruir(r, c, x.card)) n++; }); return `¡${n} cartas contiguas destruidas!`; } },
    warCry: { en: 'cerca', si: (x) => mons(x.o).length > 0, hacer: (x) => { mons(x.o).forEach((m) => cambiar(pieza(m.r, m.c), m, 'atk', 200, { j: G.turn, n: 1 })); return '¡+200 ATK a los monstruos del dueño este turno!'; } },
    fakeTrap: { en: 'cerca', para: 1, frena: 1, hacer: (x) => { est().sinMover[x.v] = 'ahora'; mons(x.v).forEach((m) => inmovilizar(pieza(m.r, m.c), m, 0)); return '¡era falsa! Pero el rival pierde su movimiento de este turno'; } },
    interrupt: { en: 'cerca', hacer: (x) => { est().sinMover[x.v] = est().sinMover[x.v] || 'proximo'; return '¡el rival no moverá monstruos en su próximo turno!'; } },
    masterTrap: { en: 'cerca', hacer: (x) => { est().anulado[x.v] = G.turn === x.v ? 2 : 1; return '¡magias y trampas rivales anuladas hasta el fin de su próximo turno!'; } },
    dmgMirror: { en: 'cerca', hacer: (x) => { est().espejo[x.o] = H().carta(x.o, x.card); return '¡el próximo daño se devolverá!'; } },
    fog: { en: 'cerca', hacer: (x) => { campo(x.o).forEach((f) => { f.revealed = false; }); est().niebla[x.o] = G.turn === x.v ? 2 : 1; return '¡las cartas boca abajo no se pueden revelar!'; } },
    echo: { en: 'cerca', si: (x) => { const k = est().ultima[x.o]; return !!k && sirve({ ...x, card: k }); }, hacer: (x) => { const k = est().ultima[x.o]; const d = T[clave(k)]; sfx('trap', { trampa: clave(k) }); const msg = d.hacer({ ...x, card: k }); x.frenaEco = !!d.frena; x.paraEco = !!d.para; return `repite ${k.name}: ${msg}`; } },
    devilPact: { en: 'cerca', si: (x) => G[x.v + 'LP'] > 0 && G[x.v + 'LP'] < 500 && mons(x.v).length > 0, hacer: (x) => { const n = afectables(x.v, x.card).slice().filter((m) => destruir(m.r, m.c, x.card)).length; ponerLP(x.v, Math.min(START_LP, G[x.v + 'LP'] + 1500), { bruto: 1500 }); return `¡+1500 LP para el rival, que pierde ${n} monstruos!`; } },

    bottomless: { en: 'ataque', monstruo: 1, frena: 1, si: (x) => x.p.card.atk >= 1500 && ef(x.p.card) !== 65, hacer: (x) => { destruir(x.pr, x.pc, x.card); return '¡el atacante cae y es destruido!'; } },
    lightBarrier: { en: 'ataque', frena: 1, hacer: () => '¡ataque negado!' },
    redirect: { en: 'ataque', monstruo: 1, si: (x) => !!desvio(x), hacer: (x) => { const m = desvio(x); x.redir = { r: m.r, c: m.c }; return '¡el ataque se desvía!'; } },
    swapStats: { en: 'ataque', monstruo: 1, si: (x) => x.p.card.def < x.p.card.atk, hacer: (x) => { const d = x.p.card.def - x.p.card.atk; const v = { j: G.turn, n: 1 }; cambiar(x.p, x.m, 'atk', d, v); cambiar(x.p, x.m, 'def', -d, v); return '¡ATK y DEF del atacante intercambiados!'; } },
    blockDirect: { en: 'directo', monstruo: 1, frena: 1, hacer: () => '¡ataque directo negado!' },
    mirrorDmg: { en: 'directo', monstruo: 1, frena: 1, hacer: (x) => (destruir(x.pr, x.pc, x.card) ? '¡el atacante recibe su propio golpe y es destruido!' : '¡el golpe se vuelve contra el atacante, que resiste!') },
    reflect: { en: 'dano' },
    thorns: { en: 'muerte' },
    mirror: { en: 'magia' },
    negate1: { en: 'magia', tambienTrampa: 1 },
    timeLoop: { en: 'magia', tambienTrampa: 1 },
  };
  // Casillas contiguas a la trampa, y la del atacante si aún no ha llegado a ellas
  const cercanas = (x) => { const l = vecinas(x.r, x.c); return x.previo && !l.some(([r, c]) => r === x.pr && c === x.pc) ? l.concat([[x.pr, x.pc]]) : l; };
  const contiguosDe = (x) => cercanas(x).filter(([r, c]) => { const p = pieza(r, c); return p && p.type === 'monster' && p.player === x.v && !inmune(p, r, c, x.card); });
  // Señuelo: monstruo del dueño con mayor DEF, si no es ya el atacado
  function desvio(x) {
    const m = mons(x.o).slice().sort((a, b) => b.card.def - a.card.def)[0];
    return m && x.blanco && !(m.r === x.blanco.r && m.c === x.blanco.c) ? m : null;
  }

  // ── Activación ──────────────────────────────────────────────────────
  const puede = (o) => !(est().anulado[o] > 0) && !G[o + 'NoTrap'];
  function sirve(x) {
    const d = T[clave(x.card)];
    if (!d || !d.hacer) return false;
    if (d.monstruo && !(x.p && x.p.type === 'monster' && x.m)) return false;
    return !inmune(x.p, x.pr, x.pc, x.card) && (!d.si || !!d.si(x));
  }
  // Retira la trampa. Devuelve false si el rival la niega con otra carta.
  function consumir(f, o, txt) {
    const v = otro(o);
    G.board[f.r][f.c].piece = null;
    G[o + 'Field'] = campo(o).filter((k) => k !== f);
    spawnTrapFX(f.r, f.c); sfx('trap', { trampa: clave(f.card) });
    const neg = puede(v) && campo(v).find((k) => (T[clave(k.card)] || {}).tambienTrampa);
    if (neg) {
      sfx('trap', { trampa: clave(neg.card) });
      const s = H().ev('trampa', { carta: H().carta(v, neg.card, neg.r, neg.c), condicion: neg.card.effect, resultado: `Niega ${f.card.name}` });
      G.board[neg.r][neg.c].piece = null;
      G[v + 'Field'] = campo(v).filter((k) => k !== neg); G[v + 'Grave'].push(neg.card);
      if (neg.card.special === 'timeLoop') { G[o + 'Deck'].push(f.card); H().con(s, () => quitarLP(o, 500)); } else G[o + 'Grave'].push(f.card);
      setBlog('🪤 NEGADA', `¡${neg.card.name} niega ${f.card.name}!`, 'bb-trap');
      return false;
    }
    G[o + 'Grave'].push(f.card);
    if (v === 'p1') showRivalCardActivation(f.card, txt, null);
    return true;
  }
  function terminado() {
    if (G.p1LP <= 0) endGame('p2'); else if (G.p2LP <= 0) endGame('p1');
    return G.gameOver;
  }
  function contexto(f, v, r, c, blanco) {
    const p = pieza(r, c);
    return { card: f.card, o: otro(v), v, r: f.r, c: f.c, p, pr: r, pc: c, m: p && p.type === 'monster' ? monDe(p, r, c) : null, blanco };
  }
  // Devuelve { frena, redir }
  function activar(f, x) {
    const d = T[clave(f.card)];
    const s = H().ev('trampa', { carta: H().carta(x.o, f.card, f.r, f.c), objetivo: H().pieza(x.p, x.pr, x.pc), condicion: f.card.effect });
    return H().con(s, () => resolverTrampa(f, x, d, s));
  }
  function resolverTrampa(f, x, d, s) {
    if (!consumir(f, x.o, f.card.effect)) { s.resultado = 'Negada: no tiene efecto'; terminado(); return { frena: G.gameOver }; }
    const msg = d.hacer(x); s.resultado = msg;
    if (f.card.special !== 'echo' && d.en === 'cerca') est().ultima[x.o] = f.card;
    // Brujo del Pantano
    if (x.m && pieza(x.m.r, x.m.c) === x.p && mons(x.o).some((m) => ef(m.card) === 77)) cambiar(x.p, x.m, 'atk', -600);
    setBlog('🪤 TRAMPA', `${f.card.name}: ${msg}`, 'bb-trap');
    updateHUD();
    terminado();
    const fuera = x.p && pieza(x.pr, x.pc) !== x.p;
    return { frena: G.gameOver || fuera || !!x.detiene || !!(x.p && x.p.frozen > 0)
      || (!!(x.m || d.en !== 'cerca') && (f.card.special === 'echo' ? x.frenaEco : !!d.frena)), redir: x.redir,
      para: !!x.detiene || (f.card.special === 'echo' ? !!x.paraEco : !!d.para) };
  }

  // Un monstruo de v acaba de entrar en (r,c), al terminar o a mitad de camino.
  // Devuelve true si ya no puede seguir moviéndose. Los avatares no activan
  // trampas al moverse, y nadie activa las suyas.
  function alAcercarse(v, r, c) {
    const p = pieza(r, c);
    if (!activaCerca(p, v)) return false;
    return enAccion(v, () => rozar(v, p, r, c)) || G.gameOver || pieza(r, c) !== p || p.frozen > 0;
  }
  const activaCerca = (p, v) => !!p && p.player === v && p.type === 'monster' && ef(p.card) !== 28; // Fantasma Menor
  // La pieza p de v, que está en (r,c), toca las 4 casillas contiguas a (r,c) o,
  // si va a atacar, a la casilla `previo`, que no ocupa.
  function rozar(v, p, r, c, previo) {
    const acc = est().accion; let para = false;
    if (acc.sinCerca) return false;
    for (const [a, b] of vecinas(previo ? previo.r : r, previo ? previo.c : c)) {
      if (G.gameOver || pieza(r, c) !== p) return true;
      const f = campo(otro(v)).find((k) => k.r === a && k.c === b && k.card.type === 'trap');
      if (!f || !acc.vivas.has(f) || !puede(otro(v)) || (T[clave(f.card)] || {}).en !== 'cerca') continue;
      const x = contexto(f, v, r, c);
      if (previo) x.previo = previo;
      if (!sirve(x)) continue;
      const res = activar(f, x);
      if (res.frena) acc.frena = true;
      if (res.frena && previo) return true; // ataque anulado: las demás no se gastan
      para = !!res.para || para;
    }
    return para;
  }

  // ── Acción en curso ─────────────────────────────────────────────────
  // Ejecuta f como una sola acción de v; si ya hay una abierta, sigue en ella.
  // op.sinCerca: las trampas de cercanía no la ven (Guerrero del Océano)
  function enAccion(v, f, op = {}) {
    const e = est();
    if (e.accion) return f();
    e.accion = { vivas: new Set(campo(otro(v))), frena: false, sinCerca: !!op.sinCerca };
    try { return f(); } finally { e.accion = null; }
  }
  // ¿Una trampa ya anuló el ataque de esta acción?
  const frenada = () => !!(est().accion && est().accion.frena);

  // El monstruo de v en (fr,fc) va a atacar la casilla (tr,tc): trampas en cruz
  // alrededor del objetivo. true: el ataque no continúa.
  function alObjetivo(v, fr, fc, tr, tc) {
    const p = pieza(fr, fc); const blanco = pieza(tr, tc);
    if (!activaCerca(p, v)) return false;
    return enAccion(v, () => rozar(v, p, fr, fc, { r: tr, c: tc }) && frenada()) || G.gameOver || pieza(fr, fc) !== p || pieza(tr, tc) !== blanco;
  }

  // Antes de resolver un ataque de v. Devuelve null (sigue), {fin} o {redir}
  function antesDeAtaque(v, fr, fc, tr, tc) {
    const p = pieza(fr, fc); const o = otro(v); const blanco = pieza(tr, tc);
    if (root.DAL_MAGIAS.bloquea(v)) return { fin: true }; // Escudo de Fuerza
    if (alObjetivo(v, fr, fc, tr, tc)) return { fin: true };
    if (!puede(o)) return null;
    const directo = blanco.type === 'avatar';
    if (directo && G[o + 'Shield']) return null; // el escudo ya lo detiene
    for (const k of ['swapStats', 'blockDirect', 'mirrorDmg', 'lightBarrier', 'bottomless', 'redirect']) {
      if (T[k].en === 'directo' && !directo) continue;
      const f = campo(o).find((q) => q.card.special === k);
      if (!f) continue;
      const x = contexto(f, v, fr, fc, { r: tr, c: tc });
      if (!sirve(x)) continue;
      const res = activar(f, x);
      if (res.frena) return { fin: true };
      if (res.redir) return { redir: res.redir };
    }
    return null;
  }

  // v ataca una carta de campo boca abajo. true: la trampa actuó y el
  // atacante no avanza. false: se destruye como señuelo y el llamador avanza.
  function atacarTrampa(v, fr, fc, tr, tc) {
    const o = otro(v);
    const f = campo(o).find((k) => k.r === tr && k.c === tc);
    const d = f && T[clave(f.card)];
    if (d && puede(o) && (d.en === 'cerca' || ['bottomless', 'lightBarrier'].includes(f.card.special))) {
      const x = contexto(f, v, fr, fc, { r: tr, c: tc });
      if (sirve(x)) {
        activar(f, x);
        if (x.m && pieza(fr, fc) === x.p) inmovilizar(x.p, x.m, 0);
        return true;
      }
    }
    setBlog('🪤 TRAMPA', `${f.card.name} destruida sin activarse.`, 'bb-trap');
    destroyPiece(o, tr, tc); sfx('destroy');
    return terminado();
  }

  // Un ataque de la pieza de v en (r,c) destruyó `caida`, monstruo de o
  function alMorir(o, caida, r, c) {
    const f = campo(o).find((k) => k.card.special === 'thorns');
    const p = pieza(r, c);
    if (!f || !puede(o) || !p || p.type !== 'monster' || inmune(p, r, c, f.card)) return;
    const s = H().ev('trampa', { carta: H().carta(o, f.card, f.r, f.c), objetivo: H().pieza(p, r, c), condicion: f.card.effect });
    if (!H().con(s, () => consumir(f, o, f.card.effect))) return;
    H().con(s, () => danar(r, c, caida.def, f.card));
    setBlog('🌹 ESPINAS', `${f.card.name}: ¡${caida.def} de daño al atacante!`, 'bb-trap');
  }

  // j intenta activar una magia. true: no tiene efecto (ya resuelto aquí).
  function frenarMagia(j, card) {
    const o = otro(j);
    if (est().anulado[j] > 0) { setBlog('🪤 ANULADA', 'Trampa Maestra: no se pueden activar magias este turno.', 'bb-trap'); return true; }
    if (!puede(o)) return false;
    const f = campo(o).find((k) => (T[clave(k.card)] || {}).en === 'magia');
    if (!f) return false;
    G.board[f.r][f.c].piece = null; G[o + 'Field'] = campo(o).filter((k) => k !== f); G[o + 'Grave'].push(f.card);
    spawnTrapFX(f.r, f.c); sfx('trap', { trampa: clave(f.card) });
    if (j === 'p1') showRivalCardActivation(f.card, f.card.effect, null);
    const mano = G[j + 'Hand'];
    const s = H().ev('trampa', { carta: H().carta(o, f.card, f.r, f.c), condicion: f.card.effect, resultado: `Anula la magia ${card.name}` });
    if (f.card.special !== 'mirror') {
      mano.splice(mano.indexOf(card), 1);
      if (f.card.special === 'timeLoop') { G[j + 'Deck'].push(card); H().con(s, () => quitarLP(j, 500)); } else G[j + 'Grave'].push(card);
    }
    setBlog('🪤 TRAMPA', `${f.card.name}: ¡${card.name} no tiene efecto!`, 'bb-trap');
    updateHUD(); terminado();
    return true;
  }

  // Araña Tejedora
  function alColocar(j, card) {
    const a = card.type === 'trap' && mons(j).find((m) => ef(m.card) === 83);
    if (a) { quitarLP(otro(j), 200, { por: H().pieza(pieza(a.r, a.c), a.r, a.c), efecto: 'Al colocar una trampa' }); setBlog('🕷️ ARAÑA', '¡200 LP perdidos al colocar una trampa!', 'bb-trap'); terminado(); }
  }

  // Efectos vigentes de una pieza, para mostrarlos sobre el tablero:
  // [{ tipo, txt, largo }]. `turnos` = turnos propios que todavía pierde.
  function estados(p) {
    if (!p || p.type !== 'monster') return [];
    const l = []; const t = (n) => `${n} ${n === 1 ? 'turno' : 'turnos'}`;
    const quedan = (n, desde) => Math.max(1, n - (desde === G.turnNum ? 1 : 0));
    if (p.frozen > 0) { const n = quedan(p.frozen, p.frozenEn); l.push({ tipo: 'inmovil', txt: String(n), largo: `Inmovilizado: no se mueve ni ataca durante ${t(n)}` }); }
    if (p.slowed > 0) { const n = quedan(p.slowed, p.slowedEn); l.push({ tipo: 'lento', txt: String(n), largo: `No puede moverse durante ${t(n)}, pero sí atacar` }); }
    if (p.sinAtacar > 0) { const n = quedan(p.sinAtacar, p.sinAtacarEn); l.push({ tipo: 'manso', txt: String(n), largo: `No puede atacar durante ${t(n)}, pero sí moverse` }); }
    if (p.facedown && p.player === 'p2') return l;
    const base = CARDS.find((k) => k.id === p.card.id);
    ['atk', 'def'].forEach((dato) => {
      const d = base ? p.card[dato] - base[dato] : 0;
      if (d >= 0) return;
      const tmp = est().temporales.find((k) => k.card === p.card && k.dato === dato && k.delta < 0);
      l.push({ tipo: 'debil', txt: `${d} ${dato.toUpperCase()}`, largo: `${d} de ${dato.toUpperCase()}, ${tmp ? 'hasta que termine el turno' : 'permanente'}` });
    });
    return l;
  }

  function revelarCampo(j) {
    if (est().niebla[j] > 0) return false;
    campo(j).forEach((f) => { f.revealed = true; pieza(f.r, f.c).conocida = true; });
    return true;
  }

  // Revela una sola carta de campo de j durante el turno. false: hay niebla
  function revelarUna(j, r, c) {
    const f = campo(j).find((k) => k.r === r && k.c === c);
    if (!f || est().niebla[j] > 0) return false;
    f.revealed = true; pieza(r, c).conocida = true;
    return true;
  }

  const sinMover = (j) => est().sinMover[j] === 'ahora';
  // Terminó el turno de j: vencen los efectos temporales
  function finTurno(j) {
    root.DAL_EFECTOS.finTurno(j); root.DAL_MAGIAS.finTurno(j);
    const e = est();
    e.temporales = e.temporales.filter((t) => {
      if (t.j !== j || --t.n > 0) return true;
      t.card[t.dato] = Math.max(0, t.card[t.dato] - t.delta);
      return false;
    });
    e.sinMover[j] = e.sinMover[j] === 'proximo' ? 'ahora' : null;
    if (e.anulado[j] > 0) e.anulado[j]--;
    if (e.niebla[otro(j)] > 0) e.niebla[otro(j)]--;
    G[otro(j) + 'NoTrap'] = false; // Señal de Alerta dura este turno
    campo(otro(j)).forEach((f) => { f.revealed = false; }); // Trampa Revelada, también
    if (G[otro(j) + 'DefBarrier'] > 0) G[otro(j) + 'DefBarrier']--;
    // Pacto con el Diablo depende de los LP, no de la posición
    ['p1', 'p2'].forEach((o) => {
      const f = campo(o).find((k) => k.card.special === 'devilPact');
      if (!f || !puede(o) || G.gameOver) return;
      const x = { card: f.card, o, v: otro(o), r: f.r, c: f.c };
      if (sirve(x)) activar(f, x);
    });
  }

  root.DAL_TRAMPAS = { T, clave, ponerLP, quitarLP, alAcercarse, alObjetivo, enAccion, frenada, antesDeAtaque, atacarTrampa, alMorir, frenarMagia, alColocar, cambiar, estados, revelarCampo, revelarUna, inmovilizar, sinMover, finTurno };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DAL_TRAMPAS;
})(typeof window !== 'undefined' ? window : globalThis);
