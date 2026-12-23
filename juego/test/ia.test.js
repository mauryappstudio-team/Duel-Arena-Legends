const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');
const dA = (j) => j.ej('JSON.stringify(DAL_IA.decidirAvatar(DAL_IA.vista(G,inHabitat)))');

test('información legítima: cambiar las cartas ocultas o la mano del jugador no cambia lo que la IA ve ni decide', () => {
  const armar = (oculta, magia, mano) => {
    const j = crear(); j.duelo('hard');
    j.ej(`avatar('p2',1,3); poner('p1',${oculta},3,3,'def',true); poner('p1',${magia},3,5,'def',true); poner('p1',12,3,1,'atk'); G.p1Hand=[carta(${mano})];
      poner('p2',96,2,3,'atk'); poner('p2',79,2,5,'atk'); G.p2Hand=[carta(113),carta(35),carta(130),carta(48)];
      globalThis.v=DAL_IA.vista(G,inHabitat);`);
    return j.ej(`JSON.stringify([v,DAL_IA.decidirAvatar(v),DAL_IA.decidirMagia(v),DAL_IA.decidirInvocacion(v,sacRequired),DAL_IA.decidirCampo(v),v.yo.mons.map(m=>DAL_IA.decidirMonstruo(v,m))])`);
  };
  assert.equal(armar(4, 130, 1), armar(111, 48, 41));
  assert.equal(armar(23, 55, 1), armar(130, 111, 2)); // monstruo o magia boca abajo: indistinguibles
});

test('el avatar rival se retira de un monstruo que lo mataría', () => {
  const j = crear(); j.duelo('easy');
  j.ej("avatar('p2',2,3); G.p2LP=2000; poner('p1',12,3,3,'atk');");
  const d = JSON.parse(dA(j));
  assert.equal(d.tipo, 'mover');
  assert.ok(Math.abs(d.r - 3) + Math.abs(d.c - 3) > 1);
});

test('la IA defiende al avatar destruyendo al atacante que lo amenaza', () => {
  const j = crear(); j.duelo('medium');
  j.ej("poner('p1',111,1,3,'atk'); poner('p2',96,1,2,'atk'); poner('p1',28,2,2,'atk');");
  const d = JSON.parse(j.ej('globalThis.v=DAL_IA.vista(G,inHabitat); JSON.stringify(DAL_IA.decidirMonstruo(v,v.yo.mons[0]))'));
  assert.deepEqual([d.tipo, d.r, d.c], ['atacar', 1, 3]);
});

test('un monstruo débil se retira en vez de atacar a uno más fuerte', () => {
  const j = crear(); j.duelo('medium');
  j.ej("poner('p1',12,3,3,'atk'); poner('p2',111,2,3,'atk');");
  const d = JSON.parse(j.ej('globalThis.v=DAL_IA.vista(G,inHabitat); JSON.stringify(DAL_IA.decidirMonstruo(v,v.yo.mons[0]))'));
  assert.equal(d.tipo, 'mover');
});

test('coloca trampas y usa una magia sin uso como señuelo, en casillas legales junto a su avatar', () => {
  const j = crear(); j.duelo('medium');
  j.ej("G.p2Hand=[carta(130),carta(51),carta(48)]; globalThis.l=DAL_IA.decidirCampo(DAL_IA.vista(G,inHabitat)); l.forEach(aiPlaceField);");
  assert.deepEqual([...j.ej('l.map(x=>x.uso)')], ['trampa', 'senuelo']);
  assert.ok(j.ej('l.every(x=>Math.max(Math.abs(x.r-G.p2Pos.r),Math.abs(x.c-G.p2Pos.c))===1)'));
  // y activa el señuelo curativo cuando lo necesita
  j.ej('G.p2LP=1000');
  assert.equal(j.ej('DAL_IA.decidirMagia(DAL_IA.vista(G,inHabitat)).desde'), 'campo');
});

test('no salta piezas al avanzar dos casillas', () => {
  const { alcance } = require('../ia.js');
  const oc = { [3 * 7 + 4]: 'yo' };
  assert.ok(!alcance(oc, 3, 3, 2).some((x) => x.r === 3 && x.c === 5));
  assert.ok(alcance({}, 3, 3, 2).some((x) => x.r === 3 && x.c === 5));
});

// Duelos completos: la IA contra un jugador automático sencillo que juega por la interfaz real
function duelo(dif, semilla) {
  const j = crear(null, semilla);
  j.ej(`PLAYER.starterDeckId='dragons'; PLAYER.dificultad='${dif}'; startBattle(['dragons','nature','ocean','machines','undead'][${semilla % 5}]);`);
  const turno = `(()=>{
    setPhase('summon');
    let i=G.p1Hand.findIndex(c=>c.type==='monster'&&sacRequired(c)===0);
    if(i>=0&&G.p1Mons.length<5){ onHandClick(i); startSummon(i,G.p1Hand[i].def>G.p1Hand[i].atk?'def':'atk'); const h=G.highlights[0]; if(h) onCellClick(h.r,h.c); }
    if(G.phase==='summon') setPhase('move');
    let k=G.p1Hand.findIndex(c=>c.type!=='monster');
    if(k>=0&&G.p1Field.length<3){ placeCardOnField(k); const h=G.highlights[0]; if(h) onCellClick(h.r,h.c); }
    for(const m of [...G.p1Mons]){ if(G.gameOver||G.turn!=='p1') return; if(m.acted||!G.p1Mons.includes(m)) continue;
      const p=G.board[m.r][m.c].piece; if(!p||p.frozen>0) continue; selectPiece(m.r,m.c);
      const a=G.highlights.find(h=>h.type==='hl-atk'); const mv=G.highlights.filter(h=>h.type==='hl-move').sort((x,y)=>Math.abs(x.r-G.p2Pos.r)+Math.abs(x.c-G.p2Pos.c)-Math.abs(y.r-G.p2Pos.r)-Math.abs(y.c-G.p2Pos.c))[0];
      if(a) combat(m.r,m.c,a.r,a.c); else if(mv) movePiece(m.r,m.c,mv.r,mv.c); else cancelSelection(); }
    if(!G.gameOver) endTurn(); })()`;
  const invariantes = `(()=>{ let n=0; for(let r=0;r<7;r++)for(let c=0;c<7;c++){const p=G.board[r][c].piece; if(!p)continue;
      if(p.type==='avatar'){const q=G[p.player+'Pos']; if(q.r!==r||q.c!==c) return 'avatar desincronizado '+p.player; n++; continue;}
      const l=p.type==='monster'?G[p.player+'Mons']:G[p.player+'Field']; if(l.filter(m=>m.r===r&&m.c===c).length!==1) return 'pieza sin lista '+p.player+' '+p.card.name+' '+r+','+c;
      if(p.type==='monster'&&p.mode==='atk'&&p.facedown) return 'ataque oculto '+p.card.name;
      if(p.revelada&&p.facedown) return 'reocultada '+p.card.name; n++; }
      const t=2+G.p1Mons.length+G.p2Mons.length+G.p1Field.length+G.p2Field.length; return t===n?'':'conteo '+t+' vs '+n; })()`;
  for (let t = 0; t < 80 && !j.ej('G.gameOver||!!G.finPendiente'); t++) {
    j.ej(turno); j.avanzar(400);
    for (let k = 0; k < 130 && j.ej("G.turn==='p2'&&!G.gameOver"); k++) j.avanzar(500);
    if (!j.ej('G.gameOver')) assert.equal(j.ej(invariantes), '', `${dif} semilla ${semilla} turno ${t}`);
  }
  j.avanzar(3000);
  assert.deepEqual(j.errores, [], `${dif} semilla ${semilla}`);
  assert.ok(j.ej('G.gameOver'), `sin final: ${dif} ${semilla}`);
  return { gana: j.ej('PLAYER.wins') ? 'p1' : 'p2', turnos: j.ej('G.turnNum') };
}

for (const dif of ['easy', 'medium', 'hard']) {
  test(`duelos completos sin errores ni estados imposibles · ${dif}`, (t) => {
    const r = Array.from({ length: 12 }, (_, i) => duelo(dif, i + 1));
    t.diagnostic(`IA gana ${r.filter((x) => x.gana === 'p2').length}/12 · turnos ${r.map((x) => x.turnos).join(',')}`);
  });
}
