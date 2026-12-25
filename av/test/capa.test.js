// Pruebas de la capa audiovisual (Node 18+, sin dependencias): node --test av/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const ARTE = require('../arte.js');
const MUSICA = require('../musica.js');

const raiz = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
// Lee el catálogo ACTUAL directamente de index.html (no se modifica ni se copia)
const CARDS = new Function(html.match(/const CARDS = (\[[\s\S]*?\n\]);/)[1].replace(/^/, 'return '))();

test('el catálogo actual se lee completo (200 cartas)', () => {
  assert.strictEqual(CARDS.length, 200);
});

test('cada carta tiene ilustración SVG propia, válida y sin recursos externos', () => {
  for (const c of CARDS) {
    if (ARTE.realSrc(c)) continue; // cubiertas por la prueba de ilustraciones realistas
    const svg = ARTE.cardArt(c);
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, `carta ${c.id}`);
    assert.doesNotMatch(svg, /https?:\/\/(?!www\.w3\.org)/, `recurso externo en ${c.id}`);
    assert.doesNotMatch(svg, /undefined|NaN/, `valor inválido en ${c.id}`);
    assert.strictEqual(svg, ARTE.cardArt(c), 'determinista');
    if (c.type === 'monster') assert.match(ARTE.figure(c), /<svg/);
  }
});

test('ilustraciones realistas v0.2: archivo local existente, ficha y texto escapado', () => {
  const ids = Object.keys(ARTE.REAL).map(Number);
  assert.ok(ids.length >= 28, 'al menos 28 ilustraciones realistas');
  for (const id of ids) {
    const c = CARDS.concat(require('../../scripts/ilustraciones/cartas_nuevas.json')).find((x) => x.id === id);
    assert.ok(c, `carta ${id} existe en el catálogo`);
    assert.ok(['monster', 'spell', 'trap'].includes(c.type), 'desde 2026-12-23 también hay arte de magias y trampas');
    const src = ARTE.realSrc(c);
    assert.match(src, /^av\/img\/cartas\/[a-z0-9]+\.webp$/);
    assert.ok(fs.statSync(path.join(raiz, src)).size > 10000, `${src} existe`);
    assert.match(ARTE.cardArt(c), new RegExp(`^<img class="av-art av-art-real[^>]*src="${src}"`));
    assert.match(ARTE.figure(c), /^<div class="av-token/);
  }
  for (const t of ['prairie', 'forest', 'mountain', 'ocean', 'dark', 'volcano', 'earth', 'ice']) {
    assert.ok(fs.statSync(path.join(raiz, 'av', 'img', 'terrenos', t + '.webp')).size > 5000, t);
  }
  assert.doesNotMatch(ARTE.cardArt({ id: 1, name: '<x>"', rarity: 'legendary', type: 'monster' }), /<x>/);
});

test('todos los tipos de monstruo del catálogo tienen silueta propia', () => {
  const tipos = new Set(CARDS.filter((c) => c.type === 'monster').map((c) => c.monType));
  for (const t of tipos) assert.ok(ARTE._BODY_TYPES.includes(t), t);
});

test('los textos del SVG se escapan', () => {
  assert.doesNotMatch(ARTE.cardArt({ id: 9999, name: '<x>"', type: 'spell' }), /<x>/);
});

test('el secuenciador musical programa notas sin errores', () => {
  let notas = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const nodo = () => ({ connect() {}, start() { notas++; }, stop() {}, frequency: param(), detune: param(), gain: param(), Q: param(), type: '' });
  const ctx = { currentTime: 0, sampleRate: 8000, createOscillator: nodo, createGain: nodo, createBiquadFilter: nodo, createBufferSource: nodo,
    createBuffer: (ch, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const m = MUSICA.create(() => ctx, () => ({}));
  m.play('battle');
  for (const nivel of [0, 1, 2]) { m.setIntensity(nivel); for (let i = 0; i < 64; i++) m._schedule(i * 0.1, i); }
  m.stop();
  m.sting('victory'); m.sting('defeat'); m.sting('pack');
  assert.ok(notas > 300, `notas=${notas}`);
});

test('index.html: el script del juego es idéntico a main (solo se agregan líneas de carga de av/)', (t) => {
  let base;
  try { base = execSync('git show origin/main:index.html', { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 24 }); }
  catch (e) { t.skip('sin origin/main disponible'); return; }
  const agregadas = [
    '<link rel="stylesheet" href="av/capa-audiovisual.css">',
    '<link rel="stylesheet" href="av/pantallas.css">',
    '<!-- Capa audiovisual v0.1 (solo presentación; desactivar con ?av=0) -->',
    '<script src="av/arte.js"></script>', '<script src="av/musica.js"></script>', '<script src="av/sfx.js"></script>', '<script src="av/capa-audiovisual.js"></script>',
    '<script src="av/pantallas.js"></script>',
  ];
  // Normaliza CRLF/LF: en Windows git puede convertir los saltos de línea del clon
  const lf = (t) => t.replace(/\r\n/g, '\n');
  const limpio = lf(html).split('\n').filter((l) => !agregadas.includes(l)).join('\n');
  assert.strictEqual(limpio, lf(base));
});

test('v0.3: pistas de Lyria referenciadas por la capa existen y son m4a válidos', () => {
  const capa = fs.readFileSync(path.join(raiz, 'av/capa-audiovisual.js'), 'utf8');
  const rutas = [...capa.matchAll(/'(av\/musica\/[a-z_]+\.m4a)'/g)].map((m) => m[1]);
  assert.strictEqual(rutas.length, 5);
  for (const r of rutas) {
    const buf = fs.readFileSync(path.join(raiz, r));
    assert.ok(buf.length > 100000, r + ' demasiado pequeño');
    assert.strictEqual(buf.slice(4, 8).toString('ascii'), 'ftyp', r + ' no es MP4/M4A');
  }
});

test('v0.5: la vitrina conserva las funciones del motor y marca los bocetos', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'capa-audiovisual.js'), 'utf8');
  for (const f of ["wrap('renderAlbum'", "wrap('renderDeckSelect'", "wrap('showCardDetail'", 'window.cardHtml._avOrig']) {
    assert.ok(src.includes(f), 'falta ' + f);
  }
  assert.ok(src.includes('av-c-boceto'), 'las cartas sin ilustración realista deben marcarse como boceto');
  assert.ok(!/CARD_COPIES\s*\[[^\]]+\]\s*=/.test(src), 'la capa no debe modificar la colección');
  assert.ok(!/saveGame\s*\(/.test(src), 'la capa no debe guardar partida');
});
