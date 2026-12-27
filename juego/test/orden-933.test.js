// Orden 20261227-933: una trampa que deja LP en 0 termina el duelo, y qué
// cartas amplían el ataque o solo el movimiento. Todo con los dos dueños.
//   node --test juego/test/orden-933.test.js
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');

const LISO = 9; const DEBIL = 21; // 9: sin excepciones de alcance · 21: 1200/1000
const LADOS = [['p1', 'p2'], ['p2', 'p1']]; // [atacante, rival]
const caso = (n, f) => LADOS.forEach(([v, o]) => test(`${n} · actúa ${v === 'p1' ? 'el jugador' : 'la IA'}`, () => { const m = mesa(v, o); f(m, v, o); assert.deepEqual(m.errores, []); }));
function mesa(v, o) {
  const j = crear(); j.duelo();
  // finales: cada vez que endGame cierra de verdad un duelo; golpes: combates resueltos
  j.ej(`setPhase('move'); G.turnNum=5; G.turn='${v}'; globalThis.finales=[]; globalThis.golpes=0;
    {const e=endGame; endGame=(w)=>{ if(!G.gameOver) finales.push(w); e(w); }; const c=DAL_EFECTOS.combate; DAL_EFECTOS.combate=(...a)=>{ golpes++; return c(...a); };}
    globalThis.antes={n:PLAYER.wins+PLAYER.losses};`);
  const json = (c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
  const m = {
    ...j, json,
    id: (s) => j.ej(`CARDS.find(c=>c.special==='${s}').id`),
    casa: (id, r, c) => j.ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id===carta(${id}).habitat)`),
    pon: (q, id, r, c, modo = 'atk', oculto = false) => j.ej(`poner('${q}',${id},${r},${c},'${modo}',${oculto})`),
    ataca: (a, b, c, d) => j.ej(`${v === 'p1' ? 'combat' : 'aiCombat'}(${a},${b},${c},${d})`),
    en: (r, c) => j.ej(`(()=>{const p=G.board[${r}][${c}].piece;return p?p.player+':'+(p.card?p.card.id:'avatar'):''})()`),
    lp: (q) => j.ej(`G.${q}LP`),
    blancos: (r, c, op = '{}') => json(`DAL_REGLAS.ataques(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo',${op}).map(x=>x.r+','+x.c)`).sort(),
    destinos: (r, c, op = '{}') => json(`DAL_REGLAS.movimientos(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo',${op}).map(x=>x.r+','+x.c)`).sort(),
    // El duelo acabó una vez, ganó `gana`, y nada posterior lo cambia
    acabo(gana, golpes = 0) {
      assert.equal(j.ej('G.gameOver'), true); assert.deepEqual(json('finales'), [gana]); assert.equal(j.ej('golpes'), golpes, 'combates resueltos');
      const foto = () => json('({a:G.p1LP,b:G.p2LP,m:G.p1Mons.length+"/"+G.p2Mons.length,n:PLAYER.wins+PLAYER.losses,pts:PLAYER.rankPts})');
      const f = foto(); assert.equal(f.n, j.ej('antes.n') + 1, 'un solo resultado anotado');
      // Otro ataque de cualquier monstruo que siga en pie, y el paso del tiempo
      j.ej(`['p1','p2'].forEach(q=>G[q+'Mons'].slice().forEach(k=>{const a=G[(q==='p1'?'p2':'p1')+'Pos'];(q==='p1'?combat:aiCombat)(k.r,k.c,a.r,a.c);}))`);
      j.avanzar(8000);
      assert.deepEqual(foto(), f, 'nada cambia después'); assert.deepEqual(json('finales'), [gana]); assert.equal(j.ej('golpes'), golpes);
    },
  };
  return m;
}

// ── 1. Trampas que terminan el duelo ────────────────────────────────
// Toda trampa de cercanía que quita LP, con el atacante al borde
const LETALES = [51, 58, 147, 150, 151, 197, 'geyser'];
const num = (m, t) => (typeof t === 'string' ? m.id(t) : t);
for (const t of LETALES) {
  caso(`trampa letal ${t} junto al objetivo, a dos casillas: no hay combate`, (m, v, o) => {
    m.casa(LISO, 3, 0); m.pon(v, LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, num(m, t), 3, 3); m.ej(`G.${v}LP=100`);
    m.ataca(3, 0, 3, 2);
    assert.equal(m.lp(v), 0); assert.equal(m.en(3, 2), `${o}:${DEBIL}`);
    assert.equal(m.lp(o), t === 197 ? 3850 : 4000, 'Nube Tóxica también alcanza al monstruo contiguo de su dueño'); m.acabo(o);
  });
}
caso('trampa letal junto a la casilla intermedia', (m, v, o) => {
  m.casa(LISO, 3, 0); m.pon(v, LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, 51, 2, 1); m.pon(o, 51, 3, 3); m.ej(`G.${v}LP=500`); m.ataca(3, 0, 3, 2);
  assert.equal(m.lp(v), 0); assert.equal(m.ej(`G.${o}Field.length`), 1, 'la segunda trampa no llega a actuar'); m.acabo(o);
});
caso('trampa letal en un ataque contiguo, también contra el avatar', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.ej(`avatar('${o}',3,2)`); m.pon(o, 51, 3, 3); m.ej(`G.${v}LP=500; G.${o}LP=100`); m.ataca(3, 1, 3, 2);
  assert.equal(m.lp(o), 100, 'el avatar no recibe el golpe que habría ganado el duelo'); m.acabo(o);
});
caso('atacar directamente la trampa letal', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.pon(o, 51, 3, 2); m.ej(`G.${v}LP=500`); m.ataca(3, 1, 3, 2); assert.equal(m.lp(v), 0); m.acabo(o);
});
caso('Eco repite una trampa letal', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('echo'), 3, 3); m.ej(`DAL_TRAMPAS.estados(null); G.trampas=G.trampas||{sinMover:{},anulado:{},espejo:{},niebla:{},ultima:{},temporales:[]}; G.trampas.ultima.${o}=carta(51); G.${v}LP=500`);
  m.ataca(3, 1, 3, 2); assert.equal(m.lp(v), 0); m.acabo(o);
});
caso('Espejo de Daño devuelve el daño de la trampa y puede ganar el duelo: tampoco hay combate', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.pon(o, DEBIL, 3, 2); m.pon(o, 51, 3, 3); m.ej(`G.trampas={sinMover:{},anulado:{},espejo:{${v}:true},niebla:{},ultima:{},temporales:[]}; G.${o}LP=500`);
  m.ataca(3, 1, 3, 2); assert.equal(m.lp(o), 0); assert.equal(m.en(3, 2), `${o}:${DEBIL}`); m.acabo(v);
});
caso('trampa letal al moverse: se detiene y no llega a otra trampa', (m, v, o) => {
  m.casa(LISO, 3, 0); m.pon(v, LISO, 3, 0); m.pon(o, 51, 2, 1); m.pon(o, 51, 2, 2); m.ej(`G.${v}LP=500`);
  m.ej(`recorrerCamino('${v}',G.${v}Mons[0],G.board[3][0].piece,[{r:3,c:1},{r:3,c:2}],false)`);
  assert.equal(m.en(3, 1), `${v}:${LISO}`); assert.equal(m.ej(`G.${o}Field.length`), 1); m.acabo(o);
});
caso('Espinas letal después del combate: el duelo termina una sola vez', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('thorns'), 6, 6); m.ej(`G.${v}LP=100`); m.ataca(3, 1, 3, 2);
  assert.equal(m.lp(v), 0); m.acabo(o, 1);
});
caso('Contragolpe deja al atacante en 0: Murciélago Vampiro no revive curándose', (m, v, o) => {
  m.pon(v, 99, 3, 1); m.ej(`avatar('${o}',3,2)`); m.pon(o, m.id('reflect'), 6, 6); m.ej(`G.${v}LP=100`); m.ataca(3, 1, 3, 2);
  assert.equal(m.lp(v), 0); m.acabo(o, 1);
});
caso('Contragolpe deja al defensor en 0: Ent Centenario no lo revive', (m, v, o) => {
  m.pon(v, DEBIL, 3, 1); m.pon(o, 213, 3, 2, 'def'); m.pon(v, m.id('reflect'), 6, 6); m.ej(`G.${o}LP=100`); m.ataca(3, 1, 3, 2);
  assert.equal(m.lp(o), 0); m.acabo(v, 1);
});
caso('un golpe que ya ganó el duelo no despierta a Contragolpe', (m, v, o) => {
  m.pon(v, LISO, 3, 1); m.ej(`avatar('${o}',3,2)`); m.pon(o, m.id('reflect'), 6, 6); m.ej(`G.${v}LP=100; G.${o}LP=100`); m.ataca(3, 1, 3, 2);
  assert.equal(m.lp(v), 100); assert.equal(m.lp(o), 0); m.acabo(v, 1);
});
caso('con LP en 0 ninguna curación devuelve al duelo', (m, v) => {
  m.ej(`G.${v}LP=0`); assert.equal(m.ej(`DAL_EFECTOS.curar('${v}',500)`), 0); assert.equal(m.lp(v), 0);
});
caso('el veneno mortal no se compensa con la Dríada', (m, v, o) => {
  m.casa(91, 3, 1); m.pon(v, 91, 3, 1); m.ej(`G.${v}LP=100; G.${v}Poison=200; applyTurnEffects()`);
  assert.equal(m.lp(v), 0); assert.deepEqual(m.json('finales'), [o]);
});
test('el aviso de fin de mazo de un duelo no cierra el siguiente', () => {
  const m = mesa('p1', 'p2'); m.ej('G.p1Deck=[];G.p1Hand=[];checkDeckEmpty()'); m.duelo(); m.avanzar(1600);
  assert.equal(m.ej('G.gameOver'), false);
});

// ── 2. Alcance de las cartas especiales ─────────────────────────────
// Fuera de su hábitat, desde (3,3); los avatares ocupan (0,3) y (6,3)
const RECTA2 = ['1,3', '3,1', '3,5', '5,3']; const DIAG1 = ['2,2', '2,4', '4,2', '4,4']; const UNO = ['2,3', '3,2', '3,4', '4,3'];
const junta = (...l) => l.flat().sort();
const SOLO_MOVIMIENTO = {
  18: ['Grifo Dorado', junta(UNO, RECTA2, DIAG1)],
  72: ['Elemental de Viento', junta(UNO, RECTA2, ['3,0', '3,6'])],
  87: ['Espectro Nocturno', junta(UNO, DIAG1, ['1,1', '1,5', '5,1', '5,5'])],
};
Object.entries(SOLO_MOVIMIENTO).forEach(([id, [nombre, destinos]]) => caso(`${nombre}: más movimiento, el mismo ataque`, (m, v, o) => {
  m.pon(v, id, 3, 3); assert.deepEqual(m.destinos(3, 3), destinos); assert.deepEqual(m.blancos(3, 3), []);
  [[1, 3], [3, 0], [4, 4], [3, 4]].forEach(([r, c]) => m.pon(o, DEBIL, r, c));
  assert.deepEqual(m.blancos(3, 3), ['3,4'], 'solo el contiguo');
}));
caso('Monje Errante: la diagonal de su hábitat es de movimiento; ataca como los demás', (m, v, o) => {
  m.casa(115, 3, 3); m.pon(v, 115, 3, 3); assert.ok(m.destinos(3, 3).includes('1,1'));
  m.pon(o, DEBIL, 1, 1); m.pon(o, DEBIL, 2, 2); m.pon(o, DEBIL, 3, 0);
  assert.deepEqual(m.blancos(3, 3), ['2,2'], 'la esquina se alcanza doblando; dos en diagonal, no');
});
caso('Fantasma Menor, Cuervos Oscuros y Pegaso Negro cruzan piezas al moverse, no al atacar', (m, v, o) => {
  m.casa(28, 3, 3); m.pon(v, 28, 3, 3); m.pon(o, DEBIL, 3, 4); m.pon(o, DEBIL, 3, 5);
  assert.ok(m.destinos(3, 3).includes('2,4')); assert.deepEqual(m.blancos(3, 3), ['3,4']);
  const n = mesa(v, o); n.casa(116, 3, 3); n.pon(v, 116, 3, 3); n.pon(v, 51, 3, 4); n.pon(o, DEBIL, 3, 5); assert.deepEqual(n.blancos(3, 3), []);
  const k = mesa(v, o); k.pon(v, 164, 3, 3); k.pon(v, DEBIL, 3, 4); assert.ok(k.destinos(3, 3).includes('3,5'));
  k.pon(o, DEBIL, 3, 5); assert.deepEqual(k.blancos(3, 3), []);
});
caso('Viento Favorable, Impulso y Marea Alta: un paso más, el mismo ataque', (m, v, o) => {
  const carta = 110; // Tritón Joven, de océano: le sirven las tres
  for (const bandera of ['TailWind', 'ExtraMove', 'Marea']) {
    const n = mesa(v, o); n.pon(v, carta, 3, 3); n.ej(`G.${v}${bandera}=true`);
    const paso = v === 'p1' ? n.ej('pasosExtra(G.board[3][3].piece)') : n.json('(()=>{const y=DAL_IA.vista(G,inHabitat).yo;return y.extra+(y.marea?1:0)})()');
    assert.equal(paso, 1, bandera); assert.ok(n.destinos(3, 3, '{extra:1}').includes('1,3'));
    n.pon(o, DEBIL, 1, 3); assert.deepEqual(n.blancos(3, 3), [], bandera);
    if (v === 'p1') assert.equal(n.json('getMoves(3,3,G.board[3][3].piece)').some((h) => h.type === 'hl-atk'), false);
  }
});
caso('Dragón Marino: sus dos casillas son las del hábitat, así que también ataca a dos', (m, v, o) => {
  m.casa(156, 3, 3); m.pon(v, 156, 3, 3); m.pon(o, DEBIL, 3, 5); assert.deepEqual(m.blancos(3, 3), ['3,5']);
  const n = mesa(v, o); n.pon(v, 156, 3, 3); n.pon(o, DEBIL, 3, 5); assert.deepEqual(n.blancos(3, 3), []); assert.ok(!n.destinos(3, 3).includes('1,3'));
});
caso('Pez Espada amplía el ataque: a un monstruo visible a dos casillas en línea, sin avanzar', (m, v, o) => {
  m.pon(v, 119, 3, 3); m.pon(o, DEBIL, 3, 5); m.pon(o, DEBIL, 2, 2); m.pon(o, DEBIL, 3, 0); assert.deepEqual(m.blancos(3, 3), ['3,5']);
  assert.equal(m.destinos(3, 3).includes('5,3'), false, 'su movimiento sigue siendo de un paso');
  m.ataca(3, 3, 3, 5); assert.equal(m.en(3, 5), ''); assert.equal(m.en(3, 3), `${v}:119`);
  const n = mesa(v, o); n.pon(v, 119, 3, 3); n.ej(`avatar('${o}',3,5)`); n.pon(o, DEBIL, 5, 3); n.pon(v, LISO, 4, 3); assert.deepEqual(n.blancos(3, 3), [], 'ni al avatar ni con una pieza en medio');
});
for (const [id, nombre] of [[13, 'Elfo Arquero'], [94, 'Cóndor de Tormenta']]) {
  caso(`${nombre} amplía el ataque: solo al avatar, a cualquier distancia en línea despejada`, (m, v, o) => {
    m.pon(v, id, 3, 0); m.ej(`avatar('${o}',3,6)`); m.pon(o, DEBIL, 5, 0); assert.deepEqual(m.blancos(3, 0), ['3,6']); assert.equal(m.destinos(3, 0).length, 3);
    m.ataca(3, 0, 3, 6); assert.equal(m.lp(o), 4000 - m.ej(`carta(${id}).atk`)); assert.equal(m.en(3, 0), `${v}:${id}`);
    const n = mesa(v, o); n.pon(v, id, 3, 0); n.ej(`avatar('${o}',3,6)`); n.pon(o, DEBIL, 3, 4); assert.deepEqual(n.blancos(3, 0), []);
  });
}
caso('Duende Veloz y Bestia Salvaje actúan dos veces: tras moverse atacan a una casilla', (m, v, o) => {
  for (const id of [26, 8]) {
    const n = mesa(v, o); n.casa(id, 3, 3); n.pon(v, id, 3, 3); n.pon(o, DEBIL, 3, 5); n.pon(o, DEBIL, 2, 3);
    assert.deepEqual(n.blancos(3, 3), ['2,3', '3,5']); assert.deepEqual(n.blancos(3, 3, '{quieto:true}'), ['2,3']);
  }
});
test('la clasificación de reglas.js cubre todas las cartas especiales, sin repetir', () => {
  const R = require('../reglas.js'); const l = Object.values(R.CLASES).flat();
  assert.deepEqual(l.slice().sort((a, b) => a - b), [...new Set(Object.values(R.ESPECIAL).flat())].sort((a, b) => a - b));
  assert.deepEqual(R.CLASES.ataque.slice().sort((a, b) => a - b), [13, 94, 119]);
});
