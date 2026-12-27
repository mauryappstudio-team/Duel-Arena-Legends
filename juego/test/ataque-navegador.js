// Orden 20261227-932 en Chromium: ataques desde el hábitat y trampas en cruz,
// tocando el tablero como lo hace una persona, en computador y celular, y con la
// IA como atacante. Después, un duelo completo contra la IA en cada tamaño.
//   python3 -m http.server 8790 --bind 127.0.0.1      (en la raíz del proyecto)
//   node juego/test/ataque-navegador.js [carpeta de capturas]
// Requiere Playwright instalado en el equipo; no es dependencia del juego.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.DAL_URL || 'http://127.0.0.1:8790/index.html';
const out = process.argv[2];
const guardado = { starterDeckId: 'dragons', cardCopies: {}, coins: 100, gems: 10, tutorialDone: true };

(async () => {
  const b = await chromium.launch(); const fallas = [];
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) fallas.push(m); };
  if (out) fs.mkdirSync(out, { recursive: true });
  const abrir = async (w, h, movil) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: movil, hasTouch: movil, serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => fallas.push('error de página: ' + e.message)); p.on('console', (e) => { if (e.type() === 'error' && /AI action/.test(e.text())) fallas.push(e.text()); });
    await p.addInitScript((d) => localStorage.setItem('DAL_save_v1', JSON.stringify(d)), guardado);
    await p.goto(url); await p.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    return p;
  };
  // Tablero preparado: 0 atacante en su hábitat, 1 libre, 2 rival, 3 trampa rival
  const preparar = (p, v, trampa) => p.evaluate(([j, tr]) => {
    startBattle('dragons'); const o = j === 'p1' ? 'p2' : 'p1';
    G.board.forEach((f) => f.forEach((x) => { x.terrain = TERRAINS.find((t) => t.id === 'ice'); }));
    window.poner = (q, id, r, c) => {
      const card = { ...CARDS.find((x) => x.id === id) };
      if (card.type !== 'monster') { G.board[r][c].piece = makeFacedownPiece(q, card); G[q + 'Field'].push({ card, r, c, revealed: false }); return null; }
      const z = makeMonsterPiece(q, card, 'atk'); revelarPieza(z); G.board[r][c].piece = z; G[q + 'Mons'].push({ card, r, c, mode: 'atk', acted: false, frozen: false }); return z;
    };
    G.board[3][1].terrain = TERRAINS.find((t) => t.id === CARDS.find((c) => c.id === 9).habitat);
    window.A = poner(j, 9, 3, 1); poner(o, 21, 3, 3); if (tr) poner(o, CARDS.find((c) => c.special === tr).id, 3, 4);
    G.p1LP = G.p2LP = 4000; if (j === 'p1') setPhase('move'); renderBoard(); updateHUD();
  }, [v, trampa]);
  const estado = (p) => p.evaluate(() => { let d = null; G.board.forEach((f, r) => f.forEach((x, c) => { if (x.piece === A) d = [r, c]; })); return { d: String(d), rival: !!(G.board[3][3].piece && G.board[3][3].piece !== A), campo: G.p1Field.length + G.p2Field.length, lp: [G.p1LP, G.p2LP], frozen: A.frozen || 0 }; });
  const casilla = (p, r, c) => p.locator('#gameBoard > *').nth(r * 7 + c);

  await Promise.all([[1366, 768, false, 'computador'], [390, 844, true, 'celular']].map(async ([w, h, movil, n]) => {
    const p = await abrir(w, h, movil); const tocar = (l) => (movil ? l.tap() : l.click());
    const foto = (k) => out && p.screenshot({ path: path.join(out, `${n}-${k}.jpg`), type: 'jpeg', quality: 80 });
    const elegir = async () => {
      await tocar(casilla(p, 3, 1)); await p.waitForTimeout(200);
      const mover = p.locator('#moveOrModeModal button').first(); if (await mover.count()) await tocar(mover);
      await p.waitForTimeout(200);
    };
    await preparar(p, 'p1', null); await elegir();
    ok(await casilla(p, 3, 3).evaluate((e) => e.classList.contains('hl-atk')), `${n}: el enemigo a dos casillas se marca como ataque`); await foto('1-ataque-a-dos');
    await tocar(casilla(p, 3, 3)); await p.waitForTimeout(500);
    let e = await estado(p); ok(e.d === '3,3' && e.lp[1] < 4000, `${n}: el jugador ataca a dos casillas, gana y ocupa la casilla`); await foto('2-tras-el-ataque');
    for (const [t, anula] of [['freeze', true], ['weaken800', false]]) {
      await preparar(p, 'p1', t); await elegir(); await tocar(casilla(p, 3, 3)); await p.waitForTimeout(600); e = await estado(p);
      ok(e.campo === 0 && (anula ? e.d === '3,2' && e.rival && e.frozen > 0 : e.d === '3,3' && !e.rival), `${n}: jugador, trampa ${t} detrás del objetivo ${anula ? 'anula el ataque' : 'baja el ATK y el combate sigue'}`);
      if (anula) await foto('3-trampa-anula'); await p.evaluate(() => { const m = document.getElementById('rivalCardModal'); if (m) m.remove(); });
      await preparar(p, 'p2', t);
      await p.evaluate(() => { G.turn = 'p2'; aiMoveMon(G.p2Mons[0], { tipo: 'atacar', r: 3, c: 3 }); renderBoard(); }); e = await estado(p);
      ok(e.campo === 0 && (anula ? e.d === '3,2' && e.rival && e.frozen > 0 : e.d === '3,3' && !e.rival), `${n}: IA, trampa ${t}: mismo resultado`);
    }
    // Duelo completo: el jugador lo lleva la misma lógica de la IA; el rival, el juego real
    await p.evaluate(() => {
      window.setTimeout = ((f) => (g, ms, ...a) => f(g, Math.min(ms || 0, 15), ...a))(window.setTimeout); // sin esperas
      window.aLejos = 0;
      goTo('batalla'); startBattle('reino_fuego');
      const espejo = () => ({ ...G, difficulty: 'hard', p2LP: G.p1LP, p1LP: G.p2LP, p2Pos: G.p1Pos, p1Pos: G.p2Pos, p2Hand: [], p1Hand: G.p2Hand, p2Field: G.p1Field, p1Field: G.p2Field, p2Mons: G.p1Mons, p1Mons: G.p2Mons, board: G.board.map((f) => f.map((x) => ({ terrain: x.terrain, piece: x.piece && { ...x.piece, player: x.piece.player === 'p1' ? 'p2' : 'p1' } }))) });
      window.reloj = setInterval(() => {
        if (G.gameOver) { clearInterval(window.reloj); return; }
        const x = document.querySelector('#efectoModal .no'); if (x) x.click();
        if (G.turn !== 'p1' || G.finPendiente) return;
        if (G.phase === 'avatar') setPhase('summon');
        const i = G.p1Hand.findIndex((c) => c.type === 'monster' && sacRequired(c) === 0);
        if (i >= 0 && !G.summoned && G.p1Mons.length < MAX_MONSTERS) { startSummon(i, 'atk'); const z = G.highlights[0]; if (z) onCellClick(z.r, z.c); }
        setPhase('move');
        G.p1Mons.slice().forEach((m) => {
          if (G.gameOver || G.turn !== 'p1' || !G.p1Mons.includes(m) || m.acted) return;
          const v = DAL_IA.vista(espejo(), inHabitat); const d = DAL_IA.decidirMonstruo(v, v.yo.mons.find((y) => y.r === m.r && y.c === m.c), 1);
          if (!d) return; if (d.tipo === 'atacar') { if (d.camino) window.aLejos++; combat(m.r, m.c, d.r, d.c, false, d.camino); } else if (d.tipo === 'mover') { G.highlights = [{ r: d.r, c: d.c, type: 'hl-move', caminos: [d.camino] }]; movePiece(m.r, m.c, d.r, d.c); }
        });
        if (!G.gameOver && G.turn === 'p1' && !G.finPendiente) endTurn();
      }, 60);
    });
    const fin = await p.waitForFunction(() => G.gameOver, null, { timeout: 40000 }).then(() => true, () => false);
    const r = await p.evaluate(() => ({ t: G.turnNum, lp: [G.p1LP, G.p2LP], a: window.aLejos, av: DAL_AV.errores.length }));
    ok(fin && !r.av, `${n}: duelo completo contra la IA hasta el final (${r.t} turnos, LP ${r.lp.join(' a ')}, ${r.a} ataques del jugador a dos casillas)`);
    await p.context().close();
  }));
  await b.close();
  console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Todo correcto'); process.exit(fallas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
