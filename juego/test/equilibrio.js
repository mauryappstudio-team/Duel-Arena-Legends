// Equilibrio entre reinos: reparte simular.js en procesos y resume cada
// enfrentamiento jugado desde los dos lados.
//   node juego/test/equilibrio.js [duelos por reino y semilla] [dificultad IA] [nivel del jugador] [semillas, p. ej. 0,20000]
// PROCESOS=3 limita los procesos a la vez. Las variables de simular.js (CAMBIO, SOLO…) también sirven.
const { execFile } = require('node:child_process');
const path = require('node:path');
const [, , n = '150', dif = 'medium', yo = 'hard', semillas = '0,20000'] = process.argv;
const TROZO = 30; // múltiplo de 3: cada reino se enfrenta lo mismo a los otros tres
const tareas = semillas.split(',').flatMap((s) => Array.from({ length: Math.ceil(n / TROZO) }, (_, i) => Number(s) + i * TROZO));
const cruces = {}; let errores = 0, sinFin = 0, empate = 0;
const una = (desde) => new Promise((ok, mal) => execFile(process.execPath, [path.join(__dirname, 'simular.js'), String(TROZO), dif, yo], { env: { ...process.env, DESDE: String(desde) }, maxBuffer: 1e8 }, (e, out) => {
  if (e) return mal(e);
  const r = JSON.parse(out); errores += r.nErrores; sinFin += r.sinFin; empate += r.empate;
  Object.entries(r.cruces).forEach(([k, [g, t]]) => { const c = cruces[k] = cruces[k] || [0, 0]; c[0] += g; c[1] += t; }); ok();
}));
(async () => {
  await Promise.all(Array.from({ length: Number(process.env.PROCESOS || 3) }, async () => { while (tareas.length) await una(tareas.shift()); }));
  const R = ['oceano', 'fuego', 'bosque', 'montana']; const pc = (g, t) => +(100 * g / t).toFixed(1);
  const total = {}; const matriz = {};
  const solo = process.env.SOLO && process.env.SOLO.slice(6);
  // El lado cuenta: se promedia la tasa como jugador y como rival
  R.forEach((a) => { let s = 0; matriz[a] = {}; R.filter((b) => b !== a && (!solo || a === solo)).forEach((b) => { const ida = cruces[`reino_${a}>reino_${b}`], vta = cruces[`reino_${b}>reino_${a}`]; const g = ida[0] + vta[1] - vta[0], t = ida[1] + vta[1]; matriz[a][b] = `${pc(g, t)} (${g}/${t}; jugador ${pc(ida[0], ida[1])}, rival ${pc(vta[1] - vta[0], vta[1])})`; s += pc(g, t) / 3; }); if (!solo || a === solo) total[a] = +s.toFixed(1); else delete matriz[a]; });
  const t = Object.values(cruces).reduce((x, c) => [x[0] + c[0], x[1] + c[1]], [0, 0]);
  console.log(JSON.stringify({ ia: dif, jugador: yo, duelos: t[1], ganaIA: pc(t[1] - t[0], t[1]), total, matriz, errores, sinFin, empate }, null, 1));
})();
