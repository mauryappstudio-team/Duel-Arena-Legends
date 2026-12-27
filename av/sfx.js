/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Efectos sonoros procedurales (capa audiovisual v0.3)
 *
 *  Síntesis Web Audio original en tiempo real (sin archivos externos ni
 *  librerías): ataque, defensa, invocación, destrucción, magia (con reverb),
 *  trampa, curación, daño al líder, apertura de sobre, victoria y derrota.
 *
 *  - Expone `window.DAL_SFX = { play(tipo, opciones), ... }` en navegador
 *    y `module.exports` en Node (para `node --test`).
 *  - Soporta volumen maestro, opción `muted` y degradación segura cuando
 *    no existe `AudioContext` (nunca lanza excepciones).
 *  - Los cuatro reinos y cada trampa tienen su propio sonido; lo que no lo
 *    tiene usa el genérico.
 *  - No modifica reglas, estadísticas ni `index.html`.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const EPS = 0.0001;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

  // Estado global del motor SFX
  const state = {
    volume: 0.7,
    muted: false,
    ctx: null,
  };

  // Cachés por AudioContext para no reasignar buffers en cada disparo (móvil)
  const noiseCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  const irCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  // ── Normalización y alias (español + claves del motor de index.html) ─
  const ALIASES = {
    ataque: 'ataque',
    attack: 'ataque',
    hit: 'ataque',

    defensa: 'defensa',
    defense: 'defensa',
    defend: 'defensa',
    shield: 'defensa',
    block: 'defensa',

    invocacion: 'invocacion',
    summon: 'invocacion',

    destruccion: 'destruccion',
    destroy: 'destruccion',
    explosion: 'destruccion',

    magia: 'magia',
    spell: 'magia',
    magic: 'magia',

    trampa: 'trampa',
    trap: 'trampa',

    curacion: 'curacion',
    heal: 'curacion',

    dano_lider: 'dano_lider',
    dano_al_lider: 'dano_lider',
    dano: 'dano_lider',
    damage: 'dano_lider',
    leader_damage: 'dano_lider',
    leaderdamage: 'dano_lider',

    apertura_sobre: 'apertura_sobre',
    apertura_de_sobre: 'apertura_sobre',
    sobre: 'apertura_sobre',
    pack: 'apertura_sobre',
    pack_open: 'apertura_sobre',
    packopen: 'apertura_sobre',

    victoria: 'victoria',
    victory: 'victoria',
    win: 'victoria',

    derrota: 'derrota',
    defeat: 'derrota',
    lose: 'derrota',
  };

  function normalizeKey(tipo) {
    if (typeof tipo !== 'string') return '';
    return tipo
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\s-]+/g, '_');
  }

  function resolveType(tipo) {
    return ALIASES[normalizeKey(tipo)] || null;
  }

  // ── Gestión segura de AudioContext y buffers ────────────────────────
  function getAudioContext(opts) {
    if (opts && (opts.ctx || opts.audioContext)) {
      return opts.ctx || opts.audioContext;
    }
    if (state.ctx && state.ctx.state !== 'closed') return state.ctx;
    state.ctx = null;
    const Ctor = (root && (root.AudioContext || root.webkitAudioContext))
      || (typeof AudioContext !== 'undefined' ? AudioContext : null)
      || (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
    if (typeof Ctor !== 'function') return null;
    try {
      state.ctx = new Ctor();
      return state.ctx;
    } catch (e) {
      return null;
    }
  }

  function getNoiseBuffer(ctx) {
    if (noiseCache && noiseCache.has(ctx)) return noiseCache.get(ctx);
    const sr = Math.max(8000, ctx.sampleRate || 44100);
    const len = Math.floor(sr * 1.2);
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    // Ruido determinista (xorshift32) para consistencia en pruebas y móvil
    let s = 0x6d2b79f5;
    for (let i = 0; i < len; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      ch[i] = ((s >>> 0) / 4294967296) * 2 - 1;
    }
    if (noiseCache) noiseCache.set(ctx, buf);
    return buf;
  }

  function getReverbIR(ctx) {
    if (irCache && irCache.has(ctx)) return irCache.get(ctx);
    const sr = Math.max(8000, ctx.sampleRate || 44100);
    const len = Math.floor(sr * 1.1);
    const buf = ctx.createBuffer(2, len, sr);
    let s = 0x1234abcd;
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        const decay = Math.pow(1 - i / len, 2.8);
        ch[i] = (((s >>> 0) / 4294967296) * 2 - 1) * decay;
      }
    }
    if (irCache) irCache.set(ctx, buf);
    return buf;
  }

  // ── Primitivas de síntesis ──────────────────────────────────────────
  function makeHelpers(ctx, master, pitch) {
    const p = pitch > 0 && Number.isFinite(pitch) ? pitch : 1;

    function tone(freq, t, dur, type, vol, opts = {}) {
      const d = Math.max(0.015, dur);
      const att = Math.min(opts.att || 0.008, d * 0.45);
      const peak = Math.max(EPS, vol);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(20, freq * p), t);
      if (opts.glideTo) {
        o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.glideTo * p), t + (opts.glideDur || d));
      }
      if (opts.steps) {
        for (const [f, at] of opts.steps) {
          o.frequency.exponentialRampToValueAtTime(Math.max(20, f * p), t + at);
        }
      }
      if (opts.detune && o.detune) o.detune.value = opts.detune;

      let tail = o;
      if (opts.filter) {
        const flt = ctx.createBiquadFilter();
        flt.type = opts.filter.type || 'lowpass';
        flt.frequency.setValueAtTime(Math.max(20, opts.filter.freq), t);
        if (opts.filter.to) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.to), t + (opts.filter.dur || d));
        }
        if (opts.filter.mid) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.mid[0]), t + opts.filter.mid[1]);
          if (opts.filter.end) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.end), t + d);
          }
        }
        if (opts.filter.q && flt.Q) flt.Q.value = opts.filter.q;
        tail.connect(flt);
        tail = flt;
      }

      g.gain.setValueAtTime(EPS, t);
      g.gain.exponentialRampToValueAtTime(peak, t + att);
      if (opts.hold && opts.hold > att && opts.hold < d) {
        g.gain.setValueAtTime(peak, t + opts.hold);
      }
      g.gain.exponentialRampToValueAtTime(EPS, t + d);

      tail.connect(g);
      g.connect(opts.dest || master);
      o.start(t);
      o.stop(t + d + 0.03);
      return o;
    }

    function noise(t, dur, vol, opts = {}) {
      const d = Math.max(0.02, dur);
      const att = Math.min(opts.att || 0.006, d * 0.45);
      const peak = Math.max(EPS, vol);
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const g = ctx.createGain();

      let tail = src;
      if (opts.filter) {
        const flt = ctx.createBiquadFilter();
        flt.type = opts.filter.type || 'bandpass';
        flt.frequency.setValueAtTime(Math.max(20, opts.filter.freq), t);
        if (opts.filter.mid) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.mid[0]), t + opts.filter.mid[1]);
          if (opts.filter.to) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.to), t + d);
          }
        } else if (opts.filter.to) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filter.to), t + d);
        }
        if (opts.filter.q && flt.Q) flt.Q.value = opts.filter.q;
        tail.connect(flt);
        tail = flt;
      }

      g.gain.setValueAtTime(EPS, t);
      g.gain.exponentialRampToValueAtTime(peak, t + att);
      g.gain.exponentialRampToValueAtTime(EPS, t + d);

      tail.connect(g);
      g.connect(opts.dest || master);
      src.start(t);
      src.stop(t + d + 0.03);
      return src;
    }

    // Bus de reverb real (ConvolverNode) con degradación a ecos/delay si no existe
    function makeReverbBus(t, wetAmount) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(1, t);
      send.connect(master); // señal seca

      if (typeof ctx.createConvolver === 'function') {
        const conv = ctx.createConvolver();
        conv.buffer = getReverbIR(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(5200, t);
        const wet = ctx.createGain();
        wet.gain.setValueAtTime(Math.max(EPS, wetAmount), t);
        send.connect(conv);
        conv.connect(lp);
        lp.connect(wet);
        wet.connect(master);
        return { bus: send, hasConvolver: true };
      }

      if (typeof ctx.createDelay === 'function') {
        [0.08, 0.17, 0.28].forEach((dt, idx) => {
          const del = ctx.createDelay(0.5);
          del.delayTime.setValueAtTime(dt, t);
          const wet = ctx.createGain();
          wet.gain.setValueAtTime(Math.max(EPS, wetAmount * Math.pow(0.55, idx)), t);
          send.connect(del);
          del.connect(wet);
          wet.connect(master);
        });
        return { bus: send, hasConvolver: false };
      }

      return { bus: send, hasConvolver: false };
    }

    return { tone, noise, makeReverbBus };
  }

  // ── Catálogo de los 11 efectos sonoros originales ─────────────────────
  const EFFECTS = {
    // 1. Ataque: whoosh cortante + impacto corporal + golpe metálico
    ataque(h, t) {
      // Whoosh ascendente hacia el impacto
      h.noise(t, 0.16, 0.34, {
        att: 0.055,
        filter: { type: 'bandpass', freq: 340, mid: [2600, 0.09], to: 850, q: 2.2 },
      });
      // Impacto de cuerpo (punch)
      h.tone(190, t + 0.07, 0.2, 'triangle', 0.42, { glideTo: 52, att: 0.004 });
      h.noise(t + 0.075, 0.09, 0.28, {
        att: 0.003,
        filter: { type: 'highpass', freq: 1800, to: 900, q: 1 },
      });
      // Parciales metálicos inarmónicos (choque de acero)
      [
        [980, 0.28, 0.18, 'triangle'],
        [1490, 0.34, 0.14, 'square'],
        [2280, 0.38, 0.1, 'sine'],
      ].forEach(([f, dur, vol, wave]) => {
        h.tone(f, t + 0.075, dur, wave, vol, {
          glideTo: f * 0.94,
          att: 0.003,
          filter: { type: 'bandpass', freq: f, q: 3.2 },
        });
      });
    },

    // 2. Defensa: escudo / clang grave resonante
    defensa(h, t) {
      // Golpe sordo del escudo
      h.tone(138, t, 0.24, 'sine', 0.45, { glideTo: 48, att: 0.004 });
      h.noise(t, 0.1, 0.24, {
        att: 0.003,
        filter: { type: 'lowpass', freq: 720, to: 200, q: 1.4 },
      });
      // Clang metálico grave (armónicos de bronce/hierro)
      [
        [215, 0.48, 0.26, 'triangle'],
        [342, 0.46, 0.2, 'sawtooth'],
        [528, 0.42, 0.13, 'triangle'],
        [795, 0.32, 0.08, 'sine'],
      ].forEach(([f, dur, vol, wave]) => {
        h.tone(f, t + 0.005, dur, wave, vol, {
          glideTo: f * 0.97,
          att: 0.004,
          filter: { type: 'lowpass', freq: 1650, to: 420, q: 2.2 },
        });
      });
    },

    // 3. Invocación: portal ascendente con brillo cristalino
    invocacion(h, t) {
      // Portal ascendente con doble oscilador desafinado y filtro resonante
      h.tone(110, t, 0.62, 'sawtooth', 0.2, {
        glideTo: 440,
        att: 0.08,
        filter: { type: 'lowpass', freq: 260, to: 3800, q: 4.5 },
      });
      h.tone(111.5, t, 0.62, 'sawtooth', 0.16, {
        glideTo: 444,
        detune: 9,
        att: 0.08,
        filter: { type: 'lowpass', freq: 300, to: 4200, q: 3.8 },
      });
      // Remolino de energía del portal
      h.noise(t, 0.52, 0.18, {
        att: 0.12,
        filter: { type: 'bandpass', freq: 380, to: 2900, q: 2.5 },
      });
      // Brillo cristalino ascendente (acorde A mayor agudo)
      [81, 85, 88, 93].forEach((midi, i) => {
        h.tone(mtof(midi), t + 0.26 + i * 0.05, 0.48, 'triangle', 0.14, { att: 0.015 });
        h.tone(mtof(midi + 12), t + 0.28 + i * 0.05, 0.38, 'sine', 0.07, { att: 0.02 });
      });
    },

    // 4. Destrucción: explosión grave con cola de ruido y escombros
    destruccion(h, t) {
      // Impacto subgrave
      h.tone(165, t, 0.42, 'sine', 0.52, { glideTo: 30, att: 0.004 });
      h.tone(250, t, 0.22, 'sawtooth', 0.3, {
        glideTo: 48,
        att: 0.003,
        filter: { type: 'lowpass', freq: 1400, to: 160, q: 2 },
      });
      // Explosión principal + cola larga de ruido descendente
      h.noise(t, 0.92, 0.48, {
        att: 0.005,
        filter: { type: 'lowpass', freq: 3400, to: 160, q: 1.2 },
      });
      // Capa secundaria de escombros / crujido
      h.noise(t + 0.05, 0.72, 0.22, {
        att: 0.02,
        filter: { type: 'bandpass', freq: 1350, to: 280, q: 1.8 },
      });
    },

    // 5. Magia: arpegio brillante con reverb
    magia(h, t) {
      const { bus, hasConvolver } = h.makeReverbBus(t, 0.45);
      // Arpegio lidio ascendente (D5 F#5 A5 C#6 E6 A6)
      const notes = [74, 78, 81, 85, 88, 93];
      notes.forEach((midi, i) => {
        const at = t + i * 0.065;
        const f = mtof(midi);
        h.tone(f, at, 0.46, 'triangle', 0.18, { att: 0.01, dest: bus });
        h.tone(f * 2, at + 0.005, 0.34, 'sine', 0.08, { att: 0.012, dest: bus });
        // Si no hubo convolver ni delay, añade eco suave sintético
        if (!hasConvolver) {
          h.tone(f, at + 0.14, 0.35, 'sine', 0.05, { att: 0.02, dest: bus });
        }
      });
      // Polvo estelar agudo
      h.noise(t + 0.04, 0.48, 0.1, {
        att: 0.08,
        filter: { type: 'highpass', freq: 5200, to: 7200, q: 1 },
        dest: bus,
      });
    },

    // 6. Trampa: gatillo mecánico + resorte oscuro
    trampa(h, t) {
      // Clic seco del mecanismo
      h.noise(t, 0.05, 0.34, {
        att: 0.002,
        filter: { type: 'bandpass', freq: 2500, q: 3.5 },
      });
      h.tone(920, t, 0.045, 'square', 0.2, { glideTo: 310, att: 0.002 });
      // Resorte oscuro (oscilación tensa en zig-zag con filtro resonante)
      h.tone(210, t + 0.035, 0.46, 'sawtooth', 0.3, {
        att: 0.006,
        steps: [
          [94, 0.09],
          [156, 0.19],
          [78, 0.31],
          [112, 0.39],
          [62, 0.46],
        ],
        filter: { type: 'lowpass', freq: 1300, to: 240, q: 5.5 },
      });
      // Trasfondo disonante (tritono oscuro)
      h.tone(148, t + 0.04, 0.44, 'triangle', 0.2, { glideTo: 68, att: 0.01 });
    },

    // 7. Curación: progresión cálida ascendente + colchón suave
    curacion(h, t) {
      // Colchón cálido subyacente
      h.tone(261.63, t, 0.68, 'sine', 0.15, { glideTo: 392, att: 0.1 });
      // Campanas armónicas cálidas (C5 E5 G5 B5 D6 G6)
      [72, 76, 79, 83, 86, 91].forEach((midi, i) => {
        const at = t + i * 0.068;
        h.tone(mtof(midi), at, 0.44, 'sine', 0.17, { att: 0.02 });
        h.tone(mtof(midi + 12), at + 0.01, 0.32, 'triangle', 0.06, { att: 0.025 });
      });
    },

    // 8. Daño al líder: impacto subgrave + crujido + disonancia dramática
    dano_lider(h, t) {
      // Golpe visceral subgrave
      h.tone(132, t, 0.46, 'sine', 0.52, { glideTo: 34, att: 0.004 });
      h.tone(190, t, 0.32, 'sawtooth', 0.3, {
        glideTo: 66,
        att: 0.004,
        filter: { type: 'lowpass', freq: 1050, to: 210, q: 2.4 },
      });
      // Crujido de impacto
      h.noise(t, 0.28, 0.32, {
        att: 0.004,
        filter: { type: 'bandpass', freq: 780, to: 220, q: 1.5 },
      });
      // Disonancia breve de alerta (segunda menor)
      h.tone(233.08, t + 0.02, 0.24, 'sawtooth', 0.14, {
        glideTo: 185,
        att: 0.005,
        filter: { type: 'lowpass', freq: 950, to: 320 },
      });
      h.tone(220, t + 0.02, 0.24, 'triangle', 0.14, { glideTo: 174.6, att: 0.005 });
    },

    // 9. Apertura de sobre: rasgado de lámina + destello brillante
    apertura_sobre(h, t) {
      // Rasgado en dos impulsos (papel/foil del sobre)
      h.noise(t, 0.19, 0.3, {
        att: 0.012,
        filter: { type: 'bandpass', freq: 1100, to: 4600, q: 3.2 },
      });
      h.noise(t + 0.13, 0.21, 0.34, {
        att: 0.008,
        filter: { type: 'bandpass', freq: 1600, to: 5800, q: 2.8 },
      });
      // Barrido luminoso ascendente
      h.tone(330, t + 0.24, 0.46, 'sawtooth', 0.14, {
        glideTo: 1320,
        att: 0.05,
        filter: { type: 'lowpass', freq: 700, to: 6200, q: 2.5 },
      });
      // Destello brillante (acorde cristalino C6 E6 G6 C7)
      [84, 88, 91, 96].forEach((midi, i) => {
        const at = t + 0.34 + i * 0.055;
        h.tone(mtof(midi), at, 0.56, 'triangle', 0.16, { att: 0.01 });
        h.tone(mtof(midi + 12), at + 0.01, 0.4, 'sine', 0.06, { att: 0.015 });
      });
    },

    // 10. Victoria: golpe orquestal corto (timbal + metales + brillo)
    victoria(h, t) {
      // Anacrusa breve (G4) + golpe principal (C mayor)
      h.tone(mtof(67), t, 0.13, 'sawtooth', 0.14, {
        att: 0.01,
        filter: { type: 'lowpass', freq: 2200, to: 1400 },
      });
      const hit = t + 0.13;
      // Timbal orquestal + plato brillante
      h.tone(112, hit, 0.42, 'sine', 0.48, { glideTo: 65.4, att: 0.006 });
      h.noise(hit, 0.44, 0.2, {
        att: 0.01,
        filter: { type: 'highpass', freq: 3600, to: 6200, q: 0.9 },
      });
      // Acorde orquestal de metales (C4, G4, C5, E5, G5)
      [60, 67, 72, 76, 79].forEach((midi, idx) => {
        const f = mtof(midi);
        h.tone(f, hit, 0.88, 'sawtooth', 0.11, {
          detune: (idx - 2) * 4,
          att: 0.02,
          hold: 0.22,
          filter: { type: 'lowpass', freq: 650, mid: [3600, 0.09], end: 1500, q: 1.4 },
        });
      });
      // Campana brillante superior (C6)
      h.tone(mtof(84), hit + 0.01, 0.82, 'triangle', 0.12, { att: 0.01 });
    },

    // 11. Derrota: caída grave (descenso menor + subimpacto)
    derrota(h, t) {
      // Descenso grave de metales/cuerdas (A3 -> G3 -> F3 -> E3)
      [
        [57, 0.0, 0.34],
        [55, 0.24, 0.34],
        [53, 0.48, 0.36],
        [52, 0.72, 0.65],
      ].forEach(([midi, off, dur]) => {
        h.tone(mtof(midi), t + off, dur, 'sawtooth', 0.16, {
          glideTo: mtof(midi - 0.5),
          att: 0.025,
          filter: { type: 'lowpass', freq: 980, to: 220, q: 1.6 },
        });
        h.tone(mtof(midi - 12), t + off, dur, 'sine', 0.22, { att: 0.02 });
      });
      // Caída final subgrave + cola oscura
      h.tone(92, t + 0.72, 0.62, 'sine', 0.42, { glideTo: 34, att: 0.01 });
      h.noise(t + 0.72, 0.52, 0.16, {
        att: 0.02,
        filter: { type: 'lowpass', freq: 420, to: 110, q: 1.2 },
      });
    },
  };

  // ── Reinos y trampas ────────────────────────────────────────────────
  // Notación corta para describir cada sonido (tiempos en segundos desde t):
  //   k.s(inicio, Hz, duración, onda, volumen, HzFinal, opciones)   tono
  //   k.r(inicio, duración, volumen, filtro, Hz, HzFinal, q, ataque) ruido
  function kit(h, t) {
    return {
      s: (at, f, d, w, v, to, op) => h.tone(f, t + at, d, w, v, { ...(to ? { glideTo: to } : {}), ...op }),
      r: (at, d, v, tipo, f, to, q, att) => h.noise(t + at, d, v, { att: att || 0.004, filter: { type: tipo, freq: f, to: to || f, q: q || 1 } }),
    };
  }
  const veces = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  const bajo = (freq, to, q) => ({ filter: { type: 'lowpass', freq, to: to || freq, q: q || 1 } });

  // Cada reino tiene su materia, igual en sus tres acciones:
  //   Océano  = agua: burbujas que suben y ola.       Volcán  = fuego: rugido y chisporroteo.
  //   Bosque  = madera: golpes de marimba y hojas.    Montaña = roca: golpe hondo y cuerno.
  const burbuja = (k, at, f, v) => k.s(at, f, 0.09, 'sine', v, f * 2.1, { att: 0.012 });
  const chispa = (k, at, v, i) => k.r(at, 0.024, v, 'bandpass', 2300 + ((i * 1370) % 3100), 0, 5, 0.001);
  const madera = (k, at, f, v) => { k.s(at, f, 0.17, 'sine', v, 0, { att: 0.002 }); k.s(at, f * 3.93, 0.05, 'sine', v * 0.5, 0, { att: 0.001 }); };
  const roca = (k, at, f, v) => { k.s(at, f, 0.2, 'triangle', v, f * 0.55, { att: 0.002 }); k.r(at, 0.09, v * 1.5, 'bandpass', f * 8, f * 5, 1.3, 0.001); };
  const cuerno = (k, at, f, d, v) => { k.s(at, f, d, 'sawtooth', v, 0, { att: 0.07, ...bajo(420, 1100) }); k.s(at, f * 1.5, d, 'sawtooth', v * 0.7, 0, { att: 0.09, ...bajo(420, 1100) }); };

  // [nivel, sonido]. El nivel iguala el volumen percibido entre sonidos.
  const POR_REINO = {
    ocean: {
      invocacion: [1.47, (k) => { k.r(0, 0.75, 0.3, 'lowpass', 300, 1500, 1, 0.34); veces(7, (i) => burbuja(k, 0.08 + i * 0.075, 260 + ((i * 97) % 5) * 85, 0.24)); k.s(0.1, 98, 0.65, 'sine', 0.22, 131, { att: 0.2 }); }],
      ataque: [1.47, (k) => { k.r(0, 0.13, 0.22, 'lowpass', 500, 2400, 1, 0.1); k.r(0.12, 0.42, 0.42, 'lowpass', 2300, 260, 1, 0.006); k.s(0.12, 175, 0.24, 'sine', 0.4, 62, { att: 0.004 }); burbuja(k, 0.3, 410, 0.22); burbuja(k, 0.38, 620, 0.18); }],
      magia: [0.9, (k) => { [0, 1, 2, 3].forEach((i) => k.s(i * 0.13, [392, 440, 587, 880][i], 0.42, 'sine', 0.2, [370, 466, 622, 831][i], { att: 0.05 })); veces(5, (i) => burbuja(k, 0.2 + i * 0.1, 700 + i * 90, 0.13)); k.r(0, 0.9, 0.14, 'lowpass', 500, 1300, 1, 0.45); }],
    },
    volcano: {
      invocacion: [3.57, (k) => { k.r(0, 0.72, 0.42, 'lowpass', 240, 1100, 1.4, 0.2); k.s(0, 55, 0.72, 'sawtooth', 0.32, 92, { att: 0.12, ...bajo(200, 900, 3) }); veces(13, (i) => chispa(k, 0.1 + i * 0.045 + (i % 3) * 0.011, 0.3, i)); }],
      ataque: [2.18, (k) => { k.r(0, 0.32, 0.5, 'bandpass', 420, 1900, 0.8, 0.05); k.s(0.06, 130, 0.26, 'sawtooth', 0.36, 44, { att: 0.004, ...bajo(1300, 180, 2) }); veces(8, (i) => chispa(k, 0.14 + i * 0.037, 0.34, i)); }],
      magia: [1.62, (k) => { [220, 277, 330, 415].forEach((f, i) => k.s(i * 0.09, f, 0.34, 'sawtooth', 0.17, f * 1.06, { att: 0.02, ...bajo(700, 2200, 3) })); k.r(0.28, 0.5, 0.36, 'bandpass', 600, 2600, 0.9, 0.08); veces(9, (i) => chispa(k, 0.36 + i * 0.045, 0.24, i)); }],
    },
    forest: {
      invocacion: [1.23, (k) => { [262, 311, 392, 466, 523].forEach((f, i) => madera(k, i * 0.095, f, 0.34)); veces(4, (i) => k.r(0.1 + i * 0.13, 0.1, 0.1, 'highpass', 4300, 6200, 0.7, 0.04)); k.s(0.56, 2350, 0.07, 'sine', 0.12, 3000); k.s(0.66, 2700, 0.09, 'sine', 0.12, 2150); }],
      ataque: [1.36, (k) => { k.r(0, 0.09, 0.2, 'highpass', 3000, 6500, 0.8, 0.05); madera(k, 0.08, 165, 0.6); madera(k, 0.17, 233, 0.42); madera(k, 0.23, 196, 0.34); k.r(0.09, 0.05, 0.3, 'bandpass', 1300, 800, 2.4, 0.001); }],
      magia: [0.98, (k) => { [523, 466, 392, 466, 622, 784].forEach((f, i) => madera(k, i * 0.1, f, 0.27)); veces(3, (i) => { k.s(0.62 + i * 0.09, 2500, 0.06, 'sine', 0.13, 3300); }); k.r(0, 0.8, 0.08, 'highpass', 4200, 6000, 0.7, 0.4); }],
    },
    mountain: {
      invocacion: [1.77, (k) => { roca(k, 0, 92, 0.55); roca(k, 0.16, 74, 0.6); cuerno(k, 0.2, 110, 0.7, 0.2); veces(5, (i) => k.r(0.2 + i * 0.05, 0.035, 0.13, 'bandpass', 900 - i * 110, 0, 3, 0.001)); }],
      ataque: [1.98, (k) => { roca(k, 0.05, 118, 0.7); roca(k, 0.13, 63, 0.7); veces(6, (i) => k.r(0.2 + i * 0.042, 0.03, 0.3 - i * 0.03, 'bandpass', 820 - i * 90, 0, 3, 0.001)); }],
      magia: [1.76, (k) => { cuerno(k, 0, 98, 0.4, 0.2); cuerno(k, 0.34, 131, 0.62, 0.22); roca(k, 0.34, 66, 0.5); k.s(0.36, 1976, 0.6, 'sine', 0.07); }],
    },
  };

  // Una entrada por trampa; la clave es la de juego/trampas.js (`special` o
  // «id» + número). Todas abren con el mismo clic seco: «esto es una trampa».
  const campana = (k, at, f, d, v) => [[1, 1], [2.76, 0.5], [5.4, 0.22]].forEach(([m, x]) => k.s(at, f * m, d / Math.sqrt(m), 'sine', v * x, 0, { att: 0.002 }));
  const cristal = (k, at, f, v) => { k.s(at, f, 0.22, 'triangle', v, 0, { att: 0.001 }); k.s(at, f * 1.51, 0.13, 'sine', v * 0.7, 0, { att: 0.001 }); };
  const trueno = (k, at, v, d) => { k.s(at, 120, d * 0.6, 'sine', v, 32, { att: 0.004 }); k.r(at, d, v * 0.9, 'lowpass', 2400, 130, 1, 0.004); };
  const eslabon = (k, at, f, v) => { k.s(at, f, 0.07, 'square', v * 0.5, 0, { att: 0.001, filter: { type: 'bandpass', freq: f * 2.7, q: 6 } }); k.s(at, f * 2.7, 0.11, 'triangle', v, 0, { att: 0.001 }); };
  const voz = (k, at, f, d, v, to) => { k.s(at, f, d, 'sawtooth', v, to, { att: 0.03, filter: { type: 'bandpass', freq: 750, q: 3 } }); k.s(at, f * 1.01, d, 'sawtooth', v * 0.7, to, { att: 0.03, filter: { type: 'bandpass', freq: 1250, q: 5 } }); };

  const POR_TRAMPA = {
    // Hielo, agua y ataduras
    freeze: [0.63, (k) => { [3100, 2600, 2100, 1750].forEach((f, i) => cristal(k, i * 0.07, f, 0.24)); k.r(0.3, 0.45, 0.2, 'highpass', 6000, 3000, 1, 0.01); }],
    iceStorm: [0.98, (k) => { k.r(0, 0.9, 0.34, 'bandpass', 900, 2600, 3, 0.4); veces(9, (i) => cristal(k, 0.12 + i * 0.075, 2300 + ((i * 613) % 1900), 0.11)); }],
    whirlTrap: [1.63, (k) => { veces(4, (i) => { k.r(i * 0.2, 0.2, 0.34, 'bandpass', 380 + i * 60, 1250 + i * 120, 3, 0.09); burbuja(k, 0.1 + i * 0.2, 330 + i * 70, 0.2); }); }],
    slow: [3.12, (k) => { veces(3, (i) => { k.s(i * 0.24, 150 - i * 18, 0.2, 'sine', 0.42, 300 - i * 40, { att: 0.05 }); k.r(0.1 + i * 0.24, 0.1, 0.32, 'lowpass', 620, 200, 5, 0.03); }); }],
    web: [3.04, (k) => { [1180, 990, 830, 700].forEach((f, i) => k.s(i * 0.055, f, 0.14, 'sawtooth', 0.18, f * 0.72, { att: 0.002, filter: { type: 'bandpass', freq: f * 1.5, q: 4 } })); k.r(0.24, 0.3, 0.24, 'bandpass', 5200, 1500, 2, 0.02); }],
    roots: [1.67, (k) => { veces(7, (i) => { madera(k, i * 0.085, 110 + (i % 3) * 26, 0.36); k.r(i * 0.085 + 0.03, 0.05, 0.2, 'bandpass', 620 + i * 70, 0, 7, 0.01); }); }],
    abyss: [1.78, (k) => { veces(8, (i) => eslabon(k, i * 0.075 + (i % 2) * 0.012, 520 - i * 24, 0.24)); k.s(0.6, 65, 0.5, 'sine', 0.5, 49, { att: 0.01 }); }],
    // Alarmas y golpes directos
    id51: [0.7, (k) => { veces(4, (i) => campana(k, i * 0.13, 1320, 0.22, 0.24)); }],
    id150: [0.61, (k) => { veces(4, (i) => campana(k, i * 0.19, i % 2 ? 740 : 988, 0.3, 0.27)); }],
    weaken800: [1.2, (k) => { veces(5, (i) => k.r(i * 0.05, 0.03, 0.4, 'highpass', 6500, 8500, 1, 0.001)); k.s(0.28, 620, 0.55, 'triangle', 0.28, 155, { att: 0.02 }); k.s(0.28, 655, 0.55, 'triangle', 0.22, 163, { att: 0.02 }); }],
    id151: [1.39, (k) => { [1500, 1900, 1350].forEach((f, i) => { k.s(i * 0.11, f, 0.05, 'square', 0.16, f * 1.7, { att: 0.001 }); k.r(i * 0.11, 0.03, 0.24, 'highpass', 4000, 0, 1, 0.001); }); k.s(0.36, 330, 0.16, 'triangle', 0.3, 210); }],
    noAtk: [1.46, (k) => { k.r(0.02, 0.05, 0.6, 'bandpass', 1700, 700, 2, 0.001); k.s(0.02, 420, 0.09, 'square', 0.25, 150, { att: 0.001 }); k.s(0.12, 190, 0.3, 'triangle', 0.3, 165, { att: 0.002 }); }],
    geyser: [0.82, (k) => { k.r(0, 0.34, 0.2, 'bandpass', 500, 900, 5, 0.25); k.r(0.32, 0.6, 0.5, 'highpass', 700, 3400, 0.8, 0.02); k.s(0.3, 80, 0.36, 'sawtooth', 0.32, 240, { att: 0.02, ...bajo(500, 1300) }); }],
    // Tierra y roca
    id58: [1.24, (k) => { k.s(0, 900, 0.3, 'sine', 0.12, 260); roca(k, 0.32, 88, 0.8); roca(k, 0.46, 130, 0.3); }],
    avalanche: [1.68, (k) => { k.r(0, 1.1, 0.42, 'lowpass', 240, 950, 1, 0.6); veces(10, (i) => roca(k, 0.12 + i * 0.085, 82 + ((i * 37) % 60), 0.2 + i * 0.03)); }],
    quake: [1.94, (k) => { veces(9, (i) => k.s(i * 0.1, 46 + (i % 2) * 13, 0.12, 'sawtooth', 0.55, 0, { att: 0.02, ...bajo(230, 170, 2) })); k.r(0, 0.95, 0.4, 'lowpass', 190, 150, 2, 0.2); veces(9, (i) => k.r(i * 0.1, 0.06, 0.4, 'bandpass', 520 + (i % 2) * 130, 0, 2, 0.01)); }],
    fieldCollapse: [1.62, (k) => { k.r(0, 0.12, 0.45, 'bandpass', 2600, 1200, 3, 0.002); veces(4, (i) => { roca(k, 0.14 + i * 0.13, 150 - i * 30, 0.55); k.r(0.16 + i * 0.13, 0.13, 0.26, 'bandpass', 1500 - i * 300, 0, 1.5, 0.002); }); }],
    pushBack: [2.03, (k) => { k.s(0, 95, 0.12, 'sine', 0.6, 60, { att: 0.002 }); k.s(0.12, 300, 0.42, 'triangle', 0.32, 105, { steps: [[520, 0.09], [240, 0.2], [380, 0.29], [105, 0.42]] }); }],
    // Explosivos
    id147: [0.87, (k) => { trueno(k, 0, 0.5, 0.26); trueno(k, 0.2, 0.55, 0.3); trueno(k, 0.42, 0.65, 0.6); }],
    mineField: [2.55, (k) => { veces(2, (i) => { k.s(i * 0.3, 1700, 0.05, 'square', 0.16, 0, { att: 0.001 }); k.s(i * 0.3 + 0.09, 1700, 0.05, 'square', 0.16, 0, { att: 0.001 }); k.s(i * 0.3 + 0.17, 140, 0.11, 'sine', 0.5, 80, { att: 0.002 }); }); }],
    id55: [0.88, (k) => { k.r(0, 0.34, 0.2, 'highpass', 5200, 7800, 1, 0.2); trueno(k, 0.34, 0.7, 0.55); [1760, 1319, 988].forEach((f, i) => k.s(0.4 + i * 0.08, f, 0.3, 'triangle', 0.16)); }],
    // Caídas
    bottomless: [0.42, (k) => { k.s(0, 1250, 0.95, 'sine', 0.36, 48, { att: 0.02 }); k.s(0, 1290, 0.95, 'triangle', 0.16, 50, { att: 0.02 }); k.s(0.95, 52, 0.3, 'sine', 0.6, 34, { att: 0.004 }); }],
    pit: [1.42, (k) => { k.s(0, 640, 0.3, 'triangle', 0.3, 170); k.s(0.34, 170, 0.26, 'triangle', 0.32, 820); k.r(0.58, 0.06, 0.22, 'bandpass', 2400, 0, 2, 0.002); }],
    slip: [0.88, (k) => { k.s(0, 520, 0.36, 'sine', 0.34, 2100, { att: 0.02 }); k.s(0.38, 1500, 0.2, 'sine', 0.22, 700); k.r(0.56, 0.06, 0.45, 'lowpass', 700, 300, 1, 0.002); }],
    // Escudos y negaciones
    blockDirect: [1.57, (k) => { k.r(0, 0.22, 0.32, 'highpass', 2600, 5000, 0.8, 0.12); k.s(0.2, 210, 0.42, 'triangle', 0.42, 196, { att: 0.002 }); k.s(0.2, 563, 0.34, 'square', 0.12, 0, { att: 0.002, ...bajo(1500, 500) }); }],
    lightBarrier: [0.71, (k) => { [784, 988, 1175, 1568].forEach((f) => k.s(0, f, 0.85, 'sine', 0.13, 0, { att: 0.14 })); k.s(0, 392, 0.7, 'triangle', 0.14, 0, { att: 0.1 }); }],
    negate1: [1.26, (k) => { k.s(0, 247, 0.5, 'square', 0.17, 0, { att: 0.004, ...bajo(2200, 300, 5) }); k.s(0, 370, 0.5, 'square', 0.14, 0, { att: 0.004, ...bajo(2200, 300, 5) }); k.r(0.4, 0.05, 0.35, 'bandpass', 3000, 0, 3, 0.001); }],
    masterTrap: [1.49, (k) => { [147, 196, 294].forEach((f, i) => k.s(i * 0.16, f, 0.75 - i * 0.16, 'sawtooth', 0.22, 0, { att: 0.01, ...bajo(1600, 500, 2) })); k.r(0.48, 0.09, 0.5, 'bandpass', 900, 400, 2, 0.002); k.s(0.48, 73, 0.45, 'sine', 0.5, 0, { att: 0.004 }); }],
    negate: [0.85, (k) => { k.r(0, 0.07, 0.7, 'highpass', 2200, 5000, 0.8, 0.001); k.s(0, 2400, 0.14, 'sawtooth', 0.26, 180, { att: 0.001 }); k.r(0.12, 0.8, 0.5, 'lowpass', 1200, 90, 1, 0.01); campana(k, 0.16, 523, 0.7, 0.22); }],
    interrupt: [2.14, (k) => { [660, 550, 440].forEach((f, i) => k.s(i * 0.1, f, 0.07, 'square', 0.18, 0, { att: 0.002 })); k.s(0.3, 220, 0.32, 'square', 0.22, 0, { att: 0.002, ...bajo(900) }); }],
    // Espejos y desvíos
    mirror: [1.04, (k) => { [1047, 1319, 1568].forEach((f, i) => k.s(i * 0.07, f, 0.2, 'triangle', 0.2)); [1568, 1319, 1047].forEach((f, i) => k.s(0.32 + i * 0.07, f, 0.24, 'triangle', 0.14)); }],
    dmgMirror: [0.67, (k) => { k.s(0, 1865, 0.7, 'sine', 0.2, 0, { att: 0.25 }); k.s(0, 1890, 0.7, 'sine', 0.2, 0, { att: 0.25 }); k.s(0, 233, 0.6, 'triangle', 0.18, 466, { att: 0.2 }); }],
    mirrorDmg: [0.95, (k) => { k.r(0, 0.05, 0.4, 'bandpass', 2000, 0, 2, 0.001); veces(8, (i) => cristal(k, 0.05 + i * 0.028 + i * i * 0.006, 3900 - ((i * 797) % 2200), 0.17)); k.s(0.05, 130, 0.2, 'sine', 0.45, 60, { att: 0.002 }); }],
    reflect: [1.34, (k) => { k.s(0, 170, 0.12, 'sawtooth', 0.35, 90, { att: 0.002, ...bajo(1200) }); k.r(0.12, 0.2, 0.3, 'bandpass', 700, 3300, 2, 0.15); k.s(0.32, 260, 0.32, 'sawtooth', 0.4, 70, { att: 0.002, ...bajo(2400, 300, 2) }); k.r(0.32, 0.12, 0.4, 'bandpass', 1500, 600, 1, 0.002); }],
    redirect: [1.53, (k) => { k.r(0, 0.17, 0.4, 'bandpass', 3600, 1100, 4, 0.02); k.r(0.18, 0.2, 0.4, 'bandpass', 1100, 4200, 4, 0.05); madera(k, 0.4, 440, 0.45); }],
    swapStats: [1.05, (k) => { k.s(0, 220, 0.55, 'triangle', 0.3, 880, { att: 0.03 }); k.s(0, 880, 0.55, 'triangle', 0.24, 220, { att: 0.03 }); k.s(0.56, 440, 0.2, 'triangle', 0.3); }],
    // Oscuridad, tiempo y engaño
    darkVortex: [1.66, (k) => { k.s(0, 73, 1, 'sawtooth', 0.32, 41, { att: 0.2, ...bajo(300, 1500, 7) }); k.s(0, 104, 1, 'sawtooth', 0.24, 58, { att: 0.2, ...bajo(300, 1100, 7) }); k.r(0.1, 0.8, 0.2, 'bandpass', 1400, 200, 4, 0.4); }],
    gravityTrap: [1.73, (k) => { veces(5, (i) => k.s(i * (0.2 - i * 0.017), 320 - i * 48, 0.17, 'sine', 0.42, 110 - i * 14, { att: 0.01 })); }],
    fog: [3.02, (k) => { k.r(0, 1.1, 0.42, 'lowpass', 900, 420, 0.7, 0.45); k.s(0.1, 311, 0.9, 'sine', 0.07, 294, { att: 0.4 }); }],
    id197: [1.01, (k) => { k.r(0, 0.85, 0.26, 'highpass', 3400, 2400, 0.7, 0.06); veces(5, (i) => k.s(0.1 + i * 0.14, 190 + ((i * 53) % 90), 0.06, 'sine', 0.4, 340, { att: 0.01 })); }],
    fakeTrap: [1.5, (k) => { [392, 370, 349].forEach((f, i) => k.s(i * 0.17, f, 0.15, 'sawtooth', 0.22, f * 0.97, { att: 0.02, ...bajo(1300, 700, 3) })); k.s(0.51, 330, 0.45, 'sawtooth', 0.24, 262, { att: 0.02, ...bajo(1300, 500, 3) }); }],
    timeLoop: [1.17, (k) => { veces(6, (i) => { k.r(i * 0.12, 0.02, 0.5, 'bandpass', i % 2 ? 2100 : 3000, 0, 9, 0.001); }); k.s(0, 220, 0.72, 'sine', 0.22, 1100, { att: 0.5 }); k.s(0.74, 1100, 0.3, 'triangle', 0.18, 220); }],
    echo: [0.92, (k) => { [0.34, 0.2, 0.11, 0.06].forEach((v, i) => { k.s(i * 0.21, 587, 0.13, 'triangle', v); k.s(i * 0.21 + 0.06, 880, 0.13, 'triangle', v); }); }],
    multiTrap: [2.12, (k) => { [0, 0.16, 0.27, 0.35, 0.41, 0.45].forEach((at, i) => { k.r(at, 0.035, 0.36, 'bandpass', 1500 + i * 260, 0, 5, 0.001); k.s(at, 300 + i * 75, 0.05, 'square', 0.16, 0, { att: 0.001 }); }); }],
    thorns: [2.17, (k) => { veces(6, (i) => { k.s(i * 0.045, 700 + i * 210, 0.06, 'sawtooth', 0.17, 1000 + i * 260, { att: 0.002 }); }); k.r(0.28, 0.2, 0.4, 'bandpass', 3000, 900, 2, 0.002); k.s(0.28, 392, 0.4, 'triangle', 0.22, 370); }],
    // Mando y juicio
    warCry: [1.78, (k) => { voz(k, 0, 147, 0.2, 0.5, 156); voz(k, 0.24, 196, 0.6, 0.6, 220); veces(3, (i) => k.s(0.24 + i * 0.14, 98, 0.12, 'sine', 0.45, 65, { att: 0.003 })); }],
    judgment: [0.91, (k) => { campana(k, 0, 131, 0.95, 0.5); campana(k, 0.42, 98, 0.85, 0.55); k.r(0.42, 0.3, 0.24, 'lowpass', 900, 200, 1, 0.004); }],
    devilPact: [2.96, (k) => { [0, 0.13, 0.26, 0.39, 0.52].forEach((at, i) => voz(k, at, 175 - i * 15, 0.1, 0.5, 140 - i * 14)); k.s(0, 69, 0.95, 'sawtooth', 0.2, 0, { att: 0.1, ...bajo(500) }); k.s(0, 98, 0.95, 'sawtooth', 0.18, 0, { att: 0.1, ...bajo(500) }); }],
  };
  const CLIC = 0.05; // dura el clic común; la firma de la trampa empieza después
  function clicTrampa(h, t) {
    h.noise(t, 0.035, 0.3, { att: 0.001, filter: { type: 'bandpass', freq: 2500, q: 3.5 } });
    h.tone(920, t, 0.035, 'square', 0.14, { glideTo: 310, att: 0.001 });
  }
  const propia = (o, k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);

  /** Sonido propio de un reino o de una trampa; null si no tiene (suena el genérico) */
  function firma(tipo, opts) {
    if (tipo === 'trampa') {
      const d = propia(POR_TRAMPA, opts.trampa);
      return d && { nivel: d[0], tocar: (h, t) => { clicTrampa(h, t); d[1](kit(h, t + CLIC)); } };
    }
    const d = propia(propia(POR_REINO, opts.reino) || {}, tipo);
    return d && { nivel: d[0], tocar: (h, t) => d[1](kit(h, t)) };
  }

  // Una trampa se oye antes que sus consecuencias: la siguiente trampa, el golpe
  // o la explosión de la misma jugada esperan TURNO segundos, sin acumular más de ESPERA_MAX.
  const TURNO = 0.45;
  const ESPERA_MAX = 1.35;
  const ESPERAN = { trampa: 1, ataque: 1, destruccion: 1 };
  const libreDesde = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function turno(ctx, tipo, ahora, esTrampa) {
    if (!libreDesde || !ESPERAN[tipo]) return ahora;
    const t = Math.min(ahora + ESPERA_MAX, Math.max(ahora, libreDesde.get(ctx) || 0));
    if (esTrampa) libreDesde.set(ctx, t + TURNO);
    return t;
  }

  const TYPES = Object.freeze(Object.keys(EFFECTS));

  // ── API pública ─────────────────────────────────────────────────────
  function setVolume(vol) {
    const n = Number(vol);
    if (Number.isFinite(n)) state.volume = clamp(n, 0, 1);
    return state.volume;
  }

  function getVolume() {
    return state.volume;
  }

  function setMuted(muted) {
    state.muted = Boolean(muted);
    return state.muted;
  }

  function isMuted() {
    return state.muted;
  }

  /**
   * Reproduce un efecto sonoro sintetizado.
   * @param {string} tipo - Nombre del efecto (ej. 'ataque', 'attack', 'magia', 'spell'...).
   * @param {object} [opciones] - { muted, volume, masterVolume, ctx, audioContext, dest, destination, time, when, pitch,
   *   reino: 'ocean'|'volcano'|'forest'|'mountain' (invocación, ataque y magia), trampa: clave de juego/trampas.js }
   * @returns {boolean} true si el efecto fue programado; false si está silenciado, no existe AudioContext o tipo inválido.
   */
  function play(tipo, opciones) {
    try {
      const opts = opciones && typeof opciones === 'object' ? opciones : {};
      const isSilenced = opts.muted !== undefined ? Boolean(opts.muted) : state.muted;
      if (isSilenced) return false;

      const canonical = resolveType(tipo);
      if (!canonical || !EFFECTS[canonical]) return false;

      const masterVol = opts.masterVolume !== undefined ? clamp(Number(opts.masterVolume), 0, 1) : state.volume;
      const callVol = opts.volume !== undefined ? clamp(Number(opts.volume), 0, 1) : 1;
      const gainLevel = masterVol * callVol;
      if (gainLevel <= 0) return false;

      const ctx = getAudioContext(opts);
      if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
        return false;
      }

      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) { /* sin interacción previa */ }
      }

      const dest = opts.dest || opts.destination || ctx.destination;
      if (!dest) return false;

      const propio = firma(canonical, opts);
      const t0 = Number.isFinite(opts.time)
        ? opts.time
        : Number.isFinite(opts.when)
          ? opts.when
          : turno(ctx, canonical, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0, canonical === 'trampa' && !!propio);

      const master = ctx.createGain();
      master.gain.setValueAtTime(Math.max(EPS, gainLevel * (propio ? propio.nivel : 1)), t0);
      master.connect(dest);

      const helpers = makeHelpers(ctx, master, opts.pitch);
      (propio ? propio.tocar : EFFECTS[canonical])(helpers, t0);
      return true;
    } catch (e) {
      return false;
    }
  }

  const API = {
    play,
    setVolume,
    getVolume,
    setMuted,
    isMuted,
    resolveType,
    TYPES,
    ALIASES,
    REINOS: Object.freeze(Object.keys(POR_REINO)),
    TRAMPAS: Object.freeze(Object.keys(POR_TRAMPA)),
    version: '0.3.0',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root && typeof root === 'object') root.DAL_SFX = API;
})(typeof window !== 'undefined' ? window : globalThis);
