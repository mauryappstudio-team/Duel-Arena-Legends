// Reinos, disponibilidad, barajas, tableros y mazos guardados
const { test } = require('node:test');
const assert = require('node:assert');
const R = require('../reinos.js');
const { crear } = require('./arnes.js');
const cat = JSON.parse(crear().ej('JSON.stringify(CARDS)'));
const g = (id) => cat.find((c) => c.id === id);
const J = (m, x) => JSON.parse(m.ej(`JSON.stringify(${x})`));

R.REINOS.forEach((r) => test(`${r.nombre}: 50 cartas y mazo de 40 jugable`, () => {
  const m = R.lista(r.mazo).map(g); const t = m.concat(R.lista(r.reserva).map(g));
  assert.equal(m.length, 40); assert.equal(t.length, 50);
  const mo = m.filter((c) => c.type === 'monster');
  assert.ok(mo.filter((c) => c.lv <= 4).length >= 16, 'monstruos sin sacrificio');
  assert.ok(mo.filter((c) => c.habitat === r.habitat).length > mo.length * 0.6, 'mayoría de su hábitat');
  assert.ok(mo.some((c) => c.habitat !== r.habitat), 'también de otros');
  t.forEach((c) => { assert.equal(R.disponibilidad(c), 'lanzamiento', c.name); assert.notEqual(c.rarity, 'legendary', c.name); });
  t.forEach((c) => assert.ok(t.filter((x) => x.id === c.id).length <= 3, c.name));
}));

test('Los tres hábitats reservados suman 50 monstruos y no salen en sobres ni recompensas', () => {
  assert.equal(cat.filter((c) => R.disponibilidad(c) === 'reserva').length, 50);
  const m = crear();
  m.ej("PLAYER.rankPts=0;CARD_COPIES={};for(let i=0;i<300;i++){for(const r of ['common','rare','epic','legendary'])unlockAlbumSlots(r,1);for(const p of ['common','elite'])generatePackCards(p,5).forEach(c=>{CARD_COPIES[c.id]=1;});}");
  Object.keys(J(m, 'CARD_COPIES')).forEach((id) => assert.equal(R.disponibilidad(g(Number(id))), 'lanzamiento', g(Number(id)).name));
});
test('Las cartas avanzadas se abren jugando, desde Oro I, y antes en sobres premium', () => {
  const t = g(29);
  assert.ok(!R.obtenible(t, { rango: 3 })); assert.ok(R.obtenible(t, { rango: 4 })); assert.ok(R.obtenible(t, { rango: 0, premium: true }));
  assert.ok(!R.obtenible(g(3), { rango: 10, premium: true }), 'Rey Lich espera a su reino');
});
test('Al abrir un reino, sus cartas y su terreno entran solos', () => {
  R.HABITATS.dark.activo = true;
  try { assert.equal(R.disponibilidad(g(3)), 'lanzamiento'); let v = 0; for (let i = 0; i < 20; i++) v += R.tablero({}).flat().includes('dark'); assert.ok(v > 0); } finally { R.HABITATS.dark.activo = false; }
});
test('Tableros: 7x7, solo hábitats activos, iguales para los dos y variados', () => {
  const vistos = new Set();
  for (const main of [null, 'forest', 'ocean', 'volcano']) for (let i = 0; i < 60; i++) {
    const b = R.tablero({ mainTerrain: main }); vistos.add(b.flat().join());
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) { assert.ok(R.HABITATS[b[r][c]].activo); assert.equal(b[r][c], b[6 - r][6 - c]); }
    if (main) assert.ok(b.flat().filter((x) => x === main).length >= 22);
    else Object.keys(R.HABITATS).filter((h) => R.HABITATS[h].activo).forEach((h) => assert.ok(b.flat().filter((x) => x === h).length >= 4, h));
  }
  assert.ok(vistos.size > 200);
});
test('Elegir reino entrega 50 cartas y un mazo de 40; el rival usa otro reino', () => {
  const m = crear(); m.ej("startBattle('reino_bosque')");
  assert.equal(J(m, 'Object.values(CARD_COPIES).reduce((a,b)=>a+b,0)'), 50);
  assert.equal(J(m, 'CUSTOM_DECK.length'), 40); assert.equal(J(m, 'sanearMazo(CUSTOM_DECK).length'), 40);
  assert.equal(J(m, 'G.p1Hand.length+G.p1Deck.length'), 40);
  for (let i = 0; i < 40; i++) assert.notEqual(m.ej("DAL_REINOS.rival('reino_bosque')"), 'reino_bosque');
});
test('La mano inicial siempre trae dos monstruos sin sacrificio, para ambos', () => {
  const m = crear();
  for (let i = 0; i < 60; i++) { const n = J(m, "(initGame('reino_montana'),['p1Hand','p2Hand'].map(h=>G[h].filter(c=>c.type==='monster'&&!sacRequired(c)).length))"); assert.ok(Math.min(...n) >= 2); }
});
test('Varios mazos: se crean, nombran, cambian, borran y sobreviven al cierre', () => {
  const m = crear();
  m.ej("startBattle('reino_fuego');nuevoMazo('Ofensivo');dbAdd(96);dbAdd(96);dbAdd(96);dbAdd(96);saveGame()");
  assert.deepEqual(J(m, 'CUSTOM_DECK'), [96, 96, 96], 'máximo tres copias');
  m.ej("usarMazo(0)"); assert.equal(J(m, 'CUSTOM_DECK.length'), 40);
  m.ej("usarMazo(1);renombrarMazo('  Llamas  ')");
  const n = crear(JSON.parse(m.almacen.DAL_save_v1)); n.ej('loadGame()');
  assert.deepEqual(J(n, 'PLAYER.mazos.map(x=>[x.nombre,x.ids.length])'), [['Imperio del Fuego', 40], ['Llamas', 3]]);
  assert.deepEqual(J(n, 'CUSTOM_DECK'), [96, 96, 96]);
  assert.ok(n.ej('borrarMazo(1)')); assert.equal(J(n, 'CUSTOM_DECK.length'), 40); assert.ok(!n.ej('borrarMazo(0)'), 'queda al menos uno');
  assert.equal(J(n, 'CARD_COPIES[96]'), 3, 'borrar un mazo no quita cartas');
});
test('Un mazo incompleto se guarda como borrador pero no se juega', () => {
  const m = crear(); m.ej("startBattle('reino_oceano');G.turnNum=99;nuevoMazo('Corto');dbAdd(90);playCustomDeck()");
  assert.equal(J(m, 'G.turnNum'), 99);
});
test('Una partida anterior conserva cartas y mazo, y puede sumar un reino', () => {
  const v = { starterDeckId: 'undead', cardCopies: { 3: 1, 64: 2, 14: 1 }, coins: 777, customDeck: [3, 64, 64] };
  const m = crear(v); m.ej('loadGame()');
  assert.equal(J(m, 'PLAYER.starterDeckId'), 'undead'); assert.equal(J(m, 'copiesOwned(64)'), 2);
  m.ej("PLAYER.starterDeckId='reino_oceano';unlockStarterDeck('reino_oceano');saveGame()");
  assert.equal(J(m, 'copiesOwned(3)'), 1); assert.equal(J(m, 'PLAYER.coins'), 777);
  assert.deepEqual(J(m, 'PLAYER.mazos.map(x=>x.ids.length)'), [3, 40]);
});
test('Cada carta tiene clase y ninguna queda sin clasificar', () => {
  cat.forEach((c) => { assert.ok(['monstruo', 'universal', 'combinacion', 'especializada'].includes(R.clase(c))); assert.ok(['lanzamiento', 'progresion', 'reserva'].includes(R.disponibilidad(c))); });
  const l = Object.values(R.AFINIDAD).flat(); assert.equal(new Set(l).size, l.length, 'sin repetir'); l.forEach((i) => assert.notEqual(g(i).type, 'monster', i));
});
test('Los consejos del mazo avisan de demasiados sacrificios', () => {
  const s = (c) => (c.lv <= 4 ? 0 : 1); const a = R.analizar(Array(30).fill(g(1)).concat(Array(10).fill(g(41))), s);
  assert.ok(a.avisos.some((x) => /sacrificios/.test(x))); assert.equal(R.analizar(R.lista(R.REINOS[0].mazo).map(g), s).avisos.length, 0);
});
