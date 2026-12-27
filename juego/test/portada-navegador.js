// Portada en Chromium: orden de los bloques, destinos de los accesos, duelo
// rápido y lugares de las piezas ilustradas. Uso igual que navegador.js:
//   node juego/test/portada-navegador.js docs/capturas/915
// Las piezas de la prueba son rectángulos de color generados al vuelo solo para
// medir los lugares: no se guardan ni forman parte del juego.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../../av/portada.js');
const out = process.argv[2] || 'docs/capturas/915';
const url = process.env.DAL_URL || 'http://127.0.0.1:8790/index.html';
const guardado = { starterDeckId: 'dragons', cardCopies: Object.fromEntries(Array.from({ length: 224 }, (_, i) => [i + 1, 3])), coins: 32500, gems: 1240, wins: 14, losses: 6, rankPts: 720, tutorialDone: true };
const TAM = { fondo: [900, 1600], caballero: [600, 900], hechicera: [600, 900], logotipo: [1000, 500], 'marco-temporada': [1200, 300], estandartes: [600, 500], criaturas: [1000, 500], 'boton-y-barra': [1200, 500] };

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
  const activa = (p) => p.evaluate(() => document.querySelector('.screen.active').id.replace('scr-', ''));
  try {
    for (const [w, h, n] of [[360, 640, '01-portada-360x640'], [390, 844, '02-portada-390x844'], [412, 915, '03-portada-412x915'], [1024, 768, '04-portada-escritorio']]) {
      const p = await abrir(w, h, guardado);
      const m = await p.evaluate(() => {
        const y = (s) => document.querySelector(s).getBoundingClientRect();
        const caja = document.getElementById('ptPortada');
        return { orden: ['.pt-cab', '.pt-logo', '.pt-escena', '.pt-franja', '.pt-rapido', '.pt-atajos', '#ptNav'].map((s) => y(s).top),
          ancho: document.documentElement.scrollWidth, casillas: document.querySelectorAll('.pt-plano i').length, accesos: document.querySelectorAll('.pt-atajos button').length,
          boton: document.getElementById('ptRapido').textContent, cortados: [...document.querySelectorAll('.pt-quien b,.pt-quien small,.pt-mon span,.pt-temp b,.pt-rapido>span,.pt-atajos button>span,#ptNav button>span')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width) return false; const c = e.closest('button').getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || r.left < c.left || r.right > c.right + 1; }).map((e) => e.textContent.trim()),
          sobra: caja.scrollHeight - caja.clientHeight, fin: caja.getBoundingClientRect().bottom };
      });
      // En computador el logotipo va sobre la escena y el banner junto al botón
      ok(w > 700 ? Math.max(...m.orden) === m.orden[6] : m.orden.every((v, i) => !i || v > m.orden[i - 1]), `orden de bloques ${w}×${h}`);
      ok(m.fin <= m.orden[6] + 1, `la barra inferior no tapa la portada ${w}×${h}`);
      ok(m.ancho <= w && !m.cortados.length, `sin desborde ni textos cortados ${w}×${h} ${m.cortados}`);
      ok(m.casillas === 49 && m.accesos === 8 && m.boton === 'Duelo rápido vs IA', `7×7, ocho accesos y botón ${w}×${h}`);
      ok(w > 700 || m.sobra <= 0, `todo visible sin desplazar ${w}×${h} (sobra ${m.sobra} px)`);
      await foto(p, n);
      await p.context().close();
    }
    const p = await abrir(390, 844, guardado);
    for (const a of P.ACCESOS) {
      await p.locator('.pt-atajos button', { hasText: a.txt }).tap();
      ok(await activa(p) === a.ir, `acceso ${a.txt} → ${a.ir}`);
      await p.evaluate(() => goTo('title'));
    }
    await p.locator('.pt-temp').tap(); ok(await activa(p) === 'battlepass', 'banner → pase de batalla');
    await p.evaluate(() => { PLAYER.dificultad = 'medium'; goTo('title'); });
    await p.locator('#ptRapido').tap(); await p.waitForFunction(() => document.querySelector('.screen.active').id === 'scr-battle', null, { timeout: 5000 });
    ok(await activa(p) === 'battle' && await p.evaluate(() => G.difficulty === 'medium' && G.board.length === 7 && G.board.every((f) => f.length === 7)), 'duelo rápido: empieza con la dificultad guardada en tablero 7×7');
    await p.context().close();

    const q = await abrir(390, 844, null);
    await q.locator('.pt-atajos button', { hasText: 'Crear mazo' }).tap(); ok(await activa(q) === 'deckselect', 'jugador nuevo: Crear mazo → elegir mazo');
    await q.evaluate(() => goTo('title'));
    await q.locator('#ptRapido').tap(); ok(await activa(q) === 'deckselect', 'jugador nuevo: duelo rápido → elegir mazo');
    await q.context().close();

    // Lugares: rectángulos de color numerados, uno por celda
    const s = await abrir(412, 915, guardado);
    const hojas = await s.evaluate(({ piezas, tam }) => Object.fromEntries(Object.entries(piezas).map(([id, [c, f]]) => {
      const cv = document.createElement('canvas'); [cv.width, cv.height] = tam[id] || [c * 200, f * 200];
      const x = cv.getContext('2d'); const w = cv.width / c; const h = cv.height / f;
      for (let i = 0; i < c * f; i++) {
        const X = (i % c) * w; const Y = Math.floor(i / c) * h;
        x.fillStyle = id === 'fondo' ? '#26305c' : `hsl(${i * 40 + id.length * 37} 60% 42%)`; x.fillRect(X, Y, w, h);
        x.fillStyle = '#fff'; x.font = `700 ${Math.min(w / 4, h / 3)}px sans-serif`; x.textAlign = 'center';
        if (id !== 'fondo') x.fillText(/^(iconos|estan|criat)/.test(id) ? String(i + 1) : '', X + w / 2, Y + h * 0.62);
      }
      return [id, cv.toDataURL('image/png').split(',')[1]];
    })), { piezas: P.PIEZAS, tam: TAM });
    await s.route('**/av/portada-img/*.webp', (r) => { const id = path.basename(new URL(r.request().url()).pathname, '.webp'); return r.fulfill({ contentType: 'image/png', body: Buffer.from(hojas[id], 'base64') }); });
    await s.evaluate((ids) => { DAL_PORTADA.PIEZAS_LISTAS.splice(0, 99, ...ids); goTo('title'); }, Object.keys(P.PIEZAS));
    await s.waitForTimeout(700);
    const falta = await s.evaluate(() => [...document.querySelectorAll('[data-pieza]')].filter((e) => { const r = e.getBoundingClientRect(); return !e.classList.contains('lista') || r.width < 8 || r.height < 8; }).map((e) => e.dataset.pieza + ':' + e.dataset.celda));
    ok(!falta.length, 'todos los lugares reciben su pieza ' + falta);
    const usadas = await s.evaluate(() => [...new Set([...document.querySelectorAll('[data-pieza]')].map((e) => e.dataset.pieza))].length);
    ok(usadas === 11, 'las 11 piezas encargadas tienen lugar');
    ok(await s.evaluate(() => { const c = document.getElementById('ptPortada'); return c.scrollHeight <= c.clientHeight && document.documentElement.scrollWidth <= 412; }), 'con las piezas puestas no se desborda');
    await foto(s, '05-lugares-de-las-piezas');
    // Una pieza que no carga conserva el respaldo
    await s.unroute('**/av/portada-img/*.webp'); await s.route('**/av/portada-img/*.webp', (r) => r.abort());
    await s.reload(); await s.waitForFunction(() => document.getElementById('splashScreen').style.display === 'none');
    await s.evaluate(() => { DAL_PORTADA.PIEZAS_LISTAS.push('caballero'); goTo('title'); }); await s.waitForTimeout(300);
    ok(await s.locator('.pt-izq .pt-respaldo').isVisible(), 'pieza que no carga: se conserva el respaldo');
    await s.context().close();
  } catch (e) { fallas.push(e.message); }
  await b.close();
  console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Todo correcto');
  process.exit(fallas.length ? 1 : 0);
})();
