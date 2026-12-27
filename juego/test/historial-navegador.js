// Orden 20261227-938 en Chromium: ataque al avatar a dos pasos (recto y con giro,
// con y sin cartas ocultas), historial durante y después del duelo y exportación.
//   DAL_URL=http://127.0.0.1:8790/index.html node juego/test/historial-navegador.js [carpeta de capturas]
// TAM=celular prueba un solo tamaño (computador | celular | celular-horizontal), para equipos con poca memoria.
// Requiere Playwright instalado en el equipo; no es dependencia del juego.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.DAL_URL || 'http://127.0.0.1:8790/index.html'; const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const fallas = []; if (out) fs.mkdirSync(out, { recursive: true });
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) fallas.push(m); };
  await Promise.all([[1366, 768, false, 'computador'], [360, 740, true, 'celular'], [800, 360, true, 'celular-horizontal']].filter((x) => !process.env.TAM || x[3] === process.env.TAM).map(async ([w, h, movil, n]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: movil, hasTouch: movil, serviceWorkers: 'block', acceptDownloads: true });
    const p = await c.newPage(); p.on('pageerror', (e) => fallas.push(`${n}: error de página ${e.message}`));
    await p.addInitScript(() => localStorage.setItem('DAL_save_v1', JSON.stringify({ starterDeckId: 'dragons', cardCopies: {}, tutorialDone: true })));
    await p.goto(url); await p.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    const tocar = (l) => (movil ? l.tap() : l.click()); const cel = (r, k) => p.locator('#gameBoard > *').nth(r * 7 + k);
    const foto = (k) => out && p.screenshot({ path: path.join(out, `${n}-${k}.jpg`), type: 'jpeg', quality: 80 });
    const preparar = (ar, ac, oculta) => p.evaluate(([r, k, oc]) => {
      startBattle('dragons'); G.board.forEach((f) => f.forEach((x) => { x.terrain = TERRAINS.find((t) => t.id === 'ice'); }));
      const card = { ...CARDS.find((x) => x.id === 9) }; G.board[3][3].terrain = TERRAINS.find((t) => t.id === card.habitat);
      const z = makeMonsterPiece('p1', card, 'atk'); revelarPieza(z); G.board[3][3].piece = z; G.p1Mons.push({ card, r: 3, c: 3, mode: 'atk', acted: false });
      const a = G.board[0][3].piece; G.board[0][3].piece = null; G.board[r][k].piece = a; G.p2Pos = { r, c: k };
      if (oc) { const q = { ...CARDS.find((x) => x.special === 'freeze') }; G.board[2][2].piece = makeFacedownPiece('p2', q); G.p2Field.push({ card: q, r: 2, c: 2, revealed: false }); DAL_HISTORIAL.ev('coloca', { carta: DAL_HISTORIAL.pieza(G.board[2][2].piece, 2, 2) }); }
      setPhase('move'); renderBoard(); updateHUD();
    }, [ar, ac, oculta]);
    for (const [r, k, oc, txt] of [[3, 5, false, 'recto'], [2, 4, false, 'con giro'], [2, 4, true, 'con giro y carta oculta cerca']]) {
      await preparar(r, k, oc); await tocar(cel(3, 3)); await tocar(p.locator('#moveOrModeModal button').first());
      ok(await cel(r, k).evaluate((e) => e.classList.contains('hl-atk')), `${n}: ${txt}, el avatar se marca como ataque`);
      await tocar(cel(r, k));
      if (oc) { ok(await cel(r, k).evaluate((e) => e.classList.contains('hl-atk')), `${n}: al elegir ruta el avatar sigue marcado`); await foto('1-ruta'); await tocar(cel(r, k)); }
      await p.waitForTimeout(400);
      const e = await p.evaluate(([y, x]) => ({ lp: G.p2LP, av: G.board[y][x].piece.type, m: [G.p1Mons[0].r, G.p1Mons[0].c], campo: G.p2Field.length }), [r, k]);
      ok(e.lp === 880 && e.av === 'avatar' && Math.abs(e.m[0] - r) + Math.abs(e.m[1] - k) === 1 && e.campo === +oc, `${n}: ${txt}, 3.120 de daño exacto y el monstruo queda al lado (LP ${e.lp})`);
    }
    // Historial durante el duelo
    await tocar(p.locator('#histBtn')); await foto('2-durante');
    const cabe = () => p.evaluate(() => { const q = document.querySelector('.hi-caja').getBoundingClientRect(); return q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && document.querySelector('.hi-lista').clientHeight >= 90; });
    ok(await cabe(), `${n}: la ventana cabe y deja leer la lista`);
    ok(/daño directo/.test(await p.locator('.hi-lista').innerText()), `${n}: muestra el daño y su origen`);
    await tocar(p.locator('[data-h=todo]')); const t = await p.locator('.hi-lista').innerText();
    ok(/Carta oculta/.test(t) && !(await p.evaluate((x) => x.includes(CARDS.find((k) => k.special === 'freeze').name), t)), `${n}: no dice cuál es la carta oculta del rival`); await foto('3-durante-todo');
    await tocar(p.locator('[data-h=cerrar]')); ok(!(await p.locator('#modalHist').isVisible()), `${n}: se cierra`);
    // Derrota y botón Historial
    await p.evaluate(() => { G.p1LP = 900; DAL_HISTORIAL.reiniciarLP(); const card = { ...CARDS.find((x) => x.id === 21) }; const z = makeMonsterPiece('p2', card, 'atk'); revelarPieza(z); const a = G.p1Pos; G.board[a.r - 1][a.c].piece = z; G.p2Mons.push({ card, r: a.r - 1, c: a.c, mode: 'atk', acted: false }); G.turn = 'p2'; aiCombat(a.r - 1, a.c, a.r, a.c); });
    await p.waitForTimeout(1300); await foto('4-fin');
    ok(/Golpe final/.test(await p.locator('#govlay').innerText()), `${n}: el fin de duelo dice qué te derrotó`);
    const bh = p.locator('[data-historial]'); const caja = await bh.boundingBox(); ok(caja && caja.y + caja.height <= h && caja.height >= 40, `${n}: botón Historial visible`);
    await tocar(bh); ok(await cabe(), `${n}: historial sobre el fin de duelo`); await foto('5-historial-final');
    ok(await p.locator('.hi-final').count() === 1, `${n}: el golpe final está destacado`);
    const [d] = await Promise.all([p.waitForEvent('download'), tocar(p.locator('[data-h=json]'))]);
    const j = JSON.parse(fs.readFileSync(await d.path(), 'utf8')); ok(j.formato === 'dal-historial' && j.final.ganador === 'p2' && j.eventos.length > 5, `${n}: exporta JSON (${d.suggestedFilename()})`);
    const [x] = await Promise.all([p.waitForEvent('download'), tocar(p.locator('[data-h=txt]'))]); ok(/Golpe final/.test(fs.readFileSync(await x.path(), 'utf8')), `${n}: exporta texto`);
    await p.reload(); await p.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    ok(await p.evaluate(() => DAL_HISTORIAL.lista().some((q) => q.final && q.final.ganador === 'p2')), `${n}: el historial sigue tras recargar`);
    await c.close();
  }));
  await b.close(); console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Todo correcto'); process.exit(fallas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
