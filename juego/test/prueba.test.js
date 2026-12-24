const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { crear, raiz } = require('./arnes.js');
const lee = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const J = (j, c) => JSON.parse(j.ej(`JSON.stringify(${c})`));

// Carga juego/prueba.js con el entorno y el perfil pedidos, sin interfaz
function modulo(pruebas, perfil) {
  const sb = { DAL_ENTORNO: { pruebas }, localStorage: { getItem: () => perfil } }; sb.window = sb;
  vm.runInNewContext(lee('juego/prueba.js'), sb); return sb.DAL_PRUEBA;
}
// El perfil de prueba sobre el motor real
function conPerfil() {
  const j = crear();
  j.ej("window.DAL_ENTORNO={pruebas:true};localStorage.setItem('dal_perfil','prueba')"); j.ej(lee('juego/prueba.js'));
  return j;
}

test('En el código fuente el perfil de prueba está apagado', () => {
  assert.match(lee('juego/entorno.js'), /pruebas: false/);
  const p = modulo(false, 'prueba'); assert.equal(p.activo, false); assert.equal(p.clave('DAL_save_v1'), 'DAL_save_v1');
});
test('El perfil de prueba guarda en su propia clave; el jugador nuevo, en la normal', () => {
  assert.equal(modulo(true, 'prueba').clave('DAL_save_v1'), 'DAL_save_v1_prueba');
  assert.equal(modulo(true, 'normal').clave('DAL_save_v1'), 'DAL_save_v1'); assert.equal(modulo(true, null).clave('DAL_save_v1'), 'DAL_save_v1');
});
test('Todo desbloqueado: cartas, cuatro mazos válidos, recursos, campaña, zonas, pase y misiones', () => {
  const j = conPerfil(); j.ej('DAL_PRUEBA.sembrar()');
  assert.ok(J(j, "CARDS.every(c=>DAL_REINOS.disponibilidad(c)==='reserva'?!copiesOwned(c.id):copiesOwned(c.id)>=3)"));
  assert.deepEqual(J(j, 'PLAYER.mazos.map(m=>m.ids.length)'), [40, 40, 40, 40]);
  assert.ok(J(j, 'PLAYER.coins>=50000&&PLAYER.gems>=50000&&BP_STATE.premium&&getBPLevel()===50'));
  assert.ok(J(j, "Object.values(CAMPAIGN_STATE).length>0&&Object.values(CAMPAIGN_STATE).every(s=>s!=='locked')"));
  assert.ok(J(j, 'ARENAS.every(a=>isArenaUnlocked(a.id))')); assert.ok(J(j, 'DAILY_STATE.missions.length===3&&DAILY_STATE.missions.every(m=>m.completed&&!m.rewardClaimed)'));
  j.ej('DAL_PRUEBA.sembrar()'); assert.equal(J(j, 'PLAYER.mazos.length'), 4, 'repetirlo no duplica mazos');
});
test('Se puede bajar de liga y terminar un duelo para ver victoria y derrota', () => {
  const j = conPerfil(); j.ej('DAL_PRUEBA.sembrar();DAL_PRUEBA.rango(0)'); assert.equal(J(j, 'getRank(PLAYER.rankPts).id'), 0); assert.ok(J(j, 'isArenaUnlocked(PLAYER.currentArena)'));
  for (const [g, c] of [[true, 'wins'], [false, 'losses']]) { j.duelo(); const a = J(j, `PLAYER.${c}`); j.ej(`DAL_PRUEBA.terminar(${g})`); assert.equal(J(j, 'G.gameOver'), true); assert.equal(J(j, `PLAYER.${c}`), a + 1); }
  assert.deepEqual(j.errores, []);
});
test('Todo script y estilo de juego/ que carga la página está en la caché sin conexión', () => {
  const sw = lee('sw.js'); for (const [, f] of lee('index.html').matchAll(/(?:src|href)="(juego\/[^"]+)"/g)) assert.ok(sw.includes(`'./${f}'`), f);
});
