/*
 * Duel Arena Legends — IA táctica (v0.1)
 * Heurística voraz con evaluación de amenazas. Juega con la misma
 * información que un humano: no mira las cartas boca abajo del rival
 * (las estima por un valor medio).
 *   nivel 'normal'  : decisiones voraces con un 15 % de ruido.
 *   nivel 'dificil' : sin ruido, protege al líder y busca letal.
 */
(function (raiz) {
  'use strict';
  const M = (typeof module !== 'undefined' && module.exports) ? require('./motor.js') : raiz.DAL_MOTOR;
  const OCULTO_DEF = 1500;

  function valorPieza(p) { return p.tipo === 'lider' ? 0 : p.carta.coste * 300 + (p.carta.atk + p.carta.def) / 4; }
  const dist = (a, b) => Math.max(Math.abs(a.f - b.f), Math.abs(a.c - b.c));

  // Resultado esperado de un ataque (sin aplicar)
  function evaluarAtaque(e, j, f0, c0, f1, c1) {
    const at = e.tablero[f0][c0].pieza, df = e.tablero[f1][c1].pieza;
    const atk = M.atkEf(e, f0, c0);
    if (df.tipo === 'lider') {
      const extra = at.tipo === 'monstruo' && at.carta.claves.includes('asedio') ? 300 : 0;
      const dano = atk + extra;
      return dano >= e.jugadores[df.dueno].lp ? 1e6 : dano * 1.4;
    }
    const oculto = df.bocaAbajo;
    if (df.modo === 'atk' && !oculto) {
      const dv = M.atkEf(e, f1, c1);
      if (atk > dv) return valorPieza(df) + (atk - dv);
      if (atk === dv) return valorPieza(df) - (at.tipo === 'monstruo' ? valorPieza(at) : 0);
      return -((at.tipo === 'monstruo' ? valorPieza(at) : 0) + (dv - atk) * 1.5);
    }
    const dv = oculto ? OCULTO_DEF : M.defEf(e, f1, c1);
    if (atk > dv) return valorPieza(df) * (oculto ? 0.7 : 1) + (at.tipo === 'monstruo' && at.carta.claves.includes('perforante') ? atk - dv : 0);
    return -(dv - atk) * 1.2 - (e.reglas.reboteDestruyeAtacante && at.tipo === 'monstruo' ? valorPieza(at) : 0) + (e.reglas.desgaste ? 120 : 0);
  }

  // Amenaza sobre una casilla: el mayor ATK enemigo que podría alcanzarla
  function amenaza(e, j, f, c) {
    let m = 0;
    for (const { f: g, c: h, p } of M.monstruos(e, 1 - j)) {
      if (p.bocaAbajo) continue;
      const alcance = p.carta.claves.includes('veloz') ? 2 : 1;
      const d = p.carta.claves.includes('volador') ? dist({ f, c }, { f: g, c: h }) : Math.abs(f - g) + Math.abs(c - h);
      if (d <= alcance + 1) m = Math.max(m, M.atkEf(e, g, h));
    }
    return m;
  }

  function mejorInvocacion(e, j, rng, nivel) {
    const p = e.jugadores[j];
    if (p.invoco) return null;
    const celdas = M.casillasInvocacion(e, j);
    if (!celdas.length) return null;
    const lr = e.jugadores[1 - j].lider;
    let mejor = null;
    p.mano.forEach((carta, i) => {
      if (carta.clase !== 'monstruo' || carta.coste > p.esencia) return;
      for (const v of celdas) {
        e.tablero[v.f][v.c].pieza = { tipo: 'monstruo', dueno: j, carta, desgaste: 0, bonusTemp: 0 };
        const atk = M.atkEf(e, v.f, v.c), def = M.defEf(e, v.f, v.c);
        e.tablero[v.f][v.c].pieza = null;
        const amz = amenaza(e, j, v.f, v.c);
        const defensivo = def > atk + 200 || (amz > atk && def > amz);
        let s = Math.max(atk, def) + carta.coste * 120 - dist(v, lr) * 40;
        if (carta.claves.includes('guardian') && e.jugadores[j].lp < 2200) s += 600;
        if (rng() < (nivel === 'dificil' ? 0 : 0.15)) s *= 0.7;
        const bocaAbajo = defensivo && nivel === 'dificil' && !carta.claves.includes('guardian') && !carta.claves.includes('aura');
        const cand = { i, f: v.f, c: v.c, s, modo: defensivo ? 'def' : 'atk', bocaAbajo };
        if (!mejor || cand.s > mejor.s) mejor = cand;
      }
    });
    // Guardar esencia para una carta cara si la mano solo ofrece relleno
    if (mejor && nivel === 'dificil') {
      const cara = p.mano.some((c) => c.clase === 'monstruo' && c.coste > p.esencia && c.coste <= p.esencia + e.reglas.esenciaPorTurno && c.coste >= 6);
      if (cara && p.mano[mejor.i].coste <= 2 && M.monstruos(e, j).length >= 2) return null;
    }
    return mejor;
  }

  function usarMagias(e, j, rng, nivel) {
    const p = e.jugadores[j], r = e.jugadores[1 - j];
    let usado = true, vueltas = 0;
    while (usado && vueltas++ < 6 && !e.fin) {
      usado = false;
      for (let i = 0; i < p.mano.length && !usado; i++) {
        const c = p.mano[i];
        if (c.clase === 'monstruo' || c.coste > p.esencia) continue;
        const reservar = !p.invoco && p.mano.some((m) => m.clase === 'monstruo' && m.coste <= p.esencia && m.coste > p.esencia - c.coste);
        const intentar = (ob) => { const res = M.lanzar(e, i, ob); if (res.ok) usado = true; };
        switch (c.clave) {
          case 'chispa': case 'rayo':
            if (c.dano >= r.lp || (!reservar && (e.turno > 10 || rng() < 0.3))) intentar();
            break;
          case 'balsamo': if (p.lp <= 2400) intentar(); break;
          case 'destierro': {
            const obj = M.monstruos(e, 1 - j).filter((x) => !x.p.bocaAbajo && x.p.carta.nivel <= 5).sort((a, b) => b.p.carta.atk - a.p.carta.atk)[0];
            if (obj && obj.p.carta.atk >= 1700) intentar({ f: obj.f, c: obj.c });
            break;
          }
          case 'grieta': {
            const obj = M.monstruos(e, 1 - j).filter((x) => x.p.modo === 'def' && !x.p.bocaAbajo).sort((a, b) => M.defEf(e, b.f, b.c) - M.defEf(e, a.f, a.c))[0];
            if (obj && M.defEf(e, obj.f, obj.c) >= 1600) intentar({ f: obj.f, c: obj.c });
            break;
          }
          case 'furia': {
            for (const { f, c: cc, p: q } of M.monstruos(e, j)) {
              if (usado) break;
              for (const d of M.destinos(e, f, cc).filter((x) => x.ataque)) {
                q.bonusTemp += 600; const con = evaluarAtaque(e, j, f, cc, d.f, d.c); q.bonusTemp -= 600;
                if (con > 0 && evaluarAtaque(e, j, f, cc, d.f, d.c) <= 0) { intentar({ f, c: cc }); break; }
              }
            }
            break;
          }
          case 'cepo': case 'fango': {
            const cel = M.casillasInvocacion(e, j).filter((v) => !e.tablero[v.f][v.c].trampa)
              .sort((a, b) => dist(a, r.lider) - dist(b, r.lider))[0];
            if (cel && !reservar && (p.invoco || p.esencia >= 4)) intentar(cel);
            break;
          }
          case 'muro': case 'espejo':
            if (!reservar && p.trampas.length < e.reglas.trampasMax) intentar();
            break;
          case 'vision': if (p.mano.length <= 3) intentar(); break;
          case 'revelacion': if (M.monstruos(e, 1 - j).some((x) => x.p.bocaAbajo)) intentar(); break;
          default: break;
        }
      }
    }
  }

  function moverPiezas(e, j, rng, nivel) {
    const lr = e.jugadores[1 - j].lider, lp = e.jugadores[j].lider;
    const orden = M.monstruos(e, j).sort((a, b) => M.atkEf(e, b.f, b.c) - M.atkEf(e, a.f, a.c));
    for (const { f, c, p } of orden) {
      if (e.fin) return;
      let pos = { f, c };
      for (let paso = 0; paso < 2 && !e.fin; paso++) {
        if (e.tablero[pos.f][pos.c].pieza !== p) break;
        const ops = M.destinos(e, pos.f, pos.c);
        if (!ops.length) {
          // monstruo en defensa sin objetivos: pasar a ataque si es seguro
          if (!p.actuo && p.modo === 'def' && M.atkEf(e, pos.f, pos.c) >= amenaza(e, j, pos.f, pos.c) && M.atkEf(e, pos.f, pos.c) > M.defEf(e, pos.f, pos.c) - 400) M.cambiarModo(e, pos.f, pos.c);
          break;
        }
        let mejor = null;
        for (const d of ops) {
          let s;
          if (d.ataque) s = evaluarAtaque(e, j, pos.f, pos.c, d.f, d.c);
          else {
            const atk = p.carta.atk + M.modTerreno(e, p.carta, d.f, d.c);
            const amz = amenaza(e, j, d.f, d.c);
            const esDef = p.modo === 'def' || p.carta.rol === 'defensivo' || p.carta.claves.includes('guardian');
            const objetivo = esDef ? lp : lr;
            s = (dist(pos, objetivo) - dist(d, objetivo)) * (esDef ? 60 : 140) + M.modTerreno(e, p.carta, d.f, d.c) * 0.3;
            if (amz > atk) s -= (amz - atk) * 0.4;
            if (esDef && dist(d, lp) <= 1) s += 80;
          }
          if (nivel !== 'dificil') s += (rng() - 0.5) * 120;
          if (!mejor || s > mejor.s) mejor = Object.assign({ s }, d);
        }
        if (!mejor || mejor.s <= 0) {
          if (!p.actuo && p.modo === 'atk' && p.carta.rol === 'defensivo' && amenaza(e, j, pos.f, pos.c) > M.atkEf(e, pos.f, pos.c)) M.cambiarModo(e, pos.f, pos.c);
          break;
        }
        M.mover(e, pos.f, pos.c, mejor.f, mejor.c);
        if (mejor.ataque) break;
        pos = { f: mejor.f, c: mejor.c };
      }
    }
  }

  function moverLider(e, j) {
    const l = e.jugadores[j].lider;
    const ops = M.destinos(e, l.f, l.c);
    if (!ops.length) return;
    const lr = e.jugadores[1 - j].lider;
    let mejor = null;
    const libres = (f, c) => M.vecinos(e, f, c, true).filter((v) => !e.tablero[v.f][v.c].pieza).length;
    for (const d of ops) {
      let s;
      if (d.ataque) s = evaluarAtaque(e, j, l.f, l.c, d.f, d.c) - 400;
      else s = -amenaza(e, j, d.f, d.c) * 0.8 + libres(d.f, d.c) * 40 - Math.abs(dist(d, lr) - 4) * 30;
      if (!mejor || s > mejor.s) mejor = Object.assign({ s }, d);
    }
    const actual = -amenaza(e, j, l.f, l.c) * 0.8 + libres(l.f, l.c) * 40 - Math.abs(dist(l, lr) - 4) * 30;
    if (mejor && mejor.s > actual + 20) M.mover(e, l.f, l.c, mejor.f, mejor.c);
  }

  function jugarTurno(e, opciones) {
    const o = Object.assign({ nivel: 'normal' }, opciones || {});
    const j = e.activo, rng = e.rng;
    if (e.fin) return;
    moverLider(e, j);
    usarMagias(e, j, rng, o.nivel);
    moverPiezas(e, j, rng, o.nivel);
    const inv = mejorInvocacion(e, j, rng, o.nivel);
    if (inv && !e.fin) M.invocar(e, inv.i, inv.f, inv.c, { modo: inv.modo, bocaAbajo: inv.bocaAbajo });
    usarMagias(e, j, rng, o.nivel);
    if (!e.fin) M.terminarTurno(e);
  }

  const API = { jugarTurno, evaluarAtaque, amenaza };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.DAL_IA = API;
})(typeof window !== 'undefined' ? window : globalThis);
