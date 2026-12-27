// Orden 20261227-932: ataque a dos casillas desde el hábitat, trampas en cruz
// alrededor del recorrido y del objetivo, y qué efectos anulan el ataque.
// Todo se comprueba con los dos dueños.   node --test juego/test/ataque-habitat.test.js
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');

const LISO = 9; const DEBIL = 21; // 9: sin excepciones de alcance · 21: 1200/1000
const LADOS = [['p1', 'p2'], ['p2', 'p1']]; // [atacante, dueño de la trampa]
const caso = (n, f) => LADOS.forEach(([v, o]) => test(`${n} · ataca ${v === 'p1' ? 'el jugador' : 'la IA'}`, () => { const m = mesa(v, o); f(m, v, o); assert.deepEqual(m.errores, []); }));
function mesa(v, o) {
  const j = crear(); j.duelo();
  j.ej(`setPhase('move'); G.turnNum=5; G.turn='${v}'; globalThis.dibujos=0;`);
  const json = (c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
  return {
    ...j, v, o, json,
    id: (s) => j.ej(`CARDS.find(c=>c.special==='${s}').id`),
    pon: (q, id, r, c, modo = 'atk', oculto = false) => j.ej(`globalThis.P=poner('${q}',${id},${r},${c},'${modo}',${oculto})`),
    // El atacante, en su hábitat salvo que se diga lo contrario
    ataque: (id, r, c, enCasa = true) => { if (enCasa) j.ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id===carta(${id}).habitat)`); j.ej(`globalThis.A=poner('${v}',${id},${r},${c},'atk')`); },
    ataca: (a, b, c, d, camino) => j.ej(`${v === 'p1' ? 'combat' : 'aiCombat'}(${a},${b},${c},${d},false,${JSON.stringify(camino)})`),
    blancos: (r, c, op = '{}') => json(`DAL_REGLAS.ataques(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo',${op}).map(x=>x.r+','+x.c)`).sort(),
    donde: () => json('(()=>{for(let r=0;r<7;r++)for(let c=0;c<7;c++)if(G.board[r][c].piece===A)return [r,c];return null;})()'),
    en: (r, c) => j.ej(`(()=>{const p=G.board[${r}][${c}].piece;return p?p.player+':'+(p.card?p.card.id:'avatar'):''})()`),
    campo: () => j.ej(`G.${o}Field.length`), lp: (q) => j.ej(`G.${q}LP`),
  };
}

// ── A. Alcance ──────────────────────────────────────────────────────
caso('en su hábitat ataca en la 1.ª y la 2.ª casilla, también doblando; nunca en la 3.ª', (m, v, o) => {
  m.ataque(LISO, 3, 3);
  [[3, 4], [1, 3], [4, 2], [3, 0], [6, 3]].forEach(([r, c]) => m.pon(o, DEBIL, r, c));
  assert.deepEqual(m.blancos(3, 3), ['1,3', '3,4', '4,2']);
});
caso('fuera de su hábitat solo alcanza la 1.ª', (m, v, o) => {
  m.ataque(LISO, 3, 3, false); m.pon(o, DEBIL, 3, 4); m.pon(o, DEBIL, 1, 3); m.pon(o, DEBIL, 4, 2);
  assert.deepEqual(m.blancos(3, 3), ['3,4']);
});
caso('no atraviesa piezas: con la intermedia ocupada no llega a la 2.ª', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.pon(v, DEBIL, 2, 3); m.pon(o, DEBIL, 1, 3);
  assert.deepEqual(m.blancos(3, 3), []);
  m.pon(o, DEBIL, 2, 4); // esquina: queda libre la ruta por (3,4)
  assert.deepEqual(m.json(`DAL_REGLAS.ataques(DAL_REGLAS.tablero(G,'${v}'),3,3,A.card,'yo')[0].caminos`), [[{ r: 3, c: 4 }, { r: 2, c: 4 }]]);
});
caso('avatares y cartas boca abajo a dos casillas también son objetivos', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.ej(`avatar('${o}',3,5)`); m.pon(o, m.id('freeze'), 5, 3); m.pon(o, DEBIL, 2, 2, 'def', true);
  assert.deepEqual(m.blancos(3, 3), ['2,2', '3,5', '5,3']);
});
caso('si ya se movió o está frenado, vuelve a alcance 1; las magias de pasos no lo aumentan', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.pon(o, DEBIL, 1, 3);
  assert.deepEqual(m.blancos(3, 3, '{quieto:true}'), []);
  m.pon(o, 204, 3, 4); // Guardián de la Fosa contiguo
  assert.deepEqual(m.blancos(3, 3), ['3,4']);
  const n = mesa(v, o); n.ataque(LISO, 3, 3, false); n.pon(o, DEBIL, 1, 3); n.ej(`G.${v}TailWind=true`);
  assert.deepEqual(n.blancos(3, 3), []);
});
caso('Centinela de Hierro: no se puede pasar por sus casillas contiguas', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.pon(o, 76, 1, 3); assert.deepEqual(m.blancos(3, 3), []);
});
caso('gana a dos casillas: ocupa la del rival y conserva el +20 % del hábitat de salida', (m, v, o) => {
  m.ataque(LISO, 3, 1); m.pon(o, DEBIL, 3, 3); m.ataca(3, 1, 3, 3);
  assert.deepEqual(m.donde(), [3, 3]); assert.equal(m.en(3, 1), ''); assert.equal(m.en(3, 2), '');
  const atk = m.ej(`carta(${LISO}).atk`);
  assert.equal(4000 - m.lp(o), atk + Math.floor(atk * 0.2) - 1200);
  assert.equal(m.ej('A.acted'), true);
});
caso('si el rival resiste, el atacante queda en la casilla a la que avanzó', (m, v, o) => {
  m.ataque(LISO, 3, 1); m.ej(`avatar('${o}',3,3)`); m.ataca(3, 1, 3, 3);
  assert.deepEqual(m.donde(), [3, 2]); assert.ok(m.lp(o) < 4000);
});

// ── B. Trampas en cruz ──────────────────────────────────────────────
caso('ejemplo de la orden: 0 atacante, 1 libre, 2 enemigo, 3 trampa → actúa antes del combate', (m, v, o) => {
  m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('freeze'), 3, 3); m.ataca(3, 0, 3, 2);
  assert.equal(m.campo(), 0, 'la trampa se gastó'); assert.equal(m.en(3, 2), `${o}:${DEBIL}`, 'no hubo combate');
  assert.equal(m.lp(o), 4000); assert.deepEqual(m.donde(), [3, 1], 'nunca ocupó la casilla del objetivo');
  assert.ok(m.ej('A.frozen') > 0); assert.equal(m.ej('A.acted && A.ataco'), true);
});
caso('una trampa junto a la casilla intermedia corta el ataque allí', (m, v, o) => {
  m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('freeze'), 2, 1); m.ataca(3, 0, 3, 2);
  assert.deepEqual(m.donde(), [3, 1]); assert.equal(m.en(3, 2), `${o}:${DEBIL}`); assert.equal(m.campo(), 0);
});
caso('en un ataque contiguo también se comprueba la casilla objetivo', (m, v, o) => {
  m.ataque(LISO, 3, 1, false); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('freeze'), 4, 2); m.ataca(3, 1, 3, 2);
  assert.deepEqual(m.donde(), [3, 1]); assert.equal(m.en(3, 2), `${o}:${DEBIL}`);
});
caso('las trampas en diagonal al recorrido y al objetivo no se activan', (m, v, o) => {
  m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, m.id('freeze'), 4, 3); m.pon(o, m.id('freeze'), 2, 3); m.ataca(3, 0, 3, 2);
  assert.equal(m.campo(), 2); assert.deepEqual(m.donde(), [3, 2]);
});
caso('con dos rutas, solo cuentan las trampas de la elegida', (m, v, o) => {
  for (const [camino, quedan] of [[[{ r: 2, c: 3 }, { r: 2, c: 4 }], 0], [[{ r: 3, c: 4 }, { r: 2, c: 4 }], 1]]) {
    const n = mesa(v, o); n.ataque(LISO, 3, 3); n.pon(o, DEBIL, 2, 4); n.pon(o, n.id('freeze'), 2, 2); n.ataca(3, 3, 2, 4, camino);
    assert.equal(n.campo(), quedan);
  }
});
caso('atacar al avatar o a una carta boca abajo comprueba igual las trampas vecinas', (m, v, o) => {
  m.ataque(LISO, 3, 0); m.ej(`avatar('${o}',3,2)`); m.pon(o, m.id('freeze'), 3, 3); m.ataca(3, 0, 3, 2);
  assert.equal(m.lp(o), 4000); assert.equal(m.campo(), 0);
  const n = mesa(v, o); n.ataque(LISO, 3, 0); n.pon(o, 130, 3, 2); n.pon(o, n.id('freeze'), 3, 3); n.ataca(3, 0, 3, 2);
  assert.equal(n.en(3, 2), `${o}:130`, 'el señuelo sigue'); assert.equal(n.campo(), 1);
});
caso('Fantasma Menor y Guerrero del Océano en océano no activan trampas de cercanía', (m, v, o) => {
  for (const id of [28, 90]) {
    const n = mesa(v, o); n.ej("G.board[3][0].terrain=TERRAINS.find(t=>t.id==='ocean')"); n.ataque(id, 3, 0);
    n.pon(o, 176, 3, 2); n.pon(o, n.id('freeze'), 3, 3); n.pon(o, n.id('freeze'), 2, 1); n.ataca(3, 0, 3, 2);
    assert.equal(n.campo(), 2, 'carta ' + id);
  }
});

// ── C. Qué anula el ataque ──────────────────────────────────────────
const conTrampa = (m, o, id) => { m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, id, 3, 3); m.ataca(3, 0, 3, 2); };
for (const s of ['negate', 'freeze', 'web', 'abyss', 'whirlTrap', 'roots', 'noAtk', 'pushBack', 'slip', 'pit', 'fakeTrap', 'darkVortex', 'iceStorm']) {
  caso(`anula el ataque: ${s}`, (m, v, o) => {
    conTrampa(m, o, m.id(s));
    assert.equal(m.en(3, 2), `${o}:${DEBIL}`); assert.equal(m.lp(o), 4000); assert.equal(m.campo(), 0);
    if (s === 'pit') assert.equal(m.ej(`G.${v}Hand.length`), 1);
    if (s === 'negate' || s === 'pit') assert.equal(m.donde(), null); else assert.equal(m.ej('A.acted && A.ataco'), true, 'perdió su ataque');
    if (s === 'pushBack') assert.deepEqual(m.donde(), [3, 0], 'retrocede alejándose del objetivo');
  });
}
caso('reducir ATK: el combate sigue con el valor nuevo', (m, v, o) => {
  conTrampa(m, o, m.id('weaken800'));
  const atk = m.ej(`carta(${LISO}).atk`) - 800;
  assert.deepEqual(m.donde(), [3, 2]); assert.equal(4000 - m.lp(o), atk + Math.floor(atk * 0.2) - 1200);
});
caso('aumentar la DEF del defensor: el combate sigue y puede cambiar el resultado', (m, v, o) => {
  // Ninguna carta actual lo hace; se define una de prueba para fijar la regla
  m.ej("DAL_TRAMPAS.T.pruebaDef={en:'cerca',monstruo:1,hacer:(x)=>{const p=G.board[x.previo.r][x.previo.c].piece;DAL_TRAMPAS.cambiar(p,null,'def',5000);return 'sube DEF';}}");
  m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2, 'def'); m.ej('globalThis.D=P'); m.pon(o, m.id('freeze'), 3, 3);
  m.ej(`G.${o}Field[0].card.special='pruebaDef'`); m.ataca(3, 0, 3, 2);
  assert.equal(m.ej('D.card.def'), 6000); assert.equal(m.en(3, 2), `${o}:${DEBIL}`); assert.equal(m.donde(), null, 'hubo combate y perdió el atacante');
});
caso('quitar LP: el ataque continúa, salvo que termine el duelo', (m, v, o) => {
  conTrampa(m, o, 51); assert.equal(m.lp(v), 3500); assert.deepEqual(m.donde(), [3, 2]);
  const n = mesa(v, o); n.ej(`G.${v}LP=400`); conTrampa(n, o, 51);
  assert.equal(n.ej('G.gameOver'), true); assert.equal(n.en(3, 2), `${o}:${DEBIL}`);
});
caso('una trampa actúa una sola vez por acción, aunque deje una copia', (m, v, o) => {
  m.ej(`globalThis.veces=0;{const h=DAL_TRAMPAS.T.multiTrap.hacer;DAL_TRAMPAS.T.multiTrap.hacer=(x)=>{veces++;return h(x);};}`);
  conTrampa(m, o, m.id('multiTrap'));
  assert.equal(m.ej('veces'), 1); assert.equal(m.campo(), 1, 'la copia queda para la próxima acción'); assert.deepEqual(m.donde(), [3, 2]);
  assert.equal(m.ej('G.trampas.accion'), null, 'la acción se cierra');
});
caso('dos trampas distintas que no anulan actúan una vez cada una', (m, v, o) => {
  m.ataque(LISO, 3, 0); m.pon(o, DEBIL, 3, 2); m.pon(o, 51, 3, 3); m.pon(o, 51, 2, 2); m.ataca(3, 0, 3, 2);
  assert.equal(m.lp(v), 3000); assert.equal(m.campo(), 0); assert.deepEqual(m.donde(), [3, 2]);
});
caso('Escudo de Fuerza detiene el ataque sin gastar las trampas del objetivo', (m, v, o) => {
  m.ej(`G.${o}Fuerza=true`); conTrampa(m, o, 51); assert.equal(m.campo(), 1); assert.equal(m.lp(v), 3800); assert.equal(m.en(3, 2), `${o}:${DEBIL}`);
});

// ── Interfaz del jugador e IA ───────────────────────────────────────
test('el jugador toca un enemigo a dos casillas: se marca como ataque y combate', () => {
  const m = mesa('p1', 'p2'); m.ataque(LISO, 3, 1); m.pon('p2', DEBIL, 3, 3);
  m.ej('selectPiece(3,1,A)'); assert.deepEqual(m.json("G.highlights.filter(h=>h.r===3&&h.c===3).map(h=>h.type)"), ['hl-atk']);
  m.ej('onCellClick(3,3)'); m.avanzar(300);
  assert.deepEqual(m.donde(), [3, 3]);
});
test('con una carta oculta junto a una de las rutas, el jugador elige por dónde atacar', () => {
  const m = mesa('p1', 'p2'); m.ataque(LISO, 3, 3); m.pon('p2', DEBIL, 2, 4); m.pon('p2', m.id('freeze'), 2, 2);
  m.ej('selectPiece(3,3,A)'); m.ej('onCellClick(2,4)');
  assert.deepEqual(m.json("G.highlights.map(h=>h.r+','+h.c)").sort(), ['2,3', '3,4']);
  m.ej('onCellClick(3,4)'); m.avanzar(300);
  assert.deepEqual(m.donde(), [2, 4]); assert.equal(m.campo(), 1);
});
test('un doble toque no ataca dos veces', () => {
  const m = mesa('p1', 'p2'); m.ataque(LISO, 3, 1); m.ej("avatar('p2',3,3)"); m.ej('selectPiece(3,1,A)');
  m.ej('onCellClick(3,3)'); m.ej('onCellClick(3,3)'); m.avanzar(400); const lp = m.lp('p2'); m.avanzar(400);
  assert.equal(m.lp('p2'), lp); assert.deepEqual(m.donde(), [3, 2]);
});
test('la IA ve y ejecuta el ataque a dos casillas por la ruta que roza menos cartas ocultas', () => {
  const m = mesa('p2', 'p1'); m.ataque(LISO, 3, 3); m.pon('p1', DEBIL, 2, 4); m.pon('p1', 130, 2, 2);
  const d = m.json('DAL_IA.decidirMonstruo(DAL_IA.vista(G,inHabitat),DAL_IA.vista(G,inHabitat).yo.mons[0],1)');
  assert.equal(d.tipo, 'atacar'); assert.deepEqual(d.camino[0], { r: 3, c: 4 });
  m.ej(`aiMoveMon(G.p2Mons[0],${JSON.stringify(d)})`); assert.deepEqual(m.donde(), [2, 4]);
});
test('la IA cuenta como amenaza a un rival que está a dos casillas en su hábitat', () => {
  const m = mesa('p2', 'p1'); m.ej("avatar('p2',1,3)"); m.pon('p1', LISO, 3, 3);
  const a = () => m.ej('DAL_IA.amenaza(DAL_IA.vista(G,inHabitat),G.p2Pos).total');
  assert.equal(a(), 0); m.ej(`G.board[3][3].terrain=TERRAINS.find(t=>t.id===carta(${LISO}).habitat)`); assert.ok(a() > 0);
});
