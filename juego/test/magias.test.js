// Las 43 magias, lanzadas por el jugador y por la IA con el código del juego.
const test = require('node:test'); const eq = require('node:assert/strict').equal; const assert = require('node:assert/strict');
const { crear } = require('./arnes.js');
const hechas = new Set();
function mesa(v) {
  const j = crear(); const o = v === 'p1' ? 'p2' : 'p1'; const ej = j.ej;
  ej(`initGame('reino_bosque'); G.board.forEach(f=>f.forEach(x=>{if(x.piece&&x.piece.type!=='avatar')x.piece=null;x.terrain=TERRAINS.find(t=>t.id==='prairie');})); G.p1Mons=[];G.p2Mons=[];G.p1Field=[];G.p2Field=[];G.p1Hand=[];G.p2Hand=[];G.p1Grave=[];G.p2Grave=[];G.turn='${v}';G.phase='summon';G.turnNum=3;
    globalThis.k=(id)=>({...CARDS.find(c=>c.id===id)});
    globalThis.pon=(q,id,r,c,modo,oc)=>{const p=makeMonsterPiece(q,k(id),modo||'atk');if(oc)p.facedown=true;else revelarPieza(p);G.board[r][c].piece=p;G[q+'Mons'].push({card:p.card,r,c,mode:modo||'atk',acted:false});};
    showRivalCardActivation=(a,b,f)=>f&&f();`);
  return { j, v, o, ej, lp: (q) => ej(`G.${q}LP`), pon: (q, ...a) => ej(`pon('${q}',${a.map((x) => JSON.stringify(x)).join(',')})`), en: (r, c) => ej(`(p=>p?p.player+':'+(p.card?p.card.id:'avatar'):'')(G.board[${r}][${c}].piece)`),
    p: (r, c, d) => ej(`G.board[${r}][${c}].piece.${d}`), atk: (r, c) => ej(`DAL_EFECTOS.valorAtk(G,G.board[${r}][${c}].piece,${r},${c},{})`), n: (x) => ej(`G.${x}.length`),
    lanza: (id) => ej(`{const x=k(${id});G.${v}Hand.push(x);${v === 'p1' ? 'castSpellFromHand(G.p1Hand.length-1)' : 'aiCastSpell(x)'};}`),
    ataca: (q, a, b, c, d) => ej(q === 'p1' ? `combat(${a},${b},${c},${d})` : `aiCombat(${a},${b},${c},${d})`), acaba: () => ej(`DAL_TRAMPAS.finTurno('${v}')`) };
}
function magia(id, nombre, f) { hechas.add(id); for (const v of ['p1', 'p2']) test(`${id} ${nombre} (${v === 'p1' ? 'jugador' : 'IA'})`, () => { const m = mesa(v); f(m); assert.deepEqual(m.j.errores, []); }); }
const F = 21; const G2 = 74; // Guerrero Común 1200/1000 y un monstruo más fuerte

[[31, 1000], [35, 600], [41, 300], [121, 2000], [129, 800], [135, 200]].forEach(([id, d]) => magia(id, `daño directo ${d}`, (m) => { m.lanza(id); eq(m.lp(m.o), 4000 - d); eq(m.n(m.v + 'Hand'), 0); eq(m.n(m.v + 'Grave'), 1); }));
[[36, 800], [42, 400], [130, 1200], [136, 300]].forEach(([id, d]) => magia(id, `cura ${d} sin pasar de 4000`, (m) => { m.ej(`G.${m.v}LP=1000`); m.lanza(id); eq(m.lp(m.v), 1000 + d); m.ej(`G.${m.v}LP=3950`); m.lanza(id); eq(m.lp(m.v), 4000); }));
magia(29, 'Tormenta Absoluta', (m) => { m.pon(m.o, F, 3, 3); m.pon(m.o, F, 3, 5); m.lanza(29); eq(m.n(m.o + 'Mons'), 0); eq(m.lp(m.o), 3000); });
magia(40, 'Lluvia de Flechas', (m) => { m.pon(m.o, F, 3, 3); m.lanza(40); eq(m.lp(m.o), 3700); eq(m.en(3, 3), m.o + ':21'); });
magia(125, 'Tormenta de Arena: los que sobreviven no atacan', (m) => { m.pon(m.o, F, 3, 3); m.lanza(125); eq(m.lp(m.o), 3500); eq(m.p(3, 3, 'sinAtacar') > 0, true); });
magia(30, 'Resurrección Mayor', (m) => { m.ej(`G.${m.v}Grave=[k(${F}),k(1)]`); m.lanza(30); eq(m.ej(`G.${m.v}Mons[0].card.id`), 1); eq(m.ej(`G.${m.v}Mons[0].mode`), 'atk'); });
magia(122, 'Libro de la Vida: mitad de fuerza', (m) => { m.ej(`G.${m.v}Grave=[k(${F}),k(${F}),k(${F}),k(${F})]`); m.lanza(122); eq(m.n(m.v + 'Mons'), 3); eq(m.ej(`G.${m.v}Mons[0].card.atk`), 600); });
magia(32, 'Escudo Arcano protege al avatar hasta el turno siguiente', (m) => {
  m.lanza(32); m.acaba(); m.ej(`G.turn='${m.o}'`); m.ej(`{const a=G.${m.v}Pos;globalThis.R=a.r+(a.r?-1:1);globalThis.C=a.c;}`); const [r, c, ar] = [m.ej('R'), m.ej('C'), m.ej(`G.${m.v}Pos.r`)];
  m.pon(m.o, F, r, c); m.ataca(m.o, r, c, ar, c); eq(m.lp(m.v), 4000);
  const b = mesa(m.v); b.lanza(32); b.acaba(); b.ej(`DAL_TRAMPAS.finTurno('${b.o}')`); eq(!!b.ej(`G.${b.v}Shield`), false, 'vence después del turno rival');
});
magia(132, 'Escudo de Fuerza bloquea un ataque y cuesta 200', (m) => { m.pon(m.v, F, 3, 3); m.pon(m.o, 1, 3, 4); m.lanza(132); m.ej(`G.turn='${m.o}'`); m.ataca(m.o, 3, 4, 3, 3); eq(m.en(3, 3), m.v + ':21'); eq(m.lp(m.o), 3800); m.ej('G.board[3][4].piece.acted=false'); m.ataca(m.o, 3, 4, 3, 3); assert.notEqual(m.en(3, 3), m.v + ':21'); });
magia(33, 'Catapulta de Luz', (m) => { m.pon(m.v, F, 3, 3); m.lanza(33); eq(m.lp(m.o), 3400); });
magia(34, 'Catapulta Mágica', (m) => { m.pon(m.o, F, 3, 3); m.lanza(34); eq(m.en(3, 3), ''); eq(m.lp(m.o), 3400); });
magia(37, 'Teletransporte', (m) => {
  m.pon(m.v, F, 3, 0); m.lanza(37);
  if (m.v === 'p1') { m.ej('onCellClick(3,0); onCellClick(3,6)'); eq(m.en(3, 6), 'p1:21'); } else eq(m.ej('Math.abs(G.p2Mons[0].r-G.p1Pos.r)+Math.abs(G.p2Mons[0].c-G.p1Pos.c)'), 1, 'queda junto al avatar rival');
  eq(m.en(3, 0), '');
});
magia(38, 'Doble Fuerza', (m) => { m.pon(m.v, F, 3, 3); m.lanza(38); eq(m.atk(3, 3), 2400); });
magia(185, 'Poción de Fuerza', (m) => { m.pon(m.v, F, 3, 3); m.lanza(185); eq(m.atk(3, 3), 1800); });
magia(45, 'Debilitar dura el turno', (m) => { m.pon(m.o, F, 3, 3); m.lanza(45); eq(m.atk(3, 3), 700); m.acaba(); eq(m.atk(3, 3), 1200); });
magia(126, 'Robo de Poder', (m) => { m.pon(m.o, F, 3, 3); m.pon(m.v, F, 5, 5); m.lanza(126); eq(m.atk(3, 3), 400); eq(m.atk(5, 5), 2000); m.acaba(); eq(m.atk(3, 3), 1200); });
magia(39, 'Oscuridad Total', (m) => { m.lanza(39); eq(m.ej(m.v === 'p1' ? 'G.p2NoSummon' : 'G.p1NoSummonNext'), true); });
magia(43, 'Trampa Revelada', (m) => { m.pon(m.o, F, 3, 3, 'def', true); m.ej(`G.board[2][2].piece=makeFacedownPiece('${m.o}',k(55));G.${m.o}Field.push({card:k(55),r:2,c:2})`); m.lanza(43); eq(m.ej(`G.${m.o}Field[0].revealed`), true); eq(m.p(3, 3, 'asomada'), true); m.acaba(); eq(m.ej(`G.${m.o}Field[0].revealed`), false); eq(m.p(3, 3, 'asomada'), false); });
magia(138, 'Señal de Alerta bloquea las trampas', (m) => { m.ej(`G.board[3][5].piece=makeFacedownPiece('${m.o}',k(55));G.${m.o}Field.push({card:k(55),r:3,c:5})`); m.pon(m.v, F, 3, 3); m.lanza(138); m.ej(`recorrerCamino('${m.v}',G.${m.v}Mons[0],G.board[3][3].piece,[{r:3,c:4}])`); eq(m.n(m.o + 'Field'), 1); });
[[44, 1], [133, 2]].forEach(([id, n]) => magia(id, `roba ${n}`, (m) => { const a = m.n(m.v + 'Deck'); m.lanza(id); eq(m.n(m.v + 'Hand'), n); eq(m.n(m.v + 'Deck'), a - n); }));
magia(137, 'Golpe de Suerte', (m) => { m.ej(`G.${m.v}Deck.unshift(k(26))`); m.lanza(137); eq(m.ej(m.v === 'p1' ? 'G.massSummonActive' : 'G.p2Gratis'), 1); eq(m.ej(`G.${m.v}Hand[0].id`), 26); });
magia(127, 'Invocación Masiva', (m) => {
  m.lanza(127); eq(m.ej(m.v === 'p1' ? 'G.massSummonActive' : 'G.p2Gratis'), 2);
  if (m.v === 'p2') { m.ej('G.p2Hand=[k(26),k(26),k(26)]; doAITurn()'); m.j.avanzar(9000); eq(m.ej('G.p2Mons.length') >= 3, true, 'una normal y dos más'); }
});
magia(123, 'Intercambio Divino', (m) => { m.ej(`G.${m.v}LP=500`); m.lanza(123); eq(m.lp(m.v), 4000); eq(m.lp(m.o), 500); });
magia(124, 'Portal Dimensional', (m) => { m.pon(m.o, F, 3, 3); m.pon(m.v, G2, 5, 5); m.lanza(124); eq(m.n('p1Mons') + m.n('p2Mons'), 0); eq(m.n('p1Hand'), 1); eq(m.n('p2Hand'), 1); });
magia(128, 'Barrera de Energía', (m) => { m.lanza(128); eq(m.ej(`G.${m.v}DefBarrier`), 2); });
magia(131, 'Cambio de Terreno dura el turno', (m) => {
  m.ej("G.board[0][0].terrain=TERRAINS.find(t=>t.id==='forest')"); m.pon(m.v, 26, 3, 3); const t = () => m.ej('G.board[3][3].terrain.id');
  if (m.v === 'p1') m.ej("DAL_EFECTOS.elegir=(a,b,ops,cb)=>cb('forest')"); m.lanza(131); if (m.v === 'p1') m.ej('onCellClick(3,3); onCellClick(4,4); onCellClick(5,5); onCellClick(5,4)');
  eq(t(), 'forest'); if (m.v === 'p1') { eq(m.ej('G.board[5][5].terrain.id'), 'forest'); eq(m.ej('G.board[5][4].terrain.id'), 'prairie', 'solo tres'); } m.acaba(); eq(t(), 'prairie');
});
magia(134, 'Drenaje de Mana', (m) => { m.ej(`G.${m.o}Hand=[k(${F})]`); m.lanza(134); eq(m.n(m.o + 'Hand'), 0); eq(m.n(m.o + 'Grave'), 1); });
[[139, 'Impulso'], [184, 'Viento Favorable']].forEach(([id, n]) => magia(id, `${n}: un paso más`, (m) => {
  m.pon(m.v, F, 3, 3); m.ej("G.board[3][3].terrain=TERRAINS.find(t=>t.id==='ocean')"); m.lanza(id);
  if (m.v === 'p1') eq(m.ej('pasosExtra(G.board[3][3].piece)'), 1); else eq(m.ej('DAL_IA.vista(G,inHabitat).yo.extra'), 1);
  m.acaba(); eq(!!m.ej(`G.${m.v}ExtraMove||G.${m.v}TailWind`), false);
}));
magia(140, 'Parálisis Leve dura el próximo turno del rival', (m) => { m.pon(m.o, F, 3, 3); m.lanza(140); if (m.v === 'p2') m.ej('applyTurnEffects()'); eq(m.p(3, 3, 'slowed'), 1, 'activa en su turno'); m.ej('applyTurnEffects()'); eq(m.p(3, 3, 'slowed'), 0); });
magia(181, 'Torbellino', (m) => { m.pon(m.o, F, 3, 3); m.lanza(181); eq(m.en(3, 3), ''); eq(m.en(3, 4), m.o + ':21'); });
magia(182, 'Pacto de Sangre', (m) => { m.pon(m.o, F, 3, 3); m.lanza(182); eq(m.en(3, 3), ''); eq(m.lp(m.v), 3000); });
magia(183, 'Cristalización: Defensa oculta durante 2 turnos', (m) => { m.pon(m.o, F, 3, 3); m.lanza(183); eq(m.p(3, 3, 'mode'), 'def'); eq(m.p(3, 3, 'facedown'), true); if (m.o === 'p1') { m.ej("changePieceMode(3,3,'atk')"); eq(m.p(3, 3, 'mode'), 'def'); } if (m.v === 'p2') m.ej('applyTurnEffects()'); eq(m.p(3, 3, 'sinAtacar'), 2); });
magia(186, 'Espejo del Alma copia cualquier magia', (m) => { m.ej(`G.${m.o}Grave=[k(35),k(36)];G.${m.v}LP=1000`); m.lanza(186); eq(m.lp(m.v), 1800); });

test('las 43 magias del catálogo original tienen prueba', () => { const j = crear(); const ids = JSON.parse(j.ej("JSON.stringify(CARDS.filter(c=>c.type==='spell'&&c.id<=200).map(c=>c.id))")); assert.deepEqual(ids.filter((i) => !hechas.has(i)), []); eq(ids.length, 43); });
test('una magia sin objetivo no se gasta, y desde el tablero vuelve a su casilla', () => {
  const m = mesa('p1'); m.lanza(34); eq(m.n('p1Hand'), 1); eq(m.n('p1Grave'), 0);
  m.ej(`pon('p2',21,3,3);pon('p2',21,3,5);DAL_EFECTOS.elegir=(a,b,ops,cb)=>cb(null);G.board[5][5].piece=makeFacedownPiece('p1',k(34));G.p1Field.push({card:G.board[5][5].piece.card,r:5,c:5});activateFieldSpell(5,5)`);
  eq(m.en(5, 5), 'p1:34'); eq(m.n('p1Field'), 1); eq(m.n('p2Mons'), 2);
});
test('elegir objetivo no nombra las cartas ocultas del rival', () => { const m = mesa('p1'); m.ej(`pon('p2',1,3,3,'def',true);pon('p2',21,3,5);globalThis.O=[];DAL_EFECTOS.elegir=(a,b,ops,cb)=>{O=ops.map(x=>x.txt);cb(null);}`); m.lanza(34); assert.deepEqual([...m.ej('O')], ['Guerrero Común (1200 / 1000)', 'Carta boca abajo (fila 4, columna 4)']); });
