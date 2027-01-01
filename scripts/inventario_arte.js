// Genera av/INVENTARIO-ARTE.md: estado del arte de las 200 cartas por ID y procedencia.
// Uso: node scripts/inventario_arte.js
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
function lista(nombre) {
  const i = html.indexOf('const ' + nombre + ' = [');
  let d = 0; const j = html.indexOf('[', i);
  for (let k = j; k < html.length; k++) {
    if (html[k] === '[') d++;
    else if (html[k] === ']' && --d === 0) return Function('"use strict";return ' + html.slice(j, k + 1))();
  }
  throw new Error('no se encontró ' + nombre);
}
const CARDS = lista('CARDS');
const REAL = require(path.join(raiz, 'av', 'arte.js')).REAL;
// Procedencia por lote (fecha de generación en Gemini / Nano Banana, plan Google AI Pro)
const LOTE = {
  '2026-12-18 · v0.2': [1, 2, 3, 4, 8, 63],
  '2026-12-18 · v0.3': [9, 12, 15, 67, 69, 78, 80, 96, 157, 166],
  '2026-12-19 · v0.5': [5, 7, 61, 64, 65, 71, 72, 74, 79, 82, 167, 169],
};
const lote = {};
for (const [k, ids] of Object.entries(LOTE)) ids.forEach((id) => { lote[id] = k; });
// Lotes posteriores: los anota la rutina diaria (scripts/ilustraciones/rutina.py)
const REG = path.join(raiz, 'av', 'ilustraciones-registro.json');
if (fs.existsSync(REG)) for (const [id, c] of Object.entries(JSON.parse(fs.readFileSync(REG, 'utf8')).cartas)) lote[id] = c.fecha + ' · rutina diaria' + (c.trabajo === 'mejora' ? ' (mejora)' : '');
const RAR = { legendary: 'Legendaria', epic: 'Épica', rare: 'Rara', common: 'Común' };
const TIPO = { monster: 'Monstruo', spell: 'Magia', trap: 'Trampa' };
const con = CARDS.filter((c) => REAL[c.id]);
let md = `# Inventario de arte de cartas — Duel Arena Legends\n\n`;
md += `Generado con \`node scripts/inventario_arte.js\`. **${con.length} de ${CARDS.length} cartas** tienen ilustración realista definitiva; las otras ${CARDS.length - con.length} usan el boceto vectorial de la v0.1 y en el juego se marcan como «Boceto».\n\n`;
md += `Procedencia de las ilustraciones realistas: Gemini (Nano Banana) con el plan Google AI Pro de Mauricio, sin costo adicional. Originales en \`recursos-originales/\` (fuera de git); en el juego, WebP 600×800 en \`av/img/cartas/\` y miniatura 192×256 en \`av/img/cartas/min/\`. Las imágenes llevan la marca SynthID de Google. No se usan para entrenar modelos ni se presentan como hechas a mano.\n\n`;
md += `| ID | Carta | Tipo | Rareza | Arte | Procedencia | Archivo |\n|---:|---|---|---|---|---|---|\n`;
for (const c of [...CARDS].sort((a, b) => a.id - b.id)) {
  const r = REAL[c.id];
  md += `| ${c.id} | ${c.name} | ${TIPO[c.type] || c.type} | ${RAR[c.rarity] || c.rarity} | ${r ? 'Realista' : 'Boceto'} | ${r ? 'Gemini / Nano Banana, ' + (lote[c.id] || 'sin lote') : 'SVG v0.1 (provisional)'} | ${r ? '`av/img/cartas/' + r + '.webp`' : '—'} |\n`;
}
fs.writeFileSync(path.join(raiz, 'av', 'INVENTARIO-ARTE.md'), md);
console.log(`inventario: ${con.length}/${CARDS.length} con ilustración realista`);
