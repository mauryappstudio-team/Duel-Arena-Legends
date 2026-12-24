// Prepara una entrega de prueba (ZIP y web) desde el último commit.
// Uso: node scripts/construir_pruebas.js <carpeta de salida> <versión>
// No modifica el código fuente: copia lo que está en git y activa el perfil de prueba.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const raiz = path.join(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: raiz, maxBuffer: 1 << 28 });

function construir(salida, version) {
  if (fs.existsSync(salida)) throw new Error(`La carpeta ya existe: ${salida}`);
  const commit = git('rev-parse', '--short', 'HEAD').toString().trim();
  const fecha = git('log', '-1', '--format=%cs').toString().trim();
  const archivos = git('ls-files', 'index.html', 'manifest.json', 'sw.js', 'icons', 'av', 'juego').toString().trim().split('\n').filter((f) => !/\/test\//.test(f) && !/\.md$/.test(f));
  for (const f of archivos) { const d = path.join(salida, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, git('show', `HEAD:${f}`)); }
  const cambia = (f, a, b) => { const p = path.join(salida, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) throw new Error(`No encuentro "${a}" en ${f}`); fs.writeFileSync(p, s.replace(a, b)); };
  cambia('juego/entorno.js', "{ pruebas: false, version: 'desarrollo', commit: '', fecha: '' }", JSON.stringify({ pruebas: true, version, commit, fecha }));
  cambia('index.html', '<link rel="manifest"', '<meta name="robots" content="noindex,nofollow">\n<link rel="manifest"');
  const sw = fs.readFileSync(path.join(salida, 'sw.js'), 'utf8').match(/const CACHE_NAME = '([^']+)'/)[1];
  cambia('sw.js', `'${sw}'`, `'${sw}-${commit}'`); // cada entrega renueva la caché del teléfono
  return { commit, fecha, version, archivos: archivos.length };
}
module.exports = { construir };
if (require.main === module) console.log(JSON.stringify(construir(path.resolve(process.argv[2]), process.argv[3] || 'prueba')));
