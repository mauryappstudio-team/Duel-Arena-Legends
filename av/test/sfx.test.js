// Pruebas del motor de efectos sonoros (Node 18+, sin dependencias):
// node --test av/test/sfx.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SFX = require('../sfx.js');

/**
 * AudioContext simulado con validaciones reales de Web Audio:
 * - Rechaza valores <= 0 o no finitos en exponentialRampToValueAtTime (igual que navegadores)
 * - Registra todos los nodos creados, conexiones, start(), stop(), buffers y convolver/delay
 */
function createMockAudioContext(opts = {}) {
  const nodes = [];
  const buffers = [];
  const ramps = [];
  const connections = [];
  let resumed = 0;

  function makeParam(initial = 0) {
    const events = [];
    return {
      value: initial,
      events,
      setValueAtTime(v, t) {
        assert.ok(Number.isFinite(v), `setValueAtTime valor inválido: ${v}`);
        assert.ok(Number.isFinite(t) && t >= 0, `setValueAtTime tiempo inválido: ${t}`);
        this.value = v;
        events.push({ op: 'set', v, t });
      },
      linearRampToValueAtTime(v, t) {
        assert.ok(Number.isFinite(v), `linearRamp valor inválido: ${v}`);
        assert.ok(Number.isFinite(t) && t >= 0, `linearRamp tiempo inválido: ${t}`);
        events.push({ op: 'linear', v, t });
        ramps.push({ op: 'linear', v, t });
      },
      exponentialRampToValueAtTime(v, t) {
        assert.ok(Number.isFinite(v) && v > 0, `exponentialRamp requiere valor > 0, recibido: ${v}`);
        assert.ok(Number.isFinite(t) && t >= 0, `exponentialRamp tiempo inválido: ${t}`);
        events.push({ op: 'exp', v, t });
        ramps.push({ op: 'exp', v, t });
      },
    };
  }

  function makeNode(kind, extra = {}) {
    const node = {
      kind,
      connectedTo: [],
      startedAt: null,
      stoppedAt: null,
      connect(target) {
        assert.ok(target, `connect(${kind}) recibió destino vacío`);
        this.connectedTo.push(target);
        connections.push([this, target]);
        return target;
      },
      ...extra,
    };
    nodes.push(node);
    return node;
  }

  const destination = { kind: 'destination' };

  const ctx = {
    currentTime: opts.currentTime ?? 1.5,
    sampleRate: opts.sampleRate ?? 44100,
    state: opts.state ?? 'running',
    destination,
    resume() {
      resumed++;
      ctx.state = 'running';
      return Promise.resolve();
    },
    createOscillator() {
      return makeNode('oscillator', {
        type: 'sine',
        frequency: makeParam(440),
        detune: makeParam(0),
        start(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          this.startedAt = t;
        },
        stop(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          this.stoppedAt = t;
        },
      });
    },
    createGain() {
      return makeNode('gain', { gain: makeParam(1) });
    },
    createBiquadFilter() {
      return makeNode('filter', {
        type: 'lowpass',
        frequency: makeParam(350),
        Q: makeParam(1),
      });
    },
    createBuffer(channels, length, sampleRate) {
      assert.ok(channels >= 1 && length > 0 && sampleRate > 0);
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      const buf = {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: (c) => data[c],
      };
      buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      return makeNode('bufferSource', {
        buffer: null,
        start(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          assert.ok(this.buffer, 'bufferSource iniciado sin buffer');
          this.startedAt = t;
        },
        stop(t = 0) {
          assert.ok(Number.isFinite(t) && t >= 0);
          this.stoppedAt = t;
        },
      });
    },
    _stats: {
      nodes,
      buffers,
      ramps,
      connections,
      get resumed() { return resumed; },
    },
  };

  if (opts.withConvolver !== false) {
    ctx.createConvolver = () => makeNode('convolver', { buffer: null });
  }
  if (opts.withDelay !== false) {
    ctx.createDelay = (maxDelay = 1) => makeNode('delay', { maxDelay, delayTime: makeParam(0) });
  }

  return ctx;
}

const TIPOS_REQUERIDOS = [
  'ataque',
  'defensa',
  'invocacion',
  'destruccion',
  'magia',
  'trampa',
  'curacion',
  'dano_lider',
  'apertura_sobre',
  'victoria',
  'derrota',
];

test('expone la API esperada en Node y los 11 efectos requeridos', () => {
  assert.strictEqual(typeof SFX.play, 'function');
  assert.strictEqual(typeof SFX.setVolume, 'function');
  assert.strictEqual(typeof SFX.getVolume, 'function');
  assert.strictEqual(typeof SFX.setMuted, 'function');
  assert.strictEqual(typeof SFX.isMuted, 'function');
  for (const tipo of TIPOS_REQUERIDOS) {
    assert.ok(SFX.TYPES.includes(tipo), `falta el tipo ${tipo}`);
  }
  assert.strictEqual(SFX.TYPES.length, 11);
});

test('expone window.DAL_SFX = { play(tipo, opciones) } en contexto de navegador', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'sfx.js'), 'utf8');
  const sandbox = { window: {}, globalThis: null };
  sandbox.globalThis = sandbox.window;
  vm.runInNewContext(code, sandbox);
  assert.ok(sandbox.window.DAL_SFX, 'window.DAL_SFX debe existir');
  assert.strictEqual(typeof sandbox.window.DAL_SFX.play, 'function');
  const ctx = createMockAudioContext();
  assert.strictEqual(sandbox.window.DAL_SFX.play('ataque', { ctx }), true);
  assert.ok(ctx._stats.nodes.length > 0);
});

test('cada uno de los 11 efectos programa nodos correctamente sin errores', () => {
  SFX.setMuted(false);
  SFX.setVolume(0.75);

  for (const tipo of TIPOS_REQUERIDOS) {
    const ctx = createMockAudioContext();
    const ok = SFX.play(tipo, { ctx });
    assert.strictEqual(ok, true, `${tipo} debe retornar true`);

    const sources = ctx._stats.nodes.filter((n) => n.kind === 'oscillator' || n.kind === 'bufferSource');
    const gains = ctx._stats.nodes.filter((n) => n.kind === 'gain');

    assert.ok(sources.length >= 2, `${tipo} debe programar varias fuentes sonoras (tiene ${sources.length})`);
    assert.ok(gains.length >= 2, `${tipo} debe usar nodo maestro + envolventes (tiene ${gains.length})`);

    // Todas las fuentes iniciadas deben tener stop posterior al start y conexión válida
    for (const s of sources) {
      assert.notStrictEqual(s.startedAt, null, `${tipo}: fuente sin start()`);
      assert.notStrictEqual(s.stoppedAt, null, `${tipo}: fuente sin stop()`);
      assert.ok(s.stoppedAt > s.startedAt, `${tipo}: stop (${s.stoppedAt}) debe ser > start (${s.startedAt})`);
      assert.ok(s.connectedTo.length > 0, `${tipo}: fuente desconectada`);
    }

    // Al menos un nodo maestro conectado al destino
    assert.ok(
      ctx._stats.connections.some(([, dst]) => dst === ctx.destination),
      `${tipo} debe conectar al destino`
    );
  }
});

test('características sonoras específicas: ruido en ataque/destrucción/sobre y reverb en magia', () => {
  // Ataque, destrucción y apertura de sobre usan ruido sintetizado (bufferSource)
  for (const tipo of ['ataque', 'destruccion', 'apertura_sobre']) {
    const ctx = createMockAudioContext();
    SFX.play(tipo, { ctx });
    const hasNoise = ctx._stats.nodes.some((n) => n.kind === 'bufferSource');
    assert.ok(hasNoise, `${tipo} debe incluir ruido sintetizado`);
  }

  // Magia usa ConvolverNode cuando existe
  const ctxConv = createMockAudioContext({ withConvolver: true });
  SFX.play('magia', { ctx: ctxConv });
  assert.ok(
    ctxConv._stats.nodes.some((n) => n.kind === 'convolver' && n.buffer && n.buffer.numberOfChannels === 2),
    'magia debe configurar convolver estéreo de reverb'
  );

  // Magia degrada sin errores a delay si no existe createConvolver
  const ctxDelay = createMockAudioContext({ withConvolver: false, withDelay: true });
  assert.strictEqual(SFX.play('magia', { ctx: ctxDelay }), true);
  assert.ok(ctxDelay._stats.nodes.some((n) => n.kind === 'delay'), 'magia debe usar delay como fallback');

  // Magia degrada sin errores incluso sin convolver ni delay
  const ctxMin = createMockAudioContext({ withConvolver: false, withDelay: false });
  assert.strictEqual(SFX.play('magia', { ctx: ctxMin }), true);
  assert.ok(ctxMin._stats.nodes.length > 0);
});

test('soporta alias en inglés y variantes con tildes o espacios', () => {
  const pares = [
    ['attack', 'ataque'],
    ['defense', 'defensa'],
    ['invocación', 'invocacion'],
    ['summon', 'invocacion'],
    ['destrucción', 'destruccion'],
    ['destroy', 'destruccion'],
    ['spell', 'magia'],
    ['trap', 'trampa'],
    ['curación', 'curacion'],
    ['heal', 'curacion'],
    ['daño al líder', 'dano_lider'],
    ['damage', 'dano_lider'],
    ['apertura de sobre', 'apertura_sobre'],
    ['pack', 'apertura_sobre'],
    ['win', 'victoria'],
    ['victory', 'victoria'],
    ['lose', 'derrota'],
    ['defeat', 'derrota'],
  ];

  for (const [alias, esperado] of pares) {
    assert.strictEqual(SFX.resolveType(alias), esperado);
    const ctx = createMockAudioContext();
    assert.strictEqual(SFX.play(alias, { ctx }), true, `alias ${alias} debe sonar`);
    assert.ok(ctx._stats.nodes.length > 0);
  }
});

test('respeta el silencio (opción muted y estado global) sin programar nodos', () => {
  SFX.setMuted(false);
  const ctx1 = createMockAudioContext();
  assert.strictEqual(SFX.play('ataque', { ctx: ctx1, muted: true }), false);
  assert.strictEqual(ctx1._stats.nodes.length, 0);

  SFX.setMuted(true);
  assert.strictEqual(SFX.isMuted(), true);
  const ctx2 = createMockAudioContext();
  assert.strictEqual(SFX.play('victoria', { ctx: ctx2 }), false);
  assert.strictEqual(ctx2._stats.nodes.length, 0);

  // Override explícito muted: false en opciones
  const ctx3 = createMockAudioContext();
  assert.strictEqual(SFX.play('victoria', { ctx: ctx3, muted: false }), true);
  assert.ok(ctx3._stats.nodes.length > 0);

  SFX.setMuted(false);
});

test('control de volumen maestro (clamp, escala del nodo maestro y volumen 0)', () => {
  const prev = SFX.getVolume();
  try {
    assert.strictEqual(SFX.setVolume(1.5), 1);
    assert.strictEqual(SFX.setVolume(-0.4), 0);
    assert.strictEqual(SFX.setVolume(0.4), 0.4);
    assert.strictEqual(SFX.getVolume(), 0.4);
    assert.strictEqual(SFX.setVolume(NaN), 0.4);

    const ctx = createMockAudioContext();
    const customDest = { kind: 'sfxGain' };
    assert.strictEqual(SFX.play('defensa', { ctx, dest: customDest, volume: 0.5 }), true);
    const masterGain = ctx._stats.nodes.find((n) => n.kind === 'gain' && n.connectedTo.includes(customDest));
    assert.ok(masterGain, 'debe existir nodo de ganancia maestro conectado a dest');
    assert.ok(Math.abs(masterGain.gain.value - 0.2) < 1e-6, `ganancia esperada 0.2, obtenida ${masterGain.gain.value}`);

    // Volumen 0 no debe programar nodos
    SFX.setVolume(0);
    const ctxSilent = createMockAudioContext();
    assert.strictEqual(SFX.play('ataque', { ctx: ctxSilent }), false);
    assert.strictEqual(ctxSilent._stats.nodes.length, 0);
  } finally {
    SFX.setVolume(prev);
  }
});

test('no lanza errores si AudioContext no existe, está roto o el tipo es desconocido', () => {
  const origAC = globalThis.AudioContext;
  const origWebkit = globalThis.webkitAudioContext;
  try {
    delete globalThis.AudioContext;
    delete globalThis.webkitAudioContext;

    assert.doesNotThrow(() => {
      for (const tipo of TIPOS_REQUERIDOS) {
        assert.strictEqual(SFX.play(tipo), false);
      }
    });

    // Contexto inválido o que lanza al crear oscilador
    const brokenCtx = {
      currentTime: 0,
      destination: {},
      createGain() { throw new Error('audio falló'); },
      createOscillator() { throw new Error('osc falló'); },
    };
    assert.doesNotThrow(() => {
      assert.strictEqual(SFX.play('ataque', { ctx: brokenCtx }), false);
    });

    // Tipo desconocido o entradas inválidas
    const ctx = createMockAudioContext();
    assert.strictEqual(SFX.play('desconocido', { ctx }), false);
    assert.strictEqual(SFX.play(null, { ctx }), false);
    assert.strictEqual(SFX.play(123, { ctx }), false);
    assert.strictEqual(ctx._stats.nodes.length, 0);
  } finally {
    if (origAC !== undefined) globalThis.AudioContext = origAC;
    if (origWebkit !== undefined) globalThis.webkitAudioContext = origWebkit;
  }
});

test('reanuda AudioContext si está suspendido y reutiliza el buffer de ruido', () => {
  const ctx = createMockAudioContext({ state: 'suspended' });
  assert.strictEqual(SFX.play('ataque', { ctx }), true);
  assert.strictEqual(ctx._stats.resumed, 1);
  const bufsAfterFirst = ctx._stats.buffers.length;
  assert.strictEqual(SFX.play('destruccion', { ctx }), true);
  assert.strictEqual(ctx._stats.buffers.length, bufsAfterFirst, 'debe reutilizar el buffer de ruido en caché');
});

// ── Sonidos por reino y por trampa ──────────────────────────────────
const fuentes = (ctx) => ctx._stats.nodes.filter((n) => n.kind === 'oscillator' || n.kind === 'bufferSource');
const receta = (ctx) => JSON.stringify(ctx._stats.nodes.map((n) => [n.kind, n.type, n.startedAt, n.stoppedAt, n.frequency && n.frequency.events, n.gain && n.gain.events]));
const tocar = (tipo, op, base) => { const ctx = base || createMockAudioContext(); assert.strictEqual(SFX.play(tipo, { ...op, ctx }), true); return ctx; };
const inicio = (ctx, desde = 0) => Math.min(...fuentes(ctx).slice(desde).map((s) => s.startedAt));
const PROPIOS = [
  ...SFX.REINOS.flatMap((reino) => ['invocacion', 'ataque', 'magia'].map((t) => [t, { reino }])),
  ...SFX.TRAMPAS.map((trampa) => ['trampa', { trampa }]),
];

test('hay 12 sonidos de reino y 48 de trampa, todos distintos entre sí y del genérico', () => {
  assert.deepStrictEqual([...SFX.REINOS], ['ocean', 'volcano', 'forest', 'mountain']);
  assert.strictEqual(SFX.TRAMPAS.length, 48);
  const todas = new Set([...PROPIOS.map(([t, op]) => receta(tocar(t, op))), ...TIPOS_REQUERIDOS.map((t) => receta(tocar(t, {})))]);
  assert.strictEqual(todas.size, 60 + 11);
});

test('los sonidos propios son breves, livianos y siempre se detienen', () => {
  for (const [t, op] of PROPIOS) {
    const ctx = tocar(t, op); const s = fuentes(ctx); const n = JSON.stringify(op) + t;
    assert.ok(s.length >= 2 && s.length <= 40, `${n}: ${s.length} fuentes`);
    assert.ok(s.every((x) => x.stoppedAt > x.startedAt && x.connectedTo.length), n);
    assert.ok(Math.max(...s.map((x) => x.stoppedAt)) - ctx.currentTime <= 1.6, n + ' dura demasiado');
  }
});

test('un reino reservado o una clave desconocida suenan con el efecto genérico', () => {
  const generico = receta(tocar('invocacion', {}));
  for (const reino of ['dark', 'earth', 'prairie', 'constructor', '__proto__', null, undefined, 7]) assert.strictEqual(receta(tocar('invocacion', { reino })), generico, String(reino));
  for (const trampa of ['nada', 'toString', null]) assert.strictEqual(receta(tocar('trampa', { trampa })), receta(tocar('trampa', {})));
  assert.strictEqual(receta(tocar('curacion', { reino: 'forest' })), receta(tocar('curacion', {})));
});

test('la trampa se oye antes que la explosión, el golpe o la trampa siguiente', () => {
  for (const [t, op] of [['destruccion', {}], ['ataque', { reino: 'ocean' }], ['trampa', { trampa: 'web' }]]) {
    const ctx = tocar('trampa', { trampa: 'negate' }); const n = fuentes(ctx).length;
    assert.ok(Math.abs(inicio(ctx) - 1.5) < 1e-9);
    tocar(t, op, ctx);
    assert.ok(inicio(ctx, n) >= 1.5 + 0.44, `${t} debe esperar`);
  }
  // Una magia o el fin del duelo no esperan, y la espera no se acumula sin límite
  const ctx = tocar('trampa', { trampa: 'negate' }); let n = fuentes(ctx).length;
  tocar('magia', {}, ctx); assert.ok(inicio(ctx, n) < 1.51);
  for (let i = 0; i < 9; i++) tocar('trampa', { trampa: 'web' }, ctx);
  n = fuentes(ctx).length; tocar('destruccion', {}, ctx); assert.ok(inicio(ctx, n) <= 1.5 + 1.36);
  // Pasado ese momento, todo vuelve a sonar al instante
  ctx.currentTime = 9; n = fuentes(ctx).length; tocar('destruccion', {}, ctx); assert.strictEqual(inicio(ctx, n), 9);
});
