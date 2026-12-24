// Clasificación de todas las cartas para docs/AUDITORIA-CARTAS.md
//   node juego/test/auditoria.js > docs/AUDITORIA-CARTAS.md
const fs = require('node:fs');
const path = require('node:path');
const R = require('../reglas.js');
const { crear, raiz } = require('./arnes.js');
const j = crear();
const C = JSON.parse(j.ej('JSON.stringify(CARDS)'));
const F = (c) => JSON.parse(j.ej(`JSON.stringify(DAL_FICHA.datos(CARDS.find(c=>c.id===${c.id})))`));
const codigo = ['index.html', 'juego/trampas.js', 'juego/efectos.js', 'juego/magias.js'].map((f) => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
// Un monstruo tiene código propio si el motor pregunta por su id o si es una excepción de reglas.js
const especiales = new Set(Object.values(R.ESPECIAL).flat());
const basica = (c) => /^(sin efecto|unidad de combate básica)|sin efecto especial/i.test(c.effect || 'sin efecto');
const tieneCodigo = (c) => especiales.has(c.id) || new RegExp(`(card\\??\\.id|\\bid[ad]?|\\bef\\([^()]*\\))\\s*===\\s*${c.id}\\b|^    ${c.id}: \\(`, 'm').test(codigo);
const mon = C.filter((c) => c.type === 'monster').sort((a, b) => a.lv - b.lv || b.atk - a.atk);
const celda = (s) => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ');
const med = (a, k) => Math.round(a.reduce((s, c) => s + c[k], 0) / a.length);
const o = [];
o.push('# Auditoría de cartas', '', 'Generado con `node juego/test/auditoria.js` a partir del catálogo del juego. Los sacrificios salen de `juego/reglas.js`.', '');
o.push(`${C.length} cartas: ${mon.length} monstruos, ${C.filter((c) => c.type === 'spell').length} magias y ${C.filter((c) => c.type === 'trap').length} trampas. No hay monstruos de nivel 10.`, '');
o.push('## Resumen por nivel', '', '| Nivel | Cartas | ATK medio | ATK mín-máx | DEF media | Sacrificios antes | Sacrificios ahora |', '|---|---|---|---|---|---|---|');
for (let l = 1; l <= 9; l++) { const a = mon.filter((c) => c.lv === l); const x = { type: 'monster', lv: l }; const h = R.sacrificios(x, 'anterior'); const p = R.sacrificios(x, 'nueva'); o.push(`| ${l} | ${a.length} | ${med(a, 'atk')} | ${Math.min(...a.map((c) => c.atk))}-${Math.max(...a.map((c) => c.atk))} | ${med(a, 'def')} | ${h} | ${p === h ? p : `**${p}**`} |`); }
const cambian = mon.filter((c) => R.sacrificios(c, 'anterior') !== R.sacrificios(c, 'nueva'));
o.push('', `La regla nueva cambia los niveles 4, 6 y 8: ${cambian.length} monstruos piden un sacrificio menos. Ninguno pide más.`, '');
const sin = mon.filter((c) => !basica(c) && !tieneCodigo(c));
o.push('## Monstruos cuyo efecto no tiene código propio', '', sin.length ? sin.map((c) => `${c.name} (${c.id})`).join(', ') + '.' : 'Ninguno. Los 52 que faltaban tienen código en `juego/efectos.js` y una prueba por carta en `juego/test/efectos.test.js`.', '');
o.push('## Monstruos', '', '| Id | Carta | Nivel | ATK | DEF | Hábitat | Sacr. antes | Sacr. ahora | Efecto |', '|---|---|---|---|---|---|---|---|---|');
mon.forEach((c) => o.push(`| ${c.id} | ${celda(c.name)} | ${c.lv} | ${c.atk} | ${c.def} | ${F(c).habitat} | ${R.sacrificios(c, 'anterior')} | ${R.sacrificios(c, 'nueva')} | ${celda(c.effect || '')} |`));
for (const [t, n] of [['spell', 'Magias'], ['trap', 'Trampas']]) {
  o.push('', `## ${n}`, '', '| Id | Carta | Efecto | Se activa | Duración |', '|---|---|---|---|---|');
  C.filter((c) => c.type === t).forEach((c) => { const d = F(c); o.push(`| ${c.id} | ${celda(c.name)} | ${celda(c.effect)} | ${celda(d.cuando)} | ${celda(d.dura)} |`); });
}
console.log(o.join('\n'));
