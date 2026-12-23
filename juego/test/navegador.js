// Recorrido real en Chromium (Playwright) con capturas de cada pantalla.
//   python3 -m http.server 8790 --bind 127.0.0.1      (en la raíz del proyecto)
//   node juego/test/navegador.js docs/capturas/904
// Requiere Playwright instalado en el equipo; no es dependencia del juego.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const out = process.argv[2] || 'docs/capturas/904';
const url = process.env.DAL_URL || 'http://127.0.0.1:8790/index.html';
const ids = [1, 67, 9, 12, 69, 78, 80, 166, 15, 96, 157, 84, 89, 94, 161, 100, 88, 79, 112, 178, 120, 102, 117, 108, 113, 115, 105, 171, 29, 31, 125, 35, 38, 41, 46, 48, 189, 51, 55, 58];
const guardado = { starterDeckId: 'dragons', cardCopies: Object.fromEntries(ids.map((x, i) => [x, i % 5 === 0 ? 4 : 1])), coins: 1250, gems: 640, wins: 14, losses: 6, rankPts: 720, tutorialDone: true };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const fallas = [];
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) fallas.push(m); };
  async function abrir(w, h, datos) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: 'block' });
    const p = await c.newPage();
    p.on('pageerror', (e) => fallas.push('error de página: ' + e.message));
    if (datos) await p.addInitScript((d) => { if (!localStorage.getItem('DAL_save_v1')) localStorage.setItem('DAL_save_v1', JSON.stringify(d)); }, datos);
    await p.goto(url);
    await p.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    return p;
  }
  const foto = (p, n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82 });

  async function recorrido() {
    const p = await abrir(390, 844, guardado);
    await foto(p, '01-portada');
    // Navegación tocando la barra inferior
    for (const [txt, scr] of [['Cartas', 'album'], ['Clan', 'clan'], ['Más', 'mas'], ['Batalla', 'batalla'], ['Inicio', 'title']]) {
      await p.locator('#ptNav button', { hasText: txt }).tap();
      ok(await p.locator('#scr-' + scr).evaluate((e) => e.classList.contains('active')), 'barra inferior: ' + txt);
    }
    await p.locator('#ptCampana').tap(); await foto(p, '02-notificaciones'); await p.locator('.pt-hoja .pt-sec').tap();
    let n = 3;
    for (const s of ['batalla', 'deckselect', 'deckbuilder', 'album', 'arenaselect', 'campaign', 'dailymissions', 'battlepass', 'ranking', 'shop', 'clan', 'mas', 'ajustes']) {
      await p.evaluate((x) => goTo(x), s); await p.waitForTimeout(400);
      ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desborde: ' + s);
      await foto(p, String(n++).padStart(2, '0') + '-' + s);
    }
    await p.evaluate(() => { goTo('deckbuilder'); setDbTab('col'); }); await p.waitForTimeout(300); await foto(p, '16-mazo-copias');
    await p.evaluate(() => { goTo('album'); showCardDetail(1); }); await p.waitForTimeout(300); await foto(p, '17-detalle-copias');
    ok(await p.evaluate(() => DAL_AV.errores.length) === 0, 'capa visual sin errores');
    await p.context().close();
  }

  async function duelo() {
    const p = await abrir(390, 844, guardado);
    await p.evaluate(() => { goTo('batalla'); });
    await p.locator('[data-dif=medium]').tap(); await p.locator('#ptDuelo').tap(); await p.waitForTimeout(500);
    ok(await p.evaluate(() => G.difficulty) === 'medium', 'dificultad elegida en Batalla');
    await p.evaluate(() => { G.p1Hand = [113, 130, 23, 48, 12].map((i) => ({ ...CARDS.find((c) => c.id === i) })); G.p1LP = 1500; updateHUD(); renderHand(); skipPhase(); });
    // Curación Mayor por la interfaz: colocar y activar
    await p.locator('.hcard').nth(1).tap(); await p.waitForTimeout(250); await foto(p, '18-duelo-opciones-magia');
    await p.locator('.modal-field').tap();
    await p.locator('.cell.hl-place').first().tap();
    // Invocar en ataque
    await p.locator('.hcard').nth(0).tap(); await p.locator('.modal-atk').first().tap();
    await p.locator('.cell.hl-place').last().tap(); await p.waitForTimeout(900);
    ok(await p.evaluate(() => G.p1Mons[0].mode === 'atk' && !G.board[G.p1Mons[0].r][G.p1Mons[0].c].piece.facedown), 'monstruo en ataque visible');
    await foto(p, '19-duelo-invocacion');
    await p.locator('#gameBoard .piece.facedown.p1').tap(); await p.waitForTimeout(250); await foto(p, '20-duelo-magia-en-campo');
    await p.getByRole('button', { name: 'Activar', exact: true }).tap();
    ok(await p.evaluate(() => G.p1LP) === 2700, 'Curación Mayor activada desde el campo: 1500 → 2700');
    // Reloj: agotar el tiempo real de la interfaz
    await p.evaluate(() => { RELOJ.restante = 1500; });
    await p.waitForTimeout(700); await foto(p, '21-duelo-reloj');
    await p.waitForFunction(() => G.turn === 'p2', null, { timeout: 5000 });
    ok(true, 'cambio automático de turno al llegar a 0');
    await p.waitForFunction(() => G.turn === 'p1' || G.gameOver, null, { timeout: 45000 });
    await p.waitForTimeout(600); await foto(p, '22-duelo-tras-rival');
    await p.evaluate(() => endGame('p1')); await p.waitForTimeout(1800); await foto(p, '23-victoria');
    ok(await p.evaluate(() => PLAYER.rankPts) === 750, 'liga: 720 + 30');
    await p.reload(); await p.waitForFunction(() => PLAYER.rankPts === 750); ok(true, 'los puntos persisten al recargar');
    await p.context().close();
  }

  async function otros() {
    for (const [w, h, n] of [[360, 640, '24-portada-360x640'], [412, 915, '25-portada-412x915'], [1024, 768, '26-portada-escritorio']]) {
      const p = await abrir(w, h, null); // jugador nuevo, sin guardado
      ok(await p.evaluate(() => document.documentElement.scrollWidth) <= w, `portada sin desborde ${w}×${h}`);
      await foto(p, n);
      await p.evaluate(() => { goTo('batalla'); }); await p.locator('#ptDuelo').click();
      ok(await p.locator('#scr-deckselect').evaluate((e) => e.classList.contains('active')), `jugador nuevo elige mazo ${w}×${h}`);
      await p.context().close();
    }
  }
  const r = await Promise.allSettled([recorrido(), duelo(), otros()]);
  r.forEach((x) => { if (x.status === 'rejected') fallas.push(x.reason.message); });
  await b.close();
  console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Todo correcto');
  process.exit(fallas.length ? 1 : 0);
})();
