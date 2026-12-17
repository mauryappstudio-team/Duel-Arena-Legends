'use strict';
// Ejecutar: node --test tactico/test/
const test = require('node:test');
const assert = require('node:assert');
const CAT = require('../catalogo.js');
const M = require('../motor.js');
const IA = require('../ia.js');
const SIM = require('../simular.js');

const monstruos = CAT.CARTAS.filter((c) => c.clase === 'monstruo');

// Partida vacía controlada: sin monstruos en el campo, mazos de relleno.
function partidaLimpia(reglas) {
  const e = M.crearPartida({ semilla: 5, arena: 'plaza', reglas });
  for (const fila of e.tablero) for (const cel of fila) { cel.terreno = 'normal'; cel.trampa = null; }
  return e;
}
function poner(e, dueno, id, f, c, modo) {
  const carta = Object.assign({}, CAT.porId(id));
  e.tablero[f][c].pieza = { uid: 900 + f * 7 + c, tipo: 'monstruo', dueno, carta, modo: modo || 'atk', bocaAbajo: false,
    actuo: false, invocadoTurno: 0, desgaste: 0, bonusTemp: 0, inmovil: 0, movio: false };
  return e.tablero[f][c].pieza;
}

test('catálogo: ids únicos, 62 monstruos y 13 magias/trampas', () => {
  const ids = new Set(CAT.CARTAS.map((c) => c.id));
  assert.strictEqual(ids.size, CAT.CARTAS.length);
  assert.strictEqual(monstruos.length, 62);
  assert.strictEqual(CAT.CARTAS.length - monstruos.length, 13);
});

test('catálogo: todo tipo tiene al menos un terreno favorable (incluidos sombra y hielo)', () => {
  for (const t of CAT.TIPOS) assert.ok(Object.values(CAT.TERRENOS).some((x) => x.favorece.includes(t)), t);
  assert.ok(CAT.TERRENOS.hielo.favorece.length > 0 && CAT.TERRENOS.sombra.favorece.length > 0);
});

test('catálogo: presupuesto respetado y defensas acotadas (anti‑muro)', () => {
  for (const m of monstruos) {
    const total = CAT.presupuesto(m.nivel);
    const claves = m.claves.reduce((s, k) => s + CAT.PALABRAS_CLAVE[k].coste, 0);
    assert.ok(m.atk + m.def + claves <= total + 50, `${m.nombre} excede presupuesto`);
    assert.ok(m.def <= Math.round(total * 0.62 / 50) * 50, `${m.nombre} DEF sobre tope`);
    assert.ok(m.def <= m.atk + 1200, `${m.nombre} DEF > ATK+1200`);
  }
});

test('catálogo: ATK medio crece con el nivel', () => {
  const medio = (L) => { const x = monstruos.filter((m) => m.nivel === L); return x.reduce((s, m) => s + m.atk, 0) / x.length; };
  for (let L = 2; L <= 9; L++) assert.ok(medio(L) > medio(L - 1), 'nivel ' + L);
});

test('mazos: 30 cartas, curva 10/8/4 y coste dentro del tope', () => {
  for (const m of Object.values(CAT.MAZOS)) {
    assert.strictEqual(m.cartas.length, 30);
    const ms = m.cartas.map(CAT.porId).filter((c) => c.clase === 'monstruo');
    assert.strictEqual(ms.length, 22);
    assert.ok(ms.reduce((s, c) => s + c.coste, 0) <= CAT.COSTE_MAX_MAZO);
    assert.strictEqual(ms.filter((c) => c.nivel >= 7).length, 4, m.id);
  }
});

test('partida: tablero 7×7 simétrico y líderes en el centro de su fila', () => {
  const e = M.crearPartida({ semilla: 3, arena: 'glaciar' });
  assert.strictEqual(e.tablero.length, 7);
  for (let f = 0; f < 7; f++) for (let c = 0; c < 7; c++) assert.strictEqual(e.tablero[f][c].terreno, e.tablero[6 - f][6 - c].terreno);
  assert.deepStrictEqual(e.jugadores[0].lider, { f: 6, c: 3 });
  assert.deepStrictEqual(e.jugadores[1].lider, { f: 0, c: 3 });
});

test('invocación: solo junto al líder, una por turno y pagando Esencia', () => {
  const e = partidaLimpia();
  const p = e.jugadores[0];
  p.mano = [CAT.porId('m01'), CAT.porId('m01')]; p.esencia = 5;
  assert.strictEqual(M.invocar(e, 0, 3, 3).ok, false);
  assert.strictEqual(M.invocar(e, 0, 5, 3).ok, true);
  assert.strictEqual(p.esencia, 4);
  assert.strictEqual(M.invocar(e, 0, 5, 2).ok, false, 'segunda invocación');
});

test('combate ATK vs ATK: diferencia al líder perdedor', () => {
  const e = partidaLimpia();
  poner(e, 0, 'm07', 3, 3);              // Comandante del Alba
  const d = poner(e, 1, 'm01', 2, 3);    // Recluta
  const atk = M.atkEf(e, 3, 3), dv = M.atkEf(e, 2, 3);
  assert.ok(M.mover(e, 3, 3, 2, 3).ok);
  assert.strictEqual(e.jugadores[1].lp, 4000 - (atk - dv));
  assert.notStrictEqual(e.tablero[2][3].pieza, d);
});

test('rebote contra DEF: el atacante sobrevive y el defensor sufre desgaste (regla nueva)', () => {
  const e = partidaLimpia();
  poner(e, 0, 'm01', 3, 3);
  const d = poner(e, 1, 'm32', 2, 3, 'def'); // Coloso de Vapor (robusto) → sin desgaste
  const d2 = poner(e, 1, 'm06', 3, 4, 'def'); // Paladín de Bronce (robusto)
  assert.ok(M.mover(e, 3, 3, 2, 3).ok);
  assert.ok(e.tablero[3][3].pieza, 'el atacante sigue vivo');
  assert.strictEqual(d.desgaste, 0, 'robusto no se desgasta');
  assert.ok(e.jugadores[0].lp < 4000);
  void d2;
  const e2 = partidaLimpia();
  poner(e2, 0, 'm01', 3, 3);
  const muro = poner(e2, 1, 'm11', 2, 3, 'def'); // Oso Musgoso, no robusto
  M.mover(e2, 3, 3, 2, 3);
  assert.strictEqual(muro.desgaste, 300);
});

test('rebote con reglas legado: el atacante se destruye', () => {
  const e = partidaLimpia({ reboteDestruyeAtacante: true, desgaste: 0 });
  poner(e, 0, 'm01', 3, 3);
  poner(e, 1, 'm11', 2, 3, 'def');
  M.mover(e, 3, 3, 2, 3);
  assert.strictEqual(e.tablero[3][3].pieza, null);
});

test('terreno: favorable +400, desfavorable −300, volador ignora la penalización', () => {
  const e = partidaLimpia();
  poner(e, 0, 'm57', 3, 3); // Duende de Escarcha (gélido)
  e.tablero[3][3].terreno = 'hielo';
  assert.strictEqual(M.modTerreno(e, e.tablero[3][3].pieza.carta, 3, 3), 400);
  e.tablero[3][3].terreno = 'volcan';
  assert.strictEqual(M.modTerreno(e, e.tablero[3][3].pieza.carta, 3, 3), -300);
  poner(e, 0, 'm51', 4, 4); // Gorrión (alado, volador)
  e.tablero[4][4].terreno = 'sombra';
  assert.strictEqual(M.modTerreno(e, e.tablero[4][4].pieza.carta, 4, 4), 0);
});

test('guardián junto al líder impide atacarlo', () => {
  const e = partidaLimpia();
  e.activo = 0;
  poner(e, 1, 'm03', 1, 3, 'def'); // Escudero Tenaz (guardián) junto al líder rival (0,3)
  poner(e, 0, 'm07', 1, 2);
  assert.ok(!M.destinos(e, 1, 2).some((d) => d.f === 0 && d.c === 3));
});

test('límite de turnos: decide por LP y registra la causa', () => {
  const e = partidaLimpia({ limiteTurnos: 2 });
  e.jugadores[1].lp = 3000;
  M.terminarTurno(e); M.terminarTurno(e);
  assert.deepStrictEqual([e.fin.ganador, e.fin.causa], [0, 'limite']);
});

test('reproducibilidad: misma semilla, misma partida', () => {
  const a = SIM.jugar({ semilla: 42, arena: 'abismo', mazos: ['brasa', 'mareas'] });
  const b = SIM.jugar({ semilla: 42, arena: 'abismo', mazos: ['brasa', 'mareas'] });
  assert.deepStrictEqual(a.fin, b.fin);
  assert.deepStrictEqual(a.met, b.met);
});

test('regresión de equilibrio (360 partidas): ningún mazo fuera de 30–70 % y pocas partidas al límite', () => {
  const r = SIM.escenario('reg', {}, 360, 2024);
  for (const [k, v] of Object.entries(r.victoriaPorMazo)) assert.ok(v >= 30 && v <= 70, `${k}: ${v}%`);
  assert.ok(r.porcentajeLimite <= 25, 'demasiadas partidas al límite: ' + r.porcentajeLimite);
  assert.ok(r.victoriaPrimerJugador >= 40 && r.victoriaPrimerJugador <= 60, 'ventaja de iniciativa ' + r.victoriaPrimerJugador);
  assert.ok(r.turnosPromedio >= 12 && r.turnosPromedio <= 36, 'duración ' + r.turnosPromedio);
});

test('IA: nunca deja la partida sin terminar', () => {
  for (let s = 1; s <= 20; s++) {
    const e = M.crearPartida({ semilla: s, arena: 'plaza', mazos: ['hierro', 'cielos'] });
    let g = 0; while (!e.fin && g++ < 200) IA.jugarTurno(e, { nivel: s % 2 ? 'normal' : 'dificil' });
    assert.ok(e.fin, 'semilla ' + s);
  }
});
