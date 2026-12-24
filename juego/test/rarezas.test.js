// Cinco rarezas, probabilidades de los sobres y recompensas de duelo.
const { test } = require('node:test'); const assert = require('node:assert/strict'); const eq = assert.equal;
const { crear } = require('./arnes.js'); const Z = require('../rarezas.js'); const R = require('../reinos.js');
const J = (m, x) => JSON.parse(m.ej(`JSON.stringify(${x})`));
const semilla = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const m = crear(); const C = J(m, 'CARDS');
const pozoDe = (rango) => (r, premium) => C.filter((c) => c.rarity === r && R.obtenible(c, { rango, premium }));

test('Cada carta tiene una sola rareza y el reparto sigue 50/26/14/8/2', () => {
  const ids = Object.values(Z.LISTAS).flat(); eq(new Set(ids).size, ids.length); ids.forEach((i) => assert.ok(C.some((c) => c.id === i), i));
  const meta = { common: 50, uncommon: 26, rare: 14, epic: 8, legendary: 2 };
  Object.entries(meta).forEach(([r, p]) => { const real = 100 * C.filter((c) => c.rarity === r).length / C.length; assert.ok(Math.abs(real - p) <= 2, `${r} ${real}`); });
});
test('La rareza no depende del nivel', () => {
  const raras = C.filter((c) => c.type === 'monster' && Z.ORDEN.indexOf(c.rarity) <= 2);
  assert.ok(raras.some((c) => c.lv <= 2)); assert.ok(C.some((c) => c.type === 'monster' && c.lv >= 5 && c.rarity === 'common'));
});
test('Las barajas iniciales no llevan legendarias', () => {
  R.REINOS.forEach((r) => [...R.lista(r.mazo), ...R.lista(r.reserva)].forEach((id) => assert.notEqual(Z.de(id), 'legendary', `${r.nombre} ${id}`)));
});
test('Las tablas de cada sobre suman 100', () => {
  const suma = (t) => Object.values(t).reduce((a, b) => a + b, 0);
  Object.values(Z.SOBRES).forEach((s) => { eq(suma(s.primera), 100); eq(suma(s.resto), 100); }); eq(suma(Z.DUELO.cada), 100);
});
for (const tipo of Object.keys(Z.SOBRES)) test(`${Z.SOBRES[tipo].nombre}: lo que sale coincide con lo que anuncia`, () => {
  const az = semilla(7); const n = 6000; const a = {}; const b = {}; const p = pozoDe(1);
  for (let i = 0; i < n; i++) { const l = Z.abrir(tipo, 5, p, az); eq(l.length, 5); l.forEach((c, k) => { const o = k ? b : a; o[c.rarity] = (o[c.rarity] || 0) + 1; assert.notEqual(R.disponibilidad(c), 'reserva'); if (!Z.SOBRES[tipo].avanzadas) assert.notEqual(R.disponibilidad(c), 'progresion'); }); }
  Z.ORDEN.forEach((r) => { assert.ok(Math.abs(100 * (a[r] || 0) / n - (Z.SOBRES[tipo].primera[r] || 0)) < 2, `primera ${r}`); assert.ok(Math.abs(100 * (b[r] || 0) / (4 * n) - (Z.SOBRES[tipo].resto[r] || 0)) < 1.5, `resto ${r}`); });
});
test('Un sobre no repite la misma carta si hay otras de su rareza', () => {
  const az = semilla(3); const p = pozoDe(1); for (let i = 0; i < 500; i++) { const l = Z.abrir('common', 5, p, az); eq(new Set(l.map((c) => c.id)).size, 5); }
});
test('Si una rareza está vacía sale la más cercana, nunca un hueco', () => {
  const solo = (r) => (q) => (q === r ? [{ id: 1, rarity: r }] : []); eq(Z.carta('legendary', solo('rare'), () => 0).rarity, 'rare'); eq(Z.carta('common', solo('epic'), () => 0).rarity, 'epic'); eq(Z.carta('rare', () => [], () => 0), null);
});
test('Ganar un duelo da 3 o 4 cartas, nunca épicas ni legendarias', () => {
  const az = semilla(5); const p = pozoDe(1); let raras = 0;
  for (let i = 0; i < 4000; i++) { const l = Z.premioDuelo(p, az); assert.ok(l.length === 3 || l.length === 4); raras += l.length - 3; l.forEach((c) => assert.ok(!['epic', 'legendary'].includes(c.rarity))); }
  assert.ok(Math.abs(100 * raras / 4000 - 15) < 2);
});
test('Comprar un sobre en el juego cobra, suma 5 copias y no usa dinero real', () => {
  for (const [tipo, coste] of [['common', 200], ['rare', 400], ['premium', 900]]) {
    const j = crear(); j.ej(`PLAYER.gems=1000;for(const k in CARD_COPIES)delete CARD_COPIES[k];buyPack('${tipo}',${coste},'gems')`);
    eq(J(j, 'PLAYER.gems'), 1000 - coste); eq(Object.values(J(j, 'CARD_COPIES')).reduce((a, b) => a + b, 0), 5, tipo);
  }
});
test('El Druida sigue eligiendo entre las mismas trampas básicas que antes', () => {
  assert.ok(C.filter((c) => c.rarityBase === 'common').length > 70); eq(C.find((c) => c.id === 56).rarityBase, 'common'); eq(C.find((c) => c.id === 51).rarityBase, 'rare');
});
test('La ficha dice de dónde sale cada rareza', () => {
  const dice = (id) => J(m, `DAL_FICHA.datos(CARDS.find(c=>c.id===${id}),{coleccion:true}).filas`).find((f) => f[0] === 'Cómo se consigue')[1];
  eq(dice(224), 'Sobre Premium y Pase de Batalla'); eq(dice(29), 'Sobre Premium y Pase de Batalla'); eq(dice(208), 'Duelos, misiones y sobres'); eq(dice(3), 'Llegará con su reino, en otra temporada');
  eq(dice(61), 'Campaña y sobres Élite o Premium'); eq(dice(30), 'Sobre Premium. Desde Oro I, también: campaña y sobres Élite o Premium');
});
for (const z of R.REINOS) test(`Sobre de ${z.nombre}: 80 % de cartas del reino y variedad en cada rareza`, () => {
  const az = semilla(11); const p = pozoDe(1); const n = 4000; let suyas = 0; const pr = {};
  for (let i = 0; i < n; i++) { const l = Z.abrir(z.id, 5, p, az); eq(l.length, 5); l.forEach((c, k) => { if ((R.reinoDe(c) || {}).id === z.id) suyas++; assert.ok(!['epic', 'legendary'].includes(c.rarity)); eq(R.disponibilidad(c), 'lanzamiento'); if (!k) pr[c.rarity] = (pr[c.rarity] || 0) + 1; }); }
  assert.ok(Math.abs(100 * suyas / (5 * n) - 80) < 1.5, `${suyas}`); assert.ok(Math.abs(100 * pr.rare / n - 30) < 2.5); eq(Z.probabilidades(z.id).tema, 80);
  ['common', 'uncommon', 'rare'].forEach((r) => assert.ok(p(r).filter((c) => (R.reinoDe(c) || {}).id === z.id).length >= 3, `${z.nombre}: pocas ${r}`));
});
test('Los sobres de reino se pagan con gemas o monedas del juego, y sin saldo no se abren', () => {
  for (const mon of ['gems', 'coins']) {
    const j = crear(); j.ej(`PLAYER.gems=800;PLAYER.coins=800;for(const k in CARD_COPIES)delete CARD_COPIES[k];buyPack('reino_bosque',750,'${mon}')`); const total = () => Object.values(J(j, 'CARD_COPIES')).reduce((a, b) => a + b, 0);
    eq(J(j, `PLAYER.${mon}`), 50); eq(total(), 5); j.ej(`buyPack('reino_bosque',750,'${mon}')`); eq(J(j, `PLAYER.${mon}`), 50); eq(total(), 5, 'sin saldo no da cartas');
  }
});
