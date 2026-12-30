// Pantalla del pase: los dos recorridos juntos, con sus tres estados y sin entregas de más.
const test = require('node:test'); const assert = require('node:assert/strict');
const { crear } = require('./arnes.js'); const J = (j, x) => JSON.parse(j.ej(`JSON.stringify(${x})`)); const eq = assert.deepEqual;
const con = (xp, premium) => { const j = crear(); j.ej(`BP_STATE.xp=${xp};BP_STATE.premium=${premium};BP_STATE.claimed={}`); return j; };
const html = (j) => j.ej("DAL_PASE_PANTALLA.html('Temporada')"); const n = (t, re) => (t.match(re) || []).length;

test('Una sola pantalla muestra los 50 niveles con sus 100 premios, sin pestañas', () => {
  const h = html(con(2480, false));
  eq([n(h, /class="pp-fila/g), n(h, /data-ver="\d+" data-via="free"/g), n(h, /data-ver="\d+" data-via="prem"/g)], [50, 50, 50]); assert.doesNotMatch(h, /undefined|NaN|setBPTab/);
});
test('Cada premio es reclamado, disponible, a la espera del Premium o bloqueado', () => {
  const j = con(2480, false); j.ej('BP_STATE.claimed={"0_free":true}'); const e = (i, v) => j.ej(`DAL_PASE_PANTALLA.estado(${i},'${v}')`);
  eq([e(0, 'free'), e(1, 'free'), e(11, 'free'), e(12, 'free'), e(11, 'prem'), e(12, 'prem')], ['reclamado', 'disponible', 'disponible', 'bloqueado', 'premium', 'bloqueado']);
  const h = html(j); eq([n(h, /data-reclama=/g), n(h, /es-premium/g), n(h, /es-reclamado/g), n(h, /es-bloqueado/g)], [11, 12, 1, 76]);
});
test('Muestra la experiencia y lo que falta, también en los extremos', () => {
  const a = (xp) => J(con(xp, false), '(({nivel,max,hasta,faltan,pct})=>[nivel,max,hasta,faltan,pct])(DAL_PASE_PANTALLA.avance())');
  eq(a(0), [0, false, 200, 200, 0]); eq(a(2480), [12, false, 2600, 120, 40]); eq(a(2400), [12, false, 2600, 200, 0]); eq(a(99999), [50, true, 10000, 0, 100]);
});
test('Al activar el Premium se reclaman los niveles ya alcanzados, y ninguno más', () => {
  const j = con(2480, false); const prem = "DAL_PASE_PANTALLA.pendientes().filter(p=>p[1]==='prem').length"; eq(J(j, prem), 0);
  j.ej('BP_STATE.premium=true'); eq(J(j, prem), 12);
  j.ej("BP_LEVELS.forEach((l,i)=>claimBPReward(i,'prem'))"); eq(J(j, 'Object.keys(BP_STATE.claimed).length'), 12); eq(J(j, prem), 0); eq(j.errores, []);
});
test('Un nivel no alcanzado no se puede reclamar por ningún lado', () => {
  const j = con(2480, true); const foto = '[PLAYER.gems,CARD_COPIES,BP_STATE.claimed]'; const a = J(j, foto);
  j.ej("for(const v of ['free','prem']) for(const i of [12,30,49]) claimBPReward(i,v)"); eq(J(j, foto), a);
});
test('Subir de nivel deja el premio gratis esperando; se entrega al reclamarlo y una sola vez', () => {
  const j = con(150, false); const gemas = () => J(j, 'PLAYER.gems'); const g = gemas();
  j.ej('addBPXP(300)'); eq(gemas(), g); eq(J(j, 'DAL_PASE_PANTALLA.pendientes()'), [[0, 'free'], [1, 'free']]);
  j.ej("claimBPReward(1,'free');claimBPReward(1,'free')"); eq(gemas(), g + 30); eq(J(j, 'DAL_PASE_PANTALLA.pendientes()'), [[0, 'free']]); eq(j.errores, []);
});
test('Todo premio se puede consultar sin reclamarlo, y solo ofrece reclamar si está disponible', () => {
  const j = con(2480, false); const a = J(j, '[PLAYER.gems,CARD_COPIES,BP_STATE.claimed]');
  for (const v of ['free', 'prem']) for (let i = 0; i < 50; i++) {
    j.ej(`DAL_PASE_PANTALLA.ver(${i},'${v}')`);
    eq(/claimBPReward/.test(j.ej("$('modalOpts').innerHTML")), v === 'free' && i < 12, `${v} ${i}`); assert.ok(j.ej("$('modalSacInfo').textContent").length > 10);
  }
  eq(J(j, '[PLAYER.gems,CARD_COPIES,BP_STATE.claimed]'), a); eq(j.errores, []);
});
