// Cada trampa hace lo que dice su carta, con los dos dueños.
// node --test juego/test/trampas.test.js
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');

const LADOS = [['p1', 'p2'], ['p2', 'p1']]; // [dueño, quien la activa]
const FUERTE = 9; // monstruo sin efectos relevantes, ATK alto
// Duelo en el turno de v, con la trampa en (3,3) y avatares lejos
function mesa(o, v, id, r = 3, c = 3) {
  const j = crear(); j.duelo();
  j.ej(`G.turn='${v}'; globalThis.T=poner('${o}',${id},${r},${c});`);
  return j;
}
const llega = (j, v, id, modo = 'atk') => j.ej(`globalThis.M=poner('${v}',${id},2,3,'${modo}'); checkAdjacentTraps(2,3,'${v}');`);
const ataca = (j, v, a, b, c, d) => j.ej(v === 'p1' ? `combat(${a},${b},${c},${d})` : `aiCombat(${a},${b},${c},${d})`);
const lp = (j, x) => j.ej(`G.${x}LP`);
const queda = (j, o) => j.ej(`G.${o}Field.length`);
const vivo = (j) => j.ej('G.board.some(f=>f.some(x=>x.piece===M))');
const stat = (j, x) => j.ej(`M.card.${x}`);
const base = (j, id, x) => j.ej(`CARDS.find(c=>c.id===${id}).${x}`);
function caso(nombre, f) { for (const [o, v] of LADOS) test(`${nombre} · dueño ${o}`, () => f(o, v)); }

test('todas las trampas del catálogo tienen un efecto definido', () => {
  const j = crear();
  assert.deepEqual([...j.ej("CARDS.filter(c=>c.type==='trap'&&!DAL_TRAMPAS.T[DAL_TRAMPAS.clave(c)]).map(c=>c.id)")], []);
  assert.equal(j.ej("CARDS.filter(c=>c.type==='trap').length"), 48);
  assert.equal(j.ej('CARDS.length'), 223);
});

caso('46 Trampa Divina destruye a quien la activa', (o, v) => { const j = mesa(o, v, 46); llega(j, v, FUERTE); assert.equal(vivo(j), false); assert.equal(j.ej(`G.${v}Mons.length`), 0); });
for (const [id, n] of [[50, 2], [146, 2], [188, 3]]) {
  caso(`${id} inmoviliza ${n} turnos propios completos`, (o, v) => {
    const j = mesa(o, v, id); llega(j, v, FUERTE);
    let perdidos = 0;
    for (; perdidos < 6; perdidos++) { j.ej('applyTurnEffects()'); if (!(j.ej('M.frozen') > 0)) break; }
    assert.equal(perdidos, n);
  });
}
test('un monstruo del jugador congelado no puede actuar en la fase de movimiento', () => {
  const j = mesa('p2', 'p1', 50); llega(j, 'p1', FUERTE);
  j.ej("applyTurnEffects(); setPhase('move')");
  assert.equal(j.ej('M.acted'), true);
});
caso('47 Contragolpe devuelve el daño del ataque directo', (o, v) => {
  const j = mesa(o, v, 47, 0, 0); j.ej(`avatar('${o}',4,4); globalThis.M=poner('${v}',111,3,4,'atk');`); ataca(j, v, 3, 4, 4, 4);
  const d = 4000 - lp(j, o); assert.ok(d > 0); assert.equal(4000 - lp(j, v), d); assert.equal(queda(j, o), 0);
});
caso('48 Fosa sin Fondo: solo con 1500 ATK o más, y solo al atacar', (o, v) => {
  const j = mesa(o, v, 48); llega(j, v, FUERTE); assert.equal(queda(j, o), 1, 'acercarse no la gasta');
  j.ej(`poner('${o}',23,1,3,'def')`); ataca(j, v, 2, 3, 1, 3); assert.equal(vivo(j), false); assert.equal(queda(j, o), 0);
  const k = mesa(o, v, 48); k.ej(`globalThis.M=poner('${v}',28,2,3,'atk'); poner('${o}',23,1,3,'def')`); ataca(k, v, 2, 3, 1, 3); assert.equal(queda(k, o), 1);
});
function lanzar(j, v, id) { j.ej(`G.${v}Hand=[carta(${id})]; ` + (v === 'p1' ? "G.phase='summon'; castSpellFromHand(0)" : 'aiCastSpell(G.p2Hand[0])')); j.avanzar(3000); }
caso('49 Espejo Mágico devuelve la magia a la mano sin efecto', (o, v) => { const j = mesa(o, v, 49); lanzar(j, v, 129); assert.equal(lp(j, o), 4000); assert.equal(j.ej(`G.${v}Hand.length`), 1); assert.equal(queda(j, o), 0); });
caso('53 Barrera Arcana niega y destruye una magia', (o, v) => { const j = mesa(o, v, 53); lanzar(j, v, 129); assert.equal(lp(j, o), 4000); assert.equal(j.ej(`G.${v}Hand.length`), 0); assert.equal(j.ej(`G.${v}Grave.length`), 1); });
caso('53 Barrera Arcana niega también una trampa', (o, v) => { const j = mesa(o, v, 51); j.ej(`poner('${v}',53,6,0)`); llega(j, v, FUERTE); assert.equal(lp(j, v), 4000); assert.equal(queda(j, v) + queda(j, o), 0); });
caso('142 Bucle Temporal devuelve la magia al mazo y quita 500 LP', (o, v) => { const j = mesa(o, v, 142); const n = j.ej(`G.${v}Deck.length`); lanzar(j, v, 129); assert.equal(lp(j, o), 4000); assert.equal(lp(j, v), 3500); assert.equal(j.ej(`G.${v}Deck.length`), n + 1); });
caso('51 Alarma', (o, v) => { const j = mesa(o, v, 51); llega(j, v, FUERTE); assert.equal(lp(j, v), 3500); assert.equal(lp(j, o), 4000); });
caso('52 Agujas Venenosas', (o, v) => { const j = mesa(o, v, 52); llega(j, v, FUERTE); assert.equal(stat(j, 'atk'), base(j, FUERTE, 'atk') - 800); });
caso('149 Trampa Gravitacional', (o, v) => { const j = mesa(o, v, 149); llega(j, v, FUERTE); assert.equal(stat(j, 'atk'), base(j, FUERTE, 'atk') - 500); assert.equal(stat(j, 'def'), base(j, FUERTE, 'def') - 500); });
caso('54 Terremoto: DEF 0 hasta el fin del próximo turno del dueño', (o, v) => {
  const j = mesa(o, v, 54); llega(j, v, FUERTE); assert.equal(stat(j, 'def'), 0);
  j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(stat(j, 'def'), 0, 'el dueño alcanza a aprovecharlo');
  j.ej(`DAL_TRAMPAS.finTurno('${o}')`); assert.equal(stat(j, 'def'), base(j, FUERTE, 'def'));
});
caso('55 Bomba Mágica: no se gasta al pasar; si la destruyen, 200 de daño', (o, v) => {
  const j = mesa(o, v, 55); llega(j, v, FUERTE); assert.equal(queda(j, o), 1); assert.equal(lp(j, v), 4000);
  ataca(j, v, 2, 3, 3, 3); assert.equal(lp(j, v), 3800); assert.equal(j.ej('G.board[3][3].piece===M'), true);
});
caso('56 Trampa Básica detiene el ataque y agota al monstruo', (o, v) => { const j = mesa(o, v, 56); j.ej(`globalThis.M=poner('${v}',${FUERTE},2,3,'atk')`); ataca(j, v, 2, 3, 3, 3); assert.equal(vivo(j), true); assert.equal(j.ej('M.acted'), true); assert.equal(queda(j, o), 0); });
for (const [id, muere] of [[57, false], [192, false], [195, true]]) {
  caso(`${id} niega el ataque directo al avatar`, (o, v) => {
    const j = mesa(o, v, id, 0, 0); j.ej(`avatar('${o}',4,4); globalThis.M=poner('${v}',111,3,4,'atk');`); ataca(j, v, 3, 4, 4, 4);
    assert.equal(lp(j, o), 4000); assert.equal(vivo(j), !muere); assert.equal(queda(j, o), 0);
  });
}
caso('58 Caída de Roca: 300 de daño y destruye a un monstruo que no lo resiste', (o, v) => { const j = mesa(o, v, 58); llega(j, v, FUERTE); assert.equal(lp(j, v), 3700); assert.equal(vivo(j), true); });
caso('59 Señuelo desvía el ataque al monstruo con mayor DEF', (o, v) => {
  const j = mesa(o, v, 59, 0, 0); j.ej(`globalThis.M=poner('${v}',111,2,3,'atk'); globalThis.D=poner('${o}',28,3,3,'atk'); poner('${o}',4,5,5,'def');`); ataca(j, v, 2, 3, 3, 3);
  assert.equal(j.ej('G.board[3][3].piece===D'), true, 'el atacado original se salva'); assert.equal(vivo(j), false);
});
caso('60 Trampa de Lodo: no se mueve en su próximo turno, después sí', (o, v) => { const j = mesa(o, v, 60); llega(j, v, FUERTE); j.ej('applyTurnEffects()'); assert.ok(j.ej('M.slowed') > 0); j.ej('applyTurnEffects()'); assert.equal(j.ej('M.slowed'), 0); });
caso('141 Juicio Final: solo con 3 o más monstruos', (o, v) => {
  const j = mesa(o, v, 141); llega(j, v, FUERTE); assert.equal(queda(j, o), 1);
  j.ej(`poner('${v}',111,0,0,'atk'); poner('${v}',111,0,1,'atk'); checkAdjacentTraps(2,3,'${v}')`);
  assert.equal(j.ej(`G.${v}Mons.length`), 0); assert.equal(lp(j, v), 2800); assert.equal(j.ej(`G.${v}Grave.length`), 3);
});
caso('143 Campo Minado coloca 2 bombas del dueño', (o, v) => { const j = mesa(o, v, 143); llega(j, v, FUERTE); assert.deepEqual([...j.ej(`G.${o}Field.map(f=>f.card.id)`)], [55, 55]); assert.equal(j.ej(`G.${o}Field.every(f=>G.board[f.r][f.c].piece.player==='${o}')`), true); });
caso('144 Inversión de Fuerza cambia ATK y DEF solo ese turno', (o, v) => {
  const j = mesa(o, v, 144, 0, 0); j.ej(`globalThis.M=poner('${v}',${FUERTE},2,3,'atk'); poner('${o}',4,3,3,'def')`);
  j.ej(`DAL_TRAMPAS.antesDeAtaque('${v}',2,3,3,3)`); assert.equal(stat(j, 'atk'), base(j, FUERTE, 'def')); assert.equal(stat(j, 'def'), base(j, FUERTE, 'atk'));
  j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(stat(j, 'atk'), base(j, FUERTE, 'atk')); assert.equal(stat(j, 'def'), base(j, FUERTE, 'def'));
});
caso('145 Vórtice de Sombras deja a los rivales en Defensa y sin acción', (o, v) => { const j = mesa(o, v, 145); j.ej(`globalThis.B=poner('${v}',111,0,0,'atk')`); llega(j, v, FUERTE); assert.deepEqual([j.ej('M.mode'), j.ej('B.mode'), j.ej('B.acted')], ['def', 'def', true]); });
caso('147 Explosión en Cadena: 400 más 200 por monstruo contiguo', (o, v) => { const j = mesa(o, v, 147); llega(j, v, FUERTE); assert.equal(lp(j, v), 3400); });
caso('148 Espejo de Daño devuelve el próximo daño, una vez', (o, v) => { const j = mesa(o, v, 148); llega(j, v, FUERTE); j.ej(`DAL_TRAMPAS.quitarLP('${o}',700); DAL_TRAMPAS.quitarLP('${o}',100)`); assert.equal(lp(j, o), 3900); assert.equal(lp(j, v), 3300); });
caso('150 Alarma Doble: 300, o 600 con dos monstruos', (o, v) => { const j = mesa(o, v, 150); llega(j, v, FUERTE); assert.equal(lp(j, v), 3700); const k = mesa(o, v, 150); k.ej(`poner('${v}',111,0,0,'atk')`); llega(k, v, FUERTE); assert.equal(lp(k, v), 3400); });
caso('151 Cactus: 200 de daño y sin ataque este turno', (o, v) => { const j = mesa(o, v, 151); llega(j, v, FUERTE); assert.equal(lp(j, v), 3800); assert.equal(j.ej('M.acted'), true); });
caso('152 Bache del Camino hace retroceder', (o, v) => { const j = mesa(o, v, 152); llega(j, v, FUERTE); assert.equal(j.ej('G.board[1][3].piece===M'), true); assert.equal(j.ej(`G.${v}Mons[0].r`), 1); });
caso('153 Niebla Espesa impide revelar las cartas del dueño', (o, v) => { const j = mesa(o, v, 153); j.ej(`poner('${o}',55,6,0)`); llega(j, v, FUERTE); assert.equal(j.ej(`DAL_TRAMPAS.revelarCampo('${o}')`), false); j.ej(`DAL_TRAMPAS.finTurno('${v}');DAL_TRAMPAS.finTurno('${v}')`); assert.equal(j.ej(`DAL_TRAMPAS.revelarCampo('${o}')`), true); });
caso('154 Trampa Falsa: el rival pierde el movimiento de este turno, no el siguiente', (o, v) => { const j = mesa(o, v, 154); llega(j, v, FUERTE); assert.equal(j.ej(`DAL_TRAMPAS.sinMover('${v}')`), true); j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(j.ej(`DAL_TRAMPAS.sinMover('${v}')`), false); });
caso('198 Interrupción: pierde el movimiento del próximo turno', (o, v) => { const j = mesa(o, v, 198); llega(j, v, FUERTE); const s = () => j.ej(`DAL_TRAMPAS.sinMover('${v}')`); assert.equal(s(), false); j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(s(), true); j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(s(), false); });
caso('155 Suelo Resbaladizo desplaza una casilla', (o, v) => { const j = mesa(o, v, 155); llega(j, v, FUERTE); const m = j.ej(`G.${v}Mons[0]`); assert.equal(Math.abs(m.r - 2) + Math.abs(m.c - 3), 1); assert.equal(j.ej(`G.board[${m.r}][${m.c}].piece===M`), true); });
caso('187 Trampa Maestra anula magias y trampas hasta el fin del próximo turno', (o, v) => {
  const j = mesa(o, v, 187); llega(j, v, FUERTE); j.ej(`DAL_TRAMPAS.finTurno('${v}')`); lanzar(j, v, 129); assert.equal(lp(j, o), 4000);
  j.ej(`DAL_TRAMPAS.finTurno('${v}')`); lanzar(j, v, 129); assert.ok(lp(j, o) < 4000);
});
caso('189 Escudo de Espinas: el atacante recibe la DEF del destruido', (o, v) => {
  const j = mesa(o, v, 189, 0, 0); j.ej(`globalThis.M=poner('${v}',${FUERTE},2,3,'atk'); poner('${o}',23,3,3,'def');`); const antes = lp(j, v); ataca(j, v, 2, 3, 3, 3);
  assert.equal(antes - lp(j, v), base(j, 23, 'def')); assert.equal(queda(j, o), 0);
});
caso('190 Colapso del Campo vacía las casillas contiguas, propias y rivales', (o, v) => { const j = mesa(o, v, 190); j.ej(`poner('${o}',129,3,2); poner('${o}',111,4,3,'atk')`); llega(j, v, 111); assert.equal(j.ej('[[2,3],[3,2],[4,3],[3,4]].every(([r,c])=>!G.board[r][c].piece)'), true); });
caso('191 Trampa Multiplicada deja una copia', (o, v) => { const j = mesa(o, v, 191); llega(j, v, FUERTE); assert.deepEqual([...j.ej(`G.${o}Field.map(f=>f.card.id)`)], [191]); });
caso('193 Tormenta de Hielo congela a los contiguos 1 turno', (o, v) => { const j = mesa(o, v, 193); llega(j, v, FUERTE); j.ej('applyTurnEffects()'); assert.ok(j.ej('M.frozen') > 0); j.ej('applyTurnEffects()'); assert.equal(j.ej('M.frozen'), 0); });
caso('194 Grito de Guerra: +200 ATK a los monstruos del dueño ese turno', (o, v) => { const j = mesa(o, v, 194); j.ej(`globalThis.A=poner('${o}',111,6,6,'atk')`); llega(j, v, FUERTE); const b = base(j, 111, 'atk'); assert.equal(j.ej('A.card.atk'), b + 200); j.ej(`DAL_TRAMPAS.finTurno('${v}')`); assert.equal(j.ej('A.card.atk'), b); });
caso('196 Pozo Sin Fondo devuelve el monstruo a la mano', (o, v) => { const j = mesa(o, v, 196); llega(j, v, FUERTE); assert.equal(vivo(j), false); assert.deepEqual([...j.ej(`G.${v}Hand.map(c=>c.id)`)], [FUERTE]); });
caso('197 Nube Tóxica: 150 por monstruo contiguo', (o, v) => { const j = mesa(o, v, 197); llega(j, v, FUERTE); assert.equal(lp(j, v), 3850); });
caso('199 Eco Mágico repite la última trampa propia; sin ninguna, no se gasta', (o, v) => {
  const j = mesa(o, v, 199); llega(j, v, FUERTE); assert.equal(queda(j, o), 1);
  j.ej(`poner('${o}',51,2,2); checkAdjacentTraps(2,3,'${v}'); checkAdjacentTraps(2,3,'${v}')`); assert.equal(lp(j, v), 3000);
});
caso('200 Pacto con el Diablo: solo con el rival bajo 500 LP', (o, v) => {
  const j = mesa(o, v, 200); llega(j, v, FUERTE); assert.equal(queda(j, o), 1);
  j.ej(`G.${v}LP=400; DAL_TRAMPAS.finTurno('${v}')`); assert.equal(lp(j, v), 1900); assert.equal(j.ej(`G.${v}Mons.length`), 0);
});

caso('inmunidades: Señor del Vacío, Leviatán, Autómata, Fantasma y Centinela', (o, v) => {
  let j = mesa(o, v, 46); llega(j, v, 5); assert.equal(vivo(j), true); assert.equal(queda(j, o), 1);
  j = mesa(o, v, 46); llega(j, v, 65); assert.equal(vivo(j), true);
  j = mesa(o, v, 58); llega(j, v, 92); assert.equal(lp(j, v), 4000);
  j = mesa(o, v, 51); llega(j, v, 28); assert.equal(lp(j, v), 4000);
  j = mesa(o, v, 51); j.ej(`avatar('${v}',6,6); poner('${v}',113,6,5,'def')`); llega(j, v, FUERTE); assert.equal(lp(j, v), 4000);
});
caso('Brujo del Pantano y Araña Tejedora', (o, v) => {
  const j = mesa(o, v, 51); j.ej(`poner('${o}',77,6,6,'atk')`); llega(j, v, FUERTE); assert.equal(stat(j, 'atk'), base(j, FUERTE, 'atk') - 600);
  j.ej(`poner('${o}',83,6,5,'atk'); DAL_TRAMPAS.alColocar('${o}',carta(51))`); assert.equal(lp(j, v), 3300);
});
test('Barrera de Energía protege a los monstruos en Defensa; Señal de Alerta calla las trampas ese turno', () => {
  let j = mesa('p2', 'p1', 46); j.ej('G.p1DefBarrier=2'); llega(j, 'p1', FUERTE, 'def'); assert.equal(vivo(j), true);
  j = mesa('p2', 'p1', 51); lanzar(j, 'p1', 138); llega(j, 'p1', FUERTE); assert.equal(lp(j, 'p1'), 4000);
  j.ej("DAL_TRAMPAS.finTurno('p1'); checkAdjacentTraps(2,3,'p1')"); assert.equal(lp(j, 'p1'), 3500, 'la trampa sigue activa después');
});
caso('una trampa solo para monstruos no se gasta con el avatar', (o, v) => { const j = mesa(o, v, 46); j.ej(`avatar('${v}',2,3); checkAdjacentTraps(2,3,'${v}')`); assert.equal(queda(j, o), 1); });
test('el avatar del jugador ataca una sola vez por turno', () => {
  const j = crear(); j.duelo(); j.ej("avatar('p2',5,3); setPhase('avatar'); combat(6,3,5,3)");
  assert.equal(lp(j, 'p2'), 3500); assert.equal(j.ej('G.phase'), 'summon');
});
