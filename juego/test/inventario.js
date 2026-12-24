// Inventario maestro y tablas del estudio de reinos, sacados del código.
//   node juego/test/inventario.js [ilustraciones-registro.json]
// Escribe docs/inventario-cartas.csv y docs/INVENTARIO-MAESTRO.md. El registro
// de la rutina de ilustraciones dice qué cartas ya tienen arte en su rama.
const fs = require('node:fs'); const path = require('node:path');
const { crear, raiz } = require('./arnes.js');
const R = require('../reinos.js'); const REG = require('../reglas.js');
const j = crear(); const C = JSON.parse(j.ej('JSON.stringify(CARDS)'));
const F = (c) => JSON.parse(j.ej(`JSON.stringify(DAL_FICHA.datos(CARDS.find(c=>c.id===${c.id})))`));
const arte = new Set(Object.keys(require('../../av/arte.js').REAL).map(Number));
if (process.argv[2]) Object.keys(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).cartas).forEach((i) => arte.add(Number(i)));
const LOS52 = require('./auditoria52.json');
const mon = C.filter((c) => c.type === 'monster');
const basica = (c) => c.type === 'monster' && /^(unidad de combate básica)|sin efecto especial/i.test(c.effect || 'sin efecto especial');

// Rareza propuesta: ordena por fuerza del efecto y rareza actual, sin mirar el
// nivel, y corta en 50/26/14/8/2 %. Es una propuesta: el juego usa la actual.
const base = { common: 0, rare: 10, epic: 20, legendary: 30 };
const orden = [...C].sort((a, b) => { const p = (c) => base[c.rarity] + (R.AVANZADAS.includes(c.id) ? 12 : 0) - (basica(c) ? 3 : 0); return p(b) - p(a) || a.id - b.id; });
const cortes = [['Legendaria', 0.02], ['Épica', 0.08], ['Rara', 0.14], ['Poco común', 0.26], ['Común', 1]].map(([n, k]) => [n, Math.round(k * C.length)]); const rareza = {};
{ let i = 0; cortes.forEach(([n, k]) => { for (let q = 0; q < k && i < orden.length; q++) rareza[orden[i++].id] = n; }); }

// Problemas que se ven comparando el catálogo consigo mismo o leyendo el efecto
const NOTA = {
  29: 'Limpia el campo rival y suma 500 de daño por monstruo; sin coste.', 30: 'Devuelve el mejor monstruo sin sacrificios.', 31: 'Un cuarto de los puntos de vida por una carta, sin respuesta.',
  34: 'Destruye al mejor rival y además daña; sin coste.', 39: 'El rival pierde un turno de invocación; dos seguidas bloquean el duelo.', 46: 'Niega y destruye a cualquiera.', 47: 'Devuelve todo el daño del combate.',
  121: 'La mitad de los puntos de vida en una carta.', 122: 'Hasta tres monstruos sin sacrificio.', 123: 'Da la vuelta a un duelo casi perdido.', 124: 'Anula todos los sacrificios hechos.', 141: 'Limpia el campo desde tres monstruos.',
  142: 'Anula y quita 500 puntos.', 182: 'Destruye al mejor rival por 1000 puntos propios.', 187: 'Un turno entero sin magias ni trampas rivales.', 200: 'Limpia el campo; condición muy difícil (rival con menos de 500).',
  159: 'Su efecto pide casillas de hielo y los tableros actuales no tienen: no llega a usarse.', 133: 'Dos cartas por una, sin coste: siempre conviene.', 157: 'El mayor ATK sin sacrificio y gana los empates.',
  84: 'Ataca con 3800 en el primer turno. Revisar antes de abrir Pradera.', 67: 'Hace daño directo ignorando la DEF, con 3500 de ATK.', 62: '+300 a todos los aliados, sin límite de copias en campo.', 167: 'Invoca un Lobo de la Estepa, de un hábitat reservado: vale como ficha.',
};
const problemas = (c) => {
  const l = NOTA[c.id] ? [NOTA[c.id]] : [];
  if (basica(c)) { const m = mon.filter((x) => x.lv === c.lv && !basica(x) && x.atk >= c.atk && x.def + 200 >= c.def); if (m.length) l.push(`Básica sin ventaja: ${m.slice(0, 2).map((x) => x.name).join(' y ')} ${m.length > 1 ? 'tienen' : 'tiene'} igual o más ATK y además efecto.`); }
  return l.join(' ');
};
const DISP = { lanzamiento: 'Lanzamiento', progresion: 'Progresión', reserva: 'Reservada' };
const CLASE = { universal: 'Universal', combinacion: 'De combinación', especializada: 'Especializada', monstruo: '' };
const filas = C.map((c) => {
  const d = F(c); const r = R.reinoDe(c); const di = R.disponibilidad(c);
  const barajas = R.REINOS.filter((x) => x.mazo[c.id] || x.reserva[c.id]).map((x) => x.nombre);
  return { Id: c.id, Nombre: c.name, Tipo: d.tipo, Nivel: c.lv || '', ATK: c.atk || '', DEF: c.def || '', 'Hábitat': c.type === 'monster' ? d.habitat : '', 'Reino o afinidad': r ? r.nombre : '', 'Barajas iniciales': barajas.join(' / '), 'Rareza actual': d.rareza, 'Rareza propuesta': rareza[c.id],
    Sacrificios: c.type === 'monster' ? REG.sacrificios(c, 'nueva') : '', Efecto: c.effect || '', 'Se activa': d.cuando || '', 'Duración': d.dura || '', Clase: CLASE[R.clase(c)], 'Código del efecto': basica(c) ? 'No necesita' : c.type !== 'monster' || LOS52.includes(c.id) || c.id > 200 ? 'Implementado, con prueba propia' : 'Implementado',
    'Ilustración': arte.has(c.id) ? 'Realista' : 'Boceto', Disponibilidad: DISP[di], 'Temporada o desbloqueo': di === 'reserva' ? `Al abrir ${d.habitat}` : di === 'progresion' ? 'Oro I o sobre premium' : 'Temporada 1', 'Posibles problemas': problemas(c), _c: c };
});
module.exports = { filas, C, mon, arte, basica, rareza, problemas };
if (require.main === module) {
  const col = Object.keys(filas[0]).filter((k) => k !== '_c');
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  fs.writeFileSync(path.join(raiz, 'docs', 'inventario-cartas.csv'), '\ufeff' + [col, ...filas.map((f) => col.map((k) => f[k]))].map((l) => l.map(q).join(';')).join('\r\n') + '\r\n');
  const T = (cab, l) => [`| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...l.map((x) => `| ${x.map((y) => String(y).replace(/\|/g, '/')).join(' | ')} |`), ''].join('\n');
  const o = ['# Inventario maestro de cartas', '', 'Generado con `node juego/test/inventario.js`. La versión con todas las columnas (efecto, activación y duración) está en `inventario-cartas.csv`, que se abre en Excel.', ''];
  const n = (f) => filas.filter(f).length;
  o.push(T(['', 'Monstruos', 'Magias', 'Trampas', 'Total'], ['Lanzamiento', 'Progresión', 'Reservada'].map((d) => [d, ...['Monstruo', 'Magia', 'Trampa'].map((t) => n((f) => f.Disponibilidad === d && f.Tipo === t)), n((f) => f.Disponibilidad === d)])));
  const cols = ['Id', 'Nombre', 'Nivel', 'ATK', 'DEF', 'Sacrificios', 'Rareza actual', 'Rareza propuesta', 'Ilustración', 'Disponibilidad'];
  Object.entries(R.HABITATS).forEach(([h, x]) => { const l = filas.filter((f) => f._c.habitat === h && f.Tipo === 'Monstruo').sort((a, b) => a.Nivel - b.Nivel || a.Id - b.Id); o.push(`## ${x.nombre}${x.activo ? '' : ' (reservado)'}: ${l.length} monstruos`, '', T(cols, l.map((f) => cols.map((k) => f[k])))); });
  const c2 = ['Id', 'Nombre', 'Clase', 'Reino o afinidad', 'Rareza actual', 'Rareza propuesta', 'Ilustración', 'Disponibilidad', 'Efecto'];
  for (const t of ['Magia', 'Trampa']) o.push(`## ${t}s`, '', T(c2, filas.filter((f) => f.Tipo === t).map((f) => c2.map((k) => f[k] || '—'))));
  fs.writeFileSync(path.join(raiz, 'docs', 'INVENTARIO-MAESTRO.md'), o.join('\n'));
  // Datos para el estudio
  const META = { 1: 2, 2: 4, 3: 4, 4: 5, 5: 3, 6: 3, 7: 2, 8: 1, 9: 1 }; let tf = 0, ts = 0;
  R.REINOS.forEach((r) => { const v = []; let f = 0, s = 0; for (let l = 1; l <= 9; l++) { const k = mon.filter((c) => c.habitat === r.habitat && c.lv === l).length; f += Math.max(0, META[l] - k); s += Math.max(0, k - META[l]); v.push(`${k}/${Math.max(0, META[l] - k)}`); } tf += f; ts += s; console.log(r.nombre, v.join(' '), 'faltan', f, 'sobran', s, 'neto', f - s); });
  console.log('total faltan', tf, 'sobran', ts);
  const cl = (t, k) => filas.filter((f) => f._c.type === t && R.clase(f._c) === k).length; console.log('magias', cl('spell', 'universal'), cl('spell', 'combinacion'), cl('spell', 'especializada'), 'trampas', cl('trap', 'universal'), cl('trap', 'combinacion'));
  console.log('disp', JSON.stringify(filas.reduce((a, f) => { const k = f.Disponibilidad + '/' + f.Tipo; a[k] = (a[k] || 0) + 1; return a; }, {})));
  const en = filas.filter((f) => f['Barajas iniciales']); console.log('en barajas', en.length, 'sin arte', en.filter((f) => f['Ilustración'] === 'Boceto').length, '| lanzamiento sin arte', filas.filter((f) => f.Disponibilidad === 'Lanzamiento' && f['Ilustración'] === 'Boceto').length, '| arte total', arte.size, 'de reservadas', filas.filter((f) => f.Disponibilidad === 'Reservada' && f['Ilustración'] === 'Realista').length);
  filas.filter((f) => f['Posibles problemas'] && !R.AVANZADAS.includes(f.Id)).forEach((f) => console.log(f.Id, f.Nombre, '|', f.Disponibilidad, '|', f['Posibles problemas']));
  // Cola de ilustraciones: barajas iniciales, resto del lanzamiento y avanzadas. Lo reservado no entra.
  const usos = (c) => R.REINOS.reduce((a, r) => a + (r.mazo[c.id] ? 3 + r.mazo[c.id] : r.reserva[c.id] ? 1 : 0), 0);
  const cola = C.filter((c) => R.disponibilidad(c) !== 'reserva').map((c) => ({ c, u: usos(c) })).map((x) => ({ ...x, g: x.u ? (x.c.type === 'monster' ? 0 : 1) : R.disponibilidad(x.c) === 'progresion' ? 4 : x.c.type === 'monster' ? 2 : 3 })).sort((a, b) => a.g - b.g || b.u - a.u || a.c.id - b.c.id);
  fs.writeFileSync(path.join(raiz, 'docs', 'cola-ilustraciones.json'), JSON.stringify({ nota: 'Orden para la rutina diaria. Generado por juego/test/inventario.js; las cartas reservadas no entran.', orden: cola.map((x) => x.c.id) }) + '\n');
  const pend = cola.filter((x) => !arte.has(x.c.id)); console.log('cola pendiente', pend.length, [0, 1, 2, 3, 4].map((g) => pend.filter((x) => x.g === g).length).join('/'), pend.slice(0, 12).map((x) => x.c.name).join(', '));
}
