// node --test av/test/portada.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../portada.js');
const raiz = path.join(__dirname, '..', '..');

test('portada: eslogan exacto, temporada 1 y su ilustración', () => {
  assert.strictEqual(P.ESLOGAN, 'EL MUNDO ES TU TABLERO');
  assert.strictEqual(P.TEMPORADAS[1].nombre, 'El Despertar de los Dragones');
  for (const t of Object.values(P.TEMPORADAS)) assert.ok(fs.existsSync(path.join(raiz, t.arte)), t.arte);
});
test('barra inferior: cinco accesos en el orden pedido', () => {
  assert.deepStrictEqual(P.NAV.map((n) => n.txt), ['Inicio', 'Cartas', 'Batalla', 'Clan', 'Más']);
});
test('tablero de portada 7×7 con los ocho territorios y sus texturas', () => {
  assert.strictEqual(P.MAPA.length, 7);
  assert.ok(P.MAPA.every((f) => f.length === 7));
  const usados = new Set(P.MAPA.join(''));
  assert.deepStrictEqual([...usados].sort(), Object.keys(P.TERRENO).sort());
  for (const t of Object.values(P.TERRENO)) assert.ok(fs.existsSync(path.join(raiz, 'av/img/terrenos', t + '.webp')), t);
});
test('ocho accesos en el orden de la portada oficial, cada uno con pantalla y lugar de icono', () => {
  assert.deepStrictEqual(P.ACCESOS.map((a) => a.txt), ['Campaña', 'Misiones diarias', 'Pase de batalla', 'Crear mazo', 'Mi álbum de cartas', 'Zona de batalla', 'Mi ranking', 'Tienda']);
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  for (const a of P.ACCESOS) {
    assert.ok(html.includes(`id="scr-${a.ir}"`), a.ir);
    const [cols, filas] = P.PIEZAS[a.icono[0]];
    assert.ok(a.icono[1] < cols * filas, a.txt);
  }
  assert.strictEqual(new Set(P.ACCESOS.map((a) => a.icono.join())).size, 8);
});
test('piezas de la portada: solo se activan las que existen y están en la caché sin conexión', () => {
  const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
  for (const id of P.PIEZAS_LISTAS) {
    assert.ok(P.PIEZAS[id], 'pieza desconocida: ' + id);
    assert.ok(fs.existsSync(path.join(raiz, 'av/portada-img', id + '.webp')), id);
    assert.ok(sw.includes(`'./av/portada-img/${id}.webp'`), 'falta en sw.js: ' + id);
  }
});
