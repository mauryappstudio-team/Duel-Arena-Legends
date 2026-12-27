// Historia de la campaña: textos completos, escenas en su momento y guardado
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crear, raiz } = require('./arnes.js');
const mesa = (g) => { const j = crear(g); j.ej('document.removeEventListener=()=>{}'); j.ej(fs.readFileSync(path.join(raiz, 'juego', 'historia.js'), 'utf8')); j.ej("PLAYER.starterDeckId='reino_fuego';initCampaignState()"); return j; };
const J = (j, c) => JSON.parse(j.ej(`JSON.stringify(${c})`));

test('hay un capítulo completo por cada territorio', () => {
  const j = mesa(); const c = J(j, 'DAL_HISTORIA.CAPITULOS'); assert.equal(c.length, j.ej('CAMPAIGN_WORLDS.length'));
  c.forEach((x) => { assert.ok(x.titulo); ['inicio', 'jefe', 'fin'].forEach((e) => { assert.ok(x[e].length >= 2); x[e].forEach((t) => assert.ok(t.length > 20 && t.length < 330, t)); }); });
});
test('el comienzo sale una vez antes del primer duelo y luego se juega', () => {
  const j = mesa(); j.ej('startCampaignLevel(0)');
  assert.equal(j.ej('DAL_HISTORIA.abierta()'), true); assert.notEqual(j.ej('G&&G._campaignLevel'), 0, 'el duelo espera');
  j.ej('DAL_HISTORIA.cerrar()'); assert.equal(j.ej('G._campaignLevel'), 0); assert.equal(j.ej('G.p2LP'), 2000);
  j.ej('startCampaignLevel(0)'); assert.equal(j.ej('DAL_HISTORIA.abierta()'), false); assert.deepEqual(j.errores, []);
});
test('los niveles intermedios no se interrumpen', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[1]='unlocked';startCampaignLevel(1)"); assert.equal(j.ej('DAL_HISTORIA.abierta()'), false); assert.equal(j.ej('G._campaignLevel'), 1);
});
test('vencer al jefe deja el desenlace para la campaña; sobrevive al cierre y sale una vez', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[4]='unlocked';startCampaignLevel(4);DAL_HISTORIA.cerrar();endGame('p1')");
  const k = mesa(JSON.parse(j.almacen.DAL_save_v1)); k.ej('loadGame()');
  assert.equal(k.ej('DAL_HISTORIA.alAbrirCampana()'), true); k.ej('DAL_HISTORIA.cerrar()'); assert.equal(k.ej('DAL_HISTORIA.alAbrirCampana()'), false);
  assert.deepEqual(J(k, 'DAL_HISTORIA.leidas(0)'), ['jefe', 'fin']);
});
test('perder contra el jefe no muestra el desenlace', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[4]='unlocked';startCampaignLevel(4);DAL_HISTORIA.cerrar();endGame('p2')"); assert.equal(j.ej('DAL_HISTORIA.alAbrirCampana()'), false);
});
test('un guardado dañado no rompe la campaña', () => {
  const j = mesa(); j.ej("PLAYER.historia={vistas:'x',pendiente:99}"); assert.equal(j.ej('DAL_HISTORIA.alAbrirCampana()'), false); assert.deepEqual(J(j, 'DAL_HISTORIA.leidas(0)'), []);
});
