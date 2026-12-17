/*
 * Duel Arena Legends — motor táctico puro (v0.1)
 *
 * Sin DOM, sin aleatoriedad global: todo el azar sale de un generador con
 * semilla, así las partidas y simulaciones son reproducibles.
 * Reglas resumidas en docs/REGLAS.md. Navegador: window.DAL_MOTOR. Node: require.
 */
(function (raiz) {
  'use strict';
  const CAT = (typeof module !== 'undefined' && module.exports) ? require('./catalogo.js') : raiz.DAL_CATALOGO;

  const REGLAS_BASE = {
    tamano: 7,
    lpInicial: 4000,
    manoInicial: 5,
    manoMax: 7,
    esenciaInicial: 3,
    esenciaPorTurno: 3,
    esenciaMax: 10,
    bonoTerreno: 400,
    penaTerreno: 300,
    // Anti‑estancamiento (desactivables para comparar con reglas "legado")
    reboteDestruyeAtacante: false, // legado: true (atacar a una DEF mayor destruye al atacante)
    desgaste: 300,                 // DEF perdida al bloquear un ataque (0 = sin desgaste)
    limiteTurnos: 40,              // turnos totales (de ambos jugadores); luego gana quien tenga más LP
    ataqueLider: 0,                // como en los tácticos de referencia, el líder no ataca (>0 lo habilita)
    primerJugadorRoba: false,
    esenciaExtraSegundo: 1,        // compensa al jugador que empieza segundo
    trampasMax: 2,
  };

  // ── Azar reproducible ────────────────────────────────────────────
  function crearRng(semilla) {
    let a = (semilla >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function barajar(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ── Tableros ─────────────────────────────────────────────────────
  // Arena: terreno dominante (~40 %) + mezcla. Las filas de inicio (0 y 6)
  // se generan simétricas para no dar ventaja de posición a ningún jugador.
  const ARENAS = {
    plaza:   { nombre: 'Plaza de Armas',    dominante: null,      mezcla: ['normal', 'pradera', 'bosque', 'montana', 'mar', 'sombra', 'volcan', 'roca', 'hielo'] },
    bosque:  { nombre: 'Bosque Ancestral',  dominante: 'bosque',  mezcla: ['pradera', 'normal', 'roca', 'mar'] },
    volcan:  { nombre: 'Cráter Ígneo',      dominante: 'volcan',  mezcla: ['roca', 'montana', 'sombra', 'normal'] },
    abismo:  { nombre: 'Abismo de Sombras', dominante: 'sombra',  mezcla: ['normal', 'roca', 'volcan', 'bosque'] },
    glaciar: { nombre: 'Glaciar Eterno',    dominante: 'hielo',   mezcla: ['mar', 'montana', 'normal', 'roca'] },
    cumbres: { nombre: 'Cumbres del Viento', dominante: 'montana', mezcla: ['pradera', 'roca', 'hielo', 'normal'] },
    llanura: { nombre: 'Llanura del Estandarte', dominante: 'pradera', mezcla: ['roca', 'bosque', 'normal', 'mar'] },
    cantera: { nombre: 'Cantera de Hierro', dominante: 'roca', mezcla: ['pradera', 'volcan', 'montana', 'normal'] },
  };

  function generarTablero(arenaId, rng, n) {
    const ar = ARENAS[arenaId] || ARENAS.plaza;
    const elegir = () => {
      if (ar.dominante && rng() < 0.4) return ar.dominante;
      return ar.mezcla[Math.floor(rng() * ar.mezcla.length)];
    };
    const t = [];
    for (let f = 0; f < n; f++) { t.push([]); for (let c = 0; c < n; c++) t[f].push({ terreno: 'normal', pieza: null, trampa: null }); }
    // mitad superior + fila central, espejada en la mitad inferior (simetría puntual)
    const mitad = Math.floor(n / 2);
    for (let f = 0; f <= mitad; f++) {
      for (let c = 0; c < n; c++) {
        if (f === mitad && c > mitad) continue;
        const ter = elegir();
        t[f][c].terreno = ter;
        t[n - 1 - f][n - 1 - c].terreno = ter;
      }
    }
    return t;
  }

  // ── Estado ───────────────────────────────────────────────────────
  let UID = 0;
  function nuevaPieza(tipo, dueno, carta, modo, bocaAbajo, turno) {
    return { uid: ++UID, tipo, dueno, carta: carta ? Object.assign({}, carta) : null, modo: modo || 'atk',
      bocaAbajo: !!bocaAbajo, actuo: false, invocadoTurno: turno || 0, desgaste: 0, bonusTemp: 0,
      inmovil: 0, movio: false };
  }

  function crearPartida(opciones) {
    const o = Object.assign({ semilla: 1, arena: 'plaza', mazos: ['vanguardia', 'brasa'], catalogo: null }, opciones || {});
    const reglas = Object.assign({}, REGLAS_BASE, o.reglas || {});
    const rng = crearRng(o.semilla);
    const catalogo = o.catalogo || CAT.CARTAS;
    const buscar = (id) => catalogo.find((c) => c.id === id) || CAT.porId(id);
    const n = reglas.tamano;
    const e = {
      reglas, rng, catalogo, turno: 1, activo: 0, fin: null,
      tablero: generarTablero(o.arena, rng, n), arena: o.arena,
      jugadores: [0, 1].map((j) => {
        const lista = Array.isArray(o.mazos[j]) ? o.mazos[j] : CAT.MAZOS[o.mazos[j]].cartas;
        const mazo = barajar(lista.map(buscar), rng);
        return { id: j, lp: reglas.lpInicial, mazo, mano: [], cementerio: [], esencia: reglas.esenciaInicial,
          invoco: false, movioLider: false, turnosJugados: 0, trampas: [], lider: null, mazoId: Array.isArray(o.mazos[j]) ? 'personalizado' : o.mazos[j] };
      }),
      met: { ataques: 0, destrucciones: 0, rebotes: 0, invocaciones: 0, magias: 0, trampas: 0,
        danoLider: [0, 0], turnosSinCambio: 0, maxTurnosSinCambio: 0 },
      log: [],
    };
    const centro = Math.floor(n / 2);
    e.jugadores[1].esencia += reglas.esenciaExtraSegundo;
    e.jugadores[0].lider = { f: n - 1, c: centro };
    e.jugadores[1].lider = { f: 0, c: centro };
    e.tablero[n - 1][centro].pieza = nuevaPieza('lider', 0);
    e.tablero[0][centro].pieza = nuevaPieza('lider', 1);
    for (const p of e.jugadores) for (let i = 0; i < reglas.manoInicial; i++) robar(e, p.id, true);
    iniciarTurno(e, true);
    return e;
  }

  // ── Utilidades ───────────────────────────────────────────────────
  const dentro = (e, f, c) => f >= 0 && c >= 0 && f < e.reglas.tamano && c < e.reglas.tamano;
  const celda = (e, f, c) => e.tablero[f][c];
  const rival = (j) => 1 - j;
  function registrar(e, txt) { e.log.push('T' + e.turno + ' · ' + txt); if (e.log.length > 400) e.log.shift(); }
  function vecinos(e, f, c, diagonal) {
    const d = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (diagonal) d.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    return d.map(([a, b]) => ({ f: f + a, c: c + b })).filter((p) => dentro(e, p.f, p.c));
  }
  function piezas(e, dueno) {
    const r = [];
    for (let f = 0; f < e.reglas.tamano; f++) for (let c = 0; c < e.reglas.tamano; c++) {
      const p = e.tablero[f][c].pieza;
      if (p && (dueno === undefined || p.dueno === dueno)) r.push({ f, c, p });
    }
    return r;
  }
  const monstruos = (e, dueno) => piezas(e, dueno).filter((x) => x.p.tipo === 'monstruo');

  function modTerreno(e, carta, f, c) {
    if (!carta || carta.clase !== 'monstruo') return 0;
    const t = CAT.TERRENOS[celda(e, f, c).terreno];
    if (t.favorece.includes(carta.tipo)) return e.reglas.bonoTerreno;
    if (t.penaliza.includes(carta.tipo) && !carta.claves.includes('volador')) return -e.reglas.penaTerreno;
    return 0;
  }
  function aura(e, pieza, f, c) {
    let s = 0;
    for (const v of vecinos(e, f, c, true)) {
      const q = celda(e, v.f, v.c).pieza;
      if (q && q !== pieza && q.tipo === 'monstruo' && q.dueno === pieza.dueno && !q.bocaAbajo && q.carta.claves.includes('aura')) s += 200;
    }
    return s;
  }
  function atkEf(e, f, c) {
    const p = celda(e, f, c).pieza;
    if (!p) return 0;
    if (p.tipo === 'lider') return e.reglas.ataqueLider;
    return Math.max(0, p.carta.atk + p.bonusTemp + aura(e, p, f, c) + modTerreno(e, p.carta, f, c));
  }
  function defEf(e, f, c) {
    const p = celda(e, f, c).pieza;
    if (!p || p.tipo === 'lider') return 0;
    return Math.max(0, p.carta.def - p.desgaste + modTerreno(e, p.carta, f, c));
  }

  // ── Turnos ───────────────────────────────────────────────────────
  function robar(e, j, inicial) {
    const p = e.jugadores[j];
    if (!p.mazo.length) {
      if (!inicial) terminar(e, rival(j), 'mazo');
      return false;
    }
    const carta = p.mazo.shift();
    if (p.mano.length >= e.reglas.manoMax) { p.cementerio.push(carta); return true; }
    p.mano.push(carta);
    return true;
  }

  function iniciarTurno(e, primero) {
    const j = e.activo;
    const p = e.jugadores[j];
    if (!(primero && !e.reglas.primerJugadorRoba)) robar(e, j);
    if (e.fin) return;
    // La Esencia crece desde el SEGUNDO turno propio de cada jugador (simetría).
    if (p.turnosJugados > 0) p.esencia = Math.min(e.reglas.esenciaMax, p.esencia + e.reglas.esenciaPorTurno);
    p.turnosJugados++;
    p.invoco = false; p.movioLider = false;
    for (const { p: q } of piezas(e, j)) {
      q.actuo = false; q.movio = false;
      if (q.inmovil > 0) { q.inmovil--; q.actuo = true; }
    }
    for (const { p: q } of monstruos(e, j)) {
      if (q.bocaAbajo || !q.carta.claves.includes('sanador')) continue;
      p.lp = Math.min(e.reglas.lpInicial, p.lp + 200);
    }
  }

  function terminarTurno(e) {
    if (e.fin) return;
    for (const { p } of piezas(e)) p.bonusTemp = 0;
    const lpAntes = e._lpTurno || [e.jugadores[0].lp, e.jugadores[1].lp, 0];
    const cambio = lpAntes[0] !== e.jugadores[0].lp || lpAntes[1] !== e.jugadores[1].lp || lpAntes[2] !== e.met.destrucciones;
    e.met.turnosSinCambio = cambio ? 0 : e.met.turnosSinCambio + 1;
    e.met.maxTurnosSinCambio = Math.max(e.met.maxTurnosSinCambio, e.met.turnosSinCambio);
    e._lpTurno = [e.jugadores[0].lp, e.jugadores[1].lp, e.met.destrucciones];
    if (e.turno >= e.reglas.limiteTurnos) {
      const [a, b] = e.jugadores;
      terminar(e, a.lp === b.lp ? null : (a.lp > b.lp ? 0 : 1), 'limite');
      return;
    }
    e.turno++;
    e.activo = rival(e.activo);
    iniciarTurno(e, false);
  }

  function terminar(e, ganador, causa) {
    if (e.fin) return;
    e.fin = { ganador, causa, turno: e.turno };
    registrar(e, 'Fin: ' + (ganador === null ? 'empate' : 'gana J' + (ganador + 1)) + ' por ' + causa);
  }

  function danarLider(e, j, cantidad, origen) {
    if (cantidad <= 0 || e.fin) return;
    e.jugadores[j].lp = Math.max(0, e.jugadores[j].lp - cantidad);
    e.met.danoLider[j] += cantidad;
    registrar(e, `Líder J${j + 1} recibe ${cantidad} (${origen})`);
    if (e.jugadores[j].lp <= 0) terminar(e, rival(j), 'lp');
  }

  function destruir(e, f, c, motivo) {
    const p = celda(e, f, c).pieza;
    if (!p || p.tipo !== 'monstruo') return;
    celda(e, f, c).pieza = null;
    e.jugadores[p.dueno].cementerio.push(p.carta);
    e.met.destrucciones++;
    registrar(e, `${p.carta.nombre} (J${p.dueno + 1}) destruido: ${motivo}`);
    if (motivo === 'combate' && p.carta.claves.includes('represalia')) danarLider(e, rival(p.dueno), 300, 'represalia');
  }

  // ── Acciones legales ─────────────────────────────────────────────
  function casillasInvocacion(e, j) {
    const l = e.jugadores[j].lider;
    return vecinos(e, l.f, l.c, true).filter((v) => !celda(e, v.f, v.c).pieza);
  }

  function liderProtegido(e, j) {
    const l = e.jugadores[j].lider;
    return vecinos(e, l.f, l.c, true).some((v) => {
      const q = celda(e, v.f, v.c).pieza;
      return q && q.tipo === 'monstruo' && q.dueno === j && !q.bocaAbajo && q.carta.claves.includes('guardian');
    });
  }

  // Movimientos y ataques de la pieza en (f,c). Devuelve [{f,c,ataque:bool}]
  function destinos(e, f, c) {
    const p = celda(e, f, c).pieza;
    if (!p || p.dueno !== e.activo || e.fin) return [];
    if (p.tipo === 'lider') {
      if (e.jugadores[p.dueno].movioLider) return [];
      const r = [];
      for (const v of vecinos(e, f, c, true)) {
        const q = celda(e, v.f, v.c).pieza;
        if (!q) r.push({ f: v.f, c: v.c, ataque: false });
        else if (q.dueno !== p.dueno && e.reglas.ataqueLider > 0 && !(q.tipo === 'lider' && liderProtegido(e, q.dueno))) r.push({ f: v.f, c: v.c, ataque: true });
      }
      return r;
    }
    if (p.actuo || p.inmovil > 0) return [];
    if (p.invocadoTurno === e.turno && !p.carta.claves.includes('carga')) return [];
    const r = [];
    const diag = p.carta.claves.includes('volador');
    const objetivoValido = (q) => q.dueno !== p.dueno && !(q.tipo === 'lider' && liderProtegido(e, q.dueno));
    for (const v of vecinos(e, f, c, diag)) {
      const q = celda(e, v.f, v.c).pieza;
      if (!q) { if (p.modo === 'atk' || !p.movio) r.push({ f: v.f, c: v.c, ataque: false }); }
      else if (objetivoValido(q) && p.modo === 'atk') r.push({ f: v.f, c: v.c, ataque: true });
    }
    if (p.carta.claves.includes('veloz')) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = { f: f + a, c: c + b }, d = { f: f + 2 * a, c: c + 2 * b };
        if (!dentro(e, d.f, d.c) || celda(e, m.f, m.c).pieza) continue;
        const q = celda(e, d.f, d.c).pieza;
        if (!q) r.push({ f: d.f, c: d.c, ataque: false });
        else if (objetivoValido(q) && p.modo === 'atk') r.push({ f: d.f, c: d.c, ataque: true });
      }
    }
    return r;
  }

  // ── Acciones ─────────────────────────────────────────────────────
  function error(msg) { return { ok: false, error: msg }; }

  function invocar(e, idxMano, f, c, opciones) {
    const j = e.activo, p = e.jugadores[j];
    const carta = p.mano[idxMano];
    const op = Object.assign({ modo: 'atk', bocaAbajo: false }, opciones || {});
    if (e.fin) return error('Partida terminada');
    if (!carta || carta.clase !== 'monstruo') return error('No es un monstruo');
    if (p.invoco) return error('Ya invocaste este turno');
    if (p.esencia < carta.coste) return error('Esencia insuficiente');
    if (!casillasInvocacion(e, j).some((v) => v.f === f && v.c === c)) return error('Debe ser una casilla libre junto a tu líder');
    if (monstruos(e, j).length >= 6) return error('Máximo 6 monstruos en el campo');
    p.mano.splice(idxMano, 1);
    p.esencia -= carta.coste; p.invoco = true;
    const pieza = nuevaPieza('monstruo', j, carta, op.bocaAbajo ? 'def' : op.modo, op.bocaAbajo, e.turno);
    celda(e, f, c).pieza = pieza;
    e.met.invocaciones++;
    registrar(e, `J${j + 1} invoca ${op.bocaAbajo ? 'una carta boca abajo' : carta.nombre}`);
    return { ok: true };
  }

  function cambiarModo(e, f, c) {
    const pz = celda(e, f, c).pieza;
    if (!pz || pz.tipo !== 'monstruo' || pz.dueno !== e.activo) return error('Pieza no válida');
    if (pz.actuo || pz.inmovil > 0) return error('Ya actuó');
    pz.modo = pz.modo === 'atk' ? 'def' : 'atk';
    pz.bocaAbajo = false; pz.actuo = true;
    return { ok: true };
  }

  function entrarCasilla(e, pz, f, c) {
    const cel = celda(e, f, c);
    if (!cel.trampa || cel.trampa.dueno === pz.dueno || pz.tipo !== 'monstruo') return;
    const t = cel.trampa; cel.trampa = null;
    e.met.trampas++;
    e.jugadores[t.dueno].cementerio.push(t.carta);
    if (t.carta.clave === 'cepo') {
      if (pz.carta.nivel <= 4) destruir(e, f, c, 'Cepo');
      else { pz.carta.atk = Math.max(0, pz.carta.atk - 500); registrar(e, `Cepo: ${pz.carta.nombre} −500 ATK`); }
    } else if (t.carta.clave === 'fango') {
      pz.inmovil = 2; registrar(e, `Fango inmoviliza a ${pz.carta.nombre}`);
    }
  }

  function mover(e, f0, c0, f1, c1) {
    if (e.fin) return error('Partida terminada');
    const op = destinos(e, f0, c0).find((d) => d.f === f1 && d.c === c1);
    if (!op) return error('Movimiento no permitido');
    if (op.ataque) return atacar(e, f0, c0, f1, c1);
    const pz = celda(e, f0, c0).pieza;
    celda(e, f0, c0).pieza = null;
    celda(e, f1, c1).pieza = pz;
    if (pz.tipo === 'lider') { e.jugadores[pz.dueno].lider = { f: f1, c: c1 }; e.jugadores[pz.dueno].movioLider = true; return { ok: true }; }
    pz.movio = true;
    // Mover consume la acción salvo que tras moverse quede un enemigo adyacente:
    // entonces puede atacar en el mismo turno (avance + golpe), como en los tácticos clásicos.
    pz.actuo = true;
    entrarCasilla(e, pz, f1, c1);
    if (celda(e, f1, c1).pieza === pz && pz.modo === 'atk') {
      const hay = vecinos(e, f1, c1, pz.carta.claves.includes('volador')).some((v) => {
        const q = celda(e, v.f, v.c).pieza; return q && q.dueno !== pz.dueno;
      });
      if (hay && (pz.carta.claves.includes('veloz') || pz.carta.claves.includes('carga'))) pz.actuo = false;
    }
    return { ok: true };
  }

  function atacar(e, f0, c0, f1, c1) {
    const at = celda(e, f0, c0).pieza, df = celda(e, f1, c1).pieza;
    const ja = at.dueno, jd = df.dueno;
    e.met.ataques++;
    if (at.tipo === 'lider') e.jugadores[ja].movioLider = true; else { at.actuo = true; at.bocaAbajo = false; }
    // Trampas reactivas del defensor
    const tr = e.jugadores[jd].trampas;
    if (df.tipo === 'lider' && at.tipo === 'monstruo') {
      const i = tr.findIndex((t) => t.clave === 'espejo');
      if (i >= 0) { const t = tr.splice(i, 1)[0]; e.jugadores[jd].cementerio.push(t); e.met.trampas++; registrar(e, 'Espejo Roto se activa'); destruir(e, f0, c0, 'Espejo Roto'); return { ok: true, trampa: 'espejo' }; }
    }
    if (df.tipo === 'monstruo') {
      const i = tr.findIndex((t) => t.clave === 'muro');
      if (i >= 0) { const t = tr.splice(i, 1)[0]; e.jugadores[jd].cementerio.push(t); e.met.trampas++; registrar(e, 'Muro Súbito cancela el ataque'); df.bocaAbajo = false; return { ok: true, trampa: 'muro' }; }
    }
    const atk = atkEf(e, f0, c0);
    // Ataque al líder
    if (df.tipo === 'lider') {
      const extra = at.tipo === 'monstruo' && at.carta.claves.includes('asedio') ? 300 : 0;
      danarLider(e, jd, atk + extra, 'ataque directo');
      return { ok: true };
    }
    const revelado = df.bocaAbajo; df.bocaAbajo = false;
    if (revelado) registrar(e, `Se revela ${df.carta.nombre}`);
    const avanzar = () => {
      if (at.tipo === 'lider') return; // el líder no avanza al golpear
      if (celda(e, f0, c0).pieza === at && !celda(e, f1, c1).pieza) {
        celda(e, f0, c0).pieza = null; celda(e, f1, c1).pieza = at; entrarCasilla(e, at, f1, c1);
      }
    };
    if (df.modo === 'atk') {
      const dv = atkEf(e, f1, c1);
      if (atk > dv) { destruir(e, f1, c1, 'combate'); danarLider(e, jd, atk - dv, 'combate'); avanzar(); }
      else if (atk < dv) {
        if (at.tipo === 'monstruo') destruir(e, f0, c0, 'combate');
        danarLider(e, ja, dv - atk, 'combate');
      } else { if (at.tipo === 'monstruo') destruir(e, f0, c0, 'combate'); destruir(e, f1, c1, 'combate'); }
    } else {
      const dv = defEf(e, f1, c1);
      if (atk > dv) {
        destruir(e, f1, c1, 'combate');
        if (at.tipo === 'monstruo' && at.carta.claves.includes('perforante')) danarLider(e, jd, atk - dv, 'perforante');
        avanzar();
      } else {
        e.met.rebotes++;
        if (!df.carta.claves.includes('robusto')) df.desgaste += e.reglas.desgaste;
        if (atk < dv) {
          if (e.reglas.reboteDestruyeAtacante && at.tipo === 'monstruo') destruir(e, f0, c0, 'combate');
          danarLider(e, ja, dv - atk, 'rebote');
        }
      }
    }
    return { ok: true };
  }

  function lanzar(e, idxMano, objetivo) {
    const j = e.activo, p = e.jugadores[j];
    const carta = p.mano[idxMano];
    if (e.fin) return error('Partida terminada');
    if (!carta || carta.clase === 'monstruo') return error('No es magia ni trampa');
    if (p.esencia < carta.coste) return error('Esencia insuficiente');
    const ob = objetivo || {};
    const pzObj = ob.f !== undefined ? celda(e, ob.f, ob.c).pieza : null;
    switch (carta.clave) {
      case 'destierro':
        if (!pzObj || pzObj.tipo !== 'monstruo' || pzObj.dueno === j || pzObj.carta.nivel > 5) return error('Objetivo no válido (monstruo rival nivel ≤5)');
        break;
      case 'grieta':
        if (!pzObj || pzObj.tipo !== 'monstruo' || pzObj.dueno === j) return error('Objetivo no válido');
        break;
      case 'furia':
        if (!pzObj || pzObj.tipo !== 'monstruo' || pzObj.dueno !== j) return error('Objetivo no válido');
        break;
      case 'terraformar':
        if (ob.f === undefined || !CAT.TERRENOS[ob.terreno] || (pzObj && pzObj.dueno !== j)) return error('Casilla o terreno no válido');
        break;
      case 'cepo': case 'fango':
        if (ob.f === undefined || pzObj || celda(e, ob.f, ob.c).trampa || !casillasInvocacion(e, j).some((v) => v.f === ob.f && v.c === ob.c)) return error('Casilla vacía junto a tu líder');
        break;
      case 'muro': case 'espejo':
        if (p.trampas.length >= e.reglas.trampasMax) return error('Máximo de trampas preparadas');
        break;
      default: break;
    }
    p.mano.splice(idxMano, 1); p.esencia -= carta.coste; e.met.magias++;
    registrar(e, `J${j + 1} usa ${carta.clase === 'magia' ? carta.nombre : 'una trampa'}`);
    switch (carta.clave) {
      case 'chispa': case 'rayo': danarLider(e, rival(j), carta.dano, carta.nombre); break;
      case 'balsamo': p.lp = Math.min(e.reglas.lpInicial, p.lp + carta.cura); break;
      case 'destierro': destruir(e, ob.f, ob.c, 'Destierro'); break;
      case 'grieta': pzObj.desgaste += 800; pzObj.bocaAbajo = false; break;
      case 'furia': pzObj.bonusTemp += 600; break;
      case 'terraformar': celda(e, ob.f, ob.c).terreno = ob.terreno; break;
      case 'vision': robar(e, j); robar(e, j); break;
      case 'revelacion':
        for (const { p: q } of monstruos(e, rival(j))) q.bocaAbajo = false;
        for (let f = 0; f < e.reglas.tamano; f++) for (let c = 0; c < e.reglas.tamano; c++) {
          const t = e.tablero[f][c].trampa; if (t && t.dueno !== j) { e.tablero[f][c].trampa = null; e.jugadores[t.dueno].cementerio.push(t.carta); }
        }
        break;
      case 'cepo': case 'fango': celda(e, ob.f, ob.c).trampa = { dueno: j, carta }; return { ok: true };
      case 'muro': case 'espejo': p.trampas.push(carta); return { ok: true };
      default: break;
    }
    if (carta.clase === 'magia') p.cementerio.push(carta);
    return { ok: true };
  }

  // ── Vista pública (lo que un jugador puede ver) ─────────────────
  function visible(e, j, f, c) {
    const p = celda(e, f, c).pieza;
    if (!p) return null;
    if (p.dueno === j || !p.bocaAbajo) return p;
    return { oculto: true, dueno: p.dueno, tipo: 'monstruo', modo: 'def' };
  }

  const API = { REGLAS_BASE, ARENAS, crearRng, barajar, crearPartida, terminarTurno, invocar, mover, cambiarModo, lanzar,
    destinos, casillasInvocacion, atkEf, defEf, modTerreno, piezas, monstruos, vecinos, liderProtegido, visible, rival };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.DAL_MOTOR = API;
})(typeof window !== 'undefined' ? window : globalThis);
