// Equilibrio de la IA: duelos completos con el motor real. El jugador lo
// maneja la misma lógica de juego/ia.js mirando el tablero desde su lado, así
// que mide a la IA contra un rival constante, no contra una persona.
//   node juego/test/simular.js <duelos por mazo> <easy|medium|hard> [nivel del jugador simulado]
// DESDE=<n> empieza en otra semilla, para repartir los duelos en procesos
// CAMBIO=reino_x:8>224,74>224 cambia una copia de cada carta por otra, para probar un mazo sin editarlo (varios reinos separados por ;)
// SOLO=reino_x juega únicamente los enfrentamientos de ese reino, desde los dos lados
// REGLA=anterior usa la tabla de sacrificios anterior (juego/reglas.js)
// Cada duelo comprueba su historial: LP cuadrados, secuencia completa y nada sin fuente. DETALLE=1 resume el daño por origen
// NIVELES=0,1,2 juega esos niveles de la campaña, con su mazo, dificultad, LP y zona (juego/test/campana-dificultad.js)
const { crear } = require('./arnes.js');
const [, , n = '20', dif = 'medium', yo = 'hard'] = process.argv;
const REINOS = ['reino_oceano', 'reino_fuego', 'reino_bosque', 'reino_montana'];
// MAZOS=antiguos usa los cinco mazos anteriores. Cada mazo se enfrenta por turnos a los otros reinos.
const MAZOS = process.env.MAZOS === 'antiguos' ? ['dragons', 'undead', 'nature', 'machines', 'ocean'] : process.env.MAZOS === 'cobertura' ? ['prueba'] : REINOS;
// MAZOS=cobertura reparte entre los dos lados los 52 monstruos cuyo efecto se programó el 24/12 y anota cuáles se jugaron y combatieron
const LOS52 = require('./auditoria52.json'); const uso = { p1: {}, p2: {} };
const NIVELES = process.env.NIVELES ? process.env.NIVELES.split(',').map(Number) : null;
const cruces = {};
const BOT = `
globalThis.espejo=()=>({difficulty:'${yo}',p2NoSummon:false,p2LP:G.p1LP,p1LP:G.p2LP,p2Pos:G.p1Pos,p1Pos:G.p2Pos,p2Hand:G.p1Hand,p1Hand:G.p2Hand,p2Deck:G.p1Deck,p2Grave:G.p1Grave,p1Grave:G.p2Grave,p2Shield:G.p1Shield,p2Fuerza:G.p1Fuerza,p2Marea:G.p1Marea,p2Field:G.p1Field,p1Field:G.p2Field,p2Mons:G.p1Mons,p1Mons:G.p2Mons,turnNum:G.turnNum,_bloqueo:G._bloqueo,caidos:G.caidos&&{p1:G.caidos.p2,p2:G.caidos.p1},
  board:G.board.map(f=>f.map(x=>({terrain:x.terrain,piece:x.piece&&{...x.piece,player:x.piece.player==='p1'?'p2':'p1'}})))});
globalThis.colocar=(card,r,c,mode)=>{G.pendingCard={card,handIdx:G.p1Hand.indexOf(card),mode};G.highlights=[{r,c,type:'hl-place'}];tryPlaceCard(r,c);};
globalThis.turnoBot=()=>{
  const ver=()=>DAL_IA.vista(espejo(),inHabitat); const sigue=()=>!G.gameOver&&!G.finPendiente&&G.turn==='p1';
  let d=DAL_IA.decidirAvatar(ver()); const p=G.p1Pos;
  if(d.tipo==='mover')movePiece(p.r,p.c,d.r,d.c); else if(d.tipo==='atacar')combat(p.r,p.c,d.r,d.c);
  if(!sigue())return; if(G.phase==='avatar')setPhase('summon');
  for(let i=0;i<2&&sigue();i++){d=DAL_IA.decidirMagia(ver());if(!d)break;if(d.desde==='campo')activateFieldSpell(d.r,d.c);else castSpellFromHand(G.p1Hand.indexOf(d.card));}
  if(!sigue())return;
  DAL_IA.decidirCampo(ver()).forEach(x=>{if(sigue())colocar(x.card,x.r,x.c,'field');});
  if(!sigue())return;
  d=DAL_IA.decidirInvocacion(ver(),sacRequired);
  if(d){d.sac.forEach(s=>{const m=G.p1Mons.find(x=>x.r===s.r&&x.c===s.c);G.board[s.r][s.c].piece=null;G.p1Grave.push(m.card);G.p1Mons=G.p1Mons.filter(x=>x!==m);});G.sacNeeded=d.sac.length;colocar(d.card,d.r,d.c,d.modo);}
  if(!sigue())return; if(G.phase!=='move')setPhase('move');
  const usados=new Set();
  while(sigue()){
    const s=ver().yo.mons.map(m=>[m,G.p1Mons.find(x=>x.r===m.r&&x.c===m.c)]).filter(([m,x])=>m.puede&&!usados.has(x)).map(([m,x])=>({x,d:DAL_IA.decidirMonstruo(ver(),m,1)})).sort((a,b)=>b.d.p-a.d.p)[0];
    if(!s)break; usados.add(s.x); const pz=G.board[s.x.r][s.x.c].piece;
    if(s.d.tipo==='atacar'){revelarPieza(pz);pz.mode='atk';s.x.mode='atk';combat(s.x.r,s.x.c,s.d.r,s.d.c,false,s.d.camino);if(sigue()&&G.p1Mons.includes(s.x)&&!s.x.acted)usados.delete(s.x);}
    else{if(s.d.modo!==pz.mode){if(s.d.modo==='def')ponerEnDefensa(pz);else{pz.mode='atk';revelarPieza(pz);}s.x.mode=s.d.modo;}
      if(s.d.tipo==='mover'){G.highlights=[{r:s.d.r,c:s.d.c,type:'hl-move',reveal:s.d.dos,caminos:[s.d.camino]}];movePiece(s.x.r,s.x.c,s.d.r,s.d.c);}}
  }
  if(sigue())endTurn();
};`;
const res = { ia: 0, jugador: 0, empate: 0, sinFin: 0, turnos: 0, porMazo: {} }; const errores = new Set(); const vistas = {}; const dano = {}; let mayor = { neto: 0 }; const inv = { total: 0, porSacrificio: [0, 0, 0, 0], nivel4: 0, nivel6omas: 0 }; const trab = [0, 0];
MAZOS.forEach((mazo, k) => {
  res.porMazo[mazo] = 0;
  const solo = process.env.SOLO; const cuantos = solo && mazo !== solo ? Math.floor(n / 3) : Number(n);
  for (let i = 0; i < cuantos; i++) {
    const otros = solo && mazo !== solo ? [solo] : REINOS.filter((r) => r !== mazo); const rival = NIVELES ? NIVELES[i % NIVELES.length] : otros[i % otros.length];
    const cob = mazo === 'prueba';
    const j = crear(null, 1000 * k + i + 1 + Number(process.env.DESDE || 0)); j.ej(BOT);
    if (process.env.CAMBIO) process.env.CAMBIO.split(';').forEach((z) => { const [id, l] = z.split(':'); j.ej(`{const d=DECKS.find(x=>x.id==='${id}');d.cardIds=d.cardIds.slice();for(const [a,b] of ${JSON.stringify(l.split(',').map((x) => x.split('>').map(Number)))}){const i=d.cardIds.indexOf(a);if(i<0)throw new Error('no está '+a);d.cardIds[i]=b;}}`); });
    j.ej(`globalThis.fin=null;const _e=endGame;endGame=(w)=>{if(!G.gameOver)fin=w;_e(w);};globalThis.act=[];const _s=setBlog;setBlog=(t,m,c)=>{if(t==='🪤 TRAMPA'||t==='🔄 CONTRAGOLPE'||t==='🌹 ESPINAS')act.push(String(m).split(':')[0]);_s(t,m,c);};
      PLAYER.reglaSacrificios='${process.env.REGLA || 'nueva'}';globalThis.inv=[];globalThis.trabada=[0,0];const _mk=makeMonsterPiece;makeMonsterPiece=(p,c,m)=>{inv.push([p,sacRequired(c),c.lv,c.id]);return _mk(p,c,m);};const _ai=doAITurn;doAITurn=()=>{trabada[1]++;if(!G.p2Hand.some(c=>c.type==='monster'&&sacRequired(c)<=G.p2Mons.length))trabada[0]++;_ai();};PLAYER.starterDeckId='${mazo}';PLAYER.dificultad='${dif}';${cob ? `{const l=${JSON.stringify(LOS52)};const mz=()=>shuffle([...l]).slice(0,28).concat([35,36,41,42,44,45,51,55,58,60,129,140]);DECKS.push({id:'prueba',name:'P',cardIds:mz()},{id:'prueba2',name:'P2',cardIds:mz()});globalThis.pel=[];const _c=DAL_EFECTOS.combate;DAL_EFECTOS.combate=(v,a,b,c,d,...x)=>{[[a,b],[c,d]].forEach(q=>{const z=G.board[q[0]][q[1]].piece;if(z&&z.type==='monster')pel.push([z.player,z.card.id]);});return _c(v,a,b,c,d,...x);};}` : ''}${NIVELES ? `initCampaignState();CAMPAIGN_STATE[${rival}]='unlocked';startCampaignLevel(${rival});` : `{const _i=initGame;initGame=(d,a,o)=>_i(d,a,{...o,mazoRival:'${cob ? 'prueba2' : rival}'});}startBattle('${mazo}');`}`);
    let t = 0;
    while (!j.ej('fin') && t++ < 120) {
      if (j.ej("G.turn==='p1'&&!G.finPendiente")) j.ej('turnoBot()');
      j.avanzar(500);
      for (let q = 0; q < 130 && j.ej("!fin&&(G.turn==='p2'||G.finPendiente)"); q++) j.avanzar(500);
      const mal = j.ej(`(()=>{for(const p of ['p1','p2']){for(const m of G[p+'Mons']){const x=G.board[m.r][m.c].piece;if(!x||x.player!==p||x.type!=='monster')return 'monstruo '+m.card.name;}for(const f of G[p+'Field']){const x=G.board[f.r][f.c].piece;if(!x||x.player!==p)return 'campo '+f.card.name;}const a=G[p+'Pos'];const y=G.board[a.r][a.c].piece;if(!y||y.type!=='avatar'||y.player!==p)return 'avatar '+p;}let n=0;G.board.forEach(f=>f.forEach(x=>{if(x.piece)n++;}));return n===2+G.p1Mons.length+G.p2Mons.length+G.p1Field.length+G.p2Field.length?'':'piezas sueltas';})()`);
      if (mal) { errores.add(`${mazo} #${i} turno ${t}: ${mal}`); break; }
    }
    j.ej('inv').forEach(([, n, lv]) => { inv.total++; inv.porSacrificio[n]++; if (lv === 4) inv.nivel4++; if (lv >= 6) inv.nivel6omas++; }); [0, 1].forEach((q) => { trab[q] += j.ej('trabada')[q]; });
    if (cob) { j.ej('inv').forEach(([p, , , id]) => { (uso[p][id] = uso[p][id] || [0, 0])[0]++; }); j.ej('pel').forEach(([p, id]) => { (uso[p][id] = uso[p][id] || [0, 0])[1]++; }); }
    const h = JSON.parse(j.ej('JSON.stringify({h:G.hist,p1:G.p1LP,p2:G.p2LP})')); const lp = h.h && { ...h.h.inicio }; let sec = h.h ? h.h.recortados : 0;
    if (h.h) {
      h.h.eventos.forEach((e) => {
        if (e.n !== ++sec) errores.add(`${mazo} #${i}: secuencia ${e.n}`);
        if (!e.lp) return;
        if (e.tipo === 'sin_fuente' || !e.carta) errores.add(`${mazo} #${i} turno ${e.turno}: LP sin fuente ${JSON.stringify(e)}`);
        if (e.lp.antes !== lp[e.a]) errores.add(`${mazo} #${i}: LP ${e.lp.antes} y se esperaba ${lp[e.a]}`);
        lp[e.a] = e.lp.despues;
        if (e.signo > 0 || !e.carta) return;
        const k = `${e.clase} · ${e.carta.nombre}`; const q = dano[k] = dano[k] || { veces: 0, total: 0, max: 0 }; q.veces++; q.total += e.neto; q.max = Math.max(q.max, e.bruto);
        if (e.bruto > (mayor.bruto || 0) && !e.carta.avatar) mayor = { bruto: e.bruto, origen: k, formula: e.formula, duelo: `${mazo} #${i}`, turno: e.turno };
      });
      if (lp.p1 !== h.p1 || lp.p2 !== h.p2) errores.add(`${mazo} #${i}: el historial suma ${lp.p1}/${lp.p2} y el duelo terminó ${h.p1}/${h.p2}`);
      if (j.ej('fin') && !h.h.final) errores.add(`${mazo} #${i}: historial sin cierre`);
    }
    const f = j.ej('fin'); res[f === 'p2' ? 'ia' : f === 'p1' ? 'jugador' : f === 'draw' ? 'empate' : 'sinFin']++;
    if (f === 'p2') res.porMazo[mazo]++;
    const cr = cruces[mazo + '>' + rival] = cruces[mazo + '>' + rival] || [0, 0]; cr[0] += f === 'p1'; cr[1]++;
    res.turnos += j.ej('G.turnNum'); j.ej('act').forEach((x) => { vistas[x] = (vistas[x] || 0) + 1; }); j.errores.forEach((e) => errores.add(e.slice(0, 300)));
  }
});
const total = Object.values(cruces).reduce((s, c) => s + c[1], 0);
res.turnos = +(res.turnos / total).toFixed(1);
console.log(JSON.stringify({ ia: NIVELES ? 'campaña' : dif, jugador: yo, duelos: total, victoriasIA: (100 * res.ia / total).toFixed(0) + '%', ...res, invocacionesPorDuelo: +(inv.total / total).toFixed(1), inv, turnosIASinInvocacionPosible: (100 * trab[0] / trab[1]).toFixed(0) + '%', regla: process.env.REGLA || 'nueva', cruces, uso, errores: [...errores].slice(0, 6), nErrores: errores.size, mayor, dano: process.env.DETALLE ? Object.entries(dano).sort((a, b) => b[1].total - a[1].total) : undefined, activaciones: process.env.DETALLE ? vistas : Object.values(vistas).reduce((a, b) => a + b, 0) }));
