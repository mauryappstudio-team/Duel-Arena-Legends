// Regla de Mauricio: con dinero real nunca se compra azar, ni directa ni indirectamente.
const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const { crear } = require('./arnes.js'); const J = (j, x) => JSON.parse(j.ej(`JSON.stringify(${x})`)); const eq = assert.deepEqual;
const lee = (f) => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const copias = 'Object.values(CARD_COPIES).reduce((a,b)=>a+b,0)';

test('El recorrido Premium solo da cartas con nombre: ni sobres, ni gemas, ni monedas', () => {
  const l = J(crear(), 'BP_LEVELS'); eq(l.length, 50);
  l.forEach((n) => { eq(n.premium.type, 'cards', `nivel ${n.level}`); assert.ok(n.premium.ids.length > 0 && n.premium.label && n.premium.desc); assert.ok(!n.premium.packType && !n.premium.amount); });
  eq(new Set(l.map((n) => n.premium.ids[0])).size, 50, 'cada nivel da una carta distinta');
});
test('Toda carta del recorrido Premium se consigue también jugando desde el principio', () => {
  const j = crear(); eq(J(j, "BP_LEVELS.filter(n=>n.premium.ids.some(id=>!DAL_REINOS.obtenible(CARDS.find(c=>c.id===id),{rango:0}))).map(n=>n.premium.label)"), []);
});
test('Los niveles destacados dan rara, épica o legendaria; el 25 y el 50, legendaria', () => {
  const l = J(crear(), 'BP_LEVELS'); const r = (n) => l[n - 1].premium.rarity;
  eq([25, 50].map(r), ['legendary', 'legendary']); eq([10, 20, 30, 40].map(r), Array(4).fill('epic')); eq([1, 5, 15, 35, 45].map(r), Array(5).fill('rare'));
});
test('Reclamar un nivel Premium da exactamente lo anunciado, una vez, sin tocar gemas ni monedas', () => {
  for (const i of [0, 1, 24, 49]) {
    const j = crear(); j.ej('BP_STATE.xp=99999;BP_STATE.premium=true'); const ids = J(j, `BP_LEVELS[${i}].premium.ids`);
    const antes = J(j, `[PLAYER.gems,PLAYER.coins,${copias},CARD_COPIES[${ids[0]}]||0]`);
    j.ej(`claimBPReward(${i},'prem');claimBPReward(${i},'prem')`);
    eq(J(j, `[PLAYER.gems,PLAYER.coins,${copias},CARD_COPIES[${ids[0]}]||0]`), [antes[0], antes[1], antes[2] + ids.length, antes[3] + ids.length]); eq(j.errores, []);
  }
});
test('Sin Pase Premium no se reclama nada de su recorrido', () => {
  const j = crear(); j.ej('BP_STATE.xp=99999;BP_STATE.premium=false'); const a = J(j, copias); j.ej("claimBPReward(0,'prem')"); eq(J(j, copias), a); eq(J(j, 'BP_STATE.claimed'), {});
});
test('El recorrido gratuito no cambia: sobres y gemas por jugar', () => {
  const l = J(crear(), 'BP_LEVELS').map((n) => n.free); const n = (f) => l.filter(f).length;
  eq([n((x) => x.packType === 'common'), n((x) => x.packType === 'elite'), n((x) => x.type === 'gems')], [24, 1, 25]); eq(l.filter((x) => x.type === 'gems').reduce((s, x) => s + x.amount, 0), 1100);
});
test('Una partida guardada conserva gemas, monedas, cartas y niveles ya reclamados', () => {
  const g = { starterDeckId: 'reino_fuego', cardCopies: { 1: 2, 67: 1 }, coins: 321, gems: 654, tutorialDone: true }; const a = crear(g); a.ej("loadGame();BP_STATE.premium=true;BP_STATE.xp=99999;BP_STATE.claimed={'0_prem':true};saveGame()");
  const b = crear(JSON.parse(a.ej("localStorage.getItem('DAL_save_v1')"))); b.ej('loadGame()'); eq(J(b, '[PLAYER.gems,PLAYER.coins,CARD_COPIES[1],CARD_COPIES[67],BP_STATE.premium]'), [654, 321, 2, 1, true]);
  const c = J(b, copias); b.ej("claimBPReward(0,'prem')"); eq(J(b, copias), c, 'lo reclamado no se repite');
});
test('El juego no vende gemas ni activa el pase sin pago real', () => {
  const j = crear(); j.ej('BP_STATE.premium=false;buyBattlePass()'); eq(J(j, 'BP_STATE.premium'), false); eq(j.ej('typeof buyGems'), 'undefined');
  for (const f of ['index.html', 'av/pantallas.js']) assert.doesNotMatch(lee(f), /Paquetes de Gemas|Vitrina de Gemas|\$990 CLP/, f);
});
