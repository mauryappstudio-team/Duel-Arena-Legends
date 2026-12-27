// Fin de duelo: lo que se muestra coincide con lo que de verdad cambió
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');
const mesa = () => { const j = crear(); j.ej("PLAYER.starterDeckId='reino_fuego';initCampaignState();globalThis.vistos=[];{const m=DAL_FIN.mostrar;DAL_FIN.mostrar=(g,a)=>{const r=m(g,a);vistos.push(r);return r}}"); return j; };
const J = (j, c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
const total = 'Object.values(CARD_COPIES).reduce((a,b)=>a+b,0)';

test('al ganar, las cartas y puntos mostrados son los recibidos', () => {
  const j = mesa(); j.ej("startBattle('reino_fuego');DAL_RAREZAS&&0"); const antes = J(j, `[${total},PLAYER.rankPts,BP_STATE.xp]`);
  j.ej("G.p2LP=0;endGame('p1')"); const [r] = J(j, 'vistos'); const ahora = J(j, `[${total},PLAYER.rankPts,BP_STATE.xp]`);
  assert.equal(r.titulo, '¡Victoria!'); assert.ok(r.cartas.length >= 1);
  assert.equal(r.cartas.reduce((a, c) => a + c.n, 0), ahora[0] - antes[0]);
  assert.equal(r.puntos, ahora[1] - antes[1]); assert.equal(r.xp, ahora[2] - antes[2]);
  assert.deepEqual(r.acciones.map((a) => a.id), ['revancha', 'mazo', 'inicio']);
});
test('al perder no hay cartas, y los puntos no bajan de cero ni se anuncian de más', () => {
  const j = mesa(); j.ej("PLAYER.rankPts=5;startBattle('reino_fuego');G.p1LP=0;endGame('p2')"); const [r] = J(j, 'vistos');
  assert.equal(r.titulo, 'Derrota'); assert.deepEqual(r.cartas, []); assert.equal(r.puntos, -5); assert.equal(r.motivo, 'Te quedaste sin LP.');
});
test('empate: diez puntos y sin cartas', () => {
  const j = mesa(); j.ej("startBattle('reino_fuego');endGame('draw')"); const [r] = J(j, 'vistos');
  assert.equal(r.titulo, 'Empate'); assert.equal(r.puntos, 10); assert.deepEqual(r.cartas, []);
});
test('si se acaban las cartas, el motivo lo explica', () => {
  const j = mesa(); j.ej("startBattle('reino_fuego');G.p1Deck=[];G.p1Hand=[];G.p1LP=900;G.p2LP=1200;endGame('p2')");
  assert.match(J(j, 'vistos')[0].motivo, /agotarse las cartas/);
});
test('campaña: ganar ofrece el nivel siguiente y perder, el mismo nivel', () => {
  const j = mesa(); j.ej("startCampaignLevel(0);endGame('p2')"); let r = J(j, 'vistos')[0];
  assert.deepEqual([r.acciones[0].id, r.acciones[0].nivel, r.acciones[0].txt], ['nivel', 0, 'Intentar de nuevo']); assert.equal(r.rival, 'El Primer Duelo');
  j.ej("DAL_FIN.hacer(vistos[0].acciones[0])"); assert.equal(j.ej('G._campaignLevel'), 0); assert.equal(j.ej('G.gameOver'), false);
  j.ej("endGame('p1')"); r = J(j, 'vistos')[1];
  assert.equal(r.acciones[0].nivel, 1); assert.equal(r.gemas, 50); assert.equal(r.monedas, 100);
  j.ej("DAL_FIN.hacer(vistos[1].acciones[0])"); assert.equal(j.ej('G._campaignLevel'), 1);
});
test('campaña: tras un jefe con desenlace por leer, el botón principal lleva al mapa', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[4]='unlocked';startCampaignLevel(4);PLAYER.historia={vistas:[],pendiente:0};endGame('p1')");
  const r = J(j, 'vistos')[0]; assert.deepEqual([r.acciones[0].id, r.acciones[0].txt], ['mapa', 'Ver el desenlace']); assert.equal(r.fragmento, 1);
});
test('campaña: el último nivel no ofrece uno inexistente', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[49]='unlocked';startCampaignLevel(49);endGame('p1')");
  assert.deepEqual(J(j, 'vistos')[0].acciones.map((a) => a.id), ['mapa']);
});
test('subir y bajar de liga se detecta, y la barra avanza dentro de la liga', () => {
  const j = mesa(); j.ej("PLAYER.dificultad='medium';PLAYER.rankPts=290;startBattle('reino_fuego');endGame('p1')");
  let r = J(j, 'vistos')[0]; assert.equal(r.cambio, 1); assert.equal(r.liga.nombre, 'Bronce II');
  j.ej("PLAYER.rankPts=300;startBattle('reino_fuego');endGame('p2')"); r = J(j, 'vistos')[1]; assert.equal(r.cambio, -1);
  assert.equal(j.ej('DAL_FIN.liga(150).pct'), 50); assert.equal(j.ej('DAL_FIN.liga(9999).sig'), null); assert.equal(j.ej('DAL_FIN.liga(9999).pct'), 100);
});
test('la ventana no aparece si ya empezó otro duelo', () => {
  const j = mesa(); j.ej("startBattle('reino_fuego');endGame('p1');document.getElementById('govlay').classList.remove('show');startBattle('reino_fuego')"); j.avanzar(1500);
  assert.equal(j.ej("document.getElementById('govlay').classList.contains('show')"), false);
  j.ej("endGame('p1')"); j.avanzar(1000); assert.equal(j.ej("document.getElementById('govlay').classList.contains('show')"), true); assert.deepEqual(j.errores, []);
});
test('a un punto de la siguiente liga, el texto va en singular', () => {
  const j = mesa(); j.ej("PLAYER.rankPts=299;startBattle('reino_fuego')");
  assert.match(j.ej("DAL_FIN.html(DAL_FIN.resumen('p2',DAL_FIN.foto()))"), /Falta 1 pt para Bronce II/);
});
