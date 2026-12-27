// Qué sonido pide el motor en cada jugada. node --test juego/test/sonidos.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crear, raiz } = require('./arnes.js');
const SFX = require('../../av/sfx.js');

function mesa() {
  const j = crear(); j.duelo();
  j.ej('globalThis.oido=[]; sfx=(t,x)=>{oido.push([t,(x&&(x.trampa||x.reino))||null]);};');
  j.oido = (tipo) => JSON.parse(j.ej('JSON.stringify(oido)')).filter((x) => !tipo || x[0] === tipo).map((x) => (tipo ? x[1] : x));
  return j;
}
const poner = (j, o, id, r, c, modo = 'atk', oculto = false) => j.ej(`poner('${o}',${id},${r},${c},'${modo}',${oculto})`);

test('cada trampa del catálogo tiene su sonido, y no sobra ninguno', () => {
  const claves = [...crear().ej("CARDS.filter(c=>c.type==='trap').map(c=>DAL_TRAMPAS.clave(c))")];
  assert.deepEqual(claves.sort(), [...SFX.TRAMPAS].sort());
});

test('cada reino activo tiene sonido', () => {
  const activos = JSON.parse(crear().ej('JSON.stringify(Object.keys(DAL_REINOS.HABITATS).filter(h=>DAL_REINOS.HABITATS[h].activo))'));
  assert.deepEqual(activos.sort(), [...SFX.REINOS].sort());
});

test('el muestrario nombra cada trampa como su carta', () => {
  const html = fs.readFileSync(path.join(raiz, 'av', 'test', 'muestrario.html'), 'utf8');
  const nombres = new Function('return ' + html.match(/const TRAMPAS = (\{.*?\});/)[1])();
  const cartas = JSON.parse(crear().ej("JSON.stringify(Object.fromEntries(CARDS.filter(c=>c.type==='trap').map(c=>[DAL_TRAMPAS.clave(c),c.name])))"));
  assert.deepEqual(nombres, cartas);
});

test('al activarse, suena la trampa que fue', () => {
  for (const [o, v] of [['p1', 'p2'], ['p2', 'p1']]) for (const [id, clave] of [[146, 'web'], [221, 'roots'], [51, 'id51'], [60, 'slow']]) {
    const j = mesa(); j.ej(`G.turn='${v}'`); poner(j, o, id, 3, 3); poner(j, v, 9, 2, 3);
    j.ej(`checkAdjacentTraps(2,3,'${v}')`);
    assert.deepEqual(j.oido('trap'), [clave]);
    assert.deepEqual(j.oido('spell'), [], 'la magia genérica no tapa a la trampa');
  }
});

test('Eco Mágico suena y después suena la trampa que repite', () => {
  const j = mesa(); j.ej("G.turn='p2'"); poner(j, 'p1', 60, 3, 3); poner(j, 'p2', 9, 2, 3);
  j.ej("checkAdjacentTraps(2,3,'p2')"); poner(j, 'p1', 199, 5, 5); poner(j, 'p2', 9, 4, 5);
  j.ej("checkAdjacentTraps(4,5,'p2')");
  assert.deepEqual(j.oido('trap'), ['slow', 'echo', 'slow']);
});

test('si otra trampa la niega, suenan las dos', () => {
  const j = mesa(); j.ej("G.turn='p2'"); poner(j, 'p1', 146, 3, 3); poner(j, 'p2', 53, 0, 0); poner(j, 'p2', 9, 2, 3);
  j.ej("checkAdjacentTraps(2,3,'p2')");
  assert.deepEqual(j.oido('trap'), ['web', 'negate1']);
});

test('una magia frenada hace sonar la trampa que la frenó', () => {
  const j = mesa(); poner(j, 'p2', 49, 0, 0);
  j.ej("G.p1Hand=[carta(41)]; DAL_TRAMPAS.frenarMagia('p1',G.p1Hand[0])");
  assert.deepEqual(j.oido('trap'), ['mirror']); assert.deepEqual(j.oido('spell'), []);
});

test('atacar una trampa oculta suena una sola vez, con su sonido', () => {
  const j = mesa(); j.ej("G.turn='p1'"); poner(j, 'p2', 146, 3, 3); poner(j, 'p1', 9, 2, 3);
  j.ej('combat(2,3,3,3)');
  assert.deepEqual(j.oido('trap'), ['web']);
});

test('el ataque suena según el reino del atacante, y el genérico si es reservado', () => {
  for (const [id, reino] of [[201, 'ocean'], [207, 'volcano'], [211, 'forest'], [215, 'mountain'], [6, 'dark']]) for (const v of ['p1', 'p2']) {
    const j = mesa(); j.ej(`G.turn='${v}'`); poner(j, v, id, 2, 3); poner(j, v === 'p1' ? 'p2' : 'p1', 9, 3, 3);
    j.ej(v === 'p1' ? 'combat(2,3,3,3)' : 'aiCombat(2,3,3,3)');
    assert.equal(j.oido('attack')[0], reino, `${id} ${v}`);
  }
});

test('el rival solo revela el reino al invocar boca arriba', () => {
  for (const [modo, reino] of [['atk', 'volcano'], ['def', null]]) {
    const j = mesa(); j.ej(`G.turn='p2'; G.p2Hand=[carta(207)]; aiSummon({card:G.p2Hand[0],sac:[],modo:'${modo}',r:1,c:2})`);
    assert.deepEqual(j.oido('summon'), [reino]);
  }
});

test('el ataque oculto del Ninja Sombrío no delata su reino', () => {
  const j = mesa(); j.ej("G.turn='p2'"); poner(j, 'p2', 71, 2, 3, 'def', true); poner(j, 'p1', 201, 3, 3);
  j.ej('aiCombat(2,3,3,3)');
  assert.deepEqual(j.oido('attack'), [null]);
});

test('la magia ligada a un reino suena como su reino; las demás, genéricas', () => {
  for (const [id, reino] of [[216, 'ocean'], [218, 'volcano'], [220, 'forest'], [222, 'mountain']]) {
    const j = mesa(); j.ej(`DAL_MAGIAS.lanzar('p1',carta(${id}),()=>{})`);
    assert.equal(j.oido('spell')[0], reino);
  }
  const j = mesa(); j.ej("DAL_MAGIAS.lanzar('p1',carta(41),()=>{})");
  assert.deepEqual(j.oido('spell'), [null]);
});
