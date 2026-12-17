#!/usr/bin/env node
/*
 * Simulador de partidas IA contra IA.
 *   node tactico/simular.js [--partidas N] [--semilla S] [--json salida.json]
 * Ejecuta varios escenarios (reglas nuevas vs. legado, catálogo nuevo vs.
 * estadísticas del catálogo actual del juego) y mide duración, destrucciones,
 * rebotes, estancamiento, ventaja del primer jugador y tasa de victoria por mazo.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const CAT = require('./catalogo.js');
const M = require('./motor.js');
const IA = require('./ia.js');

// ── Catálogo "legado": estadísticas reales de los monstruos de index.html ─
// Solo ATK/DEF/nivel/tipo; los efectos únicos por id NO se modelan (ver informe).
const MAPA_TIPOS = { warrior: 'guerrero', beast: 'bestia', dragon: 'dragon', zombie: 'espectro', machine: 'automata',
  rock: 'automata', aqua: 'marino', spellcaster: 'arcano', fiend: 'demonio', winged: 'alado' };
function catalogoLegado() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const a = html.indexOf('const CARDS = [');
  const fin = html.indexOf('\n];', a);
  // eslint-disable-next-line no-new-func
  const cards = new Function('return ' + html.slice(a + 14, fin + 2))();
  return cards.filter((c) => c.type === 'monster').map((c) => ({
    id: 'L' + c.id, clase: 'monstruo', nombre: 'legado#' + c.id, tipo: MAPA_TIPOS[c.monType] || 'guerrero',
    nivel: c.lv, rol: c.def > c.atk ? 'defensivo' : 'ofensivo', claves: [], atk: c.atk, def: c.def, coste: c.lv,
  }));
}

function mazosPara(catalogo) {
  const r = {};
  for (const [id, m] of Object.entries(CAT.MAZOS)) r[id] = CAT.construirMazo(m.tipos, catalogo);
  return r;
}

function jugar(opciones) {
  const e = M.crearPartida(opciones);
  let guardia = 0;
  while (!e.fin && guardia++ < 500) IA.jugarTurno(e, { nivel: opciones.nivel || 'normal' });
  return e;
}

function escenario(nombre, cfg, partidas, semilla0) {
  const catalogo = cfg.legado ? catalogoLegado().concat(CAT.CARTAS.filter((c) => c.clase !== 'monstruo')) : CAT.CARTAS;
  const mazos = mazosPara(catalogo);
  const ids = Object.keys(mazos);
  const arenas = Object.keys(M.ARENAS);
  const r = { nombre, partidas: 0, turnos: [], destrucciones: 0, rebotes: 0, ataques: 0, causas: {}, primero: 0,
    decididas: 0, porMazo: {}, sinCambioMax: [], invocaciones: 0, danoTotal: 0 };
  for (const id of ids) r.porMazo[id] = { jugadas: 0, ganadas: 0 };
  for (let i = 0; i < partidas; i++) {
    const a = ids[i % ids.length], b = ids[Math.floor(i / ids.length) % ids.length];
    const e = jugar({ semilla: semilla0 + i, arena: arenas[i % arenas.length], mazos: [mazos[a], mazos[b]],
      catalogo, reglas: cfg.reglas, nivel: cfg.nivel });
    r.partidas++;
    r.turnos.push(e.fin ? e.fin.turno : 500);
    r.destrucciones += e.met.destrucciones; r.rebotes += e.met.rebotes; r.ataques += e.met.ataques;
    r.invocaciones += e.met.invocaciones; r.danoTotal += e.met.danoLider[0] + e.met.danoLider[1];
    r.sinCambioMax.push(e.met.maxTurnosSinCambio);
    const causa = e.fin ? e.fin.causa : 'guardia';
    r.causas[causa] = (r.causas[causa] || 0) + 1;
    if (a !== b) { r.porMazo[a].jugadas++; r.porMazo[b].jugadas++; }
    if (e.fin && e.fin.ganador !== null) {
      r.decididas++;
      if (e.fin.ganador === 0) r.primero++;
      if (a !== b) r.porMazo[e.fin.ganador === 0 ? a : b].ganadas++;
    }
  }
  const prom = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const ord = r.turnos.slice().sort((x, y) => x - y);
  return {
    escenario: nombre,
    partidas: r.partidas,
    turnosPromedio: +prom(r.turnos).toFixed(1),
    turnosMediana: ord[Math.floor(ord.length / 2)],
    destruccionesPorPartida: +(r.destrucciones / r.partidas).toFixed(2),
    ataquesPorPartida: +(r.ataques / r.partidas).toFixed(2),
    rebotesPorPartida: +(r.rebotes / r.partidas).toFixed(2),
    porcentajeRebote: +(100 * r.rebotes / Math.max(1, r.ataques)).toFixed(1),
    danoLiderPorPartida: Math.round(r.danoTotal / r.partidas),
    porcentajeLimite: +(100 * (r.causas.limite || 0) / r.partidas).toFixed(1),
    rachaSinCambioPromedio: +prom(r.sinCambioMax).toFixed(1),
    causas: r.causas,
    victoriaPrimerJugador: +(100 * r.primero / Math.max(1, r.decididas)).toFixed(1),
    victoriaPorMazo: Object.fromEntries(Object.entries(r.porMazo).map(([k, v]) => [k, v.jugadas ? +(100 * v.ganadas / v.jugadas).toFixed(1) : null])),
  };
}

const ESCENARIOS = [
  { nombre: 'A · reglas nuevas + catálogo nuevo (IA normal)', cfg: {} },
  { nombre: 'B · reglas nuevas + catálogo nuevo (IA difícil)', cfg: { nivel: 'dificil' } },
  { nombre: 'C · reglas legado + catálogo nuevo', cfg: { reglas: { reboteDestruyeAtacante: true, desgaste: 0 } } },
  { nombre: 'D · reglas nuevas + estadísticas del catálogo actual', cfg: { legado: true } },
  { nombre: 'E · reglas legado + estadísticas del catálogo actual', cfg: { legado: true, reglas: { reboteDestruyeAtacante: true, desgaste: 0 } } },
];

function ejecutar(partidas, semilla) {
  return ESCENARIOS.map((s) => escenario(s.nombre, s.cfg, partidas, semilla));
}

if (require.main === module) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const partidas = +arg('--partidas', 360), semilla = +arg('--semilla', 1000);
  const t0 = Date.now();
  const res = ejecutar(partidas, semilla);
  const salida = { generado: new Date().toISOString(), partidasPorEscenario: partidas, semilla, segundos: (Date.now() - t0) / 1000, resultados: res };
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(salida, null, 2));
  console.log(JSON.stringify(salida, null, 2));
}

module.exports = { ejecutar, escenario, catalogoLegado, jugar, ESCENARIOS };
