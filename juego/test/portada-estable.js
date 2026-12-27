// Estabilidad visual de la portada en Chromium: nada debe moverse, redimensionarse
// ni parpadear mientras el jugador no toca la pantalla.
//   python3 -m http.server 8790 --bind 127.0.0.1      (en la raíz del proyecto)
//   node juego/test/portada-estable.js [carpeta de capturas]
// Requiere Playwright instalado en el equipo; no es dependencia del juego.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.DAL_URL || 'http://127.0.0.1:8790/index.html';
const out = process.argv[2];
const guardado = { starterDeckId: 'dragons', cardCopies: { 1: 2, 67: 1, 9: 1 }, coins: 32500, gems: 1240, wins: 14, losses: 6, rankPts: 720, tutorialDone: true };
const TAMANOS = [[1366, 768, 'computador'], [1920, 1080, 'computador-grande'], [390, 844, 'celular'], [360, 640, 'celular-chico'], [844, 390, 'celular-acostado']];

// Vigila cada cuadro la geometría de la portada y sus piezas
const vigilar = (ms) => new Promise((fin) => {
  const sel = ['#scr-title', '#ptPortada', '.pt-cab', '.pt-logo', '.pt-marca', '.pt-escena', '.pt-tablero', '.pt-izq', '.pt-der', '.pt-franja', '.pt-rapido', '.pt-atajos', '#ptNav'];
  const foto = () => sel.map((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return [s, r.x, r.y, r.width, r.height, e.clientWidth, e.scrollHeight].join(','); });
  let antes = foto(); const saltos = {}; let nodos = 0; const t0 = performance.now();
  const mo = new MutationObserver((l) => { nodos += l.length; }); mo.observe(document.getElementById('scr-title'), { childList: true, subtree: true });
  const paso = () => {
    const a = foto(); a.forEach((x, i) => { if (x !== antes[i]) saltos[sel[i]] = (saltos[sel[i]] || 0) + 1; }); antes = a;
    if (performance.now() - t0 < ms) requestAnimationFrame(paso); else { mo.disconnect(); fin({ saltos, nodos }); }
  };
  requestAnimationFrame(paso);
});

(async () => {
  const b = await chromium.launch(); const fallas = [];
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) fallas.push(m); };
  await Promise.all(TAMANOS.map(async ([w, h, n]) => {
    const movil = n.startsWith('celular');
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: movil, hasTouch: movil, serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => fallas.push(n + ': ' + e.message));
    await p.addInitScript((d) => {
      localStorage.setItem('DAL_save_v1', JSON.stringify(d)); window.cls = 0; // la portada anterior, oculta tras la pantalla de carga, no cuenta
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.sources.some((x) => x.node && x.node.closest && x.node.closest('#ptPortada'))) window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    }, guardado);
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    ok(await p.evaluate(() => window.cls) < 0.02, `${n}: la carga no desplaza la portada (${(await p.evaluate(() => window.cls)).toFixed(3)})`);
    await p.waitForLoadState('networkidle');
    const r = await p.evaluate(vigilar, 6000);
    ok(!Object.keys(r.saltos).length, `${n}: 6 s sin cambios de posición ni tamaño ${JSON.stringify(r.saltos)}`);
    ok(r.nodos === 0, `${n}: la portada no se reconstruye sola (${r.nodos} cambios)`);
    const cambian = await p.evaluate(async () => {
      const vista = () => [...document.querySelectorAll('#ptPortada [data-pieza]')].map((e) => e.classList.contains('lista') + e.style.backgroundImage).join('|');
      const a = vista(); const nodo = document.querySelector('.pt-escena'); goTo('mas'); goTo('title'); const mismo = nodo === document.querySelector('.pt-escena') && a === vista();
      PLAYER.coins += 5; goTo('mas'); goTo('title'); return { mismo, trasMonedas: a === vista(), monedas: document.querySelector('.pt-mon>span:not(.pt-hueco)').textContent };
    });
    ok(cambian.mismo, `${n}: volver al inicio no reconstruye ni recarga las imágenes`);
    ok(cambian.trasMonedas && /32.505/.test(cambian.monedas), `${n}: al cambiar las monedas se actualiza sin mostrar los respaldos`);
    // Dos capturas separadas en el tiempo, sin animaciones propias de la portada
    const [x, y] = [await p.screenshot(), (await p.waitForTimeout(900), await p.screenshot())];
    ok(x.equals(y), `${n}: dos capturas separadas son idénticas`);
    if (out) { fs.mkdirSync(out, { recursive: true }); await p.screenshot({ path: path.join(out, `portada-${n}.jpg`), type: 'jpeg', quality: 80 }); }
    await c.close();
  }));
  await b.close();
  console.log(fallas.length ? `\n${fallas.length} fallas` : '\nTodo correcto'); process.exit(fallas.length ? 1 : 0);
})();
