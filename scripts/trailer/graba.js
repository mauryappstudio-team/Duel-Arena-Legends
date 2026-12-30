const { abrir } = require('./cdp.js'); const [, , cual] = process.argv;
const fs = require('node:fs'); const V = 0.1; const D = `${__dirname}/web/tablero`;
const F = { v: [405, 720, 8 / 3, 9341], h: [1280, 720, 1.5, 9342] }[cual];
(async () => {
  const p = await abrir({ w: F[0], h: F[1], esc: F[2], puerto: F[3], url: 'http://127.0.0.1:8795/index.html' });
  const marcas = []; let t0;
  try {
    await p.js(`(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647;};PLAYER.starterDeckId='reino_fuego';PLAYER.tutorialDone=true;PLAYER.rankPts=720;PLAYER.wins=14;DAL_REINOS.REINOS.forEach(r=>DAL_REINOS.lista(r.mazo).forEach(i=>CARD_COPIES[i]=2));goTo('title');})();1`);
    await p.espera(1200); await p.foto(`${__dirname}/${cual}-portada.jpg`);
    await p.js(`startBattle('reino_fuego');1`); await p.espera(1800);
    await p.js(`(()=>{detenerReloj();
      globalThis.K=(i)=>({...CARDS.find(c=>c.id===i)});
      globalThis.pon=(pl,id,r,c)=>{const x=makeMonsterPiece(pl,K(id),'atk');revelarPieza(x);G.board[r][c].piece=x;G[pl+'Mons'].push({card:x.card,r,c,mode:'atk',acted:false,frozen:false,invocadoEn:0});};
      for(const q of ['p1','p2']){const a=G[q+'Pos'];const z=G.board[a.r][a.c].piece;G.board[a.r][a.c].piece=null;G[q+'Pos']=q==='p1'?{r:6,c:3}:{r:0,c:3};const n=G[q+'Pos'];G.board[n.r][n.c].piece=z;}
      const T='mmmoooo/mmmoooo/ffvvooo/ffvvvff/ooovvff/ooovmmm/oooommm'.split('/');const N={m:'mountain',o:'ocean',f:'forest',v:'volcano'};const O={};G.board.flat().forEach(x=>{O[x.terrain.id]=x.terrain;});G.board.forEach((f,r)=>f.forEach((x,c)=>{x.terrain=O[N[T[r][c]]];}));
      G.turn='p1';G.phase='summon';G.p1Hand=[96,1,209,69,46].map(K);
      pon('p1',208,4,3);pon('p1',88,5,2);pon('p2',213,2,2);pon('p2',159,1,4);pon('p2',204,2,5);
      const t=K(TRAMPA);G.board[4][5].piece=makeFacedownPiece('p1',t);G.p1Field.push({card:t,r:4,c:5});
      renderBoard();updateHUD();renderHand();})();1`.replace('TRAMPA', process.env.TRAMPA || '46'));
    await p.espera(900); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
    const caja = await p.js(`JSON.stringify((()=>{const q=document.getElementById('gameBoard').getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2,document.getElementById('gameBoard').parentElement.className,q.width,q.height]})())`); console.log(caja); const [cx, cy] = JSON.parse(caja);
    const clip = { x: 0, y: cy - 202.5, width: 405, height: 405, scale: 1 };
    await p.cmd('Animation.enable'); await p.cmd('Animation.setPlaybackRate', { playbackRate: V }); await p.js(`__vel(${V});1`);
    t0 = Date.now(); let sigue = true; const lista = []; const ahora = () => (Date.now() - t0) / 1000 * V;
    const bucle = (async () => { while (sigue) { const t = ahora(); const r = await p.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 93, clip, optimizeForSpeed: true }); const f = String(lista.length).padStart(4, '0') + '.jpg'; fs.writeFileSync(`${D}/${f}`, Buffer.from(r.data, 'base64')); lista.push([f, +t.toFixed(3)]); } })();
    const paso = async (n, code, ms) => { marcas.push([n, +ahora().toFixed(2)]); try { await p.js(`${code};renderBoard();updateHUD();1`); } catch (e) { console.log('FALLO', n, e.message); } await p.espera(ms / V); };
    await p.espera(500 / V);
    await paso('invoca', `G.pendingCard={card:G.p1Hand[0],handIdx:0,mode:'atk'};G.highlights=[{r:5,c:3,type:'hl-place'}];tryPlaceCard(5,3);renderHand()`, 1700);
    await paso('mueve', `G.phase='move';G.highlights=[{r:3,c:3,type:'hl-move',caminos:[[{r:3,c:3}]]}];movePiece(4,3,3,3)`, 1300);
    await paso('combate', `{const m=G.p1Mons.find(x=>x.r===3&&x.c===3),z=G.board[3][3].piece;m.acted=z.acted=false;combat(3,3,3,3-1<0?0:3,3)}`.replace('combat(3,3,3,3-1<0?0:3,3)', `pon('p2',165,2,3);combat(3,3,2,3)`), 2000);
    await paso('trampa', `{const m=G.p2Mons.find(x=>x.r===2&&x.c===5),z=G.board[2][5].piece;recorrerCamino('p2',m,z,[{r:3,c:5}],false)}`, 2300);
    await paso('sacrificio', `[[5,3],[5,2]].forEach(([r,c])=>{const m=G.p1Mons.find(x=>x.r===r&&x.c===c);G.board[r][c].piece=null;G.p1Mons=G.p1Mons.filter(x=>x!==m);});G.sacNeeded=2;{const i=G.p1Hand.findIndex(c=>c.id===1);G.pendingCard={card:G.p1Hand[i],handIdx:i,mode:'atk'};G.highlights=[{r:5,c:3,type:'hl-place'}];tryPlaceCard(5,3);renderHand()}`, 2200);
    await paso('coloca', `{const m=G.p1Mons.find(x=>x.card.id===1);G.board[m.r][m.c].piece=null;const z=makeMonsterPiece('p1',m.card,'atk');revelarPieza(z);m.r=1;m.c=3;m.acted=false;G.board[1][3].piece=z;G.p2LP=2400;G.phase='move'}`, 500);
    await paso('final', `combat(1,3,0,3)`, 900);
    marcas.push(['fin', +ahora().toFixed(2)]); sigue = false; await bucle; fs.writeFileSync(`${D}/lista.json`, JSON.stringify({ marcas, lista })); console.log(JSON.stringify(marcas), lista.length, 'cuadros');
    console.log(await p.js(`JSON.stringify([G.p2LP,G.gameOver,DAL_AV.errores,G.p2Mons.map(m=>m.card.name)])`));
  } finally { await p.cierra(); }
})();
