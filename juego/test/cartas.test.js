// Las cartas nuevas (juego/cartas.js), jugadas por el jugador y por la IA.
const { test } = require('node:test'); const assert = require('node:assert/strict'); const eq = assert.equal;
const { crear } = require('./arnes.js'); const { LISTA } = require('../cartas.js'); const R = require('../reinos.js');
const F = 21; // Guerrero Común 1200/1000, sin efecto
const hechas = new Set();
function mesa(v) {
  const j = crear(); j.duelo(); const o = v === 'p1' ? 'p2' : 'p1'; const ej = j.ej;
  ej(`setPhase('move');G.turnNum=5;G.turn='${v}';G.p1Mons=[];G.p2Mons=[];G.p1Deck=G.p2Deck.slice();avatar('p1',6,6);avatar('p2',0,0);showRivalCardActivation=(a,b,f)=>f&&f();`);
  return { j, v, o, ej, pon: (q, id, r, c, modo = 'atk', oc = false) => ej(`poner('${q}',${id},${r},${c},'${modo}',${oc}).desde=5`),
    suelo: (t, ...l) => l.forEach(([r, c]) => ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id==='${t}')`)),
    ataca: (a, b, c, d, q = v) => ej(q === 'p1' ? `combat(${a},${b},${c},${d})` : `aiCombat(${a},${b},${c},${d})`),
    en: (r, c) => ej(`(p=>p?p.player+':'+(p.card?p.card.id:'avatar'):'')(G.board[${r}][${c}].piece)`), p: (r, c, k) => ej(`G.board[${r}][${c}].piece.${k}`),
    lp: (q) => ej(`G.${q}LP`), n: (x) => ej(`G.${x}.length`),
    atk: (r, c) => ej(`DAL_EFECTOS.valorAtk(G,G.board[${r}][${c}].piece,${r},${c},{})`), def: (r, c) => ej(`DAL_EFECTOS.valorDef(G,G.board[${r}][${c}].piece,${r},${c})`),
    lanza: (id) => ej(`{const x=carta(${id});G.${v}Hand.push(x);${v === 'p1' ? 'castSpellFromHand(G.p1Hand.length-1)' : 'aiCastSpell(x)'};}`), acaba: (q = v) => ej(`DAL_TRAMPAS.finTurno('${q}')`),
    destinos: (r, c, q = v) => JSON.parse(ej(`JSON.stringify(DAL_REGLAS.movimientos(DAL_REGLAS.tablero(G,'${q}'),${r},${c},G.board[${r}][${c}].piece.card,'yo',{extra:0}).map(x=>x.r+','+x.c))`)),
    mueve: (q, r, c, ...camino) => ej(`recorrerCamino('${q}',G.${q}Mons.find(m=>m.r===${r}&&m.c===${c}),G.board[${r}][${c}].piece,${JSON.stringify(camino.map(([a, b]) => ({ r: a, c: b })))})`) };
}
function carta(id, nombre, f) { hechas.add(id); for (const v of ['p1', 'p2']) test(`${id} ${nombre} (${v === 'p1' ? 'jugador' : 'IA'})`, () => { const m = mesa(v); f(m); assert.deepEqual(m.j.errores, []); }); }

LISTA.filter((c) => /^Unidad de combate/.test(c.effect)).forEach((c) => carta(c.id, `${c.name}: básica, combate con sus valores`, (m) => {
  m.pon(m.v, c.id, 3, 3); eq(m.atk(3, 3), c.atk); eq(m.def(3, 3), c.def); m.pon(m.o, 101, 3, 4); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), `${m.v}:${c.id}`);
}));
carta(202, 'Raya Centinela: +200 DEF en océano', (m) => { m.pon(m.v, 202, 3, 3, 'def'); eq(m.def(3, 3), 1150); m.suelo('ocean', [3, 3]); eq(m.def(3, 3), 1150 + 230 + 200); });
carta(203, 'Arponero Abisal: el que sobrevive no se mueve', (m) => {
  m.pon(m.v, 203, 3, 3); m.pon(m.o, 82, 3, 4, 'def'); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.o + ':82');
  if (m.o === 'p1') m.ej('applyTurnEffects()'); else { eq(m.ej('DAL_IA.vista(G,inHabitat).yo.mons[0].lento'), true); }
  assert.ok(m.p(3, 4, 'slowed') > 0, 'activo en su turno'); m.ej('applyTurnEffects()'); eq(m.p(3, 4, 'slowed'), 0);
});
carta(204, 'Guardián de la Fosa: los rivales contiguos dan un paso', (m) => {
  m.suelo('mountain', [3, 3], [3, 4]); m.pon(m.o, 72, 3, 3); const libre = m.destinos(3, 3, m.o).length; m.pon(m.v, 204, 3, 2);
  const l = m.destinos(3, 3, m.o); assert.ok(l.length <= 3 && l.length < libre); l.forEach((x) => { const [r, c] = x.split(',').map(Number); eq(Math.abs(r - 3) + Math.abs(c - 3), 1); });
  m.ej('G.board[3][2].piece.facedown=true'); assert.ok(m.destinos(3, 3, m.o).length > 3, 'boca abajo no frena ni se delata');
  m.ej('G.board[3][2].piece.facedown=false'); m.pon(m.v, 72, 2, 2); m.suelo('mountain', [2, 2]); assert.ok(m.destinos(2, 2).length > 4, 'a los suyos no los frena');
});
carta(206, 'Salamandra de Ceniza: 150 LP al destruir', (m) => { m.pon(m.v, 206, 3, 3); m.pon(m.o, F, 3, 4, 'def'); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':206'); eq(m.lp(m.o), 3850); });
carta(209, 'Sacerdotisa de la Llama: 100 LP por magia de daño', (m) => {
  m.ej(`G.${m.v}LP=2000`); m.lanza(41); eq(m.lp(m.v), 2000); m.pon(m.v, 209, 3, 3); m.lanza(41); eq(m.lp(m.v), 2100); eq(m.lp(m.o), 3400); m.lanza(36); eq(m.lp(m.v), 2900, 'curar no la activa');
});
carta(210, 'Ciervo de Musgo: +100 DEF a los contiguos, en bosque', (m) => { m.pon(m.v, 210, 3, 3); m.pon(m.v, F, 3, 4, 'def'); eq(m.def(3, 4), 1000); m.suelo('forest', [3, 3]); eq(m.def(3, 4), 1100); m.pon(m.v, F, 5, 5, 'def'); eq(m.def(5, 5), 1000); });
carta(212, 'Guardabosques: +150 ATK junto a otro de Bosque', (m) => { m.pon(m.v, 212, 3, 3); m.pon(m.v, F, 3, 2); eq(m.atk(3, 3), 1250); m.pon(m.v, 211, 3, 4); eq(m.atk(3, 3), 1400); m.pon(m.v, 211, 2, 3); eq(m.atk(3, 3), 1400, 'no se acumula'); });
carta(213, 'Ent Centenario: 100 LP al resistir', (m) => {
  m.ej(`G.${m.v}LP=2000;G.turn='${m.o}'`); m.pon(m.v, 213, 3, 3, 'def'); m.pon(m.o, F, 3, 4); m.ataca(3, 4, 3, 3, m.o); eq(m.en(3, 3), m.v + ':213'); eq(m.lp(m.v), 2100);
  m.pon(m.o, 1, 2, 3); m.ataca(2, 3, 3, 3, m.o); eq(m.lp(m.v), 1800, 'destruido no cura; el dragón quita 300 aparte');
});
carta(215, 'Vigía de la Cumbre: en montaña no lo mueven', (m) => {
  m.pon(m.o, 215, 3, 3); m.lanza(37 + 144); eq(m.en(3, 3), '', 'fuera de montaña sí');
  const b = mesa(m.v); b.suelo('mountain', [3, 3]); b.pon(b.o, 215, 3, 3); b.pon(b.o, F, 5, 3); b.lanza(181); eq(b.en(3, 3), b.o + ':215'); eq(b.en(5, 3), '');
});
carta(216, 'Marea Alta: un paso más a los de Océano', (m) => {
  m.lanza(216); eq(m.n(m.v + 'Hand'), 1, 'sin monstruos de Océano no se gasta'); m.ej(`G.${m.v}Hand=[]`); m.pon(m.v, 201, 3, 3); m.pon(m.v, F, 5, 3); m.lanza(216); eq(m.ej(`G.${m.v}Marea`), true);
  if (m.v === 'p1') { eq(m.ej('pasosExtra(G.board[3][3].piece)'), 1); eq(m.ej('pasosExtra(G.board[5][3].piece)'), 0); } else eq(m.ej('DAL_IA.vista(G,inHabitat).yo.marea'), true);
  m.acaba(); eq(m.ej(`G.${m.v}Marea`), false);
});
[[217, 'Remolino Oculto', 'ocean'], [221, 'Raíces Vivas', 'forest']].forEach(([id, n, t]) => carta(id, `${n}: un turno, o dos en su terreno`, (m) => {
  for (const [suelo, turnos] of [['ice', 1], [t, 2]]) {
    const b = mesa(m.v); b.ej(`G.turn='${b.o}'`); b.suelo(suelo, [3, 3]); b.pon(b.v, id, 3, 3); b.pon(b.o, F, 1, 3); b.mueve(b.o, 1, 3, [2, 3], [2, 4]); eq(b.en(2, 3), b.o + ':21', 'se detiene');
    let k = 0; for (; k < 6; k++) { b.ej('applyTurnEffects()'); if (!(b.p(2, 3, 'frozen') > 0)) break; } eq(k, turnos);
  }
}));
carta(218, 'Furia Volcánica: +300 ATK este turno', (m) => { m.pon(m.v, 205, 3, 3); m.pon(m.v, F, 5, 3); m.lanza(218); eq(m.atk(3, 3), 1150); eq(m.atk(5, 3), 1200); });
carta(219, 'Géiser de Lava: 200, o 400 en volcán', (m) => {
  for (const [suelo, n] of [['ice', 200], ['volcano', 400]]) { const b = mesa(m.v); b.ej(`G.turn='${b.o}'`); b.suelo(suelo, [3, 3]); b.pon(b.v, 219, 3, 3); b.pon(b.o, F, 1, 3); b.mueve(b.o, 1, 3, [2, 3]); eq(b.lp(b.o), 4000 - n); eq(b.n(b.v + 'Field'), 0); }
});
carta(220, 'Savia Vital: 150 LP por monstruo de Bosque, hasta 600', (m) => {
  m.ej(`G.${m.v}LP=1000`); m.pon(m.v, 211, 3, 3); m.pon(m.v, F, 3, 5); m.lanza(220); eq(m.lp(m.v), 1150); [1, 2, 3, 4].forEach((c) => m.pon(m.v, 211, 4, c)); m.lanza(220); eq(m.lp(m.v), 1750);
  m.ej(`G.${m.v}LP=4000`); m.lanza(220); eq(m.n(m.v + 'Hand'), 1, 'con todos los LP no se gasta');
});
carta(222, 'Bastión de Roca: hasta el fin del turno rival', (m) => {
  m.pon(m.v, 214, 3, 3); m.pon(m.v, 214, 5, 3, 'def', true); m.pon(m.v, F, 4, 4); m.lanza(222); eq(m.atk(3, 3), 1050); eq(m.def(3, 3), 1000); eq(m.def(5, 3), 800, 'oculto no'); eq(m.atk(4, 4), 1200);
  m.acaba(); eq(m.def(3, 3), 1000); m.acaba(m.o); eq(m.def(3, 3), 800); eq(m.atk(3, 3), 850);
});
carta(223, 'Alud: -300 ATK, y en montaña retrocede', (m) => {
  for (const [suelo, r] of [['ice', 2], ['mountain', 1]]) { const b = mesa(m.v); b.ej(`G.turn='${b.o}'`); b.suelo(suelo, [3, 3]); b.pon(b.v, 223, 3, 3); b.pon(b.o, F, 2, 1); b.mueve(b.o, 2, 1, [2, 2], [2, 3]); eq(b.en(r, 3), b.o + ':21'); eq(b.atk(r, 3), 900); }
});

carta(224, 'Dragón Esmeralda: refuerza a los vecinos de Bosque y cura al inicio del turno', (m) => {
  m.pon(m.v, 224, 3, 3); m.pon(m.v, 211, 3, 4); m.pon(m.v, F, 3, 2); m.pon(m.v, 211, 5, 5); eq(m.atk(3, 4), 1450, 'fuera de bosque no');
  m.suelo('forest', [3, 3]); eq(m.atk(3, 4), 1650); eq(m.def(3, 4), 1200); eq(m.atk(3, 2), 1200, 'solo Bosque'); eq(m.atk(5, 5), 1450, 'solo contiguos'); eq(m.atk(3, 3), 2800, 'a sí mismo no');
  m.ej(`G.${m.v}LP=2000`); m.ej(`DAL_EFECTOS.inicioTurno('${m.v}')`); eq(m.lp(m.v), 2300); eq(m.lp(m.o), 4000);
  m.pon(m.v, 211, 6, 1); m.ej(`DAL_EFECTOS.inicioTurno('${m.v}')`); eq(m.lp(m.v), 2600, 'máximo 300');
  m.ej('G.board[3][3].piece.facedown=true'); m.ej(`DAL_EFECTOS.inicioTurno('${m.v}')`); eq(m.lp(m.v), 2600, 'boca abajo no'); eq(m.atk(3, 4), 1450);
  m.ej(`G.board[3][3].piece.facedown=false;G.${m.v}LP=3900`); m.ej(`DAL_EFECTOS.inicioTurno('${m.v}')`); eq(m.lp(m.v), 4000, 'sin pasar del máximo');
});
test('las cartas nuevas tienen prueba, identificador propio y ficha completa', () => {
  eq(LISTA.length, 24); assert.deepEqual(LISTA.filter((c) => !hechas.has(c.id)).map((c) => c.id), []);
  const j = crear(); const C = JSON.parse(j.ej('JSON.stringify(CARDS)')); eq(new Set(C.map((c) => c.id)).size, C.length); eq(new Set(C.map((c) => c.name)).size, C.length, 'nombres distintos');
  LISTA.forEach((c) => { const d = JSON.parse(j.ej(`JSON.stringify(DAL_FICHA.datos(CARDS.find(k=>k.id===${c.id}),{coleccion:true}))`)); assert.ok(d.nombre && d.efecto && d.filas.length >= 3, c.name); eq(R.disponibilidad(c), 'lanzamiento'); if (c.clan) eq(R.clase(c), 'especializada'); });
});
test('la IA lanza las cuatro magias de reino cuando le sirven, y no cuando no', () => {
  const m = mesa('p2'); const quiere = (id) => m.ej(`DAL_IA.convieneMagia(DAL_IA.vista(G,inHabitat),carta(${id}))`); m.ej("G.difficulty='hard'");
  [216, 218, 220, 222].forEach((id) => eq(quiere(id), false, id));
  m.pon('p2', 201, 1, 1); m.pon('p2', 208, 3, 3); m.pon('p1', 74, 3, 4, 'def'); m.pon('p2', 211, 1, 3); m.pon('p2', 212, 1, 4); m.pon('p2', 214, 5, 1); m.pon('p2', 215, 5, 2); m.ej('G.p2LP=1500');
  m.ej('{const p=G.board[3][4].piece;p.card.def=2050;G.p1Mons[0].card.def=2050;}'); [216, 218, 220, 222].forEach((id) => eq(quiere(id), true, id));
});

test('Las seis básicas reforzadas tienen su ATK nuevo en el juego y una DEF sin cambios', () => {
  const { crear } = require('./arnes.js'); const m = crear();
  const v = JSON.parse(m.ej('JSON.stringify([117,172,201,207,208,214].map(i=>{const c=CARDS.find(x=>x.id===i);return [c.atk,c.def]}))'));
  assert.deepEqual(v, [[1250, 1000], [1200, 1050], [1350, 900], [1450, 1200], [1950, 1000], [850, 800]]);
});
