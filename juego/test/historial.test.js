// Orden 20261227-938: historial de combate, auditoría de daño y ataque al avatar
// desde el hábitat. Con los dos dueños.   node --test juego/test/historial.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crear, raiz } = require('./arnes.js');

const LISO = 9; const DEBIL = 21; // 9: sin excepciones de alcance · 21: 1200/1000
const LADOS = [['p1', 'p2'], ['p2', 'p1']];
const caso = (n, f) => LADOS.forEach(([v, o]) => test(`${n} · ${v === 'p1' ? 'jugador' : 'IA'}`, () => { const m = mesa(v, o); f(m, v, o); assert.deepEqual(m.errores, []); assert.deepEqual(m.ev('sin_fuente'), [], 'ningún LP sin fuente'); }));
function mesa(v = 'p1', o = 'p2') {
  const j = crear(); j.duelo();
  j.ej(`setPhase('move'); G.turnNum=5; G.turn='${v}';`);
  const json = (c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
  return {
    ...j, json,
    id: (s) => j.ej(`CARDS.find(c=>c.special==='${s}').id`),
    pon: (q, id, r, c, modo = 'atk', oculto = false) => j.ej(`globalThis.P=poner('${q}',${id},${r},${c},'${modo}',${oculto})`),
    ataque: (id, r, c, casa = true) => { if (casa) j.ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id===carta(${id}).habitat)`); j.ej(`globalThis.A=poner('${v}',${id},${r},${c},'atk')`); },
    ataca: (a, b, c, d, camino) => j.ej(`${v === 'p1' ? 'combat' : 'aiCombat'}(${a},${b},${c},${d},false,${JSON.stringify(camino)})`),
    blancos: (r, c) => json(`DAL_REGLAS.ataques(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo',{}).map(x=>x.r+','+x.c)`).sort(),
    donde: () => json('(()=>{for(let r=0;r<7;r++)for(let c=0;c<7;c++)if(G.board[r][c].piece===A)return [r,c];return null;})()'),
    lp: (q) => j.ej(`G.${q}LP`), poneLP: (q, n) => j.ej(`G.${q}LP=${n};DAL_HISTORIAL.reiniciarLP()`),
    ev: (t) => json('G.hist.eventos').filter((e) => !t || e.tipo === t),
    golpe: (id = LISO) => { const a = j.ej(`carta(${id}).atk`); return a + Math.floor(a * 0.2); },
  };
}

// ── Ataque al avatar desde el hábitat ───────────────────────────────
for (const [nombre, r, c, paso] of [['recto', 3, 5, [3, 4]], ['recto vertical', 1, 3, [2, 3]], ['con giro', 2, 4, null], ['con giro', 4, 2, null]]) {
  caso(`avatar a dos pasos (${nombre} ${r},${c}): avanza, daño exacto una vez, no ocupa su casilla y gasta la acción`, (m, v, o) => {
    m.ataque(LISO, 3, 3); m.ej(`avatar('${o}',${r},${c})`);
    assert.ok(m.blancos(3, 3).includes(`${r},${c}`));
    m.ataca(3, 3, r, c);
    assert.equal(4000 - m.lp(o), m.golpe()); assert.equal(m.lp(v), 4000);
    const d = m.donde(); if (paso) assert.deepEqual(d, paso);
    assert.equal(Math.abs(d[0] - r) + Math.abs(d[1] - c), 1, 'queda junto al avatar'); assert.equal(Math.abs(d[0] - 3) + Math.abs(d[1] - 3), 1, 'dio un solo paso');
    assert.equal(m.ej(`G.board[${r}][${c}].piece.type`), 'avatar'); assert.equal(m.ej('A.acted&&A.ataco&&A.movio'), true);
    const l = m.ev('lp'); assert.equal(l.length, 1); assert.equal(l[0].clase, 'directo'); assert.equal(l[0].carta.id, LISO);
  });
}
caso('avatar contiguo: ataca desde donde está', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.ej(`avatar('${o}',3,4)`); m.ataca(3, 3, 3, 4);
  assert.deepEqual(m.donde(), [3, 3]); assert.equal(4000 - m.lp(o), m.golpe()); assert.equal(m.ev('mueve').length, 0);
});
caso('fuera del hábitat, a tres pasos o con el camino bloqueado no alcanza', (m, v, o) => {
  m.ataque(LISO, 3, 3, false); m.ej(`avatar('${o}',3,5)`); assert.deepEqual(m.blancos(3, 3), []);
  const n = mesa(v, o); n.ataque(LISO, 3, 3); n.ej(`avatar('${o}',3,6)`); assert.deepEqual(n.blancos(3, 3), []);
  const b = mesa(v, o); b.ataque(LISO, 3, 3); b.ej(`avatar('${o}',3,5)`); b.pon(v, DEBIL, 3, 4); assert.deepEqual(b.blancos(3, 3), [], 'no salta piezas');
  const g = mesa(v, o); g.ataque(LISO, 3, 3); g.ej(`avatar('${o}',2,4)`); g.pon(v, DEBIL, 3, 4); g.pon(v, DEBIL, 2, 3); assert.deepEqual(g.blancos(3, 3), [], 'las dos esquinas tapadas');
});
caso('trampa que congela en el paso: se detiene ahí, sin daño y con la acción gastada', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.ej(`avatar('${o}',3,5)`); m.pon(o, m.id('freeze'), 2, 4); m.ataca(3, 3, 3, 5);
  assert.equal(m.lp(o), 4000); assert.deepEqual(m.donde(), [3, 4]); assert.equal(m.ej('A.frozen>0&&A.acted'), true);
  const a = m.ev('ataque')[0]; assert.equal(a.resultado, 'Anulado antes del combate');
  assert.equal(m.ev('trampa')[0].cadena, a.n, 'la trampa cuelga del ataque');
});
caso('trampa letal junto al avatar: termina el duelo antes del daño', (m, v, o) => {
  m.poneLP(v, 400); m.ataque(LISO, 3, 3); m.ej(`avatar('${o}',3,5)`); m.pon(o, 51, 2, 5); m.ataca(3, 3, 3, 5);
  assert.equal(m.ej('G.gameOver'), true); assert.equal(m.lp(v), 0); assert.equal(m.lp(o), 4000);
  const f = m.json('G.hist.final'); assert.equal(f.ganador, o); assert.equal(f.motivo, 'lp');
  assert.match(m.ej('DAL_HISTORIAL.causa(G.hist)'), /Alarma.*daño de efecto de 500/);
});
test('lo que se ve como hábitat es lo mismo que usan las reglas, en todas las cartas y terrenos', () => {
  assert.equal(crear().ej('CARDS.every(c=>TERRAINS.every(t=>inHabitat(c,t)===DAL_REGLAS.enHabitat(c,t)))'), true);
});

// Lo que falló en el celular: avatar en esquina con cartas ocultas cerca
function esquina() {
  const m = mesa(); m.ataque(LISO, 3, 3); m.ej("avatar('p2',2,4)"); m.pon('p2', m.id('freeze'), 2, 2); m.ej('selectPiece(3,3,A)'); m.ej('onCellClick(2,4)'); return m;
}
test('elegir ruta: tocar otra vez el avatar ataca por el camino con menos cartas ocultas', () => {
  const m = esquina(); assert.equal(m.lp('p2'), 4000); assert.equal(m.ej('!!G.ruta'), true);
  m.ej('onCellClick(2,4)'); m.avanzar(300);
  assert.equal(4000 - m.lp('p2'), m.golpe()); assert.deepEqual(m.donde(), [3, 4]); assert.equal(m.ej('G.p2Field.length'), 1, 'no rozó la trampa');
});
test('elegir ruta: sigue pudiendo escoger la casilla, y cancelar olvida la ruta', () => {
  const m = esquina(); m.ej('onCellClick(2,3)'); m.avanzar(300); assert.equal(m.lp('p2'), 4000); assert.deepEqual(m.donde(), [2, 3]);
  const n = esquina(); n.ej('cancelSelection()'); assert.equal(n.ej('G.ruta'), null);
});

// ── Registro ────────────────────────────────────────────────────────
caso('combate: valores, fórmula, LP antes y después, y una sola entrada por golpe', (m, v, o) => {
  m.ataque(LISO, 3, 3); m.pon(o, DEBIL, 3, 4); m.ataca(3, 3, 3, 4);
  const a = m.ev('ataque'); assert.equal(a.length, 1);
  assert.deepEqual(a[0].atk.partes.map((x) => x.t), ['base', 'hábitat']); assert.equal(a[0].atk.total, m.golpe());
  assert.equal(a[0].def.total, 1200); assert.equal(a[0].resultado, 'Gana el atacante'); assert.equal(a[0].turno, 5); assert.equal(a[0].de, v);
  const l = m.ev('lp'); assert.equal(l.length, 1);
  assert.deepEqual({ ...l[0], n: 0, carta: l[0].carta.id }, { n: 0, turno: 5, de: v, tipo: 'lp', a: o, clase: 'combate', carta: LISO, formula: `${m.golpe()} ATK − 1200 del defensor`, bruto: m.golpe() - 1200, neto: m.golpe() - 1200, signo: -1, lp: { antes: 4000, despues: 4000 - (m.golpe() - 1200) }, cadena: a[0].n });
  assert.deepEqual(m.ev().map((e) => e.n), m.ev().map((_, i) => i + 1), 'secuencia sin huecos');
});
caso('daño reflejado: el atacante más débil pierde la diferencia, por el defensor', (m, v, o) => {
  m.ataque(DEBIL, 3, 3, false); m.pon(o, LISO, 3, 4); m.ataca(3, 3, 3, 4);
  const [l] = m.ev('lp'); assert.equal(l.clase, 'reflejado'); assert.equal(l.a, v); assert.equal(l.carta.id, LISO); assert.equal(l.neto, m.ej(`carta(${LISO}).atk`) - 1200);
});
caso('Contragolpe: el golpe y su devolución quedan encadenados y una vez cada uno', (m, v, o) => {
  m.ataque(DEBIL, 3, 3, false); m.ej(`avatar('${o}',3,4)`); m.pon(o, m.id('reflect'), 6, 0); m.ataca(3, 3, 3, 4);
  assert.deepEqual(m.ev('lp').map((e) => [e.a, e.clase, e.neto]), [[o, 'directo', 1200], [v, 'reflejado', 1200]]);
  assert.equal(m.ev('lp')[1].cadena, m.ev('trampa')[0].n);
});
caso('Espejo de Daño devuelve también el veneno, y solo una vez', (m, v, o) => {
  m.ej(`G.trampas={sinMover:{},anulado:{},espejo:{${v}:{j:'${v}',id:148,nombre:'Espejo de Daño'}},niebla:{},ultima:{},temporales:[]};G.${v}Poison=200;applyTurnEffects();`);
  assert.deepEqual([m.lp(v), m.lp(o)], [4000, 3800]); m.ej('applyTurnEffects()'); assert.deepEqual([m.lp(v), m.lp(o)], [3800, 3800]);
  assert.deepEqual(m.ev('lp').map((e) => e.clase), ['reflejado', 'efecto']);
});
caso('daño por turno: Rey Lich, Lich Menor y Titán Solar una vez cada uno; Titán no daña sin monstruos', (m, v, o) => {
  m.pon(v, 3, 3, 0); m.pon(v, 73, 3, 1); m.pon(v, 66, 3, 2); m.ej('applyTurnEffects()');
  assert.deepEqual(m.ev('lp').map((e) => [e.carta.id, e.neto]), [[3, 300], [73, 300]]);
  m.pon(o, DEBIL, 0, 0); m.pon(o, DEBIL, 0, 1); m.ej('applyTurnEffects()');
  assert.deepEqual(m.ev('lp').slice(2).map((e) => [e.carta.id, e.neto]), [[3, 300], [73, 300], [66, 400]]);
});
caso('curación: registra lo aplicado y lo que sobró del máximo', (m, v) => {
  m.poneLP(v, 3700); m.ej(`G.${v}Hand=[carta(36)];DAL_MAGIAS.lanzar('${v}',G.${v}Hand[0],()=>{})`);
  const [l] = m.ev('lp'); assert.deepEqual([l.clase, l.bruto, l.neto, l.signo], ['curacion', 800, 300, 1]); assert.equal(l.cadena, m.ev('magia')[0].n); assert.equal(l.carta.id, 36);
});
caso('Bomba Mágica, catapulta e intercambio de LP tienen fuente', (m, v, o) => {
  m.pon(o, 55, 3, 3); m.ej(`destroyPiece('${o}',3,3)`); assert.equal(m.ev('lp')[0].carta.id, 55); assert.equal(m.lp(v), 3800);
  m.pon(v, LISO, 5, 5); m.ej(`DAL_MAGIAS.lanzar('${v}',carta(33),()=>{})`); assert.match(m.ev('lp')[1].formula, /mitad de/); assert.equal(m.ev('lp')[1].carta.id, 33);
  m.ej(`DAL_MAGIAS.lanzar('${v}',carta(123),()=>{})`); assert.deepEqual(m.ev('lp').slice(2).map((e) => e.clase), ['intercambio', 'intercambio']);
});
test('un cambio de LP hecho por fuera se delata como «sin fuente»', () => {
  const m = mesa(); m.ej("G.p1LP-=700;DAL_HISTORIAL.ev('efecto',{texto:'x'})");
  assert.deepEqual(m.ev('sin_fuente').map((e) => [e.a, e.neto]), [['p1', 700]]);
});
test('solo ponerLP escribe LP durante el duelo', () => {
  const RE = /(?:p[12]LP|\[\w+ ?\+ ?'LP'\]|\[x\.\w \+ 'LP'\])\s*[-+*]?=(?!=)/;
  const l = ['index.html', 'juego/efectos.js', 'juego/magias.js', 'juego/trampas.js', 'juego/ia.js', 'juego/historial.js'].flatMap((f) => fs.readFileSync(path.join(raiz, f), 'utf8').split('\n').filter((x) => RE.test(x)).map((x) => `${f}: ${x.trim()}`));
  assert.deepEqual(l, ['index.html: G.p2LP=level.lp; DAL_HISTORIAL.reiniciarLP();', "juego/trampas.js: G[j + 'LP'] = valor;"]);
});

// Acorralado: no reconstruye la partida de Mauricio, muestra que es posible
test('rival acorralado: un monstruo inferior a los tuyos quita 1.440 LP al avatar y el historial lo explica', () => {
  const m = mesa('p2', 'p1'); m.ej("avatar('p2',0,0);avatar('p1',2,2)"); m.poneLP('p1', 1440);
  m.pon('p1', 1, 1, 0); m.pon('p1', 1, 0, 2); // dos monstruos de 3.000 lo encierran
  m.ataque(DEBIL, 1, 1); m.ataca(1, 1, 2, 2);
  assert.equal(m.lp('p1'), 0); assert.equal(m.ej('G.gameOver'), true);
  assert.equal(m.ej('DAL_HISTORIAL.causa(G.hist)'), `Golpe final: ${m.ej(`carta(${DEBIL}).name`)} (rival), daño directo de 1440`);
  assert.match(m.ej('DAL_HISTORIAL.texto(G.hist)'), /ATK: 1200 base \+ 240 hábitat = 1440/);
  assert.match(m.ej("DAL_FIN.html(DAL_FIN.resumen('p2',DAL_FIN.foto()))"), /Golpe final.*data-historial/s);
});

// ── Información privada ─────────────────────────────────────────────
test('durante el duelo no se nombra lo que el rival tiene oculto, ni en pantalla ni al exportar; al terminar sí', () => {
  const m = mesa('p2', 'p1'); m.ej("G.p2Hand=[carta(51),carta(30)]; aiPlaceField({card:G.p2Hand[0],r:1,c:1}); aiSummon({card:carta(1),sac:[],modo:'def',r:1,c:2})");
  m.ej("G.p2Hand=[carta(21)]; aiSummon({card:G.p2Hand[0],sac:[],modo:'def',r:1,c:4}); G.p1Hand=[]; poner('p1',58,5,5); DAL_HISTORIAL.ev('coloca',{carta:DAL_HISTORIAL.pieza(G.board[5][5].piece,5,5)})");
  const secretos = [m.ej('carta(51).name'), m.ej('carta(21).name')]; const mia = m.ej('carta(58).name');
  const sale = () => [m.ej('DAL_HISTORIAL.texto(G.hist)'), m.ej('DAL_HISTORIAL.json(G.hist)'), m.ej('DAL_HISTORIAL.sucesosHTML(G.hist,true)')];
  sale().forEach((t) => { secretos.forEach((s) => assert.ok(!t.includes(s), s)); assert.ok(t.includes('Carta oculta') && t.includes(mia)); });
  assert.ok(!/"id": (51|21)\b/.test(sale()[1]), 'tampoco por su número');
  m.ej("endGame('p1')"); sale().forEach((t) => secretos.forEach((s) => assert.ok(t.includes(s))));
});
test('un ataque anulado contra una carta oculta no dice cuál era', () => {
  const m = mesa(); m.ataque(LISO, 3, 3); m.pon('p2', DEBIL, 3, 4, 'def', true); m.pon('p2', m.id('freeze'), 3, 5); m.ataca(3, 3, 3, 4);
  assert.ok(!m.ej('DAL_HISTORIAL.texto(G.hist)').includes(m.ej(`carta(${DEBIL}).name`)));
});
test('la exportación no lleva datos del jugador y es JSON válido', () => {
  const m = mesa(); m.ej("PLAYER.nombre='Nombre Privado'; endGame('p2')"); const t = m.ej('DAL_HISTORIAL.json(G.hist)');
  const x = JSON.parse(t); assert.equal(x.formato, 'dal-historial'); assert.ok(!t.includes('Nombre Privado') && !m.ej('DAL_HISTORIAL.texto(G.hist)').includes('Nombre Privado'));
  assert.deepEqual(Object.keys(x).sort(), ['commit', 'dificultad', 'esquema', 'eventos', 'fecha', 'final', 'formato', 'id', 'inicio', 'recortados', 'rival', 'version', 'zona']);
});

// ── Guardado ────────────────────────────────────────────────────────
test('guarda los últimos 10 duelos, sin repetir, y sobreviven al cerrar', () => {
  const m = mesa(); for (let i = 0; i < 13; i++) m.ej("startBattle('dragons');endGame('p1')");
  const l = m.json('DAL_HISTORIAL.lista()'); assert.equal(l.length, 10); assert.equal(new Set(l.map((x) => x.id)).size, 10);
  assert.equal(JSON.parse(m.almacen.DAL_historial_v1).length, 10); assert.equal(m.almacen.DAL_historial_v1_curso, undefined);
});
test('un duelo abandonado se recupera como «sin terminar»; un guardado dañado no rompe nada', () => {
  const m = mesa(); m.ej('endTurn()'); assert.ok(m.almacen.DAL_historial_v1_curso);
  m.ej("startBattle('dragons')"); const l = m.json('DAL_HISTORIAL.lista()'); assert.equal(l.length, 2); assert.equal(l[1].final, null);
  m.almacen.DAL_historial_v1 = '{roto'; m.ej("endGame('p2')"); assert.equal(m.json('DAL_HISTORIAL.lista()').length, 1);
});
test('sin espacio en el dispositivo el duelo sigue', () => {
  const m = mesa(); m.ej("localStorage.setItem=()=>{throw new Error('lleno')}; endTurn()"); m.ej("endGame('p2')"); assert.equal(m.ej('G.gameOver'), true); assert.deepEqual(m.errores, []);
});
test('los niveles de campaña empiezan con los LP del rival, sin cambio fantasma', () => {
  const m = crear(); m.ej("PLAYER.starterDeckId='dragons';initCampaignState();startCampaignLevel(0)");
  assert.deepEqual(JSON.parse(m.ej('JSON.stringify([G.hist.inicio,G.hist.rival,G.hist.eventos.filter(e=>e.lp)])')), [{ p1: 4000, p2: 2000 }, 'El Primer Duelo', []]);
});
