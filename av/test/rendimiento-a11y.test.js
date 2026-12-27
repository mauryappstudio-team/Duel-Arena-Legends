// Pruebas de rendimiento, miniaturas, Service Worker y accesibilidad (Node 18+, sin dependencias):
// node --test av/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ARTE = require('../arte.js');

const raiz = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'av', 'capa-audiovisual.css'), 'utf8');
const capaJs = fs.readFileSync(path.join(raiz, 'av', 'capa-audiovisual.js'), 'utf8');
const swJs = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
const CARDS = new Function(html.match(/const CARDS = (\[[\s\S]*?\n\]);/)[1].replace(/^/, 'return '))();

function readWebpSize(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.strictEqual(buf.toString('ascii', 0, 4), 'RIFF', `${filePath} debe ser RIFF`);
  assert.strictEqual(buf.toString('ascii', 8, 12), 'WEBP', `${filePath} debe ser WEBP`);
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { w, h };
  }
  if (chunk === 'VP8 ') {
    assert.strictEqual(buf[23], 0x9d);
    assert.strictEqual(buf[24], 0x01);
    assert.strictEqual(buf[25], 0x2a);
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    assert.strictEqual(buf[20], 0x2f);
    const bits = buf.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error(`Chunk WebP no soportado (${chunk}) en ${filePath}`);
}

function walkWebp(dir, base = raiz) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkWebp(full, base));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) {
      out.push('./' + path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out.sort();
}

function makeFakeElement(tag = 'div', id = '') {
  const attrs = new Map();
  const classes = new Set();
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    id,
    className: '',
    innerHTML: '',
    textContent: '',
    dataset: {},
    style: { setProperty(k, v) { this[k] = v; } },
    children: [],
    parentElement: null,
    classList: {
      add(...xs) { xs.forEach((x) => classes.add(x)); el.className = [...classes].join(' '); },
      remove(...xs) { xs.forEach((x) => classes.delete(x)); el.className = [...classes].join(' '); },
      contains(x) { return classes.has(x); },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    appendChild(child) { child.parentElement = el; el.children.push(child); return child; },
    prepend(child) { child.parentElement = el; el.children.unshift(child); return child; },
    remove() {
      if (!el.parentElement) return;
      const idx = el.parentElement.children.indexOf(el);
      if (idx >= 0) el.parentElement.children.splice(idx, 1);
      el.parentElement = null;
    },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(type, ev) {
      for (const fn of listeners.get(type) || []) fn(ev);
    },
  };
  return el;
}

function loadCapaSandbox(reducedMotion) {
  const byId = new Map();
  const body = makeFakeElement('body');
  const docEl = makeFakeElement('html');
  const timers = [];

  const packOv = makeFakeElement('div');
  const packIcon = makeFakeElement('div', 'bpPackIcon');
  packOv.appendChild(packIcon);
  byId.set('bpPackIcon', packIcon);

  const document = {
    documentElement: docEl,
    body,
    createElement(tag) { return makeFakeElement(tag); },
    getElementById(id) {
      if (id === 'avFx') return body.children.find((c) => c.id === 'avFx') || null;
      return byId.get(id) || null;
    },
  };

  let revealCalls = 0;
  const windowObj = {
    DAL_ARTE: ARTE,
    location: { search: '' },
    URLSearchParams,
    document,
    innerWidth: 400,
    matchMedia(query) {
      return { matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : false };
    },
    addEventListener() {},
    requestAnimationFrame(fn) { fn(); },
    renderBoard() {},
    spawnDmgFx() {},
    showPackOpenAnimation() {
      windowObj.revealBPCards = () => { revealCalls++; };
    },
    revealBPCards() { revealCalls++; },
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; },
    clearTimeout() {},
  };
  windowObj.window = windowObj;
  windowObj.globalThis = windowObj;

  vm.runInNewContext(capaJs, windowObj);
  return {
    window: windowObj,
    fx: document.getElementById('avFx'),
    packIcon,
    timers,
    getRevealCalls: () => revealCalls,
  };
}

test('miniaturas 192x256 WebP: existen, pesan menos y ARTE.figure las usa manteniendo cardArt grande', () => {
  const catalogo = require('../../juego/test/arnes.js').crear().ej('CARDS.map((c) => ({ ...c }))'); // incluye las cartas nuevas de juego/cartas.js
  const ids = Object.keys(ARTE.REAL).map(Number);
  assert.ok(ids.length >= 16);
  for (const id of ids) {
    const c = catalogo.find((x) => x.id === id);
    assert.ok(c, `carta ${id} existe en catálogo`);
    const fullSrc = ARTE.realSrc(c);
    const minSrc = ARTE.realMinSrc(c);
    assert.match(minSrc, /^av\/img\/cartas\/min\/[a-z0-9]+\.webp$/);

    const fullPath = path.join(raiz, fullSrc);
    const minPath = path.join(raiz, minSrc);
    assert.ok(fs.existsSync(minPath), `falta miniatura ${minSrc}`);

    const dims = readWebpSize(minPath);
    assert.deepStrictEqual(dims, { w: 192, h: 256 }, `${minSrc} debe medir 192x256`);

    const fullSize = fs.statSync(fullPath).size;
    const minSize = fs.statSync(minPath).size;
    assert.ok(minSize > 1000 && minSize < fullSize, `${minSrc} (${minSize} B) debe ser menor que ${fullSrc} (${fullSize} B)`);

    // cardArt conserva imagen grande; figure usa la miniatura 192x256
    assert.match(ARTE.cardArt(c), new RegExp(`src="${fullSrc}"`));
    assert.doesNotMatch(ARTE.cardArt(c), /av\/img\/cartas\/min\//);
    const fig = ARTE.figure(c);
    assert.match(fig, new RegExp(`src="${minSrc}"`));
    assert.match(fig, /width="192" height="256"/);
  }
});

test('sw.js: todos los archivos .webp de av/img/ están en APP_SHELL y existen en disco', () => {
  const match = swJs.match(/const APP_SHELL = (\[[\s\S]*?\]);/);
  assert.ok(match, 'APP_SHELL debe existir en sw.js');
  const appShell = new Function('return ' + match[1])();
  const appShellSet = new Set(appShell);

  const webps = walkWebp(path.join(raiz, 'av', 'img'));
  assert.ok(webps.length >= 40, `se esperan al menos 40 .webp (16 cartas + 16 min + 8 terrenos), hay ${webps.length}`);

  const faltantes = webps.filter((p) => !appShellSet.has(p));
  assert.deepStrictEqual(faltantes, [], `faltan .webp en APP_SHELL de sw.js: ${faltantes.join(', ')}`);

  // Ninguna ruta .webp en APP_SHELL debe estar rota
  for (const entry of appShell) {
    if (entry.startsWith('./av/img/') && entry.endsWith('.webp')) {
      assert.ok(fs.existsSync(path.join(raiz, entry.slice(2))), `ruta inexistente en APP_SHELL: ${entry}`);
    }
  }
});

test('sw.js: cada script y hoja de estilo local de av/ que carga index.html está en APP_SHELL (y sus imágenes de pantallas)', () => {
  const appShell = new Set(new Function('return ' + swJs.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1])());
  const recursos = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="(av\/[^"]+)"/g)].map((m) => './' + m[1]);
  assert.ok(recursos.length >= 7, `se esperan al menos 7 recursos de av/ en index.html, hay ${recursos.length}`);
  const faltantes = recursos.filter((r) => !appShell.has(r));
  assert.deepStrictEqual(faltantes, [], `faltan en APP_SHELL de sw.js: ${faltantes.join(', ')}`);
  const dirPant = path.join(raiz, 'av', 'pantallas-img');
  if (fs.existsSync(dirPant)) {
    const imgs = fs.readdirSync(dirPant).filter((f) => f.endsWith('.webp')).map((f) => './av/pantallas-img/' + f);
    assert.deepStrictEqual(imgs.filter((p) => !appShell.has(p)), [], 'faltan imágenes de av/pantallas-img en APP_SHELL');
  }
});

test('CSS: sellos de terreno .av-seal tienen fondo oscuro y tamaño mínimo >= 7px', () => {
  const rule = css.match(/\.av-seal\{([^}]+)\}/);
  assert.ok(rule, 'regla .av-seal debe existir');
  const body = rule[1];
  assert.match(body, /background\s*:\s*rgba\(\s*0\s*,\s*0\s*,\s*0\s*,/, '.av-seal debe tener fondo oscuro');
  const clampMatch = body.match(/clamp\(\s*([0-9.]+)px/);
  assert.ok(clampMatch, '.av-seal debe definir tamaño mínimo con clamp()');
  assert.ok(Number(clampMatch[1]) >= 7, `.av-seal mínimo debe ser >= 7px (actual: ${clampMatch[1]}px)`);
});

test('prefers-reduced-motion completo en CSS (transiciones, ::before/::after y .avfx-vignette) y JS', () => {
  const rmBlock = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(rmBlock, 'bloque @media (prefers-reduced-motion: reduce) debe existir');
  const block = rmBlock[1];
  assert.match(block, /::before/, 'debe cubrir ::before');
  assert.match(block, /::after/, 'debe cubrir ::after');
  assert.match(block, /transition-duration\s*:/, 'debe cubrir transition-duration');
  assert.match(block, /animation-duration\s*:/, 'debe cubrir animation-duration');
  assert.match(block, /\.avfx-vignette/, 'debe cubrir .avfx-vignette');

  // Con reduced-motion activo, spawnDmgFx no añade .avfx-vignette
  const reduced = loadCapaSandbox(true);
  reduced.window.spawnDmgFx(0, 0, 500, 'p1');
  assert.strictEqual(reduced.fx.children.length, 0, 'no debe crear avfx-vignette con prefers-reduced-motion');

  // Con movimiento normal, spawnDmgFx sí añade .avfx-vignette
  const normal = loadCapaSandbox(false);
  normal.window.spawnDmgFx(0, 0, 500, 'p1');
  assert.strictEqual(normal.fx.children.length, 1);
  assert.match(normal.fx.children[0].className, /avfx-vignette hurt/);
});

test('#bpPackIcon: añade role=button, tabindex=0 y activación por teclado Enter y Espacio desde la capa', () => {
  // Enter
  const sb1 = loadCapaSandbox(true);
  sb1.window.showPackOpenAnimation({ packType: 'legendary', label: 'Sobre Legendario' }, []);
  assert.strictEqual(sb1.packIcon.getAttribute('role'), 'button');
  assert.strictEqual(sb1.packIcon.getAttribute('tabindex'), '0');
  assert.ok((sb1.packIcon.getAttribute('aria-label') || '').includes('Abrir sobre'));

  let prevented = false;
  sb1.packIcon.dispatchEvent('keydown', { key: 'Enter', preventDefault() { prevented = true; } });
  assert.strictEqual(prevented, true);
  // Ejecuta el setTimeout(..., 0) en modo reduced-motion
  sb1.timers.forEach((t) => { if (t.ms === 0) t.fn(); });
  assert.strictEqual(sb1.getRevealCalls(), 1, 'Enter debe abrir el sobre');

  // Espacio
  const sb2 = loadCapaSandbox(true);
  sb2.window.showPackOpenAnimation({ packType: 'common', label: 'Sobre Común' }, []);
  let preventedSpace = false;
  sb2.packIcon.dispatchEvent('keydown', { key: ' ', preventDefault() { preventedSpace = true; } });
  assert.strictEqual(preventedSpace, true);
  sb2.timers.forEach((t) => { if (t.ms === 0) t.fn(); });
  assert.strictEqual(sb2.getRevealCalls(), 1, 'Espacio debe abrir el sobre');

  // Otra tecla no abre el sobre
  const sb3 = loadCapaSandbox(true);
  sb3.window.showPackOpenAnimation({ packType: 'common', label: 'Sobre Común' }, []);
  let preventedEsc = false;
  sb3.packIcon.dispatchEvent('keydown', { key: 'Escape', preventDefault() { preventedEsc = true; } });
  assert.strictEqual(preventedEsc, false);
  sb3.timers.forEach((t) => { if (t.ms === 0) t.fn(); });
  assert.strictEqual(sb3.getRevealCalls(), 0, 'Escape no debe abrir el sobre');
});
