const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crear } = require('./arnes.js');
const raiz = path.join(__dirname, '..', '..');

test('Toda ilustración guardada de una carta del juego está activada y su archivo existe', () => {
  const { cartas } = JSON.parse(fs.readFileSync(path.join(raiz, 'av/ilustraciones-registro.json'), 'utf8'));
  const { REAL } = require('../../av/arte.js');
  const ids = new Set(crear().ej('CARDS.map((c) => c.id)'));
  const faltan = Object.keys(cartas).map(Number).filter((id) => ids.has(id) && !REAL[id]);
  assert.deepEqual(faltan, [], 'actívalas en av/arte.js');
  for (const [id, base] of Object.entries(REAL)) for (const d of ['', 'min/']) assert.ok(fs.existsSync(path.join(raiz, 'av/img/cartas', d + base + '.webp')), `${id}: ${d}${base}`);
});
