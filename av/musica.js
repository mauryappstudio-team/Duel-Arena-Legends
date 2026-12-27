/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Música original procedural (capa audiovisual v0.1)
 *
 *  Secuenciador Web Audio con planificación anticipada (lookahead):
 *  batería sintetizada, bajo, arpegio y colchón armónico. Todo se genera
 *  en tiempo real: no hay archivos de audio ni licencias de terceros.
 *
 *  Pistas: 'menu' (épica tranquila), 'battle' (tensión con intensidad
 *  dinámica 0..2), y remates 'victory' / 'defeat' / 'pack'.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Progresiones (notas MIDI de la fundamental) y acordes como intervalos
  const TRACKS = {
    menu: {
      bpm: 84,
      prog: [[57, 'm'], [53, 'M'], [48, 'M'], [55, 'M']], // Am F C G
      lead: [0, 3, 7, 10, 7, 3, 12, 7],
      drums: 'soft',
    },
    battle: {
      bpm: 118,
      prog: [[57, 'm'], [53, 'M'], [50, 'm'], [52, 'M']], // Am F Dm E (tensión)
      lead: [0, 7, 12, 7, 3, 7, 10, 7],
      drums: 'drive',
    },
  };
  const CHORD = { m: [0, 3, 7], M: [0, 4, 7] };

  function create(getCtx, getDest) {
    let timer = null, step = 0, nextT = 0, track = null, intensity = 0, noiseBuf = null;
    const live = new Set();

    function ctx() { return getCtx(); }
    function noise() {
      const c = ctx();
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return noiseBuf;
    }
    function track_(node, stopAt) {
      live.add(node);
      node.onended = () => live.delete(node);
      node.stop(stopAt);
    }

    function tone(freq, t, dur, type, vol, opts = {}) {
      const c = ctx(), o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (opts.glideTo) o.frequency.exponentialRampToValueAtTime(opts.glideTo, t + dur);
      if (opts.detune) o.detune.value = opts.detune;
      let out = g;
      if (opts.lp) {
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(opts.lp, t);
        if (opts.lpTo) f.frequency.exponentialRampToValueAtTime(opts.lpTo, t + dur);
        f.Q.value = opts.q || 1; o.connect(f); f.connect(g);
      } else o.connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + (opts.att || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      out.connect(opts.dest || getDest());
      o.start(t); track_(o, t + dur + 0.05);
    }
    function hit(t, kind, vol) {
      const c = ctx();
      if (kind === 'kick') { tone(150, t, 0.32, 'sine', vol, { glideTo: 42 }); return; }
      const s = c.createBufferSource(); s.buffer = noise();
      const f = c.createBiquadFilter(), g = c.createGain();
      if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7; tone(190, t, 0.12, 'triangle', vol * 0.5); }
      else { f.type = 'highpass'; f.frequency.value = 7000; }
      const dur = kind === 'snare' ? 0.18 : 0.05;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(getDest());
      s.start(t); track_(s, t + dur + 0.02);
    }

    // Un paso = semicorchea
    function schedule(t, i) {
      const tr = track, spb = 60 / tr.bpm / 4;
      const bar = Math.floor(i / 16) % tr.prog.length, s = i % 16;
      const [root, q] = tr.prog[bar];
      const ch = CHORD[q];
      const hi = intensity;
      // Colchón armónico al inicio de cada compás
      if (s === 0) ch.forEach((iv, n) => {
        tone(mtof(root + iv), t, spb * 16, 'sawtooth', 0.045, { lp: 900 + hi * 500, detune: n * 6 - 6, att: 0.25 });
        tone(mtof(root + iv), t, spb * 16, 'sawtooth', 0.03, { lp: 700, detune: 9 - n * 6, att: 0.3 });
      });
      // Bajo
      if (tr.drums === 'drive' ? s % 2 === 0 : s % 8 === 0) {
        const oct = (s === 6 || s === 14) ? 12 : 0;
        tone(mtof(root - 24 + oct), t, spb * (tr.drums === 'drive' ? 1.8 : 7), 'sawtooth', 0.16, { lp: 380 + hi * 140, lpTo: 160, q: 4 });
      }
      // Arpegio (más denso con intensidad)
      const arpEvery = hi >= 2 ? 1 : 2;
      if (s % arpEvery === 0) {
        const iv = tr.lead[(s / arpEvery) % tr.lead.length];
        tone(mtof(root + 12 + iv + (hi >= 1 && s >= 8 ? 12 : 0)), t, spb * 1.6, 'square', 0.035 + hi * 0.01, { lp: 2400 + hi * 900, lpTo: 900 });
      }
      // Batería
      if (tr.drums === 'drive') {
        if (s === 0 || s === 8 || (hi >= 1 && (s === 10 || s === 3))) hit(t, 'kick', 0.55);
        if (s === 4 || s === 12) hit(t, 'snare', 0.22 + hi * 0.05);
        if (s % (hi >= 2 ? 1 : 2) === 0) hit(t, 'hat', s % 4 === 2 ? 0.07 : 0.045);
        if (hi >= 2 && s === 15) hit(t, 'snare', 0.12);
      } else {
        if (s === 0) hit(t, 'kick', 0.3);
        if (s === 8) hit(t, 'hat', 0.03);
      }
    }

    function tick() {
      const c = ctx();
      if (!track) return;
      const spb = 60 / track.bpm / 4;
      while (nextT < c.currentTime + 0.2) { schedule(nextT, step); nextT += spb; step++; }
    }

    function play(name) {
      stop();
      const c = ctx(); if (!c) return;
      track = TRACKS[name]; if (!track) return;
      step = 0; nextT = c.currentTime + 0.08;
      timer = setInterval(tick, 50); tick();
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null; track = null;
      live.forEach((n) => { try { n.stop(); } catch (e) { /* ya detenido */ } });
      live.clear();
    }
    function setIntensity(x) { intensity = Math.max(0, Math.min(2, x | 0)); }

    // Remates (no se repiten): fanfarria de victoria, derrota y apertura de sobre
    function sting(name, dest) {
      const c = ctx(); if (!c) return;
      const t = c.currentTime + 0.05;
      const o = { dest };
      if (name === 'victory') {
        // Redoble + fanfarria C - F - G - C (metales sintéticos)
        for (let i = 0; i < 10; i++) hit(t + i * 0.05, 'snare', 0.05 + i * 0.012);
        const seq = [[60, 0.5, [0, 4, 7]], [65, 0.25, [0, 4, 7]], [67, 0.25, [0, 4, 7]], [72, 1.6, [0, 4, 7, 12]]];
        let tt = t + 0.55;
        seq.forEach(([r, d, ivs]) => {
          ivs.forEach((iv, n) => tone(mtof(r + iv), tt, d + 0.25, 'sawtooth', 0.09, { lp: 2600, lpTo: 1200, detune: n * 4, att: 0.03, ...o }));
          tone(mtof(r + 12), tt, d, 'square', 0.05, { lp: 3500, ...o });
          tt += d;
        });
        hit(t + 0.55, 'kick', 0.7); hit(tt - 1.6, 'kick', 0.8);
        [84, 88, 91, 96].forEach((m, i) => tone(mtof(m), tt - 1.2 + i * 0.09, 0.9, 'triangle', 0.05, o));
      } else if (name === 'defeat') {
        [[57, 0], [55, 0.45], [53, 0.9], [52, 1.35]].forEach(([m, d]) => {
          tone(mtof(m), t + d, 0.9, 'sawtooth', 0.07, { lp: 900, lpTo: 300, ...o });
          tone(mtof(m - 12), t + d, 0.9, 'sine', 0.12, o);
        });
        hit(t + 1.35, 'kick', 0.6);
      } else if (name === 'pack') {
        tone(220, t, 0.9, 'sawtooth', 0.06, { glideTo: 1760, lp: 600, lpTo: 6000, ...o });
        [72, 76, 79, 84].forEach((m, i) => tone(mtof(m), t + 0.8 + i * 0.07, 0.6, 'triangle', 0.08, o));
      }
    }

    return { play, stop, setIntensity, sting, get playing() { return !!track; }, get intensity() { return intensity; }, _schedule: schedule };
  }

  // Tema grabado de un duelo. Usa solo datos que el jugador ya ve: el territorio de campaña,
  // la zona elegida o su propio reino. Nunca el mazo del rival, para no delatarlo.
  const TEMA_TERRITORIO = { 1: 'reino_bosque', 2: 'reino_fuego', 3: 'reino_montana', 4: 'reino_oceano', 8: 'reino_montana' };
  const TEMA_ZONA = { forest: 'reino_bosque', volcano: 'reino_fuego', ocean: 'reino_oceano', mountain: 'reino_montana', ice: 'reino_montana' };
  const REINOS = ['reino_oceano', 'reino_fuego', 'reino_bosque', 'reino_montana'];
  function temaDuelo({ territorio = null, zona = null, reino = null, jefeFinal = false } = {}) {
    if (jefeFinal) return 'jefe_final';
    if (territorio !== null) return TEMA_TERRITORIO[territorio] || 'battle';
    if (zona && zona !== 'mixed') return TEMA_ZONA[zona] || 'battle';
    return REINOS.includes(reino) ? reino : 'battle';
  }

  const API = { create, TRACKS, mtof, temaDuelo };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.DAL_MUSICA = API;
})(typeof window !== 'undefined' ? window : globalThis);
