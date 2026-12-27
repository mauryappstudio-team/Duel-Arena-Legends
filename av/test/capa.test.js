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
  for (const c of CARDS.concat(require('../../juego/cartas.js').LISTA)) {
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
    const c = CARDS.concat(require('../../juego/cartas.js').LISTA).find((x) => x.id === id);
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

// Hasta la orden 20261220 el motor debía ser idéntico a main. La 20261222-904 pide
// corregir reglas, así que se protege lo que sigue sin poder cambiar: catálogo,
// mazos, terrenos, zonas, divisiones y constantes del duelo.
test('index.html: catálogo, mazos, terrenos, zonas, divisiones y constantes idénticos a main', (t) => {
  let base;
  try { base = execSync('git show origin/main:index.html', { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 24 }); }
  catch (e) { t.skip('sin origin/main disponible'); return; }
  const lf = (x) => x.replace(/\r\n/g, '\n');
  const bloque = (src, nombre) => {
    const m = lf(src).match(new RegExp('^const ' + nombre + '\\s*= ?(?:\\[|\\{)[\\s\\S]*?^(?:\\]|\\});', 'm'));
    assert.ok(m, 'no se encontró ' + nombre);
    return m[0];
  };
  for (const n of ['CARDS', 'DECKS', 'TERRAINS', 'HABITAT', 'ARENAS', 'RANKS', 'CAMPAIGN_WORLDS', 'MISSION_POOL']) assert.strictEqual(bloque(html, n), bloque(base, n), n);
  for (const n of ['MAX_MONSTERS', 'BOARD_SIZE', 'START_LP', 'START_HAND', 'MAX_COPIES_DECK']) {
    const linea = (src) => lf(src).match(new RegExp('^const ' + n + '.*$', 'm'))[0];
    assert.strictEqual(linea(html), linea(base), n);
  }
});

test('v0.3: pistas de Lyria referenciadas por la capa existen y son m4a válidos', () => {
  const capa = fs.readFileSync(path.join(raiz, 'av/capa-audiovisual.js'), 'utf8');
  const rutas = [...capa.matchAll(/'(av\/musica\/[a-z_]+\.m4a)'/g)].map((m) => m[1]);
  assert.strictEqual(rutas.length, 10);
  for (const r of rutas) {
    const buf = fs.readFileSync(path.join(raiz, r));
    assert.ok(buf.length > 100000, r + ' demasiado pequeño');
    assert.strictEqual(buf.slice(4, 8).toString('ascii'), 'ftyp', r + ' no es MP4/M4A');
  }
});

test('cada duelo usa el tema de su territorio, zona o reino, sin mirar el mazo rival', () => {
  const t = MUSICA.temaDuelo;
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((territorio) => t({ territorio, zona: 'forest', reino: 'reino_fuego' })),
    ['battle', 'reino_bosque', 'reino_fuego', 'reino_montana', 'reino_oceano', 'battle', 'battle', 'battle', 'reino_montana', 'battle']);
  assert.strictEqual(t({ zona: 'ocean', reino: 'reino_fuego' }), 'reino_oceano');
  assert.strictEqual(t({ zona: 'dark', reino: 'reino_fuego' }), 'battle');
  for (const r of ['reino_oceano', 'reino_fuego', 'reino_bosque', 'reino_montana']) {
    assert.strictEqual(t({ zona: 'mixed', reino: r }), r);
    assert.ok(fs.statSync(path.join(raiz, 'av/musica', r + '.m4a')).size < 1e6, r + ' pesa menos de 1 MB');
  }
  assert.strictEqual(t({ zona: 'mixed', reino: null }), 'battle');
  assert.strictEqual(t(), 'battle');
  assert.strictEqual(t({ territorio: 9, zona: 'dark', jefeFinal: true }), 'jefe_final');
  assert.ok(fs.statSync(path.join(raiz, 'av/musica/jefe_final.m4a')).size < 1e6);
});

test('v0.5: la vitrina conserva las funciones del motor y marca los bocetos', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'capa-audiovisual.js'), 'utf8');
  for (const f of ["wrap('renderAlbum'", "wrap('renderDeckSelect'", 'window.cardHtml._avOrig']) {
    assert.ok(src.includes(f), 'falta ' + f);
  }
  assert.ok(src.includes('av-c-boceto'), 'las cartas sin ilustración realista deben marcarse como boceto');
  assert.ok(!/CARD_COPIES\s*\[[^\]]+\]\s*=/.test(src), 'la capa no debe modificar la colección');
  assert.ok(!/saveGame\s*\(/.test(src), 'la capa no debe guardar partida');
});
