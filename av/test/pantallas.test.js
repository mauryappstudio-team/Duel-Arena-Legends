// Pruebas de la capa de pantallas renovadas (Node 18+, sin dependencias):
// node --test av/test/pantallas.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const PANTALLAS = require('../pantallas.js');

const raiz = path.join(__dirname, '..', '..');
const jsSrc = fs.readFileSync(path.join(raiz, 'av', 'pantallas.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(raiz, 'av', 'pantallas.css'), 'utf8');
const EMOJI_RE = /\p{Extended_Pictographic}/u;

test('recursos gráficos locales de pantallas existen y son WebP válidos', () => {
  const rutas = new Set([PANTALLAS.MAP_IMG, ...Object.values(PANTALLAS.PACK_ART)]);
  assert.strictEqual(rutas.size, 8);
  for (const rel of rutas) {
    const full = path.join(raiz, rel);
    assert.ok(fs.existsSync(full), `falta recurso ${rel}`);
    const buf = fs.readFileSync(full);
    assert.strictEqual(buf.toString('ascii', 0, 4), 'RIFF', `${rel} debe ser RIFF`);
    assert.strictEqual(buf.toString('ascii', 8, 12), 'WEBP', `${rel} debe ser WEBP`);
    assert.ok(buf.length > 5000, `${rel} demasiado pequeño`);
  }
});

test('cada imagen de PACK_ART existe y está en la lista sin conexión de sw.js; cada reino tiene la suya', () => {
  const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
  const appShell = new Set(new Function('return ' + sw.match(/const APP_SHELL = (\[[\s\S]*?\]);/)[1])());
  for (const [tipo, rel] of Object.entries(PANTALLAS.PACK_ART)) {
    assert.ok(fs.existsSync(path.join(raiz, rel)), `${tipo}: no existe ${rel}`);
    assert.ok(appShell.has('./' + rel), `${tipo}: falta ./${rel} en APP_SHELL`);
  }
  const reinos = ['oceano', 'fuego', 'bosque', 'montana'];
  for (const r of reinos) assert.strictEqual(PANTALLAS.PACK_ART['reino_' + r], `av/pantallas-img/sobre-${r}.webp`);
});

test('iconos SVG originales y 11 insignias de ranking: válidos y sin emojis', () => {
  for (const [k, svg] of Object.entries(PANTALLAS.ICONS)) {
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, `icono ${k} inválido`);
    assert.doesNotMatch(svg, EMOJI_RE, `emoji detectado en icono ${k}`);
  }

  const seen = new Set();
  for (let id = 0; id <= 10; id++) {
    const svg = PANTALLAS.rankBadgeSvg({ id, name: `Rango <${id}>` });
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/, `insignia ${id}`);
    assert.doesNotMatch(svg, EMOJI_RE, `emoji en insignia ${id}`);
    assert.doesNotMatch(svg, /<0>|<1>/, 'debe escapar aria-label');
    seen.add(svg);
  }
  assert.strictEqual(seen.size, 11, 'las 11 insignias deben ser diferenciadas');

  for (let i = 0; i < 4; i++) {
    const g = PANTALLAS.gemClusterSvg(i);
    assert.match(g, /^<svg[\s\S]*<\/svg>$/);
    assert.doesNotMatch(g, EMOJI_RE);
  }
  assert.doesNotMatch(cssSrc, EMOJI_RE, 'CSS no debe usar emojis como arte');
});

test('mapa de campaña: 10 territorios con coordenadas válidas y bioma SVG propio', () => {
  assert.strictEqual(PANTALLAS.WORLD_COORDS.length, 10);
  for (const [idx, c] of PANTALLAS.WORLD_COORDS.entries()) {
    assert.ok(c.x > 0 && c.x < 100 && c.y > 0 && c.y < 100, `coordenadas inválidas en mundo ${idx + 1}`);
    assert.ok(PANTALLAS.ICONS[c.biome], `falta SVG para bioma ${c.biome}`);
  }
});

test('no activa pagos reales ni simulados en Pase Premium o Paquetes de Gemas', () => {
  assert.doesNotMatch(jsSrc, /buyBattlePass\s*\(/, 'no debe invocar buyBattlePass()');
  assert.doesNotMatch(jsSrc, /buyGems\s*\(/, 'no debe invocar buyGems()');
  assert.match(jsSrc, /Pagos desactivados en esta demo/);
});

test('desactivación con ?av=0 deja intactas las funciones originales', () => {
  const origRenderShop = () => 'orig';
  const sandbox = {
    location: { search: '?av=0' },
    URLSearchParams,
    document: { documentElement: { classList: { add() { throw new Error('no debe activar av-on'); } } }, getElementById() { return null; } },
    renderShop: origRenderShop,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(jsSrc, sandbox);
  assert.strictEqual(sandbox.renderShop, origRenderShop);
});
