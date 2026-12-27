/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Efectos de los monstruos (juego/efectos.js)
 *
 *  Un solo combate y un solo juego de efectos para el jugador y la IA.
 *  `j` es el dueño ('p1' | 'p2') y `o` su rival. Las excepciones de
 *  movimiento y alcance están en reglas.js; las trampas, en trampas.js.
 *
 *  Momentos: alInvocar · alMover · combate · alDestruir · inicioTurno
 *  Una carta que solo tiene un bono de ATK/DEF está en valorAtk/valorDef.
 *  ef(card) es el efecto vigente: Espectro del Caos usa el que copió.
 *  Lo opcional ("puedes…") pregunta al jugador con elegir().
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const R = root.DAL_REGLAS || require('./reglas.js');
  const { ORTO, ef, dentro } = R;
  const otro = (j) => (j === 'p1' ? 'p2' : 'p1');
  const mons = (j) => G[j + 'Mons'];
  const campo = (j) => G[j + 'Field'];
  const pieza = (r, c) => (dentro(r, c) ? G.board[r][c].piece : null);
  const terr = (r, c) => G.board[r][c].terrain.id;
  const vecinas = (r, c) => ORTO.map(([a, b]) => [r + a, c + b]).filter(([a, b]) => dentro(a, b));
  const libre = (r, c) => dentro(r, c) && !G.board[r][c].piece && !bloqueada(r, c);
  const bloqueada = (r, c) => !!(G._bloqueo && G._bloqueo.r === r && G._bloqueo.c === c);
  const monEn = (j, r, c) => mons(j).find((m) => m.r === r && m.c === c);
  const yo = (j) => j === 'p1';
  const T = () => root.DAL_TRAMPAS;
  const H = () => root.DAL_HISTORIAL;
  const ref = (p, r, c) => H().pieza(p, r, c);
  const mem = () => (G.efectos = G.efectos || { ultimo: {} });
  // avisa: también queda en el historial. dice: solo en pantalla, cuando el
  // historial ya lo registra como cambio de LP o como resultado del ataque.
  const dice = (t, m, cls = 'bb-info') => setBlog(t, m, cls);
  const avisa = (t, m, cls) => { H().ev('efecto', { texto: m }); dice(t, m, cls); };
  // El nombre de una carta oculta del rival no se dice nunca
  const nombre = (p) => (p.type === 'avatar' ? (yo(p.player) ? 'Tu avatar' : 'El avatar rival') : p.facedown && !yo(p.player) ? 'Un monstruo oculto' : p.card.name);
  // Turnos que debe durar un contador (baja al empezar el turno de p1) para
  // que alcance el próximo turno propio del dueño
  const alcanzaTurno = (j) => (G.turn === j || yo(j) ? 2 : 1);

  const congelar = (p, n) => { p.frozen = Math.max(p.frozen || 0, n); p.frozenEn = G.turn === p.player ? G.turnNum : undefined; };

  // ── ATK y DEF vigentes ──────────────────────────────────────────────
  // S: estado (G o una vista de él). op: { ataca, turno, soloVistos }
  function aliados(S, j, r, c, op, f) {
    return S[j + 'Mons'].filter((m) => {
      if (m.r === r && m.c === c) return false;
      const p = S.board[m.r][m.c].piece;
      return p && !(op.soloVistos && p.facedown) && f(m);
    }).length;
  }
  const junto = (m, r, c) => Math.abs(m.r - r) + Math.abs(m.c - c) === 1;
  // Dragón Esmeralda: boca arriba y en bosque, refuerza a sus vecinos de Bosque
  const esmeralda = (S, j, k, r, c, op) => (k.habitat === 'forest' ? 200 * aliados(S, j, r, c, op, (m) => ef(m.card) === 224 && junto(m, r, c)
    && S.board[m.r][m.c].terrain.id === 'forest' && !S.board[m.r][m.c].piece.facedown) : 0);
  function valorAtk(S, p, r, c, op = {}) {
    if (p.type === 'avatar') return 500;
    const k = p.card; const id = ef(k); const j = p.player; const o = otro(j);
    const turno = op.turno || S.turn; const t = op.terreno || S.board[r][c].terrain; const base = k.atk;
    const cuenta = (f) => aliados(S, j, r, c, op, f);
    const orig = op.partes ? (CARDS.find((x) => x.id === k.id) || k).atk : base;
    let v = 0; const mas = (n, txt) => { v += n; if (op.partes && n) op.partes.push({ n, t: txt }); };
    mas(orig, 'base'); mas(base - orig, 'cambios en la carta'); mas(p.boosted || 0, 'refuerzo del turno');
    if (op.ataca && R.enHabitat(k, t)) mas(Math.floor(base * 0.2), 'hábitat');
    if (op.ataca && id === 12 && p.justSummoned) mas(500, 'recién invocado');
    if (op.ataca && id === 74 && S.turnNum === 1 && yo(j)) mas(800, 'primer turno');
    if (id === 84 && S.turnNum === 1) mas(base, 'primer turno');
    if (id === 20) mas(200 * cuenta((m) => m.card.monType === 'zombie'), 'no-muertos aliados');
    if (id === 24) mas(100 * cuenta((m) => m.card.id === 24), 'manada');
    if (id === 96) mas(200 * cuenta((m) => m.card.monType === 'dragon'), 'dragones aliados');
    if (id === 108 && cuenta((m) => m.card.id === 108)) mas(150, 'pareja');
    if (cuenta((m) => ef(m.card) === 62)) mas(300, 'aliado que refuerza');
    if (id === 97 && turno !== j) mas(200, 'turno rival');
    if (id === 156 && t.id === 'ocean') mas(300, 'en océano');
    if (id === 157 && S[o + 'LP'] > S[j + 'LP']) mas(200, 'el rival tiene más LP');
    if (id === 159) mas(150 * vecinas(r, c).filter(([a, b]) => S.board[a][b].terrain.id === 'mountain').length, 'montañas contiguas');
    if (id === 178 && t.id === 'volcano') mas(200, 'en volcán');
    if (id === 212 && cuenta((m) => m.card.habitat === 'forest' && junto(m, r, c))) mas(150, 'aliado de Bosque contiguo');
    mas(esmeralda(S, j, k, r, c, op), 'Dragón Esmeralda');
    if (id === 100 && turno === j) {
      // Turno del rival inmediatamente anterior a este
      const ult = yo(j) ? S.turnNum - 1 : S.turnNum;
      if (p.atacadaEn !== ult && (yo(j) ? p.desde <= ult : p.desde < ult)) mas(300, 'no fue atacado');
    }
    mas(-200 * S[o + 'Mons'].filter((m) => ef(m.card) === 168 && junto(m, r, c) && !(op.soloVistos && S.board[m.r][m.c].piece.facedown)).length, 'rival contiguo que debilita');
    return Math.max(0, v);
  }
  function valorDef(S, p, r, c, op = {}) {
    const k = p.card; const id = ef(k); const j = p.player; const t = S.board[r][c].terrain; const turno = op.turno || S.turn;
    const orig = op.partes ? (CARDS.find((x) => x.id === k.id) || k).def : k.def;
    let v = 0; const mas = (n, txt) => { v += n; if (op.partes && n) op.partes.push({ n, t: txt }); };
    mas(orig, 'base'); mas(k.def - orig, 'cambios en la carta'); mas(R.enHabitat(k, t) ? Math.floor(k.def * 0.2) : 0, 'hábitat');
    if (id === 16 && turno !== j) mas(300, 'turno rival');
    if (id === 97 && turno !== j) mas(200, 'turno rival');
    if (id === 104 && vecinas(r, c).some(([a, b]) => S.board[a][b].terrain.id === 'earth')) mas(200, 'junto a tierra');
    if (id === 202 && t.id === 'ocean') mas(200, 'en océano');
    mas(100 * aliados(S, j, r, c, op, (m) => ef(m.card) === 210 && junto(m, r, c) && S.board[m.r][m.c].terrain.id === 'forest'), 'aliado contiguo');
    mas(esmeralda(S, j, k, r, c, op), 'Dragón Esmeralda');
    if (t.id === 'earth') mas(200 * aliados(S, j, r, c, op, (m) => ef(m.card) === 98 && junto(m, r, c)), 'aliado contiguo');
    return Math.max(0, v);
  }
  const resiste = (S, p, r, c, op) => (p.mode === 'atk' ? valorAtk(S, p, r, c, op) : valorDef(S, p, r, c, op));
  // Cazador de Dragones: valores dobles frente a un dragón
  const caza = (a, b) => ef(a) === 169 && b && b.monType === 'dragon';

  // ── Utilidades ──────────────────────────────────────────────────────
  function robar(j) {
    if (!G[j + 'Deck'].length) return false;
    G[j + 'Hand'].push(G[j + 'Deck'].shift());
    if (yo(j)) sfx('draw');
    return true;
  }
  // Con 0 LP el duelo ya está perdido: ninguna curación lo devuelve
  function curar(j, n, por, efecto) { const a = G[j + 'LP']; return a <= 0 ? 0 : T().ponerLP(j, Math.max(a, Math.min(START_LP, a + n)), { clase: 'curacion', por, efecto, bruto: n }); }
  // Mueve cualquier pieza, monstruo o carta de campo
  function llevar(p, r, c, nr, nc) {
    const reg = p.type === 'monster' ? monEn(p.player, r, c) : campo(p.player).find((f) => f.r === r && f.c === c);
    if (!reg) return;
    G.board[r][c].piece = null; G.board[nr][nc].piece = p; reg.r = nr; reg.c = nc;
  }
  const oculta = (p) => !!p && (p.type === 'facedown' || (p.type === 'monster' && p.facedown));
  // Cangrejo Blindado, siempre; Vigía de la Cumbre, en montaña
  const firme = (p, r, c) => p.type === 'monster' && (ef(p.card) === 173 || (ef(p.card) === 215 && terr(r, c) === 'mountain'));
  function movible(p) { for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) if (pieza(r, c) === p) return !firme(p, r, c); return true; }
  function ocultasDe(j) {
    const l = [];
    for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) { const p = pieza(r, c); if (p && p.player === j && oculta(p)) l.push({ r, c, p }); }
    return l;
  }
  function cercana(r, c) {
    let b = null;
    for (let a = 0; a < R.N; a++) for (let d = 0; d < R.N; d++) { const n = Math.abs(a - r) + Math.abs(d - c); if (libre(a, d) && (!b || n < b.n)) b = { r: a, c: d, n }; }
    return b;
  }
  function ponerOculto(j, card, r, c) {
    const k = { ...card }; delete k.ef;
    if (k.type === 'monster') {
      if (mons(j).length >= MAX_MONSTERS) return false;
      const p = makeMonsterPiece(j, k, 'def'); p.facedown = true; p.acted = true;
      G.board[r][c].piece = p;
      mons(j).push({ card: k, r, c, mode: 'def', acted: true, frozen: false, invocadoEn: G.turnNum });
    } else {
      if (campo(j).length >= MAX_MONSTERS) return false;
      G.board[r][c].piece = makeFacedownPiece(j, k); campo(j).push({ card: k, r, c, revealed: false });
    }
    return true;
  }
  function revelar(p, r, c) {
    if (p.type === 'monster') { revelarPieza(p); return true; }
    return T().revelarUna(p.player, r, c);
  }
  // Daño de un efecto a un monstruo: su dueño pierde esos LP y se destruye
  // si el daño supera lo que resiste (igual que trampas y Lluvia de Flechas)
  function golpear(p, r, c, n, por) {
    const cae = n > resiste(G, p, r, c);
    T().quitarLP(p.player, n, { r, c, por, efecto: 'Daño al monstruo que lo destruyó' });
    if (cae) destroyPiece(p.player, r, c);
  }
  function acabado() {
    if (G.gameOver) return true;
    if (G.p1LP <= 0) endGame('p2'); else if (G.p2LP <= 0) endGame('p1');
    return G.gameOver;
  }

  // ── Elecciones del jugador ──────────────────────────────────────────
  let abierta = null; let cola = [];
  function elegir(titulo, texto, ops, cb) {
    if (abierta) { cola.push([titulo, texto, ops, cb]); return; }
    const partida = G; const caja = document.createElement('div');
    caja.id = 'efectoModal'; caja.className = 'dal-elige';
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', titulo);
    const cerrar = (v) => {
      if (!abierta || abierta.caja !== caja) return;
      clearTimeout(abierta.reloj); abierta = null; caja.remove();
      if (G !== partida || G.gameOver) { cola = []; return; }
      cb(v); renderBoard(); renderHand(); updateHUD();
      const sig = cola.shift(); if (sig) elegir(...sig);
    };
    const d = document.createElement('div'); d.className = 'dal-elige-caja';
    const h = document.createElement('h3'); h.textContent = titulo; d.appendChild(h);
    const t = document.createElement('p'); t.textContent = texto; d.appendChild(t);
    ops.forEach((x) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.txt; b.onclick = () => cerrar(x.v); d.appendChild(b); });
    const no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = 'No usar el efecto'; no.onclick = () => cerrar(null); d.appendChild(no);
    caja.appendChild(d); document.body.appendChild(caja);
    abierta = { caja, cerrar, reloj: setTimeout(() => cerrar(null), 20000) };
    const primero = d.querySelector('button'); if (primero && primero.focus) primero.focus();
  }
  const cancelar = () => { cola = []; if (abierta) abierta.cerrar(null); };
  const eligiendo = () => !!abierta;

  // ── Al ser invocado ─────────────────────────────────────────────────
  const INVOCAR = {
    9: (j, p, r, c) => { // Demonio Llameante
      const l = ocultasDe(otro(j)).sort((a, b) => Math.abs(a.r - r) + Math.abs(a.c - c) - Math.abs(b.r - r) - Math.abs(b.c - c));
      if (!l.length) return;
      destroyPiece(otro(j), l[0].r, l[0].c); sfx('destroy');
      avisa('🔥 DEMONIO', `${nombre(p)} destruye ${l[0].p.card.name}, que estaba boca abajo.`, 'bb-atk');
    },
    63: (j, p) => { // Kraken Primordial: empuja hacia el lado del rival
      const o = otro(j); const d = yo(o) ? 1 : -1; let n = 0;
      mons(o).slice().sort((a, b) => (b.r - a.r) * d).forEach((m) => {
        const q = pieza(m.r, m.c);
        if (movible(q) && libre(m.r + d, m.c)) { llevar(q, m.r, m.c, m.r + d, m.c); n++; }
      });
      avisa('🐙 KRAKEN', `${nombre(p)} hace retroceder a ${n} ${n === 1 ? 'monstruo' : 'monstruos'}.`, 'bb-atk');
    },
    78: (j, p, r, c) => { // Dragón de Hielo
      let n = 0;
      vecinas(r, c).forEach(([a, b]) => {
        const q = pieza(a, b);
        if (!q || q.type !== 'monster' || q.player === j) return;
        congelar(q, alcanzaTurno(q.player)); n++;
      });
      if (n) avisa('❄️ HIELO', `${nombre(p)} congela a ${n} ${n === 1 ? 'monstruo' : 'monstruos'} por 1 turno.`, 'bb-atk');
    },
    81: (j, p) => { // Oráculo Ancestral
      const o = otro(j);
      if (!T().revelarCampo(o)) return;
      mons(o).forEach((m) => { const q = pieza(m.r, m.c); if (q.facedown) q.asomada = true; });
      avisa('🔮 ORÁCULO', `${nombre(p)} ve todas las cartas boca abajo durante este turno.`, 'bb-magic');
    },
    107: (j, p, r, c) => { dice('✨ SACERDOTE', `${nombre(p)}: +${curar(j, 200, ref(p, r, c), 'Al ser invocado')} LP.`, 'bb-ok'); },
    160: (j) => { // Alquimista
      const mano = G[j + 'Hand']; const magias = mano.filter((k) => k.type === 'spell');
      if (!magias.length) return;
      const cambiar = (k) => {
        const i = mano.indexOf(k); if (!k || i < 0) return;
        const l = CARDS.filter((x) => x.type === 'spell' && x.id !== k.id);
        mano[i] = { ...l[Math.floor(Math.random() * l.length)] };
        avisa('⚗️ ALQUIMISTA', yo(j) ? `${k.name} se transforma en ${mano[i].name}.` : 'El rival transforma una magia de su mano.', 'bb-magic');
      };
      if (yo(j)) API.elegir('Alquimista', '¿Qué magia de tu mano transformas en otra al azar?', magias.map((k) => ({ txt: k.name, v: k })), cambiar);
      else cambiar(magias.find((k) => !k.dmg && !k.heal && !k.special)
        || magias.find((k) => !k.dmg && !k.heal && !k.destroyAll && !['destroy1', 'double', 'noSummon'].includes(k.special)));
    },
    64: (j) => copiar(j),
  };
  function alInvocar(j, p, r, c) {
    const f = INVOCAR[ef(p.card)];
    if (f) f(j, p, r, c);
    return acabado();
  }
  // Espectro del Caos: efecto del último monstruo rival destruido en combate
  function copiar(j) {
    const k = mem().ultimo[otro(j)];
    if (!k) return;
    mons(j).filter((m) => m.card.id === 64 && m.card.ef !== k.id).forEach((m) => {
      const p = pieza(m.r, m.c); m.card.ef = k.id; p.card.ef = k.id;
      avisa('👁️ ESPECTRO', `${nombre(p)} copia el efecto de ${k.name}.`, 'bb-magic');
      if (INVOCAR[k.id]) INVOCAR[k.id](j, p, m.r, m.c);
    });
  }

  // ── Al moverse ──────────────────────────────────────────────────────
  // pasos: casillas en las que se detuvo, en orden
  function alMover(j, p, r, c, pasos) {
    const o = otro(j); const id = ef(p.card);
    if (G.gameOver || pieza(r, c) !== p) return;
    if (id === 25) { // Gnomo Explorador
      let n = 0;
      pasos.forEach((k) => vecinas(k.r, k.c).forEach(([a, b]) => { const q = pieza(a, b); if (oculta(q) && q.player === o && revelar(q, a, b)) n++; }));
      if (n) avisa('🔎 GNOMO', `${nombre(p)} revela ${n} ${n === 1 ? 'carta' : 'cartas'} boca abajo.`, 'bb-magic');
    }
    if (id === 103 && terr(r, c) === 'earth' && robar(j)) avisa('🪲 ESCARABAJO', `${nombre(p)} llega a tierra: roba 1 carta.`, 'bb-ok');
    if (id === 171) { // Kobold: el terreno siempre está a la vista; revela lo que haya boca abajo en él
      const a = G[o + 'Pos'];
      const l = ocultasDe(o).filter((q) => Math.abs(q.r - a.r) + Math.abs(q.c - a.c) <= 2)
        .sort((x, y) => Math.abs(x.r - a.r) + Math.abs(x.c - a.c) - Math.abs(y.r - a.r) - Math.abs(y.c - a.c)).slice(0, 2);
      const n = l.filter((q) => revelar(q.p, q.r, q.c)).length;
      if (n) avisa('🔎 KOBOLD', `${nombre(p)} revela ${n} ${n === 1 ? 'carta' : 'cartas'} junto al avatar rival.`, 'bb-magic');
    }
    if (id === 111) { // Goblin Ladrón
      const ops = [];
      vecinas(r, c).forEach(([a, b]) => {
        const q = pieza(a, b);
        if (!oculta(q) || q.player !== o) return;
        [['arriba', -1, 0], ['abajo', 1, 0], ['a la izquierda', 0, -1], ['a la derecha', 0, 1]].forEach(([t, x, y]) => {
          if (libre(a + x, b + y)) ops.push({ txt: `Carta en fila ${a + 1}, columna ${b + 1}: ${t}`, v: { q, a, b, r: a + x, c: b + y } });
        });
      });
      const hacer = (v) => {
        if (!v || pieza(v.a, v.b) !== v.q || !libre(v.r, v.c)) return;
        if (!movible(v.q)) { avisa('👺 GOBLIN', 'Esa carta no se puede mover.', 'bb-info'); return; }
        llevar(v.q, v.a, v.b, v.r, v.c); avisa('👺 GOBLIN', `${nombre(p)} mueve una carta boca abajo.`, 'bb-info');
      };
      if (ops.length && yo(j)) API.elegir('Goblin Ladrón', '¿A dónde mueves la carta boca abajo del rival?', ops, hacer);
      else if (ops.length) { const a = G[j + 'Pos']; const d = (v) => Math.abs(v.r - a.r) + Math.abs(v.c - a.c); hacer(ops.map((x) => x.v).sort((x, y) => d(y) - d(x))[0]); }
    }
  }

  // ── Al ser destruido, por cualquier causa ───────────────────────────
  let enCombate = 0; let pendientes = [];
  const despues = (f) => { if (enCombate) pendientes.push(f); else f(); };
  function alDestruir(j, p, r, c) {
    const id = ef(p.card); const o = otro(j);
    delete p.card.ef;
    if (G.turn === j) { G.caidos = G.caidos || { p1: [], p2: [] }; G.caidos[j].push({ r, c }); } // Jinete Espectral
    if (id === 86) { G._bloqueo = { r, c, n: 2 }; avisa('🟤 BARRO', 'La casilla queda bloqueada hasta el fin del próximo turno.', 'bb-info'); }
    if (id === 114) { T().quitarLP(o, 150, { por: H().carta(j, p.card, r, c), efecto: 'Al ser destruido' }); dice('🐸 VENENO', 'Sapo Venenoso: 150 LP perdidos por veneno.', 'bb-atk'); }
    if (id === 179) despues(() => { // Poltergeist
      const l = ocultasDe(o).filter((q) => movible(q.p)).map((q) => ({ ...q, d: vecinas(q.r, q.c).filter(([a, b]) => libre(a, b)) })).filter((q) => q.d.length);
      if (!l.length) return;
      const q = l[Math.floor(Math.random() * l.length)]; const [a, b] = q.d[Math.floor(Math.random() * q.d.length)];
      llevar(q.p, q.r, q.c, a, b); avisa('👻 POLTERGEIST', 'Una carta boca abajo cambia de casilla.', 'bb-info');
    });
    if (id === 101) despues(() => { // Rata de Mazmorra
      const mano = G[j + 'Hand']; const l = mano.filter((k) => k.type !== 'monster');
      if (!l.length || campo(j).length >= MAX_MONSTERS) return;
      const hacer = (k) => {
        const i = mano.indexOf(k); const x = cercana(r, c);
        if (!k || i < 0 || !x || !ponerOculto(j, k, x.r, x.c)) return;
        mano.splice(i, 1); avisa('🐀 RATA', yo(j) ? `${k.name} queda boca abajo donde cayó la rata.` : 'El rival coloca una carta boca abajo.', 'bb-trap');
        T().alColocar(j, k);
      };
      if (yo(j)) API.elegir('Rata de Mazmorra', '¿Qué carta de tu mano colocas boca abajo?', l.map((k) => ({ txt: k.name, v: k })), hacer);
      else hacer(l.find((k) => k.type === 'trap') || null);
    });
  }

  // ── Combate ─────────────────────────────────────────────────────────
  // La pieza de v en (fr,fc) ataca a la de (tr,tc). Las trampas previas ya se
  // resolvieron. `desviado`: el ataque cambió de blanco y no hay avance.
  // `salida`: terreno donde empezó el ataque; si avanzó una casilla para llegar,
  // conserva los bonos del terreno del que salió.
  function combate(v, fr, fc, tr, tc, desviado, salida) {
    const A = pieza(fr, fc); const h = H(); const abierto = h.abierto('ataque');
    const s = abierto || h.ev('ataque', { carta: ref(A, fr, fc), desde: { r: fr, c: fc } });
    s.objetivo = ref(pieza(tr, tc), tr, tc); if (desviado) s.desviado = true;
    const f = () => resolver(v, fr, fc, tr, tc, desviado, salida || G.board[fr][fc].terrain, s);
    enCombate++;
    try { if (abierto) f(); else h.con(s, f); } finally { enCombate--; }
    if (!enCombate) { const l = pendientes; pendientes = []; if (!G.gameOver) l.forEach((f) => f()); }
    return acabado();
  }

  // Destruye en combate la pieza de j en (r,c). `por`: quien la destruye.
  // Devuelve false si el monstruo renace en su sitio.
  function matar(j, r, c, por, pr, pc) {
    const p = pieza(r, c); const m = monEn(j, r, c); const id = ef(p.card); const o = otro(j);
    if (id === 2 && !p._renacio) {
      p._renacio = true; p.card.atk = 1500; if (m) m.card.atk = 1500;
      revelarPieza(p); sfx('summon', { reino: p.card.habitat }); avisa('🦅 FÉNIX', '¡Fénix Eterno renace con 1500 ATK!', 'bb-ok');
      return false;
    }
    mem().ultimo[j] = { id, name: p.card.name };
    destroyPiece(j, r, c); sfx('destroy');
    if (id === 22) T().quitarLP(o, 100, { por: H().carta(j, p.card, r, c), efecto: 'Al ser destruido en combate' });
    if (id === 14) spawnFantasmaOnDeath(j, r, c);
    if (por && por.type === 'monster' && pieza(pr, pc) === por) {
      const n = alcanzaTurno(por.player);
      // Guerrero de Hielo: un monstruo destruido no puede congelarse, así que
      // el efecto se aplica a quien lo destruye a él
      if (id === 10) { congelar(por, n); avisa('❄️ HIELO', `${nombre(por)} queda congelado en su próximo turno.`, 'bb-atk'); }
      if (id === 106) { por.sinAtacar = n; por.sinAtacarEn = G.turnNum; avisa('🟢 ESLIME', `${nombre(por)} no podrá atacar en su próximo turno.`, 'bb-atk'); }
      if (id === 162) { por.slowed = Math.max(por.slowed || 0, n); por.slowedEn = G.turnNum; avisa('🐍 BASILISCO', `${nombre(por)} no podrá moverse en su próximo turno.`, 'bb-atk'); }
      if (id === 105) { dice('⚡ PEZ ELÉCTRICO', `200 de daño a ${nombre(por)}.`, 'bb-atk'); golpear(por, pr, pc, 200, H().carta(j, p.card, r, c)); }
      alMatar(por, pr, pc);
    }
    copiar(o);
    return true;
  }
  // `k` acaba de destruir un monstruo rival en combate
  function alMatar(k, r, c) {
    if (pieza(r, c) !== k) return;
    const j = k.player; const id = ef(k.card);
    if (id === 7 && robar(j)) avisa('🧙 ARCANO', `${nombre(k)} roba 1 carta.`, 'bb-magic');
    if (id === 19) { const p = otro(j) + 'Poison'; G[p] = (G[p] || 0) + 200; (G.venenos = G.venenos || {})[p] = ref(k, r, c); avisa('🐍 VENENO', 'Envenenado: -200 LP por turno.', 'bb-atk'); }
    if (id === 206) { T().quitarLP(otro(j), 150, { por: ref(k, r, c), efecto: 'Al destruir un monstruo' }); dice('🦎 SALAMANDRA', `${nombre(k)}: el rival pierde 150 LP.`, 'bb-atk'); }
    if (id === 61) { const m = monEn(j, r, c); k.card.atk += 500; if (m && m.card !== k.card) m.card.atk = k.card.atk; avisa('🐲 HIDRA', `${nombre(k)} gana +500 ATK.`, 'bb-ok'); }
  }

  function resolver(v, fr, fc, tr, tc, desviado, salida, suceso) {
    const o = otro(v); const A = pieza(fr, fc); const D = pieza(tr, tc);
    const esMon = A.type === 'monster'; const ida = esMon ? ef(A.card) : 0;
    const estabaOculta = oculta(D); let avanzo = false; let mato = false;
    // Ninja Sombrío ataca sin mostrar su carta
    if (!(ida === 71 && A.facedown)) revelarPieza(A);
    revelarPieza(D);
    suceso.carta = ref(A, fr, fc); suceso.objetivo = ref(D, tr, tc);
    const quieto = desviado || Math.abs(fr - tr) + Math.abs(fc - tc) > 1;
    const hab = esMon && R.enHabitat(A.card, salida);
    const activo = (x) => { A.acted = x; const m = monDeA(); if (m) m.acted = x; };
    const donde = () => { for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) if (pieza(r, c) === A) return { r, c }; return null; };
    const monDeA = () => { const d = donde(); return d && monEn(v, d.r, d.c); };
    if (esMon) { A.ataco = true; A.golpes = (A.golpes || 0) + 1; activo(true); }
    // El bono de arena sigue aplicándose solo cuando ataca el jugador
    const arena = (k, s) => (yo(v) && k ? getArenaCombatBonus(k, s) : 0);
    const partes = []; const zona = esMon ? arena(A.card, 'atk') : 0;
    let atk = esMon ? valorAtk(G, A, fr, fc, { ataca: true, terreno: salida, partes }) + zona : 500;
    if (!esMon) partes.push({ n: 500, t: 'avatar' }); if (zona) partes.push({ n: zona, t: 'zona de batalla' });
    const extra = (ida === 1 ? 300 : 0) + (ida === 15 ? 200 : 0) + (ida === 69 && hab ? 400 : 0);
    suceso.atk = { partes, total: atk };
    sfx('attack', { reino: esMon && !A.facedown ? A.card.habitat : null }); // una carta oculta no delata su reino
    const herir = (n, formula) => { // daño de combate al rival
      const hecho = T().quitarLP(o, n, { combate: true, r: tr, c: tc, clase: D.type === 'avatar' ? 'directo' : 'combate', por: suceso.carta, formula });
      if (yo(v) && hecho) trackMission('damage', hecho);
      if (ida === 99 && hecho) dice('🦇 VAMPIRO', `${nombre(A)} recupera ${curar(v, Math.floor(hecho / 2), suceso.carta, 'Mitad del daño hecho')} LP.`, 'bb-ok');
    };
    const otraVez = (sinMover) => {
      if (!esMon || G.gameOver || !donde() || A.frozen > 0 || A.sinAtacar > 0) return;
      A.ataco = false; if (sinMover) A.movio = true; activo(false);
    };

    const masEfecto = extra ? ` + ${extra} por su efecto` : '';
    if (D.type === 'avatar') {
      if (G[o + 'Shield']) { G[o + 'Shield'] = false; suceso.resultado = 'Bloqueado por el escudo'; dice('🛡 BLOQUEADO', yo(v) ? 'El escudo arcano del rival bloqueó el ataque.' : 'Tu escudo bloqueó el ataque.', 'bb-magic'); } else {
        suceso.resultado = `Golpea al avatar: ${atk + extra}`;
        dice(yo(v) ? '⚔ ATAQUE DIRECTO' : '⚔ IA ATACA', `¡${nombre(A)} inflige ${atk + extra} de daño directo!`, 'bb-atk');
        herir(atk + extra, `${atk} ATK${masEfecto}`);
      }
      seguir(); return;
    }

    const idd = ef(D.card); const md = monEn(o, tr, tc);
    D.atacadaEn = G.turnNum;
    // Quimera: el segundo blanco se elige antes de resolver el golpe
    const segundo = ida === 80 && !desviado ? vecinas(tr, tc).map(([r, c]) => ({ r, c, p: pieza(r, c) }))
      .filter((x) => x.p && x.p.type === 'monster' && x.p.player === o).sort((a, b) => (a.p.facedown - b.p.facedown) || valor(a) - valor(b))[0] : null;
    function valor(x) { return x.p.facedown ? 0 : resiste(G, x.p, x.r, x.c); }
    if (ida === 17) { T().cambiar(D, md, 'atk', -400, { j: v, n: 1 }); }
    if (ida === 166) { T().cambiar(D, md, 'def', -300); avisa('🌋 COLOSO', `${nombre(D)} pierde 300 DEF permanente.`, 'bb-atk'); }
    const pd = []; const za = arena(D.card, D.mode);
    let def = resiste(G, D, tr, tc, { partes: pd }) + za; if (za) pd.push({ n: za, t: 'zona de batalla' });
    const nota = (l, antes, n, t) => { if (n !== antes) l.push({ n: n - antes, t }); return n; };
    if (esMon && caza(A.card, D.card)) atk = nota(partes, atk, atk * 2, 'doble contra dragones');
    if (esMon && caza(D.card, A.card)) def = nota(pd, def, def * 2, 'doble contra dragones');
    if (idd === 4 && atk < 2000) atk = nota(partes, atk, Math.floor(atk * 0.5), 'mitad por el efecto del defensor');
    suceso.atk.total = atk; suceso.def = { dato: D.mode === 'atk' ? 'ATK del defensor' : 'DEF del defensor', partes: pd, total: def };

    const facil = (a, b) => caza(a, b) && b.lv <= 6;
    let gana = Math.sign(atk - def);
    if (gana === 0 && ida === 157 && idd !== 157) gana = 1; // Bárbaro: golpea primero
    if (gana === 0 && idd === 157 && ida !== 157 && esMon) gana = -1;
    if (esMon && facil(D.card, A.card)) gana = -1;
    if (ida === 67 || (esMon && facil(A.card, D.card))) gana = 1;

    if (gana > 0) {
      const dmg = (ida === 67 ? atk : Math.max(0, atk - def)) + extra;
      const enAtk = D.mode === 'atk';
      if (idd === 23 && ida !== 67 && atk < D.card.def) { suceso.resultado = 'El defensor resiste con su DEF'; dice('🪨 ESCUDO', '¡Golem Pequeño resistió con su DEF!', 'bb-info'); }
      else {
        mato = matar(o, tr, tc, A, fr, fc);
        suceso.resultado = mato ? 'Gana el atacante' : 'Gana el atacante, pero el defensor renace';
        if (mato) { dice(yo(v) ? '⚔ VICTORIA' : '⚔ IA', `${nombre(A)} destruyó a ${D.card.name}.`, 'bb-atk'); if (yo(v)) trackMission('kills'); }
      }
      if (ida === 67 || enAtk) herir(dmg, ida === 67 ? `${atk} ATK, ignora al defensor` : `${atk} ATK − ${def} del defensor${masEfecto}`); else if (extra) herir(extra, `${extra} por su efecto`);
      if (mato && estabaOculta) minero();
      if (mato && !quieto && pieza(fr, fc) === A && libre(tr, tc)) avanzar();
      const d = donde();
      if (mato && d) T().alMorir(o, D.card, d.r, d.c);
    } else if (gana < 0) {
      if (esMon) {
        const murio = matar(v, fr, fc, D, tr, tc);
        suceso.resultado = murio ? 'Gana el defensor: el atacante es destruido' : 'Gana el defensor: el atacante renace';
        dice(yo(v) ? '⚔ DERROTA' : '⚔ RECHAZADO', murio ? `${A.card.name} fue destruido.` : `${A.card.name} resiste.`, 'bb-atk');
        if (idd === 88 && murio) { D.boosted = (D.boosted || 0) + 400; if (md) md.boosted = D.boosted; avisa('🐻 BERSERKER', `${D.card.name} sobrevivió: +400 ATK hasta el fin de su próximo turno.`, 'bb-ok'); }
      } else { suceso.resultado = 'El avatar es repelido'; dice('⚔ REBOTE', `${nombre(A)} fue repelido.`, 'bb-atk'); }
      T().quitarLP(v, Math.max(0, def - atk), { combate: true, r: fr, c: fc, clase: 'reflejado', por: ref(D, tr, tc), formula: `${def} del defensor − ${atk} ATK` });
    } else {
      suceso.resultado = esMon ? 'Empate: ambos caen' : 'Empate: cae el defensor';
      dice('⚔ EMPATE', esMon ? 'Ambos monstruos se destruyen.' : `${D.card.name} es destruido.`, 'bb-atk');
      if (esMon) matar(v, fr, fc, null);
      mato = matar(o, tr, tc, null);
      if (mato && estabaOculta) minero();
    }

    // Defensores que responden al ataque
    if (idd === 70 && D.mode === 'def' && pieza(tr, tc) === D) { T().quitarLP(v, 300, { r: fr, c: fc, clase: 'reflejado', por: ref(D, tr, tc), efecto: 'Rebote al resistir en Defensa' }); dice('💎 REBOTE', 'Golem de Cristal devuelve 300 de daño.', 'bb-info'); }
    if (idd === 213 && pieza(tr, tc) === D && !G.gameOver) dice('🌳 ENT', `Ent Centenario resiste: +${curar(o, 100, ref(D, tr, tc), 'Al resistir un ataque')} LP.`, 'bb-ok');
    // Arponero Abisal: a quien ataca, si sigue en el tablero
    if (ida === 203 && pieza(tr, tc) === D && D.type === 'monster') { D.slowed = Math.max(D.slowed || 0, alcanzaTurno(o)); D.slowedEn = G.turnNum; avisa('🔱 ARPÓN', `${nombre(D)} no podrá moverse en su próximo turno.`, 'bb-atk'); }
    if (esMon && donde()) {
      if (idd === 85) { A.sinAtacar = alcanzaTurno(v); A.sinAtacarEn = G.turnNum; avisa('🧜 SIRENA', `${nombre(A)} queda aturdido: no atacará en su próximo turno.`, 'bb-info'); }
      if (idd === 158) { T().inmovilizar(A, monDeA(), 1); avisa('❄️ MEDUSA', `${nombre(A)} queda congelado 1 turno.`, 'bb-info'); }
    }
    if (acabado()) return;

    if (segundo && donde() && pieza(segundo.r, segundo.c) === segundo.p) {
      const p = segundo.p; revelarPieza(p); p.atacadaEn = G.turnNum;
      const res = resiste(G, p, segundo.r, segundo.c) + arena(p.card, p.mode); const enAtk = p.mode === 'atk';
      if (atk > res) {
        const d = donde();
        if (matar(o, segundo.r, segundo.c, A, d.r, d.c)) { avisa('🔥 QUIMERA', `El mismo ataque destruye también a ${p.card.name}.`, 'bb-atk'); if (yo(v)) trackMission('kills'); }
        if (enAtk) herir(atk - res, `segundo golpe: ${atk} ATK − ${res} del defensor`);
      } else avisa('🔥 QUIMERA', `${p.card.name} resiste el segundo golpe.`, 'bb-info');
      if (acabado()) return;
    }
    seguir();

    function minero() { if (ida === 120) { T().quitarLP(o, 200, { por: suceso.carta, efecto: 'Al destruir una carta boca abajo' }); dice('⛏️ MINERO', 'Carta boca abajo destruida: 200 LP perdidos.', 'bb-atk'); } }
    function avanzar() {
      const m = monEn(v, fr, fc); G.board[fr][fc].piece = null; G.board[tr][tc].piece = A;
      if (!esMon) { G[v + 'Pos'] = { r: tr, c: tc }; return; }
      if (m) { m.r = tr; m.c = tc; }
      avanzo = true;
    }
    function seguir() {
      if (acabado() || !esMon || !donde()) return;
      if (avanzo && !(ida === 90 && salida.id === 'ocean')) checkAdjacentTraps(tr, tc, v);
      if (G.gameOver || !donde()) return;
      if (ida === 6 && A.golpes < 2) otraVez(true); // Caballero Oscuro
      else if (ida === 79 && mato) { otraVez(true); avisa('⚔️ VALKIRIA', `${nombre(A)} puede atacar nuevamente.`, 'bb-ok'); } else if (!A.movio && !(A.frozen > 0) && R.actuaDosVeces(A.card, hab)) activo(false); // aún puede moverse
    }
  }

  // Una carta de campo boca abajo de `o` fue destruida por un ataque de v
  function rompioOculta(v, A) {
    if (A && A.type === 'monster' && ef(A.card) === 120) { T().quitarLP(otro(v), 200, { por: H().carta(v, A.card), efecto: 'Al destruir una carta boca abajo' }); dice('⛏️ MINERO', 'Carta boca abajo destruida: 200 LP perdidos.', 'bb-atk'); }
  }

  // ── Magias ──────────────────────────────────────────────────────────
  // Monstruos de `o` a los que puede afectar una magia del otro jugador
  function objetivosMagia(o, card) {
    const destruye = card.destroyAll || card.aoe || ['destroy1', 'bloodPact'].includes(card.special);
    const dano = card.aoe && card.dmg && !card.destroyAll;
    return mons(o).filter((m) => {
      const p = pieza(m.r, m.c); const id = ef(m.card);
      if (id === 11 && p.mode === 'def') return false; // Gigante de Piedra
      if (id === 163 && destruye) return false; // Golem de Sal
      if (id === 118 && dano && card.dmg < 400) return false; // Ánima Flotante
      if (id === 180 && dano && terr(m.r, m.c) === 'mountain') return false; // Oso Polar
      if (firme(p, m.r, m.c) && ['whirlwind', 'returnAll'].includes(card.special)) return false;
      return true;
    });
  }
  // Mago de Trueno y Aprendiz de Fuego: una vez por magia de daño
  const masDano = (j) => mons(j).reduce((s, m) => s + (ef(m.card) === 89 ? 200 : ef(m.card) === 112 ? 100 : 0), 0);
  function trasMagia(j) { // Reina de las Sombras
    mons(j).filter((m) => ef(m.card) === 68).forEach(() => { if (robar(j)) avisa('👑 REINA', yo(j) ? 'Reina de las Sombras: robas 1 carta.' : 'El rival roba 1 carta.', 'bb-magic'); });
  }

  // ── Turnos ──────────────────────────────────────────────────────────
  function inicioTurno(j) {
    mons(j).slice().forEach((m) => {
      const p = pieza(m.r, m.c); if (!p || !mons(j).includes(m)) return;
      const id = ef(m.card); const t = terr(m.r, m.c);
      const hueco = () => vecinas(m.r, m.c).find(([a, b]) => libre(a, b));
      if (id === 161 && t === 'prairie') { const n = curar(j, 100, ref(p, m.r, m.c), 'Inicio de turno en pradera'); if (n) dice('☀️ GUERRERO SOLAR', `${nombre(p)}: +${n} LP.`, 'bb-ok'); }
      if (id === 224 && t === 'forest' && !p.facedown) {
        const n = curar(j, Math.min(300, 100 * mons(j).filter((x) => x.card.habitat === 'forest' && !pieza(x.r, x.c).facedown).length), ref(p, m.r, m.c), 'Inicio de turno en bosque');
        if (n) dice('🐉 DRAGÓN ESMERALDA', `${nombre(p)}: +${n} LP.`, 'bb-ok');
      }
      if (id === 177 && t === 'mountain' && robar(j)) avisa('🎶 CANTOR', `${nombre(p)}: 1 carta adicional.`, 'bb-ok');
      if (id === 165 && t === 'forest') { // Druida: trampa común que se activa por cercanía
        const l = CARDS.filter((k) => k.type === 'trap' && (k.rarityBase || k.rarity) === 'common' && (T().T[T().clave(k)] || {}).en === 'cerca'); const x = hueco();
        if (x && l.length && ponerOculto(j, l[Math.floor(Math.random() * l.length)], x[0], x[1])) avisa('🌳 DRUIDA', `${nombre(p)} coloca una trampa boca abajo.`, 'bb-trap');
      }
      if (id === 167) { // Señor de los Lobos: cada tercer turno propio
        m._manada = (m._manada || 0) + 1; const x = hueco();
        if (m._manada % 3 === 0 && x && ponerOculto(j, CARDS.find((k) => k.id === 24), x[0], x[1])) avisa('🐺 MANADA', `${nombre(p)} llama a un Lobo de la Estepa.`, 'bb-ok');
      }
      if (id === 170 && hueco() && mons(j).length < MAX_MONSTERS) { // Nigromante Supremo
        const l = G[j + 'Grave'].filter((k) => k.type === 'monster' && k.monType === 'zombie' && k.rarity === 'common');
        const hacer = (k) => {
          const g = G[j + 'Grave']; const i = g.indexOf(k); const x = hueco();
          if (!k || i < 0 || !x) return;
          const limpia = CARDS.find((q) => q.id === k.id) || k;
          if (ponerOculto(j, limpia, x[0], x[1])) { g.splice(i, 1); avisa('💀 NIGROMANTE', yo(j) ? `${k.name} vuelve boca abajo.` : 'El rival trae un monstruo del cementerio.', 'bb-magic'); }
        };
        const mejor = l.slice().sort((a, b) => b.atk - a.atk);
        if (mejor.length) { if (yo(j)) API.elegir('Nigromante Supremo', '¿Qué no-muerto traes del cementerio, boca abajo?', mejor.slice(0, 5).map((k) => ({ txt: `${k.name} (${k.atk} / ${k.def})`, v: k })), hacer); else hacer(mejor[0]); }
      }
      if (id === 95) { // Sacerdotisa Lunar
        const l = campo(j).filter((f) => f.card.type === 'trap');
        const hacer = (f) => {
          if (!f || !campo(j).includes(f)) return;
          G.board[f.r][f.c].piece = null; G[j + 'Field'] = campo(j).filter((x) => x !== f); G[j + 'Hand'].push(f.card);
          avisa('🌙 SACERDOTISA', yo(j) ? `${f.card.name} vuelve a tu mano.` : 'El rival recoge una trampa.', 'bb-magic');
        };
        // La IA solo recoge una trampa que ya no puede sorprender
        if (l.length && yo(j)) API.elegir('Sacerdotisa Lunar', '¿Qué trampa devuelves a tu mano?', l.map((f) => ({ txt: f.card.name, v: f })), hacer);
        else hacer(l.find((f) => pieza(f.r, f.c).conocida));
      }
    });
    return acabado();
  }
  function finTurno(j) {
    if (yo(j)) cancelar();
    if (G._bloqueo && --G._bloqueo.n <= 0) delete G._bloqueo;
    if (G.caidos) G.caidos[j] = [];
    mons(otro(j)).forEach((m) => { const p = pieza(m.r, m.c); if (p) p.asomada = false; });
    mons(j).forEach((m) => { const p = pieza(m.r, m.c); if (p) { p.golpes = 0; p.justSummoned = false; } });
  }

  const API = { valorAtk, valorDef, resiste, caza, combate, alInvocar, alMover, alDestruir, rompioOculta, objetivosMagia, firme, curar, masDano, trasMagia, inicioTurno, finTurno, elegir, cancelar, eligiendo, INVOCAR };
  root.DAL_EFECTOS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
