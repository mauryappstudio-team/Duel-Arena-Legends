// Correcciones de la prueba de Mauricio (24/12/2026): movimiento, ataques,
// trampas durante el camino, congelamiento, sacrificios, IA y ficha de carta.
// node --test juego/test/correcciones.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('../reglas.js');
const { crear } = require('./arnes.js');

const LISO = 9; // monstruo sin excepciones de movimiento ni ataque
const mesa = (dif) => { const j = crear(); j.duelo(dif); j.ej('setPhase("move"); G.turnNum=5;'); return j; };
const habitat = (j, id, r, c) => j.ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id===carta(${id}).habitat)`);
const plano = (j, codigo) => JSON.parse(j.ej(`JSON.stringify(${codigo})`));
const destinos = (j, r, c, tipo = 'hl-move') => plano(j, `getMoves(${r},${c},G.board[${r}][${c}].piece).filter(h=>h.type==='${tipo}').map(h=>h.r+','+h.c)`).sort();
const orto = (r, c) => [`${r - 1},${c}`, `${r + 1},${c}`, `${r},${c - 1}`, `${r},${c + 1}`].sort();
const idFreeze = (j) => j.ej("CARDS.find(c=>c.special==='freeze').id");

// ── Movimiento ──────────────────────────────────────────────────────
test('fuera de su hábitat: un paso ortogonal, nunca diagonal', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk')`);
  assert.deepEqual(destinos(j, 3, 3), orto(3, 3));
});

test('en su hábitat: hasta dos pasos, rectos o cambiando de dirección', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk')`); habitat(j, LISO, 3, 3);
  const d = destinos(j, 3, 3);
  assert.equal(d.length, 12, 'las 12 casillas a distancia 1 o 2 por pasos ortogonales');
  assert.ok(d.includes('2,4') && d.includes('1,3'), 'arriba+derecha y arriba+arriba');
  assert.ok(!d.includes('1,1') && !d.includes('3,3'));
});

test('el beneficio depende de la casilla de salida, no de la de llegada', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk')`); habitat(j, LISO, 3, 4);
  assert.deepEqual(destinos(j, 3, 3), orto(3, 3));
});

test('cada casilla intermedia debe estar libre: en esquina bloqueada no hay diagonal', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk');poner('p2',${LISO},2,3,'atk');poner('p1',${LISO},3,4,'atk')`); habitat(j, LISO, 3, 3);
  const d = destinos(j, 3, 3);
  assert.ok(!d.includes('2,4'), 'los dos caminos a (2,4) están ocupados');
  assert.ok(!d.includes('1,3') && !d.includes('3,5'), 'no se atraviesan monstruos');
  assert.ok(d.includes('4,2'));
});

test('todo camino ofrecido avanza de una en una casilla ortogonal y libre', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk');poner('p2',${LISO},2,3,'atk')`); habitat(j, LISO, 3, 3);
  plano(j, "getMoves(3,3,G.board[3][3].piece).filter(h=>h.type==='hl-move')").forEach((h) => h.caminos.forEach((k) => {
    let [r, c] = [3, 3];
    k.forEach((p) => { assert.equal(Math.abs(p.r - r) + Math.abs(p.c - c), 1); assert.ok(!(p.r === 2 && p.c === 3)); r = p.r; c = p.c; });
    assert.deepEqual([r, c], [h.r, h.c]);
  }));
});

test('un monstruo que ya se movió no vuelve a moverse ese turno', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk')`);
  j.ej('G.highlights=getMoves(3,3,G.board[3][3].piece);movePiece(3,3,3,4)');
  assert.equal(j.ej('G.board[3][4].piece.acted'), true);
  assert.deepEqual(destinos(j, 3, 4), []);
});

test('el avatar da un solo paso ortogonal', () => {
  const j = mesa(); j.ej("avatar('p1',3,3)");
  assert.deepEqual(destinos(j, 3, 3), orto(3, 3));
});

test('excepciones de movimiento solo en las cartas que las describen', () => {
  const j = crear(); j.duelo(); j.ej('setPhase("move")');
  const conDiagonal = [];
  for (const id of plano(j, "CARDS.filter(c=>c.type==='monster').map(c=>c.id)")) {
    const t = { ocup: { 24: 'yo' }, ids: { 24: id }, terreno: [] };
    const card = plano(j, `carta(${id})`);
    const m = R.movimientos(t, 3, 3, card, 'yo');
    if (m.length !== 4) conDiagonal.push(id);
  }
  assert.deepEqual(conDiagonal.sort((a, b) => a - b), [18, 72, 87], 'Grifo Dorado, Elemental de Viento y Espectro Nocturno');
});

// ── Ataques ─────────────────────────────────────────────────────────
test('ataca solo a los cuatro contiguos: las diagonales están prohibidas', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk')`); habitat(j, LISO, 3, 3);
  for (const [r, c] of [[2, 2], [2, 3], [2, 4], [3, 2], [3, 4], [4, 2], [4, 3], [4, 4], [1, 3], [3, 5]]) j.ej(`poner('p2',${LISO},${r},${c},'atk')`);
  assert.deepEqual(destinos(j, 3, 3, 'hl-atk'), orto(3, 3), 'ni en diagonal ni a dos casillas, aunque esté en su hábitat');
});

test('ninguna carta del catálogo ataca en diagonal; a distancia, solo 13, 94 y 119', () => {
  const j = crear(); const lejos = [];
  for (const card of plano(j, "CARDS.filter(c=>c.type==='monster')")) {
    const ocup = { 24: 'yo' }; const ids = { 24: card.id };
    [[2, 2], [2, 4], [4, 2], [4, 4]].forEach(([r, c]) => { ocup[r * 7 + c] = 'rival'; ids[r * 7 + c] = LISO; });
    ocup[1 * 7 + 3] = 'rival'; ids[1 * 7 + 3] = LISO; ocup[3 * 7 + 6] = 'rival'; ids[3 * 7 + 6] = 'avatar';
    const a = R.ataques({ ocup, ids, terreno: [] }, 3, 3, card, 'yo');
    assert.ok(a.every((x) => x.r === 3 || x.c === 3), `carta ${card.id} en diagonal`);
    if (a.length) lejos.push(card.id);
  }
  assert.deepEqual(lejos.sort((a, b) => a - b), [13, 94, 119]);
});

test('el ataque a distancia no mueve al atacante', () => {
  const j = mesa(); j.ej("poner('p1',119,3,3,'atk');poner('p2',21,1,3,'atk')");
  assert.deepEqual(destinos(j, 3, 3, 'hl-atk'), ['1,3']);
  j.ej('combat(3,3,1,3)');
  assert.equal(j.ej('G.board[3][3].piece.card.id'), 119);
});

// ── Trampas durante el camino ───────────────────────────────────────
for (const [o, v] of [['p1', 'p2'], ['p2', 'p1']]) {
  // camino (3,1)→(3,2)→(3,3) con la trampa junto a la casilla intermedia
  const recorre = (j, tr, tc, id) => j.ej(`G.turn='${v}';globalThis.T=poner('${o}',${id},${tr},${tc});globalThis.M=poner('${v}',${LISO},3,1,'atk');recorrerCamino('${v}',G.${v}Mons[0],M,[{r:3,c:2},{r:3,c:3}],false)`);
  test(`la trampa se activa en la casilla intermedia y corta el movimiento · dueño ${o}`, () => {
    const j = mesa();
    assert.equal(recorre(j, 2, 2, idFreeze(j)), 1, 'solo dio un paso');
    assert.equal(j.ej('G.board[3][2].piece===M && M.frozen>0'), true);
    assert.equal(j.ej(`G.${o}Field.length`), 0, 'la trampa se reveló y se gastó');
    assert.equal(j.ej(`G.${o}Grave.length`), 1);
    assert.deepEqual(j.errores, []);
  });
  test(`una trampa en diagonal al camino no se activa · dueño ${o}`, () => {
    const j = mesa();
    assert.equal(recorre(j, 2, 4, idFreeze(j)), 2);
    assert.equal(j.ej(`G.${o}Field.length`), 1);
  });
  test(`una trampa que no inmoviliza actúa y el monstruo termina el camino · dueño ${o}`, () => {
    const j = mesa();
    assert.equal(recorre(j, 2, 2, j.ej("CARDS.find(c=>c.special==='weaken800').id")), 2);
    assert.equal(j.ej(`carta(${LISO}).atk-M.card.atk`), 800);
  });
  test(`las trampas propias no se activan · dueño ${v}`, () => {
    const j = mesa();
    j.ej(`poner('${v}',${idFreeze(j)},2,2);globalThis.M=poner('${v}',${LISO},3,1,'atk')`);
    assert.equal(j.ej(`recorrerCamino('${v}',G.${v}Mons[0],M,[{r:3,c:2},{r:3,c:3}],false)`), 2);
    assert.equal(j.ej(`G.${v}Field.length`), 1);
  });
}

test('ejemplo de Mauricio: -300 ATK y congelado dos turnos', () => {
  const j = mesa();
  j.ej(`globalThis.T=poner('p2',${idFreeze(j)},2,2);T.card.restaAtk=300;G.p2Field[0].card.restaAtk=300;globalThis.M=poner('p1',${LISO},3,1,'atk')`);
  habitat(j, LISO, 3, 1);
  j.ej('G.highlights=getMoves(3,1,M);movePiece(3,1,3,3,[{r:3,c:2},{r:3,c:3}])');
  assert.equal(j.ej('G.board[3][2].piece===M'), true, 'se detuvo en la casilla intermedia');
  assert.equal(j.ej(`carta(${LISO}).atk-M.card.atk`), 300);
  const est = plano(j, 'DAL_TRAMPAS.estados(M)');
  assert.deepEqual(est.map((e) => [e.tipo, e.txt]), [['inmovil', '2'], ['debil', '-300 ATK']]);
});

test('congelado dos turnos: pierde exactamente sus dos turnos siguientes', () => {
  const j = mesa();
  j.ej(`globalThis.M=poner('p1',${LISO},5,1,'atk');poner('p2',${idFreeze(j)},4,1);checkAdjacentTraps(5,1,'p1')`);
  const puede = [];
  for (let i = 0; i < 3; i++) { j.ej('applyTurnEffects();G.turnNum++'); puede.push(j.ej('!(M.frozen>0)')); }
  assert.deepEqual(puede, [false, false, true]);
});

test('con cartas ocultas junto a una ruta, el jugador elige por dónde pasar', () => {
  const j = mesa(); j.ej(`poner('p1',${LISO},3,3,'atk');poner('p2',${idFreeze(j)},1,3)`); habitat(j, LISO, 3, 3);
  j.ej('selectPiece(3,3,G.board[3][3].piece)'); j.ej('onCellClick(2,4)');
  assert.deepEqual(plano(j, "G.highlights.map(h=>h.r+','+h.c)").sort(), ['2,3', '3,4']);
  j.ej('onCellClick(3,4)');
  assert.equal(j.ej('G.board[2][4].piece?.card.id'), LISO);
  assert.equal(j.ej('G.p2Field.length'), 1, 'por ese lado no roza la trampa');
});

// ── Sacrificios ─────────────────────────────────────────────────────
test('tabla de sacrificios: nueva y anterior', () => {
  const f = (regla) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv) => R.sacrificios({ type: 'monster', lv }, regla));
  assert.deepEqual(f('anterior'), [0, 0, 0, 1, 1, 2, 2, 3, 3, 3]);
  assert.deepEqual(f('nueva'), [0, 0, 0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(R.sacrificios({ type: 'spell' }), 0);
});

test('la regla elegida queda fija durante el duelo y se guarda', () => {
  const j = crear(); assert.equal(j.ej('PLAYER.reglaSacrificios'), 'nueva');
  j.ej("PLAYER.reglaSacrificios='anterior'"); j.duelo(); j.ej("PLAYER.reglaSacrificios='nueva'");
  assert.equal(j.ej('sacRequired({type:"monster",lv:4})'), 1);
  const k = crear({ reglaSacrificios: 'anterior', starterDeckId: 'dragons' }); k.ej('loadGame()');
  assert.equal(k.ej('PLAYER.reglaSacrificios'), 'anterior');
  // Una partida guardada con la versión de prueba toma la regla nueva
  const v = crear({ reglaSacrificios: 'actual', starterDeckId: 'dragons' }); v.ej('loadGame()');
  assert.equal(v.ej('PLAYER.reglaSacrificios'), 'nueva');
});

test('la IA no puede invocar sin pagar los mismos sacrificios', () => {
  const j = mesa(); j.ej(`G.p2Hand=[carta(${j.ej("CARDS.find(c=>c.type==='monster'&&c.lv===5).id")})]`);
  const intenta = (sac) => j.ej(`aiSummon({card:G.p2Hand[0],sac:${sac},modo:'atk',r:1,c:1})`);
  assert.equal(intenta('[]'), false); assert.equal(intenta('[{r:4,c:4}]'), false, 'sacrificio inexistente');
  j.ej(`poner('p2',${LISO},2,2,'atk')`);
  intenta('[{r:2,c:2}]');
  assert.equal(j.ej('G.board[1][1].piece?.card.lv'), 5); assert.equal(j.ej('G.board[2][2].piece'), null);
});

// ── IA ──────────────────────────────────────────────────────────────
test('la IA nunca ataca en diagonal ni a dos casillas, y sus caminos son ortogonales', () => {
  const j = mesa('hard');
  j.ej(`poner('p2',${LISO},3,3,'atk');poner('p1',21,2,2,'atk');poner('p1',21,4,4,'atk')`); habitat(j, LISO, 3, 3);
  assert.deepEqual(plano(j, "DAL_IA.objetivos(DAL_IA.vista(G,inHabitat),DAL_IA.vista(G,inHabitat).yo.mons[0]).map(o=>o.r+','+o.c)"), []);
  const d = plano(j, 'DAL_IA.decidirMonstruo(DAL_IA.vista(G,inHabitat),DAL_IA.vista(G,inHabitat).yo.mons[0],()=>0)');
  assert.notEqual(d.tipo, 'atacar');
  let p = { r: 3, c: 3 };
  (d.camino || []).forEach((q) => { assert.equal(Math.abs(q.r - p.r) + Math.abs(q.c - p.c), 1); p = q; });
});

test('cuando va perdiendo y puede avanzar, la IA no se queda quieta', () => {
  for (const dif of ['easy', 'medium', 'hard']) {
    const j = mesa(dif); j.ej(`G.p2LP=900;poner('p2',${LISO},1,3,'atk')`);
    assert.equal(j.ej('DAL_IA.decidirMonstruo(DAL_IA.vista(G,inHabitat),DAL_IA.vista(G,inHabitat).yo.mons[0],()=>0).tipo'), 'mover', dif);
  }
});

test('la IA no distingue qué carta oculta tiene delante', () => {
  const decide = (id) => {
    const j = mesa('hard'); j.ej(`poner('p2',${LISO},2,3,'atk');poner('p1',${id},4,3,'def',true)`);
    return j.ej('JSON.stringify([DAL_IA.vista(G,inHabitat).ids,DAL_IA.decidirMonstruo(DAL_IA.vista(G,inHabitat),DAL_IA.vista(G,inHabitat).yo.mons[0],()=>0)])');
  };
  const j = crear(); const trampa = idFreeze(j);
  assert.equal(decide(trampa), decide(41)); assert.equal(decide(trampa), decide(67));
});

// ── Ficha y efectos corregidos ──────────────────────────────────────
test('la ficha de todas las cartas tiene todos sus datos', () => {
  const j = crear();
  for (const [id, tipo] of plano(j, 'CARDS.map(c=>[c.id,c.type])')) {
    const d = plano(j, `DAL_FICHA.datos(carta0(${id}))`.replace('carta0(' + id + ')', `CARDS.find(c=>c.id===${id})`));
    const filas = Object.fromEntries(d.filas);
    assert.ok(d.nombre && d.tipo && d.efecto, `carta ${id}`);
    if (tipo === 'monster') assert.ok(d.nivel && d.atk >= 0 && d.def >= 0 && d.habitat !== 'Ninguno' && filas.Movimiento && filas.Sacrificios, `monstruo ${id}`);
    else assert.ok(filas['Se activa'] && filas['Duración'], `carta ${id}`);
  }
});

test('la ficha se abre en cualquier fase y dice por qué no se puede jugar', () => {
  const j = crear(); j.duelo(); j.ej('G.phase="avatar";G.p1Hand=[carta(67)];onHandClick(0)');
  assert.ok(j.els.modalCard.classList.contains('show')); assert.match(j.els.modalSacInfo.textContent, /avatar/);
  assert.ok(!/startSummon/.test(j.els.modalOpts.innerHTML));
  j.ej('closeModal("modalCard");setPhase("summon");onHandClick(0)');
  assert.match(j.els.modalSacInfo.textContent, /Necesita 3 sacrificios/);
});

test('efectos corregidos: Debilitar vence, Espíritu del Mar cura y Caballero Lunar suma 300 una vez', () => {
  const j = mesa(); j.ej("setPhase('summon');globalThis.M=poner('p2',9,2,2,'atk');G.p1Hand=[CARDS.find(c=>c.special==='weaken')];castSpellFromHand(0)");
  assert.equal(j.ej('carta(9).atk-M.card.atk'), 500);
  j.ej("DAL_TRAMPAS.finTurno('p1')"); assert.equal(j.ej('carta(9).atk-M.card.atk'), 0);
  const k = mesa(); k.ej("G.p1LP=2000;poner('p1',75,5,5,'atk');G.board[5][5].terrain=TERRAINS.find(t=>t.id==='ocean');applyTurnEffects()");
  assert.equal(k.ej('G.p1LP'), 2050);
  const m = mesa(); m.ej("globalThis.M=poner('p1',16,5,5,'def');endTurn()");
  assert.equal(m.ej('DAL_EFECTOS.valorDef(G,M,5,5)-carta(16).def'), 300); assert.equal(m.ej('M.card.def'), m.ej('carta(16).def'));
});

test('Invocación Masiva permite invocar varios monstruos de nivel bajo', () => {
  const j = mesa(); j.ej("G.massSummonActive=2;G.summoned=true");
  assert.equal(j.ej('puedeInvocar({type:"monster",lv:3})'), true); assert.equal(j.ej('puedeInvocar({type:"monster",lv:5})'), false);
});
