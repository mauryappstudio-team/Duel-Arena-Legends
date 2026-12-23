// node --test juego/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');

const CENT = 113; // Centinela de Pradera (Lv3, sin sacrificio)

function invocar(j, id, modo) {
  j.ej(`setPhase('summon'); G.p1Hand=[carta(${id})]; onHandClick(0); startSummon(0,'${modo}'); globalThis.hl=G.highlights[0]; onCellClick(hl.r,hl.c); globalThis.pz=G.board[hl.r][hl.c].piece;`);
}

test('invocación en ataque: visible para ambos y para siempre', () => {
  const j = crear(); j.duelo(); invocar(j, CENT, 'atk');
  assert.equal(j.ej('pz.facedown'), false);
  j.ej("changePieceMode(hl.r,hl.c,'def')");
  assert.equal(j.ej('pz.mode'), 'def');
  assert.equal(j.ej('pz.facedown'), false, 'pasar a defensa no la vuelve a ocultar');
});

test('la IA también invoca visible en ataque y oculta en defensa', () => {
  const j = crear(); j.duelo();
  j.ej(`G.p2Hand=[carta(${CENT}),carta(23)]; aiSummon({card:G.p2Hand[0],sac:[],modo:'atk',r:1,c:3}); aiSummon({card:G.p2Hand[0],sac:[],modo:'def',r:1,c:2});`);
  assert.equal(j.ej('G.board[1][3].piece.facedown'), false);
  assert.equal(j.ej('G.board[1][2].piece.facedown'), true);
  assert.match(j.ej('renderPiece(G.board[1][2].piece,1,2).innerHTML'), /^🂠$/);
});

test('defensa: oculta hasta ser atacada; si sobrevive queda visible y no se vuelve a ocultar', () => {
  const j = crear(); j.duelo();
  j.ej("globalThis.d=poner('p1',4,3,3,'def',true); poner('p2',111,2,3,'atk');");
  assert.equal(j.ej('d.facedown'), true);
  j.ej('aiCombat(2,3,3,3)');
  assert.equal(j.ej('G.board[3][3].piece===d && d.facedown'), false);
  j.ej("changePieceMode(3,3,'atk'); changePieceMode(3,3,'def')");
  assert.equal(j.ej('d.facedown'), false);
  // simétrico: el jugador ataca una defensa rival que resiste
  j.ej("globalThis.e=poner('p2',4,1,1,'def',true); poner('p1',111,2,1,'atk'); G.turn='p1'; combat(2,1,1,1);");
  assert.equal(j.ej('G.board[1][1].piece===e'), true);
  assert.equal(j.ej('e.facedown'), false);
});

test('Curación Mayor: se coloca boca abajo también en la fase de movimiento y se activa desde el campo', () => {
  for (const fase of ['summon', 'move']) {
    const j = crear(); j.duelo();
    j.ej(`setPhase('${fase}'); G.p1LP=1000; G.p1Hand=[carta(130)]; onHandClick(0); placeCardOnField(0); globalThis.hl=G.highlights[0]; onCellClick(hl.r,hl.c);`);
    assert.equal(j.ej('G.board[hl.r][hl.c].piece?.card.id'), 130, fase);
    assert.equal(j.ej('G.p1Hand.length'), 0);
    j.ej('activateFieldSpell(hl.r,hl.c)');
    assert.equal(j.ej('G.p1LP'), 2200);
    assert.equal(j.ej('G.board[hl.r][hl.c].piece'), null);
    assert.equal(j.ej('G.p1Field.length'), 0);
  }
});

test('Curación Mayor: también desde la mano, y nunca en turno rival', () => {
  const j = crear(); j.duelo();
  j.ej("setPhase('summon'); G.p1LP=1000; G.p1Hand=[carta(130)]; castSpellFromHand(0);");
  assert.equal(j.ej('G.p1LP'), 2200);
  j.ej("poner('p1',130,5,3); G.turn='p2'; activateFieldSpell(5,3);");
  assert.equal(j.ej('G.p1LP'), 2200);
  assert.equal(j.ej('G.board[5][3].piece.card.id'), 130);
});

test('magia boca abajo atacada en turno rival: se destruye sin efecto y el atacante ocupa la casilla', () => {
  for (const id of [130, 129]) { // curación y daño directo
    const j = crear(); j.duelo();
    j.ej(`G.p1LP=1000; poner('p1',${id},3,3); globalThis.a=poner('p2',111,2,3,'atk'); G.turn='p2'; aiCombat(2,3,3,3);`);
    assert.equal(j.ej('G.board[3][3].piece===a'), true);
    assert.equal(j.ej('G.board[2][3].piece'), null);
    assert.equal(j.ej('G.p2Mons[0].r'), 3);
    assert.deepEqual([j.ej('G.p1LP'), j.ej('G.p2LP'), j.ej('G.p1Field.length')], [1000, 4000, 0]);
  }
});

test('pasar junto a una magia boca abajo no la activa ni la destruye; una trampa sí se activa', () => {
  const j = crear(); j.duelo();
  j.ej("poner('p1',129,3,3); poner('p2',111,2,3,'atk'); checkAdjacentTraps(2,3,'p2');");
  assert.equal(j.ej('G.p1Field.length'), 1);
  j.ej("poner('p1',CARDS.find(c=>c.type==='trap'&&c.dmg&&!c.onDestroy).id,2,2); checkAdjacentTraps(2,3,'p2');");
  assert.equal(j.ej('G.p1Field.length'), 1);
  assert.ok(j.ej('G.p2LP') < 4000);
});

test('avatar propio que destruye un señuelo ocupa la casilla y su posición se actualiza', () => {
  const j = crear(); j.duelo();
  j.ej("poner('p2',130,5,3); combat(6,3,5,3);");
  assert.deepEqual({ ...j.ej('G.p1Pos') }, { r: 5, c: 3 });
});

test('teletransportar una defensa oculta no la revela', () => {
  const j = crear(); j.duelo();
  j.ej("globalThis.d=poner('p1',23,5,3,'def',true); setPhase('summon'); G.p1Hand=[carta(37)]; castSpellFromHand(0); onCellClick(5,3); onCellClick(3,0);");
  assert.equal(j.ej('G.board[3][0].piece===d && d.facedown'), true);
});

test('reloj: 60 s, cambio automático de turno y límite también para el rival', () => {
  const j = crear(); j.duelo();
  j.avanzar(59000);
  assert.equal(j.ej('G.turn'), 'p1');
  assert.equal(j.els.hudReloj.textContent, 1);
  j.avanzar(1300);
  assert.equal(j.ej('G.turn'), 'p2');
  j.ej('doAITurn=()=>{}'); // rival que nunca termina
  const k = crear(); k.duelo(); k.ej('doAITurn=()=>{}; endTurn();');
  k.avanzar(59000); assert.equal(k.ej('G.turn'), 'p2');
  k.avanzar(1500); assert.equal(k.ej('G.turn'), 'p1');
});

test('reloj: agotar el tiempo con un sacrificio o teletransporte a medias no rompe el duelo', () => {
  const j = crear(); j.duelo();
  j.ej("poner('p1',23,5,3,'atk'); setPhase('summon'); G.p1Hand=[carta(37)]; castSpellFromHand(0); G.sacNeeded=1;");
  j.avanzar(61000);
  assert.equal(j.ej('G.teleportPending'), false);
  assert.equal(j.ej('G.sacNeeded'), 0);
  assert.deepEqual(j.errores, []);
});

test('reloj: en segundo plano no corre, y salir del duelo lo detiene junto con la IA', () => {
  const j = crear(); j.duelo();
  j.doc.hidden = true; j.avanzar(120000); assert.equal(j.ej('G.turn'), 'p1');
  j.doc.hidden = false; j.ej("endTurn(); goTo('title');"); j.avanzar(120000);
  assert.equal(j.ej('G.turn'), 'p2');
  assert.equal(j.ej('PLAYER.losses+PLAYER.wins'), 0);
});

test('colección: totales, usadas y disponibles; agotada; máximo 3; colección sin límite', () => {
  const j = crear({ starterDeckId: 'dragons', cardCopies: { 15: 50, 41: 2, 35: 1 }, customDeck: [15, 41, 41, 41, 35, 999] });
  j.ej('loadGame()');
  assert.deepEqual([...j.ej('CUSTOM_DECK')], [15, 41, 41, 35], 'recorta lo que no se posee');
  assert.deepEqual({ ...j.ej('estadoCopias(15)') }, { total: 50, usadas: 1, disponibles: 49, agotada: false, tope: false });
  j.ej('for(let i=0;i<9;i++) dbAdd(15)');
  assert.deepEqual({ ...j.ej('estadoCopias(15)') }, { total: 50, usadas: 3, disponibles: 47, agotada: false, tope: true });
  assert.equal(j.ej('estadoCopias(41).agotada'), true);
  j.ej('dbAdd(41)'); assert.equal(j.ej('estadoCopias(41).usadas'), 2);
});

test('liga: los puntos se acumulan, se guardan y suben de división; la dificultad se conserva entre duelos', () => {
  const j = crear(); j.duelo('medium');
  const jugar = (g) => j.ej(`startBattle('dragons'); endGame('${g}');`);
  for (let i = 0; i < 10; i++) jugar('p1');
  assert.equal(j.ej('PLAYER.rankPts'), 300);
  assert.equal(j.ej('getRank(PLAYER.rankPts).name'), 'Bronce II');
  jugar('p2'); assert.equal(j.ej('PLAYER.rankPts'), 285);
  jugar('draw'); assert.equal(j.ej('PLAYER.rankPts'), 295);
  assert.equal(JSON.parse(j.almacen.DAL_save_v1).rankPts, 295);
  j.ej("startBattle('dragons'); setDiff('hard'); endGame('p1')"); // subir al final no infla puntos
  assert.equal(j.ej('PLAYER.rankPts'), 325);
  jugar('p1'); assert.equal(j.ej('PLAYER.rankPts'), 364);
  j.ej("PLAYER.rankPts=5; startBattle('dragons'); endGame('p2')"); assert.equal(j.ej('PLAYER.rankPts'), 0);
  const k = crear(JSON.parse(j.almacen.DAL_save_v1)); k.ej('loadGame()');
  assert.equal(k.ej('PLAYER.dificultad'), 'hard');
});

test('campaña: aplica la dificultad del nivel, completa el nivel y desbloquea el siguiente', () => {
  const j = crear(); j.duelo();
  j.ej("renderCampaign(); initCampaignState(); globalThis.nv=CAMPAIGN_WORLDS.flatMap(w=>w.levels); CAMPAIGN_STATE[nv[0].id]='unlocked'; startCampaignLevel(nv[0].id);");
  assert.equal(j.ej('G.difficulty'), j.ej('nv[0].diff'));
  assert.equal(j.ej('G.p2LP'), j.ej('nv[0].lp'));
  j.ej("endGame('p1')");
  assert.equal(j.ej('CAMPAIGN_STATE[nv[0].id]'), 'completed');
  assert.equal(j.ej('CAMPAIGN_STATE[nv[1].id]'), 'unlocked');
});
