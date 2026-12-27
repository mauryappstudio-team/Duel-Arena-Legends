// Una prueba por cada monstruo cuyo efecto no tenía código (52), con el motor
// real y para los dos lados: el jugador (p1) y la IA (p2).
// node --test juego/test/efectos.test.js
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');

const eq = assert.equal;
// Herramientas de un duelo vacío (todo hielo) visto desde el lado v
function mesa(v) {
  const j = crear(); j.duelo(); const o = v === 'p1' ? 'p2' : 'p1';
  j.ej(`setPhase('move'); G.turnNum=5; G.turn='${v}'; G.p1Mons=[];G.p2Mons=[];G.p1Deck=G.p2Deck.slice();`);
  const m = {
    j, v, o, ej: j.ej,
    pon: (q, id, r, c, modo = 'atk', oculto = false) => j.ej(`{const p=poner('${q}',${id},${r},${c},'${modo}',${oculto});p.desde=G.turnNum;}`),
    suelo: (t, ...l) => l.forEach(([r, c]) => j.ej(`G.board[${r}][${c}].terrain=TERRAINS.find(t=>t.id==='${t}')`)),
    ataca: (a, b, c, d, q = v) => j.ej(q === 'p1' ? `combat(${a},${b},${c},${d})` : `aiCombat(${a},${b},${c},${d})`),
    en: (r, c) => j.ej(`(()=>{const p=G.board[${r}][${c}].piece;return p?p.player+':'+(p.card?p.card.id:'avatar'):''})()`),
    p: (r, c, k) => j.ej(`G.board[${r}][${c}].piece.${k}`),
    lp: (q) => j.ej(`G.${q}LP`),
    mano: (q) => j.ej(`G.${q}Hand.length`),
    atk: (r, c, op = '{}') => j.ej(`DAL_EFECTOS.valorAtk(G,G.board[${r}][${c}].piece,${r},${c},${op})`),
    def: (r, c) => j.ej(`DAL_EFECTOS.valorDef(G,G.board[${r}][${c}].piece,${r},${c})`),
    // Invoca por el mismo camino que usa cada lado
    invoca: (id, r, c, q = v) => j.ej(q === 'p1'
      ? `{const k=carta(${id});G.p1Hand.push(k);G.sacNeeded=1;G.pendingCard={card:k,handIdx:G.p1Hand.length-1,mode:'atk'};G.highlights=[{r:${r},c:${c},type:'hl-place'}];tryPlaceCard(${r},${c});}`
      : `{const k=carta(${id});G.p2Hand.push(k);const _s=sacRequired;sacRequired=()=>0;aiSummon({card:k,sac:[],modo:'atk',r:${r},c:${c}});sacRequired=_s;}`),
    mueve: (r, c, a, b) => j.ej(`recorrerCamino('${v}',G.${v}Mons.find(m=>m.r===${r}&&m.c===${c}),G.board[${r}][${c}].piece,[{r:${a},c:${b}}])`),
    inicio: () => j.ej(`DAL_EFECTOS.inicioTurno('${v}')`),
    destinos: (r, c) => JSON.parse(j.ej(`JSON.stringify(DAL_REGLAS.movimientos(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo').map(x=>x.r+','+x.c))`)),
    blancos: (r, c) => JSON.parse(j.ej(`JSON.stringify(DAL_REGLAS.ataques(DAL_REGLAS.tablero(G,'${v}'),${r},${c},G.board[${r}][${c}].piece.card,'yo').map(x=>x.r+','+x.c))`)),
    magia: (id, q = v) => { j.ej(`{const k=carta(${id});G.${q}Hand.push(k);${q === 'p1' ? 'castSpellFromHand(G.p1Hand.length-1)' : 'const _m=showRivalCardActivation;showRivalCardActivation=(a,b,f)=>f&&f();aiCastSpell(k);showRivalCardActivation=_m'};}`); },
    magiaId: (cond) => j.ej(`CARDS.find(c=>c.type==='spell'&&(${cond})).id`),
    trampaId: () => j.ej("CARDS.find(c=>c.type==='trap'&&c.id===55).id"),
  };
  return m;
}
const DIRECTA = 'c.dmg&&!c.aoe&&!c.destroyAll'; const LLUVIA = 'c.aoe&&c.dmg&&!c.destroyAll'; const TORMENTA = 'c.destroyAll';
const NORMAL = 21; // Guerrero Común 1200/1000
const hechas = new Set();
function carta(id, nombre, f) {
  hechas.add(id);
  for (const v of ['p1', 'p2']) test(`${id} ${nombre} (${v === 'p1' ? 'jugador' : 'IA'})`, () => { const m = mesa(v); f(m); assert.deepEqual(m.j.errores, []); });
}

carta(6, 'Caballero Oscuro: dos ataques, nunca al avatar', (m) => {
  m.pon(m.v, 6, 3, 3); m.pon(m.o, NORMAL, 3, 4); m.pon(m.o, NORMAL, 3, 5);
  m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':6'); eq(m.p(3, 4, 'acted'), false, 'le queda un ataque');
  m.ataca(3, 4, 3, 5); eq(m.en(3, 5), m.v + ':6'); eq(m.p(3, 5, 'acted'), true, 'no hay tercero');
  m.ej(`avatar('${m.o}',3,6)`); assert.deepEqual(m.blancos(3, 5), []);
});
carta(9, 'Demonio Llameante: destruye la carta oculta más cercana', (m) => {
  m.pon(m.o, 32, 3, 5); m.pon(m.o, 32, 1, 1); m.invoca(9, 3, 3); eq(m.en(3, 5), ''); eq(m.en(1, 1), m.o + ':32');
});
carta(11, 'Gigante de Piedra: en Defensa ignora las magias', (m) => {
  m.pon(m.o, 11, 3, 3, 'def'); m.pon(m.o, NORMAL, 3, 5); m.magia(m.magiaId(TORMENTA)); eq(m.en(3, 3), m.o + ':11'); eq(m.en(3, 5), '');
  const b = mesa(m.v); b.pon(b.o, 11, 3, 3, 'atk'); b.magia(b.magiaId(TORMENTA)); eq(b.en(3, 3), '', 'en Ataque sí lo afectan');
});
carta(25, 'Gnomo Explorador: revela al moverse al lado', (m) => {
  m.pon(m.v, 25, 3, 3); m.pon(m.o, 55, 3, 5); m.pon(m.o, NORMAL, 2, 4, 'def', true); m.mueve(3, 3, 3, 4);
  eq(m.ej(`G.${m.o}Field[0].revealed`), true); eq(m.p(2, 4, 'facedown'), false);
});
carta(27, 'Tortuga Arcana: ni el Fantasma la atraviesa', (m) => {
  m.pon(m.v, 28, 3, 3); m.suelo('dark', [3, 3]); m.pon(m.o, NORMAL, 3, 4); assert.ok(m.destinos(3, 3).includes('3,5'));
  m.ej('G.board[3][4].piece.card.id=27'); assert.ok(!m.destinos(3, 3).includes('3,5'));
});
carta(63, 'Kraken Primordial: hace retroceder a los rivales', (m) => {
  const d = m.o === 'p1' ? 1 : -1; m.pon(m.o, NORMAL, 3, 1); m.pon(m.o, NORMAL, 3 + d, 1); m.pon(m.o, 173, 3, 5); m.invoca(63, 3, 3);
  eq(m.en(3 + d, 1), m.o + ':21'); eq(m.en(3 + 2 * d, 1), m.o + ':21'); eq(m.en(3, 1), ''); eq(m.en(3, 5), m.o + ':173');
});
carta(64, 'Espectro del Caos: copia al último rival destruido', (m) => {
  m.pon(m.v, 64, 1, 1); m.pon(m.v, 1, 3, 3); m.pon(m.o, 178, 3, 4); m.ataca(3, 3, 3, 4); eq(m.p(1, 1, 'card.ef'), 178);
  const a = m.atk(1, 1); m.suelo('volcano', [1, 1]); eq(m.atk(1, 1), a + 200);
});
carta(68, 'Reina de las Sombras: roba al activar una magia', (m) => {
  m.pon(m.v, 68, 3, 3); const n = m.mano(m.v); m.magia(m.magiaId(DIRECTA)); eq(m.mano(m.v), n + 1);
});
carta(71, 'Ninja Sombrío: ataca sin revelarse', (m) => {
  m.pon(m.v, 71, 3, 3, 'def', true); m.pon(m.o, NORMAL, 3, 4); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':71'); eq(m.p(3, 4, 'facedown'), true);
});
carta(78, 'Dragón de Hielo: congela a los contiguos', (m) => {
  m.pon(m.o, NORMAL, 3, 4); m.pon(m.o, NORMAL, 4, 4); m.invoca(78, 3, 3); assert.ok(m.p(3, 4, 'frozen') > 0); assert.ok(!(m.p(4, 4, 'frozen') > 0), 'la diagonal no');
});
carta(80, 'Quimera Infernal: golpea a dos rivales contiguos entre sí', (m) => {
  m.pon(m.v, 80, 3, 3); m.pon(m.o, NORMAL, 3, 4); m.pon(m.o, NORMAL, 2, 4); m.pon(m.o, NORMAL, 0, 0); m.ataca(3, 3, 3, 4);
  eq(m.en(3, 4), m.v + ':80'); eq(m.en(2, 4), ''); eq(m.en(0, 0), m.o + ':21');
});
carta(81, 'Oráculo Ancestral: muestra las ocultas un turno', (m) => {
  m.pon(m.o, 55, 1, 1); m.pon(m.o, NORMAL, 1, 3, 'def', true); m.invoca(81, 3, 3);
  eq(m.ej(`G.${m.o}Field[0].revealed`), true); eq(m.p(1, 3, 'asomada'), true); m.ej(`DAL_TRAMPAS.finTurno('${m.v}')`);
  eq(m.ej(`G.${m.o}Field[0].revealed`), false); eq(m.p(1, 3, 'asomada'), false); eq(m.p(1, 3, 'facedown'), true);
});
const danoDirecto = (m, id) => { const k = m.magiaId(DIRECTA); const n = m.ej(`carta(${k}).dmg`); m.pon(m.v, id, 3, 3); const a = m.lp(m.o); m.magia(k); return a - m.lp(m.o) - n; };
carta(89, 'Mago de Trueno: +200 en magias de daño', (m) => eq(danoDirecto(m, 89), 200));
carta(112, 'Aprendiz de Fuego: +100 en magias de daño', (m) => eq(danoDirecto(m, 112), 100));
carta(93, 'Jinete Espectral: ocupa la casilla de un aliado caído', (m) => {
  m.pon(m.v, 93, 6, 6); m.pon(m.v, 25, 1, 1); m.pon(m.o, 1, 1, 2); assert.ok(!m.destinos(6, 6).includes('1,1')); m.ataca(1, 1, 1, 2);
  assert.ok(m.destinos(6, 6).includes('1,1')); m.ej(`DAL_TRAMPAS.finTurno('${m.v}')`); assert.ok(!m.destinos(6, 6).includes('1,1'));
});
carta(95, 'Sacerdotisa Lunar: recupera una trampa', (m) => {
  m.pon(m.v, 95, 3, 3); m.pon(m.v, 55, 1, 1); if (m.v === 'p2') { m.inicio(); eq(m.en(1, 1), 'p2:55', 'la IA no recoge una trampa aún secreta'); m.ej('G.board[1][1].piece.conocida=true'); }
  m.inicio(); eq(m.en(1, 1), ''); eq(m.ej(`G.${m.v}Hand.some(c=>c.id===55)`), true);
});
carta(97, 'Espadachín Lunar: +200 ATK y DEF en el turno rival', (m) => {
  m.pon(m.v, 97, 3, 3); const [a, d] = [m.atk(3, 3), m.def(3, 3)]; m.ej(`G.turn='${m.o}'`); eq(m.atk(3, 3), a + 200); eq(m.def(3, 3), d + 200);
});
carta(98, 'Elemental de Tierra: +200 DEF a aliados contiguos en tierra', (m) => {
  m.pon(m.v, NORMAL, 3, 4); m.pon(m.v, NORMAL, 3, 2); m.suelo('earth', [3, 4]); const d = m.def(3, 4); m.pon(m.v, 98, 3, 3); eq(m.def(3, 4), d + 200); eq(m.def(3, 2), 1000);
});
carta(99, 'Murciélago Vampiro: recupera la mitad del daño', (m) => {
  m.ej(`G.${m.v}LP=1000; avatar('${m.o}',3,4)`); m.pon(m.v, 99, 3, 3); m.ataca(3, 3, 3, 4); eq(m.lp(m.v), 1800); eq(m.lp(m.o), 2400);
});
carta(100, 'Guerrera Amazona: +300 si no la atacaron', (m) => {
  const ult = m.v === 'p1' ? 4 : 5; m.pon(m.v, 100, 3, 3); eq(m.atk(3, 3), 2000, 'recién llegada'); m.ej('G.board[3][3].piece.desde=1'); eq(m.atk(3, 3), 2300);
  m.ej(`G.board[3][3].piece.atacadaEn=${ult}`); eq(m.atk(3, 3), 2000);
});
carta(101, 'Rata de Mazmorra: coloca una carta al caer', (m) => {
  m.pon(m.o, 101, 3, 4); m.pon(m.v, NORMAL, 3, 3); m.ej(`G.${m.o}Hand=[carta(55)]`); m.ataca(3, 3, 3, 4); eq(m.ej(`G.${m.o}Field.length`), 1); eq(m.mano(m.o), 0); eq(m.en(3, 4), m.v + ':21');
});
carta(103, 'Escarabajo Arcano: roba al llegar a tierra', (m) => {
  m.pon(m.v, 103, 3, 3); const n = m.mano(m.v); m.mueve(3, 3, 3, 4); eq(m.mano(m.v), n); m.suelo('earth', [3, 5]); m.mueve(3, 4, 3, 5); eq(m.mano(m.v), n + 1);
});
carta(104, 'Enano Minero: +200 DEF junto a tierra', (m) => { m.pon(m.v, 104, 3, 3); eq(m.def(3, 3), 1200); m.suelo('earth', [3, 4]); eq(m.def(3, 3), 1400); });
carta(105, 'Pez Eléctrico: 200 a quien lo destruye', (m) => {
  m.pon(m.v, NORMAL, 3, 3); m.pon(m.o, 105, 3, 4); m.ataca(3, 3, 3, 4); eq(m.lp(m.v), 3800); eq(m.en(3, 4), m.v + ':21');
});
carta(106, 'Eslime Venenoso: quien lo destruye no ataca el turno siguiente', (m) => {
  m.pon(m.v, NORMAL, 3, 3); m.pon(m.o, 106, 3, 4); m.ataca(3, 3, 3, 4); eq(m.p(3, 4, 'sinAtacar'), 2);
  m.ej("G.turn='p1';applyTurnEffects()"); eq(m.p(3, 4, 'sinAtacar'), 1, 'sigue vigente en su próximo turno');
  m.pon(m.o, 25, 3, 5); if (m.v === 'p1') eq(m.ej("getMoves(3,4,G.board[3][4].piece).filter(h=>h.type==='hl-atk').length"), 0); else eq(m.ej('DAL_IA.vista(G,inHabitat).yo.mons[0].sinAtaque'), true);
  m.ej('applyTurnEffects()'); eq(m.p(3, 4, 'sinAtacar'), 0);
});
carta(107, 'Sacerdote Novato: +200 LP al invocarlo', (m) => { m.ej(`G.${m.v}LP=1000`); m.invoca(107, 3, 3); eq(m.lp(m.v), 1200); });
carta(108, 'Hobgoblin: +150 con otro Hobgoblin', (m) => { m.pon(m.v, 108, 3, 3); eq(m.atk(3, 3), 1200); m.pon(m.v, 108, 1, 1); eq(m.atk(3, 3), 1350); });
carta(111, 'Goblin Ladrón: mueve una carta oculta rival', (m) => {
  m.pon(m.v, 111, 3, 3); m.pon(m.o, 55, 3, 5); m.mueve(3, 3, 3, 4); eq(m.en(3, 5), ''); const f = JSON.parse(m.ej(`JSON.stringify(G.${m.o}Field[0])`)); eq(Math.abs(f.r - 3) + Math.abs(f.c - 5), 1); eq(m.en(f.r, f.c), m.o + ':55');
});
carta(114, 'Sapo Venenoso: 150 LP al ser destruido', (m) => { m.pon(m.o, 114, 3, 4, 'def'); m.pon(m.v, NORMAL, 3, 3); m.ataca(3, 3, 3, 4); eq(m.lp(m.v), 3850); });
carta(118, 'Ánima Flotante: inmune a magias de daño menores a 400', (m) => {
  const k = m.magiaId(LLUVIA); const n = m.ej(`carta(${k}).dmg`); m.pon(m.o, 118, 3, 3); m.ej('G.board[3][3].piece.card.atk=0'); m.magia(k); eq(m.en(3, 3), n < 400 ? m.o + ':118' : ''); eq(m.lp(m.o), n < 400 ? 4000 : 4000 - n);
  eq(m.ej(`DAL_EFECTOS.objetivosMagia('${m.o}',{aoe:true,dmg:399}).length`), 0);
});
carta(120, 'Minero de Obsidiana: 200 LP por carta oculta destruida', (m) => {
  m.pon(m.v, 120, 3, 3); m.pon(m.o, m.magiaId(DIRECTA), 3, 4); m.ataca(3, 3, 3, 4); eq(m.lp(m.o), 3800);
  m.pon(m.o, 25, 3, 5, 'def', true); m.ataca(3, 4, 3, 5); eq(m.lp(m.o), 3600);
});
carta(156, 'Dragón Marino: +300 ATK en océano y hasta dos pasos', (m) => { m.pon(m.v, 156, 3, 3); eq(m.atk(3, 3), 1800); m.suelo('ocean', [3, 3]); eq(m.atk(3, 3), 2100); assert.ok(m.destinos(3, 3).includes('2,4')); });
carta(157, 'Bárbaro del Norte: gana los empates y +200 con menos LP', (m) => {
  m.pon(m.v, 157, 3, 3); eq(m.atk(3, 3), 1850); m.pon(m.o, NORMAL, 3, 4); m.ej('G.board[3][4].piece.card.atk=1850'); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':157');
  m.ej(`G.${m.v}LP=100`); eq(m.atk(3, 4), 2050);
});
carta(158, 'Medusa Glacial: congela a quien la ataca', (m) => { m.pon(m.v, 1, 3, 3); m.pon(m.o, 158, 3, 4); m.ataca(3, 3, 3, 4); assert.ok(m.p(3, 4, 'frozen') > 0); eq(m.p(3, 4, 'acted'), true); });
carta(159, 'Fenrir: +150 por casilla de montaña contigua', (m) => { m.pon(m.v, 159, 3, 3); eq(m.atk(3, 3), 1900, 'el hielo no cuenta'); m.suelo('mountain', [3, 4], [2, 3], [2, 2]); eq(m.atk(3, 3), 2200, 'la diagonal no cuenta'); });
carta(160, 'Alquimista: transforma una magia de la mano', (m) => {
  const k = m.ej("CARDS.find(c=>c.type==='spell'&&c.special==='paralyze').id"); m.ej(`G.${m.v}Hand=[carta(${k})]`); m.invoca(160, 3, 3); eq(m.mano(m.v), 1); eq(m.ej(`G.${m.v}Hand[0].type`), 'spell'); assert.notEqual(m.ej(`G.${m.v}Hand[0].id`), k);
});
carta(161, 'Guerrero Solar: +100 LP por turno en pradera', (m) => { m.ej(`G.${m.v}LP=1000`); m.pon(m.v, 161, 3, 3); m.inicio(); eq(m.lp(m.v), 1000); m.suelo('prairie', [3, 3]); m.inicio(); eq(m.lp(m.v), 1100); });
carta(162, 'Basilisco: quien lo destruye no se mueve', (m) => { m.pon(m.v, 1, 3, 3); m.pon(m.o, 162, 3, 4); m.ataca(3, 3, 3, 4); eq(m.p(3, 4, 'slowed'), 2); });
carta(163, 'Golem de Sal: las magias no lo destruyen', (m) => { m.pon(m.o, 163, 3, 3); m.magia(m.magiaId(TORMENTA)); eq(m.en(3, 3), m.o + ':163'); });
carta(165, 'Druida del Bosque: coloca una trampa común en bosque', (m) => {
  m.pon(m.v, 165, 3, 3); m.inicio(); eq(m.ej(`G.${m.v}Field.length`), 0); m.suelo('forest', [3, 3]); m.inicio(); eq(m.ej(`G.${m.v}Field.length`), 1); eq(m.ej(`G.${m.v}Field[0].card.type+G.${m.v}Field[0].card.rarity`), 'trapcommon');
});
carta(166, 'Coloso de Magma: -300 DEF permanente al defensor', (m) => { m.pon(m.v, 166, 3, 3); m.pon(m.o, 4, 3, 4, 'def'); m.ataca(3, 3, 3, 4); eq(m.p(3, 4, 'card.def'), 3100); });
carta(167, 'Señor de los Lobos: un lobo cada tercer turno', (m) => { m.pon(m.v, 167, 3, 3); m.inicio(); m.inicio(); eq(m.ej(`G.${m.v}Mons.length`), 1); m.inicio(); eq(m.ej(`G.${m.v}Mons[1].card.id`), 24); });
carta(168, 'Titán de Hielo: -200 ATK a rivales contiguos', (m) => { m.pon(m.o, NORMAL, 3, 4); m.pon(m.o, NORMAL, 4, 4); m.pon(m.v, 168, 3, 3); eq(m.atk(3, 4), 1000); eq(m.atk(4, 4), 1200); });
carta(169, 'Cazador de Dragones: dobla y vence a dragones de nivel 6 o menos', (m) => {
  m.pon(m.v, 169, 3, 3); m.pon(m.o, 1, 3, 4); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':169', '4800 contra 3200');
  m.pon(m.o, 69, 3, 5); m.ej('G.board[3][5].piece.card.atk=9000'); m.ataca(3, 4, 3, 5); eq(m.en(3, 5), m.v + ':169', 'nivel 6: siempre gana');
});
carta(170, 'Nigromante Supremo: trae un no-muerto común', (m) => {
  const k = m.ej("CARDS.find(c=>c.monType==='zombie'&&c.rarity==='common').id"); m.pon(m.v, 170, 3, 3); m.ej(`G.${m.v}Grave=[carta(3),carta(${k})]`); m.inicio();
  eq(m.ej(`G.${m.v}Mons[1].card.id`), k); eq(m.ej(`G.${m.v}Grave.length`), 1); eq(m.ej(`G.board[G.${m.v}Mons[1].r][G.${m.v}Mons[1].c].piece.facedown`), true);
});
carta(171, 'Kobold Explorador: revela junto al avatar rival', (m) => {
  m.ej(`avatar('${m.o}',3,3)`); m.pon(m.o, 55, 3, 4); m.pon(m.v, 171, 0, 0); m.mueve(0, 0, 0, 1); eq(m.ej(`G.${m.o}Field[0].revealed`), true);
});
carta(173, 'Cangrejo Blindado: las cartas rivales no lo mueven', (m) => {
  m.pon(m.v, 173, 3, 3); const t = m.ej("CARDS.find(c=>c.special==='pushBack').id"); m.pon(m.o, t, 3, 4); m.ej(`DAL_TRAMPAS.alAcercarse('${m.v}',3,3)`); eq(m.en(3, 3), m.v + ':173');
  eq(m.ej(`DAL_EFECTOS.objetivosMagia('${m.v}',{special:'whirlwind'}).length`), 0);
});
carta(174, 'Pixie Traviesa: cambia de sitio con un aliado', (m) => {
  m.pon(m.v, 174, 3, 3); m.pon(m.v, NORMAL, 3, 4); assert.ok(m.destinos(3, 3).includes('3,4')); m.mueve(3, 3, 3, 4); eq(m.en(3, 4), m.v + ':174'); eq(m.en(3, 3), m.v + ':21'); eq(m.ej(`G.${m.v}Mons.find(x=>x.card.id===21).c`), 3);
});
carta(177, 'Cantor del Viento: roba en montaña', (m) => { m.pon(m.v, 177, 3, 3); const n = m.mano(m.v); m.inicio(); eq(m.mano(m.v), n); m.suelo('mountain', [3, 3]); m.inicio(); eq(m.mano(m.v), n + 1); });
carta(178, 'Lagarto de Fuego: +200 ATK en volcán', (m) => { m.pon(m.v, 178, 3, 3); m.suelo('volcano', [3, 3]); eq(m.atk(3, 3), 1350); });
carta(179, 'Poltergeist: mueve una carta oculta al caer', (m) => {
  m.pon(m.o, 179, 3, 4); m.pon(m.v, NORMAL, 3, 3); m.pon(m.v, 55, 0, 0); m.ataca(3, 3, 3, 4); eq(m.en(0, 0), ''); const f = JSON.parse(m.ej(`JSON.stringify(G.${m.v}Field[0])`)); eq(f.r + f.c, 1);
});
carta(180, 'Oso Polar: en montaña ignora magias de daño', (m) => {
  const k = m.magiaId(LLUVIA); m.pon(m.o, 180, 3, 3); m.ej('G.board[3][3].piece.card.atk=0'); m.suelo('mountain', [3, 3]); m.magia(k); eq(m.en(3, 3), m.o + ':180');
});

test('están probadas las 52 cartas', () => eq(hechas.size, 52));

// ── Efectos que ya existían pero solo funcionaban a favor del jugador ──
for (const v of ['p1', 'p2']) {
  const t = (n, f) => test(`${n} (${v === 'p1' ? 'jugador' : 'IA'})`, () => { const m = mesa(v); f(m); assert.deepEqual(m.j.errores, []); });
  t('Dragón Ancestral suma 300 y Esqueleto Capitán cuenta no-muertos', (m) => {
    m.ej(`avatar('${m.o}',3,4)`); m.pon(v, 1, 3, 3); m.ataca(3, 3, 3, 4); eq(m.lp(m.o), 500);
    m.pon(v, 20, 1, 1); m.pon(v, 176, 1, 3); eq(m.atk(1, 1), 1800);
  });
  t('Hechicero Arcano roba, Hidra crece y Serpiente envenena al destruir', (m) => {
    m.pon(v, 7, 1, 1); m.pon(m.o, NORMAL, 1, 2); const n = m.mano(v); m.ataca(1, 1, 1, 2); eq(m.mano(v), n + 1);
    m.pon(v, 61, 3, 1); m.pon(m.o, NORMAL, 3, 2); m.ataca(3, 1, 3, 2); eq(m.p(3, 2, 'card.atk'), 3500);
    m.pon(v, 19, 5, 1); m.pon(m.o, NORMAL, 5, 2); m.ataca(5, 1, 5, 2); eq(m.ej(`G.${m.o}Poison`), 200);
  });
  t('Valkiria ataca otra vez, Sirena aturde y Fénix renace una sola vez', (m) => {
    m.pon(v, 79, 1, 1); m.pon(m.o, NORMAL, 1, 2); m.ataca(1, 1, 1, 2); eq(m.p(1, 2, 'acted'), false);
    m.pon(v, 1, 3, 1); m.pon(m.o, 85, 3, 2); m.ataca(3, 1, 3, 2); eq(m.p(3, 2, 'sinAtacar'), 2);
    m.ej(`G.${m.o}LP=4000`); // el duelo no debe terminar antes del último ataque
    m.pon(v, 1, 5, 1); m.pon(m.o, 2, 5, 2); m.ataca(5, 1, 5, 2); eq(m.en(5, 2), m.o + ':2'); eq(m.p(5, 2, 'card.atk'), 1500); m.ataca(5, 1, 5, 2); eq(m.en(5, 2), v + ':1');
  });
  t('Todo monstruo puede atacar al avatar y a otro monstruo sin errores', (m) => {
    const ids = JSON.parse(m.ej("JSON.stringify(CARDS.filter(c=>c.type==='monster').map(c=>c.id))"));
    ids.forEach((id) => {
      const b = m; b.ej(`G.gameOver=false;G.turn='${v}';G.p1LP=G.p2LP=1e6;G.p1Mons=[];G.p2Mons=[];G.p1Field=[];G.p2Field=[];G.trampas=null;G.efectos=null;G.board.forEach(f=>f.forEach(x=>{if(x.piece&&x.piece.type!=='avatar')x.piece=null;}));avatar('${m.o}',3,4)`);
      b.pon(v, id, 3, 3); b.ataca(3, 3, 3, 4); if (id !== 6) assert.ok(b.lp(m.o) < 1e6, 'daña al avatar: ' + id);
      for (const modo of ['atk', 'def']) { b.ej('G.board.forEach(f=>f.forEach(x=>{if(x.piece&&x.piece.type!=="avatar")x.piece=null;}));G.p1Mons=[];G.p2Mons=[]'); b.pon(v, id, 1, 1); b.pon(m.o, NORMAL, 1, 2, modo); b.ataca(1, 1, 1, 2); b.ej('G.board.forEach(f=>f.forEach(x=>{if(x.piece&&x.piece.type!=="avatar")x.piece=null;}));G.p1Mons=[];G.p2Mons=[]'); b.pon(v, 1, 1, 1); b.pon(m.o, id, 1, 2, modo); b.ataca(1, 1, 1, 2); }
    });
  });
  t('Zombie Guerrero deja un fantasma y Golem de Barro bloquea la casilla', (m) => {
    m.pon(v, 1, 1, 1); m.pon(m.o, 14, 1, 2); m.ataca(1, 1, 1, 2); eq(m.en(1, 2), m.o + ':28'); eq(m.en(1, 1), v + ':1');
    m.pon(v, 1, 4, 1); m.pon(m.o, 86, 4, 2); m.ataca(4, 1, 4, 2); eq(m.en(4, 2), ''); assert.ok(!m.destinos(4, 1).includes('4,2'));
    m.ej(`DAL_TRAMPAS.finTurno('${v}');DAL_TRAMPAS.finTurno('${m.o}')`); assert.ok(m.destinos(4, 1).includes('4,2'));
  });
  t('Oso Berserker gana 400 una vez y Golem de Cristal devuelve 300 al resistir', (m) => {
    m.pon(v, NORMAL, 1, 1); m.pon(m.o, 88, 1, 2); m.ataca(1, 1, 1, 2); eq(m.atk(1, 2), 2400);
    const a = m.lp(v); m.pon(v, 1, 3, 1); m.ej('G.board[3][1].piece.card.atk=2900'); m.pon(m.o, 70, 3, 2, 'def'); m.ej('G.board[3][2].piece.card.def=2900;'); m.ej('G.board[3][1].piece.card.atk=100'); m.ataca(3, 1, 3, 2); eq(a - m.lp(v), 2800 + 300);
  });
}
for (const v of ['p1', 'p2']) test(`Guerrero de Hielo congela a quien lo destruye (${v})`, () => {
  const m = mesa(v); m.pon(v, 1, 3, 3); m.pon(m.o, 10, 3, 4); m.ataca(3, 3, 3, 4); eq(m.en(3, 4), v + ':1'); eq(m.p(3, 4, 'frozen'), 2);
});
test('Tormenta Absoluta del jugador destruye y daña 500 por monstruo', () => {
  const m = mesa('p1'); m.pon('p2', NORMAL, 1, 1); m.pon('p2', NORMAL, 1, 3); m.magia(29); eq(m.ej('G.p2Mons.length'), 0); eq(m.lp('p2'), 3000);
});
test('la IA no se entera de una carta oculta por su nombre: solo si un efecto la reveló', () => {
  const m = mesa('p2'); m.pon('p1', 55, 3, 3); const oc = () => JSON.parse(m.ej('JSON.stringify(DAL_IA.vista(G,inHabitat).rival.ocultas)'));
  assert.deepEqual(oc(), [{ r: 3, c: 3 }]); m.ej("DAL_TRAMPAS.revelarUna('p1',3,3)"); assert.deepEqual(oc(), [{ r: 3, c: 3, sabe: 'trap' }]);
});
