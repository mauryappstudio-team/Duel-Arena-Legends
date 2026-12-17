#!/usr/bin/env node
// Genera docs/CATALOGO.md a partir de catalogo.js (no editar el .md a mano).
'use strict';
const fs = require('fs'); const path = require('path');
const C = require('./catalogo.js');
const L = [];
L.push('# Catálogo táctico original v0.1 (generado)', '', 'Generado por `node tactico/generar-catalogo-md.js`. Todas las cartas y nombres son originales.', '');
L.push('## Reglas de diseño del catálogo', '',
  '- Presupuesto por nivel: `1000 + 450·nivel` puntos (ATK + DEF + coste de palabras clave). Coste de invocación = nivel en Esencia.',
  '- Cuota de ATK por rol: ' + Object.entries(C.CUOTA_ATK).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ') + '.',
  '- Anti-muro: DEF ≤ 62 % del presupuesto y DEF ≤ ATK + 1200. Ninguna carta de nivel bajo puede bloquear indefinidamente a una de nivel alto.',
  '- Curva de mazo obligatoria: 10 monstruos nivel 1–3, 8 de nivel 4–6, 4 de nivel 7–9, más 8 magias/trampas; coste total de monstruos ≤ ' + C.COSTE_MAX_MAZO + '.', '');
L.push('## Terrenos (bono +400 / penalización −300)', '', '| Terreno | Favorece | Penaliza |', '|---|---|---|');
for (const t of Object.values(C.TERRENOS)) L.push(`| ${t.nombre} | ${t.favorece.join(', ') || '—'} | ${t.penaliza.join(', ') || '—'} |`);
L.push('', '## Palabras clave', '', '| Clave | Coste en presupuesto | Efecto |', '|---|---|---|');
for (const [k, v] of Object.entries(C.PALABRAS_CLAVE)) L.push(`| ${k} | ${v.coste} | ${v.texto} |`);
L.push('', '## Monstruos', '', '| Id | Nombre | Tipo | Nv | Rol | ATK | DEF | Claves |', '|---|---|---|---|---|---|---|---|');
for (const m of C.CARTAS.filter((c) => c.clase === 'monstruo')) L.push(`| ${m.id} | ${m.nombre} | ${m.tipo} | ${m.nivel} | ${m.rol} | ${m.atk} | ${m.def} | ${m.claves.join(', ') || '—'} |`);
L.push('', '## Distribución ATK/DEF por nivel', '', '| Nivel | Cartas | ATK medio | ATK máx | DEF media | DEF máx | DEF > ATK |', '|---|---|---|---|---|---|---|');
for (let n = 1; n <= 9; n++) {
  const x = C.CARTAS.filter((c) => c.clase === 'monstruo' && c.nivel === n); if (!x.length) continue;
  const avg = (k) => Math.round(x.reduce((s, c) => s + c[k], 0) / x.length); const mx = (k) => Math.max(...x.map((c) => c[k]));
  L.push(`| ${n} | ${x.length} | ${avg('atk')} | ${mx('atk')} | ${avg('def')} | ${mx('def')} | ${x.filter((c) => c.def > c.atk).length} |`);
}
L.push('', '## Magias y trampas', '', '| Id | Nombre | Clase | Coste | Efecto |', '|---|---|---|---|---|');
for (const s of C.CARTAS.filter((c) => c.clase !== 'monstruo')) L.push(`| ${s.id} | ${s.nombre} | ${s.clase.replace('_', ' ')} | ${s.coste} | ${s.texto} |`);
L.push('', '## Mazos de prueba', '');
for (const m of Object.values(C.MAZOS)) L.push(`- **${m.nombre}** (${m.tipos.join(' + ')}): ` + m.cartas.map((id) => C.porId(id).nombre).join(', '));
fs.writeFileSync(path.join(__dirname, 'docs', 'CATALOGO.md'), L.join('\n') + '\n');
console.log('docs/CATALOGO.md escrito');
