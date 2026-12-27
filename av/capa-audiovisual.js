/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Capa audiovisual v0.1 («El mundo es tu tablero»)
 *
 *  Se carga DESPUÉS del script principal de index.html y solo envuelve
 *  funciones de presentación: renderBoard, renderPiece, renderHand,
 *  showCip, combat/aiCombat (solo efectos), endGame (solo efectos),
 *  sfx, música y sobres. Cada envoltura llama primero a la función
 *  original y conserva su valor de retorno: motor, reglas, estadísticas
 *  y catálogo quedan intactos.
 *
 *  Desactivar: añadir ?av=0 a la URL (o localStorage dal_av_off = '1').
 * ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  let off = false;
  try { off = new URLSearchParams(location.search).get('av') === '0' || localStorage.getItem('dal_av_off') === '1'; } catch (e) { /* sin almacenamiento */ }
  if (off || !window.DAL_ARTE || typeof renderBoard !== 'function') return;

  const ARTE = window.DAL_ARTE;
  const escHtml = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const AV = (window.DAL_AV = { version: '0.5.0', errores: [] });
  document.documentElement.classList.add('av-on');
  const rmQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReducedMotion() { return Boolean(rmQuery && rmQuery.matches); }

  // Envuelve una función global sin romper el juego si la capa falla
  function wrap(name, after, before) {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      let ctx;
      if (before) { try { ctx = before.apply(this, arguments); } catch (e) { AV.errores.push(name + ':' + e.message); } }
      const res = orig.apply(this, arguments);
      if (after) { try { after.call(this, res, arguments, ctx); } catch (e) { AV.errores.push(name + ':' + e.message); } }
      return res;
    };
    window[name]._avOrig = orig;
  }

  // ── Capa de efectos (posicionada sobre la pantalla) ─────────────────
  const fx = document.createElement('div');
  fx.id = 'avFx';
  fx.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fx);

  function cellRect(r, c) { try { return getCellRect(r, c); } catch (e) { return null; } }
  function center(rc) { return rc ? { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2, w: rc.width } : null; }
  function spawn(cls, x, y, size, ms, extra) {
    if (prefersReducedMotion()) return null;
    const el = document.createElement('div');
    el.className = 'avfx ' + cls;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (size) el.style.setProperty('--s', size + 'px');
    if (extra) Object.assign(el.style, extra);
    fx.appendChild(el);
    setTimeout(() => el.remove(), ms || 900);
    return el;
  }
  function particles(x, y, color, n, spread) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = spread * (0.4 + Math.random() * 0.6);
      spawn('avfx-p', x, y, 3 + Math.random() * 4, 800, { background: color, '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px' });
    }
  }
  function shakeBoard(cls) {
    const b = document.getElementById('gameBoard');
    if (!b || prefersReducedMotion()) return;
    b.classList.remove('av-shake', 'av-shake-big'); void b.offsetWidth; b.classList.add(cls || 'av-shake');
    setTimeout(() => b.classList.remove('av-shake', 'av-shake-big'), 500);
  }

  // ── Terrenos: textura, relieve y sello de esquina siempre visible ───
  const SEAL = { prairie: 'PR', forest: 'BS', mountain: 'MT', ocean: 'OC', dark: 'OS', volcano: 'VL', earth: 'TR', ice: 'HL' };

  // ── Piezas: figura SVG, postura y valor legible ─────────────────────
  wrap('renderPiece', function (wrapEl, args) {
    const piece = args[0], r = args[1], c = args[2];
    if (!wrapEl || !piece) return;
    if (piece.type === 'avatar') {
      const ico = wrapEl.querySelector('.av-ico');
      if (ico) { ico.className = 'av-ico av-fig av-leader'; ico.innerHTML = ARTE.leader(piece.player); }
      wrapEl.classList.add('av-lead-' + piece.player);
      return;
    }
    if (piece.type !== 'monster' || !piece.card) return;
    if (piece.facedown && piece.player === 'p2') return; // el rival no revela su carta
    const card = piece.card;
    wrapEl.classList.add('av-mon', 'av-' + (card.monType || 'x'), 'rar-' + (card.rarity || 'common'));
    const est = wrapEl.querySelector('.dal-estados');
    const fig = document.createElement('div');
    fig.className = 'av-fig';
    fig.innerHTML = ARTE.figure(card, { tag: '_' + r + '_' + c });
    if (fig.querySelector('.av-token')) fig.classList.add('av-fig-real');
    if (piece.facedown) {
      wrapEl.innerHTML = '';
      wrapEl.classList.add('av-hidden-own');
      wrapEl.appendChild(fig);
      const tag = document.createElement('div'); tag.className = 'av-pill av-pill-hid'; tag.textContent = 'OCULTO';
      wrapEl.appendChild(tag);
    } else {
      const ico = wrapEl.querySelector('.mon-ico');
      if (ico) ico.replaceWith(fig); else wrapEl.prepend(fig);
      const st = wrapEl.querySelector('.mon-st');
      if (st) st.classList.add('av-pill', piece.mode === 'atk' ? 'av-pill-atk' : 'av-pill-def');
      if (piece.mode !== 'atk') {
        const sh = document.createElement('div'); sh.className = 'av-guard'; wrapEl.appendChild(sh);
      }
    }
    // Afinidad de hábitat visible
    try {
      if (G.board && G.board[r] && G.board[r][c] && inHabitat(card, G.board[r][c].terrain)) {
        wrapEl.classList.add('av-affine');
      }
    } catch (e) { /* sin tablero */ }
    // El acted-overlay original debe quedar encima
    const ov = wrapEl.querySelector('.acted-overlay');
    if (ov) wrapEl.appendChild(ov);
    if (est) wrapEl.appendChild(est); // efectos vigentes, por encima de todo
  });

  // Tablero cuadrado: casillas legibles en móvil y escritorio
  function fitBoard() {
    const b = document.getElementById('gameBoard');
    const w = b && b.parentElement;
    if (!w || !w.clientWidth) return;
    const cs = getComputedStyle(w);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const side = Math.floor(Math.min(w.clientWidth - pad, w.clientHeight - pad));
    if (side > 100) { b.style.width = side + 'px'; b.style.height = side + 'px'; }
  }
  window.addEventListener('resize', () => requestAnimationFrame(fitBoard));
  // El panel de carta aparece/desaparece y cambia el alto disponible sin
  // evento resize: se reajusta cuando cambia el contenedor del tablero.
  try {
    const bw = document.getElementById('gameBoard');
    if (bw && bw.parentElement && window.ResizeObserver) {
      bw.style.flexShrink = '0';
      new ResizeObserver(() => requestAnimationFrame(fitBoard)).observe(bw.parentElement);
    }
  } catch (e) { AV.errores.push('fitBoard:' + e.message); }

  // ── Tablero: terrenos + detección de invocaciones y movimientos ─────
  let lastBoard = null;
  let prevPos = new Map(); // pieza -> 'r,c'
  wrap('renderBoard', function () {
    const b = document.getElementById('gameBoard');
    if (!b || !G || !G.board) return;
    b.classList.add('av-board');
    fitBoard();
    if (lastBoard !== G.board) { lastBoard = G.board; prevPos = new Map(); b.dataset.avFresh = '1'; }
    const fresh = b.dataset.avFresh === '1';
    const nextPos = new Map();
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const cell = b.children[r * 7 + c];
        const data = G.board[r] && G.board[r][c];
        if (!cell || !data) continue;
        const tid = data.terrain && data.terrain.id;
        cell.classList.add('av-cell', 'av-t-' + tid);
        const deco = document.createElement('div');
        deco.className = 'av-ter';
        deco.setAttribute('aria-hidden', 'true');
        const seal = document.createElement('span');
        seal.className = 'av-seal';
        seal.textContent = SEAL[tid] || '';
        deco.appendChild(seal);
        cell.prepend(deco);
        const piece = data.piece;
        if (!piece) continue;
        const key = r + ',' + c;
        nextPos.set(piece, key);
        if (fresh) continue;
        const pEl = cell.querySelector('.piece');
        if (!pEl) continue;
        const was = prevPos.get(piece);
        if (!was) {
          if (piece.type !== 'avatar') {
            pEl.classList.add('av-summon');
            const ce = center(cell.getBoundingClientRect());
            if (ce) {
              spawn('avfx-ring ' + (piece.player === 'p1' ? 'blue' : 'red'), ce.x, ce.y, ce.w * 1.6, 900);
              particles(ce.x, ce.y, piece.player === 'p1' ? '#7fc4ff' : '#ff7a7a', 10, ce.w);
            }
          }
        } else if (was !== key && !prefersReducedMotion()) {
          const [pr, pc] = was.split(',').map(Number);
          const from = b.children[pr * 7 + pc];
          if (from) {
            const a = from.getBoundingClientRect(), z = cell.getBoundingClientRect();
            pEl.animate([{ transform: `translate(${a.left - z.left}px,${a.top - z.top}px)` }, { transform: 'translate(0,0)' }],
              { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)' });
          }
        }
      }
    }
    prevPos = nextPos;
    b.dataset.avFresh = '0';
    // Intensidad musical según la tensión del duelo
    try {
      const minLp = Math.min(G.p1LP, G.p2LP);
      const nivel = minLp <= 1200 ? 2 : (minLp <= 2600 || (G.turnNum || 0) >= 8) ? 1 : 0;
      MUS && MUS.setIntensity(nivel);
      // Con pistas grabadas: al entrar en tensión crítica pasa a la variante oscura del combate
      if (nivel === 2 && esCombate(pistaNombre) && !MUTED && !G.gameOver) tocarPista('battle2', true);
    } catch (e) { /* sin música */ }
  });

  // ── Combate: embestida, tajo e impacto sincronizados ────────────────
  // wrap() llama a «before» con los argumentos originales (fr, fc, tr, tc) por separado
  function combatFx(fr, fc, tr, tc) {
    const a = center(cellRect(fr, fc)), t = center(cellRect(tr, tc));
    if (!a || !t) return;
    const ang = Math.atan2(t.y - a.y, t.x - a.x) * 180 / Math.PI;
    spawn('avfx-trail', a.x, a.y, Math.hypot(t.x - a.x, t.y - a.y), 420, { transform: `rotate(${ang}deg)` });
    setTimeout(() => {
      spawn('avfx-slash', t.x, t.y, t.w * 1.5, 500, { transform: `translate(-50%,-50%) rotate(${ang + 45}deg)` });
      spawn('avfx-impact', t.x, t.y, t.w * 1.8, 600);
      particles(t.x, t.y, '#ffd27a', 12, t.w * 0.9);
      shakeBoard();
    }, 140);
  }
  wrap('combat', null, combatFx);
  wrap('aiCombat', null, combatFx);

  // Destrucción: fragmentos y onda
  wrap('destroyPiece', null, function (player, r, c) {
    const t = center(cellRect(r, c));
    if (!t) return;
    spawn('avfx-shatter', t.x, t.y, t.w * 2.2, 700);
    particles(t.x, t.y, '#ff6a2a', 16, t.w * 1.4);
    particles(t.x, t.y, '#3a2a2a', 8, t.w);
    shakeBoard('av-shake-big');
  });

  // Daño al líder: destello rojo en pantalla (se omite con prefers-reduced-motion)
  wrap('spawnDmgFx', function (res, args) {
    if (prefersReducedMotion()) return;
    const target = args[3];
    const v = document.createElement('div');
    v.className = 'avfx-vignette ' + (target === 'p1' ? 'hurt' : 'hit');
    fx.appendChild(v); setTimeout(() => v.remove(), 600);
  });

  // ── Mano: cartas ilustradas con afinidad y rareza ───────────────────
  const AFF = {};
  try { (TERRAINS || []).forEach((t) => { AFF[t.id] = t; }); } catch (e) { /* sin terrenos */ }
  wrap('renderHand', function () {
    const area = document.getElementById('handCards');
    if (!area || !G || !G.p1Hand) return;
    area.querySelectorAll('.hcard').forEach((el, i) => {
      const card = G.p1Hand[i]; if (!card) return;
      el.classList.add('av-hcard');
      const ico = el.querySelector('.hcard-art-ico');
      if (ico) { ico.classList.add('av-art-wrap'); ico.innerHTML = ARTE.cardArt(card, { tag: 'h' + i }); }
      if (card.type === 'monster' && card.habitat && AFF[card.habitat]) {
        const aff = document.createElement('div');
        aff.className = 'av-aff'; aff.title = 'Afinidad: ' + AFF[card.habitat].name;
        aff.textContent = AFF[card.habitat].ico;
        const art = el.querySelector('.hcard-art'); if (art) art.appendChild(aff);
      }
    });
  });

  // Panel de información: ilustración grande
  wrap('showCip', function (res, args) {
    const piece = args[0];
    const box = document.getElementById('cipIco');
    if (!box || !piece || piece.type === 'facedown') return;
    if (piece.facedown && piece.player === 'p2') return; // nunca revelar cartas ocultas del rival
    box.classList.add('av-cip');
    box.innerHTML = piece.type === 'avatar' ? ARTE.leader(piece.player) : ARTE.cardArt(piece.card, { tag: 'cip' });
  });
  // Panel al tocar una carta de la mano (antes quedaba vacío: el emoji se oculta con font-size:0)
  wrap('showCipCard', function (res, args) {
    const card = args[0];
    const box = document.getElementById('cipIco');
    if (!box || !card) return;
    box.classList.add('av-cip');
    box.innerHTML = ARTE.cardArt(card, { tag: 'cip' });
  });

  // ── Música moderna y efectos de sonido enriquecidos ─────────────────
  let MUS = null;
  function ensureMus() {
    if (MUS || !window.DAL_MUSICA) return MUS;
    try { initAudio(); } catch (e) { return null; }
    if (!AudioCtx || !musicGain) return null;
    MUS = DAL_MUSICA.create(() => AudioCtx, () => musicGain);
    return MUS;
  }
  AV.musica = () => MUS;

  // ── v0.3: pistas orquestales originales (Lyria / Google Flow Music) ──
  // Se reproducen con <audio>; si un archivo falla, vuelve el secuenciador de av/musica.js.
  // ?pistas=0 desactiva las pistas grabadas.
  const PISTAS = { menu: 'av/musica/menu.m4a', battle: 'av/musica/combate_a.m4a', battle2: 'av/musica/combate_b.m4a',
    victory: 'av/musica/victoria.m4a', defeat: 'av/musica/derrota.m4a',
    reino_oceano: 'av/musica/reino_oceano.m4a', reino_fuego: 'av/musica/reino_fuego.m4a',
    reino_bosque: 'av/musica/reino_bosque.m4a', reino_montana: 'av/musica/reino_montana.m4a',
    jefe_final: 'av/musica/jefe_final.m4a' };
  // El tema del jefe final queda fuera: suena entero, sin pasar a la pista de tensión
  const esCombate = (n) => n === 'battle' || /^reino_/.test(n || '');
  const PISTA_VOL = 0.5;
  const usarPistas = !/[?&]pistas=0\b/.test(location.search) && typeof Audio !== 'undefined';
  let pista = null, pistaNombre = null;
  AV.pista = () => pistaNombre;
  function pararPista() { if (pista) { try { pista.pause(); } catch (e) { /* noop */ } } pista = null; pistaNombre = null; }
  function tocarPista(name, loop, onFail) {
    if (!usarPistas || !PISTAS[name]) return false;
    pararPista();
    const a = new Audio(PISTAS[name]);
    a.loop = !!loop; a.volume = PISTA_VOL; a.preload = 'auto';
    pista = a; pistaNombre = name;
    const fail = () => { if (pista !== a) return; pista = null; pistaNombre = null; AV.errores.push('pista:' + name); if (onFail) onFail(); };
    a.addEventListener('error', fail, { once: true });
    try {
      const p = a.play();
      if (p && p.catch) p.catch(err => { if (!err || err.name !== 'NotAllowedError') fail(); });
    } catch (e) { fail(); }
    return true;
  }
  // Si el navegador bloqueó el autoplay, se reanuda con el siguiente toque del jugador
  if (typeof document.addEventListener === 'function') document.addEventListener('pointerdown', () => {
    try { if (pista && pista.paused && !MUTED && (pista.loop || pista.currentTime === 0)) pista.play().catch(() => {}); } catch (e) { /* noop */ }
  }, true);
  // Silencio: <audio> no obedece a musicGain (y iOS ignora volume), así que se pausa/reanuda
  wrap('toggleMute', function () {
    try { if (!pista) return; if (MUTED) pista.pause(); else if (pista.loop) pista.play().catch(() => {}); } catch (e) { /* noop */ }
  });

  const origStop = window.stopMusic;
  window.stopMusic = function () {
    try { origStop && origStop(); } catch (e) { /* noop */ }
    pararPista();
    if (MUS) MUS.stop();
    try { musicPlaying = false; } catch (e) { /* noop */ }
  };
  function startTrack(name) {
    try { initAudio(); } catch (e) { return; }
    if (MUTED) return;
    window.stopMusic();
    const sint = esCombate(name) || name === 'jefe_final' ? 'battle' : name; // el secuenciador no tiene estos temas
    const secuenciador = () => { if (!ensureMus()) return; MUS.setIntensity(0); MUS.play(sint); };
    if (tocarPista(name, true, secuenciador)) { try { musicPlaying = true; } catch (e) { /* noop */ } return; }
    if (!ensureMus()) return;
    MUS.setIntensity(0);
    MUS.play(sint);
    try { musicPlaying = true; } catch (e) { /* noop */ }
    if (AudioCtx.state === 'suspended') AudioCtx.resume().catch(() => {});
  }
  window.playMenuMusic = function () { startTrack('menu'); };
  function temaActual() {
    try {
      const n = G._campaignLevel;
      const w = n === undefined || n === null ? null : CAMPAIGN_WORLDS.find((x) => x.levels.some((l) => l.id === n));
      return DAL_MUSICA.temaDuelo({ territorio: w ? w.id : null, zona: PLAYER.currentArena, reino: PLAYER.starterDeckId,
        jefeFinal: !!w && n === CAMPAIGN_WORLDS.at(-1).levels.at(-1).id });
    } catch (e) { return 'battle'; }
  }
  window.playBattleMusic = function () { startTrack(temaActual()); };

  const origSfx = window.sfx;
  // `cual` = { reino } o { trampa }: elige el sonido propio de av/sfx.js
  window.sfx = function (type, cual) {
    if (type === 'win' || type === 'lose') {
      if (!window.AudioCtx && typeof AudioCtx === 'undefined') return;
      try { if (!AudioCtx || MUTED) return; } catch (e) { return; }
      const sting = () => { if (ensureMus()) { MUS.stop(); MUS.sting(type === 'win' ? 'victory' : 'defeat', sfxGain); } };
      // Fin de partida (una vez por duelo): pista orquestal completa; otros logros: fanfarria corta
      let finDuelo = false;
      try { finDuelo = !!(G && G.gameOver && AV._finDe !== G); if (finDuelo) AV._finDe = G; } catch (e) { finDuelo = false; }
      if (finDuelo) { if (MUS) MUS.stop(); if (tocarPista(type === 'win' ? 'victory' : 'defeat', false, sting)) return; }
      sting(); return;
    }
    // v0.3: efectos de combate sintetizados por av/sfx.js (Antigravity, PR #8) cuando está disponible
    const SFXR = window.DAL_SFX;
    const RICH = { attack: 1, summon: 1, destroy: 1, spell: 1, trap: 1, heal: 1, damage: 1, defense: 1, pack: 1 };
    let rich = false;
    if (SFXR && RICH[type]) {
      try { if (AudioCtx && !MUTED) rich = SFXR.play(type, { ...cual, ctx: AudioCtx, dest: sfxGain }); } catch (e) { rich = false; }
    }
    if (rich) { AV.ultimoSfx = type; } else { if (type === 'damage' || type === 'defense' || type === 'pack') return; origSfx(type); }
    if (!rich && (type === 'summon' || type === 'destroy' || type === 'spell')) {
      // capa grave adicional para dar peso
      try {
        if (!AudioCtx || MUTED) return;
        const t = AudioCtx.currentTime, o = AudioCtx.createOscillator(), g = AudioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(type === 'spell' ? 330 : 110, t);
        o.frequency.exponentialRampToValueAtTime(type === 'spell' ? 990 : 38, t + 0.45);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.55);
      } catch (e) { /* sin audio */ }
    }
    if (type === 'spell' || type === 'heal') {
      const b = document.getElementById('gameBoard');
      if (b) { const rc = center(b.getBoundingClientRect()); if (rc) spawn('avfx-rune ' + (type === 'heal' ? 'heal' : ''), rc.x, rc.y, rc.w * 0.9, 1100); }
    }
    if (type === 'trap') {
      const b = document.getElementById('gameBoard');
      if (b) { const rc = center(b.getBoundingClientRect()); if (rc) spawn('avfx-rune trap', rc.x, rc.y, rc.w * 0.8, 900); }
    }
  };

  // ── Fin de partida: victoria memorable ──────────────────────────────
  wrap('endGame', function (res, args) {
    const w = args[0];
    const ov = document.getElementById('govlay');
    if (!ov) return;
    ov.classList.remove('av-win', 'av-lose', 'av-draw');
    ov.classList.add(w === 'p1' ? 'av-win' : w === 'draw' ? 'av-draw' : 'av-lose');
    if (!ov.querySelector('.av-rays')) {
      const rays = document.createElement('div'); rays.className = 'av-rays'; ov.prepend(rays);
      const slog = document.createElement('div'); slog.className = 'av-slogan'; slog.textContent = 'El mundo es tu tablero';
      ov.appendChild(slog);
    }
    if (w === 'p1' && !prefersReducedMotion()) {
      setTimeout(() => {
        for (let i = 0; i < 60; i++) {
          spawn('avfx-confetti', Math.random() * innerWidth, -10, 6 + Math.random() * 6, 2600,
            { background: ['#ffd700', '#ff9a1a', '#7fc4ff', '#ff5a8a', '#9dff7a'][i % 5], animationDelay: (Math.random() * 0.6) + 's', '--dx': (Math.random() * 120 - 60) + 'px' });
        }
      }, 700);
    }
  });

  // ── Sobres y premios: sobre ilustrado, rasgado y cartas volteadas ───
  wrap('showPackOpenAnimation', function (res, args) {
    const reward = args[0], cards = args[1] || [];
    const icon = document.getElementById('bpPackIcon');
    if (!icon) return;
    const ov = icon.parentElement;
    if (ov) ov.classList.add('av-pack-ov');
    const col = { legendary: '#ffd700', premium: '#ff9900', elite: '#4488ff', common: '#9aa3b5' }[reward && reward.packType] || '#9aa3b5';
    icon.innerHTML = `<div class="av-pack" aria-hidden="true" style="--pc:${col}"><div class="av-pack-top"></div><div class="av-pack-body"><div class="av-pack-emb">DAL</div><div class="av-pack-tag">El mundo es tu tablero</div></div><div class="av-pack-shine"></div></div>`;
    icon.style.fontSize = '0';
    icon.setAttribute('role', 'button');
    icon.setAttribute('tabindex', '0');
    icon.setAttribute('aria-label', 'Abrir sobre' + (reward && reward.label ? ': ' + reward.label : ''));
    if (!icon.dataset.avKey) {
      icon.dataset.avKey = '1';
      icon.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
          ev.preventDefault();
          if (typeof window.revealBPCards === 'function') window.revealBPCards();
        }
      });
    }
    const origReveal = window.revealBPCards;
    window.revealBPCards = function () {
      if (icon.dataset.avOpen) return;
      icon.dataset.avOpen = '1';
      try { if (ensureMus()) MUS.sting('pack', sfxGain); } catch (e) { /* sin audio */ }
      try { window.sfx('pack'); } catch (e) { /* sin audio */ }
      const pk = icon.querySelector('.av-pack'); if (pk) pk.classList.add('open');
      setTimeout(() => {
        origReveal && origReveal();
        // Sustituye cada carta revelada por su versión ilustrada (sin cambiar qué carta es)
        const grid = document.getElementById('bpCardsGrid');
        if (!grid) return;
        const mo = new MutationObserver(() => {
          [...grid.children].forEach((el, i) => {
            if (el.dataset.av || !cards[i]) return;
            el.dataset.av = '1';
            const cd = cards[i];
            el.classList.add('av-pcard', 'rar-' + cd.rarity);
            el.innerHTML = `<div class="av-pcard-in"><div class="av-pcard-back"></div><div class="av-pcard-front">
              <div class="av-pcard-art">${ARTE.cardArt(cd, { tag: 'pk' + i })}</div>
              <div class="av-pcard-nm">${escHtml(cd.name)}</div>
              ${cd.type === 'monster' ? `<div class="av-pcard-st"><span>${cd.atk}⚔</span><span>${cd.def}🛡</span><span>Nv${cd.lv}</span></div>` : `<div class="av-pcard-st"><span>${cd.type === 'spell' ? 'MAGIA' : 'TRAMPA'}</span></div>`}
              <div class="av-pcard-rar">${({ legendary: 'LEGENDARIA', epic: 'ÉPICA', rare: 'RARA', uncommon: 'POCO COMÚN', common: 'COMÚN' })[cd.rarity] || ''}</div>
            </div></div>`;
            if (cd.rarity === 'legendary' || cd.rarity === 'epic') { const rc = center(el.getBoundingClientRect()); if (rc) spawn('avfx-ring gold', rc.x, rc.y, 160, 900); }
          });
          if (grid.children.length >= cards.length) mo.disconnect();
        });
        mo.observe(grid, { childList: true });
        setTimeout(() => mo.disconnect(), 15000); // por si el sobre se cierra antes de revelar todo
      }, prefersReducedMotion() ? 0 : 650);
    };
  });

  // ── v0.3: menú principal según el diseño de Google Stitch ───────────
  // Solo presentación: se conservan los mismos botones y sus onclick originales.
  (function menuStitch() {
    const scr = document.getElementById('scr-title');
    if (!scr || scr.dataset.avMenu) return;
    scr.dataset.avMenu = '1';
    scr.classList.add('av-stitch');
    const P = (d) => `<svg class="av-mico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
    const ICO = {
      deckselect: P('M4 4l9 9M4 4v4m0-4h4M20 4l-9 9m9-9v4m0-4h-4M7 17l-3 3m3-3l2 2m8-2l3 3m-3-3l-2 2M9 15l-2 2m8-2l2 2'),
      quickBattle: P('M13 2L4 14h7l-1 8 9-12h-7l1-8z'),
      campaign: P('M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14'),
      dailymissions: P('M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12l2.5 2.5L16 9'),
      battlepass: P('M5 8l3.5 3L12 5l3.5 6L19 8l-2 10H7L5 8zm2 13h10'),
      deckbuilder: P('M7 3h10v14H7zM4 6v14h10M10 8h4M10 11h4'),
      album: P('M4 5a2 2 0 012-2h5v17H6a2 2 0 00-2 2V5zm16 0a2 2 0 00-2-2h-5v17h5a2 2 0 012 2V5z'),
      arenaselect: P('M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zm0-8a3 3 0 100-6 3 3 0 000 6z'),
      ranking: P('M4 20h16M7 20V11m5 9V5m5 15v-6'),
      shop: P('M5 8h14l-1 12H6L5 8zm4 0V6a3 3 0 016 0v2'),
    };
    scr.querySelectorAll('.home-btn').forEach((b) => {
      const oc = b.getAttribute('onclick') || '';
      const m = oc.match(/goTo\('([a-z]+)'\)/) || oc.match(/^(quickBattle)\(/);
      const k = m && m[1];
      const ico = b.querySelector('.btn-ico');
      if (k && ICO[k] && ico) { ico.innerHTML = ICO[k]; ico.classList.add('av-ico-svg'); }
    });
    const wrapH = scr.querySelector('.sword-cross-wrap');
    if (wrapH && !wrapH.querySelector('.av-hero')) {
      const h = document.createElement('div');
      h.className = 'av-hero';
      h.innerHTML = '<div class="av-hero-in"><img src="av/img/cartas/dragon.webp" alt="" decoding="async" draggable="false">' +
        '<div class="av-hero-vig" aria-hidden="true"></div>' +
        '<div class="av-hero-tags"><span class="av-hero-tag av-hero-tag-g">Tablero 7×7</span><span class="av-hero-tag">Temporada I</span></div></div>';
      wrapH.appendChild(h);
    }
  })();

  // ── v0.5 · Vitrina de cartas: álbum, constructor, detalle y selección de mazos ──
  // Solo presentación. Lee CARDS/DECKS/CARD_COPIES del motor y conserva los onclick
  // originales; no cambia colecciones, mazos, estadísticas ni reglas.
  const RAR_TXT = { legendary: 'Legendaria', epic: 'Épica', rare: 'Rara', uncommon: 'Poco común', common: 'Común' };
  const TIPO_TXT = { monster: 'Monstruo', spell: 'Magia', trap: 'Trampa' };
  const tieneArte = (card) => !!(card && ARTE.REAL && ARTE.REAL[card.id]);
  // Catálogo de prueba: muestra las 200 cartas completas sin tocar la colección guardada.
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return { get: () => null }; } })();
  AV.catalogo = qs.get('catalogo') === '1' || (() => { try { return sessionStorage.getItem('dalCatalogo') === '1'; } catch (e) { return false; } })();

  function avCarta(card, o = {}) {
    if (!card) return '';
    const r = card.rarity || 'common';
    const mon = card.type === 'monster';
    const aff = mon && card.habitat && AFF[card.habitat] ? AFF[card.habitat].name : '';
    const lv = mon && card.lv ? `<span class="av-c-lv" title="Nivel ${card.lv}">Nv ${card.lv}</span>` : '';
    const stats = mon
      ? `<span class="av-c-atk" title="Ataque">ATK ${card.atk}</span><span class="av-c-def" title="Defensa">DEF ${card.def}</span>`
      : `<span class="av-c-tipo">${TIPO_TXT[card.type] || ''}</span>`;
    const cls = ['av-carta', 'rar-' + r, 'tipo-' + card.type];
    if (o.bloq) cls.push('av-c-bloq');
    if (o.dim) cls.push('av-c-dim');
    if (!tieneArte(card)) cls.push('av-c-prov');
    const arte = ARTE.cardArt(card, { tag: o.tag || 'v' });
    return `<div class="${cls.join(' ')}" ${o.onclick ? `onclick="${o.onclick}" role="button" tabindex="0"` : ''} aria-label="${escHtml(card.name)}, ${RAR_TXT[r] || ''}${mon ? `, ATK ${card.atk}, DEF ${card.def}` : ''}">
      <div class="av-c-arte">${arte}${o.bloq ? '<div class="av-c-candado" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z"/></svg></div>' : ''}</div>
      <div class="av-c-cab"><span class="av-c-nom">${escHtml(card.name)}</span>${lv}</div>
      ${o.cnt ? `<span class="av-c-cnt">×${o.cnt}</span>` : ''}
      ${!tieneArte(card) && !o.bloq ? '<span class="av-c-boceto" title="Ilustración definitiva en producción">Boceto</span>' : ''}
      <div class="av-c-pie">
        <div class="av-c-stats">${stats}</div>
        <div class="av-c-meta"><span class="av-c-rar">${RAR_TXT[r] || ''}</span>${aff ? `<span class="av-c-aff" title="Afinidad">${escHtml(aff)}</span>` : ''}</div>
        ${o.efecto && card.effect ? `<div class="av-c-ef">${escHtml(card.effect)}</div>` : ''}
      </div>
    </div>`;
  }
  AV.carta = avCarta;

  // Álbum
  wrap('renderAlbum', function () {
    const grid = document.getElementById('albumGrid');
    if (!grid || typeof CARDS === 'undefined') return;
    const scr = document.getElementById('scr-album');
    const hdr = scr && scr.querySelector('.ds-hdr');
    if (hdr && !hdr.querySelector('.av-cat-btn')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'av-cat-btn';
      b.onclick = () => { AV.catalogo = !AV.catalogo; try { sessionStorage.setItem('dalCatalogo', AV.catalogo ? '1' : '0'); } catch (e) { /* noop */ } renderAlbum(); };
      hdr.appendChild(b);
    }
    const btn = hdr && hdr.querySelector('.av-cat-btn');
    if (btn) { btn.textContent = AV.catalogo ? 'Catálogo completo · prueba' : 'Ver catálogo (prueba)'; btn.setAttribute('aria-pressed', AV.catalogo ? 'true' : 'false'); }
    const own = (id) => (typeof copiesOwned === 'function' ? copiesOwned(id) : 0);
    let cards = CARDS;
    const f = typeof ALBUM_FILTER !== 'undefined' ? ALBUM_FILTER : 'all';
    if (f === 'monster' || f === 'spell' || f === 'trap') cards = cards.filter((c) => c.type === f);
    else if (f === 'unlocked') cards = cards.filter((c) => own(c.id) > 0);
    const ro = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
    cards = [...cards].sort((a, b) => (own(b.id) > 0) - (own(a.id) > 0) || ro[a.rarity] - ro[b.rarity] || a.id - b.id);
    grid.classList.add('av-vitrina');
    grid.innerHTML = cards.map((c) => {
      const n = own(c.id);
      const ver = n > 0 || AV.catalogo;
      return avCarta(c, { tag: 'al', cnt: n > 1 ? n : 0, bloq: !ver, dim: ver && n === 0, onclick: ver ? `showCardDetail(${c.id})` : '' });
    }).join('');
  });

  // Constructor de mazo: misma función cardHtml(card, count, onclick, badge, dimmed)
  if (typeof window.cardHtml === 'function') {
    const origCard = window.cardHtml;
    window.cardHtml = function (card, count, onclick, extraBadge, dimmed) {
      try { return avCarta(card, { tag: 'db', cnt: count, onclick, dim: !!dimmed }).replace(/<\/div>\s*$/, (extraBadge || '') + '</div>'); }
      catch (e) { AV.errores.push('cardHtml:' + e.message); return origCard.apply(this, arguments); }
    };
    window.cardHtml._avOrig = origCard;
  }
  wrap('renderDbGrid', function () {
    document.querySelectorAll('#dbGrid, .db-grid').forEach((g) => g.classList.add('av-vitrina', 'av-vitrina-db'));
  });

  // Selección de mazos: estandarte con la ilustración del mazo y estadísticas legibles
  function heroeDeMazo(deck) {
    const ro = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
    const cs = [...new Set(deck.cardIds)].map((id) => CARDS.find((c) => c.id === id)).filter(Boolean);
    const mons = cs.filter((c) => c.type === 'monster');
    const con = mons.filter(tieneArte).sort((a, b) => ro[a.rarity] - ro[b.rarity] || b.atk - a.atk);
    return { cs, mons, heroe: con[0] || mons.sort((a, b) => ro[a.rarity] - ro[b.rarity] || b.atk - a.atk)[0] };
  }
  wrap('renderDeckSelect', function () {
    const list = document.getElementById('deckList');
    if (!list || typeof DECKS === 'undefined') return;
    list.classList.add('av-mazos');
    [...list.children].forEach((tile) => {
      const oc = tile.getAttribute('onclick') || '';
      const m = oc.match(/startBattle\('([a-z_]+)'\)/) || oc.match(/showLockedDeckMsg\('([^']+)'\)/);
      const deck = m && (DECKS.find((d) => d.id === m[1]) || DECKS.find((d) => d.name === m[1]));
      if (!deck) return;
      const { cs, mons, heroe } = heroeDeMazo(deck);
      const sp = cs.filter((c) => c.type === 'spell').length, tr = cs.filter((c) => c.type === 'trap').length;
      const atkP = mons.length ? Math.round(mons.reduce((s, c) => s + c.atk, 0) / mons.length) : 0;
      const atkM = mons.reduce((s, c) => Math.max(s, c.atk), 0);
      const ilus = cs.filter(tieneArte).length;
      const bloq = oc.includes('showLockedDeckMsg');
      tile.classList.add('av-mazo');
      if (bloq) tile.classList.add('av-mazo-bloq');
      tile.style.setProperty('--av-mazo-col', deck.border || '#d4af37');
      if (deck.color) tile.style.setProperty('--av-mazo-bg', deck.color);
      const icoBox = tile.firstElementChild;
      if (icoBox && heroe) {
        icoBox.className = 'av-mazo-retrato';
        icoBox.removeAttribute('style');
        icoBox.innerHTML = ARTE.cardArt(heroe, { tag: 'mz' });
      }
      const info = icoBox && icoBox.nextElementSibling;
      if (info && !info.querySelector('.av-mazo-stats')) {
        const st = document.createElement('div');
        st.className = 'av-mazo-stats';
        st.innerHTML = `<span><b>${mons.length}</b> monstruos</span><span><b>${sp}</b> magias</span><span><b>${tr}</b> trampas</span>` +
          `<span>ATK prom. <b>${atkP}</b></span><span>ATK máx. <b>${atkM}</b></span>` +
          (heroe ? `<span class="av-mazo-heroe">Carta insignia: <b>${escHtml(heroe.name)}</b></span>` : '') +
          `<span class="av-mazo-ilus">${ilus}/${cs.length} con ilustración realista</span>`;
        info.appendChild(st);
        info.querySelectorAll('span').forEach((s) => { if (/^[⚔✨🪤\d\s·\/]+$/u.test(s.textContent.trim())) s.classList.add('av-oculto'); });
      }
    });
  });

  // Si la pantalla de título ya pidió música antes de cargar la capa, se reemplaza
  try { if (musicPlaying) { const onBattle = document.getElementById('scr-battle'); startTrack(onBattle && onBattle.classList.contains('active') ? 'battle' : 'menu'); } } catch (e) { /* noop */ }
})();
