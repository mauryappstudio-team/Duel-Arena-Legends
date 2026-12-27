// Dificultad de la campaña: % de duelos que gana cada rival contra las cuatro
// barajas iniciales, manejadas siempre por la misma lógica (juego/test/simular.js).
//   node juego/test/campana-dificultad.js [duelos por nivel, múltiplo de 4] [nivel del jugador] [semilla]
// PROCESOS=3 limita los procesos a la vez. MUNDOS=1,2 mide solo esos territorios.
const { execFile } = require('node:child_process');
const path = require('node:path');
const [, , n = '80', yo = 'hard', semilla = '500000'] = process.argv;
const mundos = (process.env.MUNDOS || '1,2,3,4,5,6,7,8,9,10').split(',').map((x) => x - 1);
const POR_TANDA = 5; // duelos de cada nivel con cada baraja en un proceso
const niveles = {}; let errores = 0, sinFin = 0, turnos = 0, duelos = 0; const fallas = new Set();
const tareas = mundos.flatMap((m) => Array.from({ length: Math.ceil(n / 4 / POR_TANDA) }, (_, i) => ({ m, desde: Number(semilla) + m * 10000 + i * POR_TANDA * 5 })));
const una = ({ m, desde }) => new Promise((ok, mal) => execFile(process.execPath, [path.join(__dirname, 'simular.js'), String(POR_TANDA * 5), 'hard', yo],
  { env: { ...process.env, NIVELES: [0, 1, 2, 3, 4].map((i) => m * 5 + i).join(','), DESDE: String(desde) }, maxBuffer: 1e8 }, (e, out) => {
    if (e) return mal(e);
    const r = JSON.parse(out); errores += r.nErrores; r.errores.forEach((x) => fallas.add(x)); sinFin += r.sinFin; turnos += r.turnos * r.duelos; duelos += r.duelos;
    Object.entries(r.cruces).forEach(([k, [g, t]]) => { const id = k.split('>')[1]; const c = niveles[id] = niveles[id] || [0, 0]; c[0] += t - g; c[1] += t; }); return ok();
  }));
(async () => {
  await Promise.all(Array.from({ length: Number(process.env.PROCESOS || 3) }, async () => { while (tareas.length) await una(tareas.shift()); }));
  const pc = (l) => { const s = l.reduce((a, c) => [a[0] + c[0], a[1] + c[1]], [0, 0]); return +(100 * s[0] / s[1]).toFixed(1); };
  mundos.forEach((m) => { const l = [0, 1, 2, 3, 4].map((i) => niveles[m * 5 + i]); console.log(`Territorio ${String(m + 1).padStart(2)}  ${String(pc(l)).padStart(5)} %   niveles: ${l.map((c) => pc([c])).join(' · ')}`); });
  console.log(JSON.stringify({ jugador: yo, duelos, porNivel: niveles[mundos[0] * 5][1], turnos: +(turnos / duelos).toFixed(1), errores, sinFin, fallas: [...fallas].slice(0, 4) }));
})();
