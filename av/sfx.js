/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Efectos sonoros procedurales (capa audiovisual v0.2)
 *
 *  Síntesis Web Audio original en tiempo real (sin archivos externos ni
 *  librerías): ataque, defensa, invocación, destrucción, magia (con reverb),
 *  trampa, curación, daño al líder, apertura de sobre, victoria y derrota.
 *
 *  - Expone `window.DAL_SFX = { play(tipo, opciones), ... }` en navegador
 *    y `module.exports` en Node (para `node --test`).
 *  - Soporta volumen maestro, opción `muted` y degradación segura cuando
 *    no existe `AudioContext` (nunca lanza excepciones).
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
   * @param {object} [opciones] - { muted, volume, masterVolume, ctx, audioContext, dest, destination, time, when, pitch }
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

      const t0 = Number.isFinite(opts.time)
        ? opts.time
        : Number.isFinite(opts.when)
          ? opts.when
          : (Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);

      const master = ctx.createGain();
      master.gain.setValueAtTime(Math.max(EPS, gainLevel), t0);
      master.connect(dest);

      const helpers = makeHelpers(ctx, master, opts.pitch);
      EFFECTS[canonical](helpers, t0);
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
    version: '0.2.0',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root && typeof root === 'object') root.DAL_SFX = API;
})(typeof window !== 'undefined' ? window : globalThis);
