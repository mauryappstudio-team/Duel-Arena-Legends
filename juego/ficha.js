/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Ficha completa de una carta (juego/ficha.js)
 *
 *  datos(card, op) es pura: reúne lo que la ficha muestra, sacado del
 *  catálogo y de las mismas reglas que usa el duelo (juego/reglas.js).
 *  html(card, op) lo dibuja. index.html decide qué botones van al pie.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const R = root.DAL_REGLAS || require('./reglas.js');
  const TIPO = { monster: 'Monstruo', spell: 'Magia', trap: 'Trampa' };
  const RAREZA = { legendary: 'Legendaria', epic: 'Épica', rare: 'Rara', uncommon: 'Poco común', common: 'Común' };
  const CLASE = { dragon: 'Dragón', beast: 'Bestia', warrior: 'Guerrero', spellcaster: 'Hechicero', zombie: 'No-muerto', fiend: 'Demonio', winged: 'Alado', rock: 'Roca', aqua: 'Acuático', machine: 'Máquina' };
  const TERRENO = { prairie: 'Pradera', forest: 'Bosque', mountain: 'Montaña', ocean: 'Océano', dark: 'Oscuridad', volcano: 'Volcán', earth: 'Tierra', ice: 'Hielo' };

  // ── Trampas: cuándo actúan (según juego/trampas.js) y cuánto duran ──
  const ZONA = 'Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa o a una carta que esté en una de esas casillas, antes del combate.';
  const CUANDO_TRAMPA = {
    cerca: ZONA,
    ataque: 'Un monstruo rival ataca, desde cualquier casilla del tablero.',
    directo: 'Un monstruo rival ataca directamente a tu avatar, desde cualquier casilla.',
    magia: 'El rival activa una magia.',
    dano: 'Tu avatar recibe daño en combate.',
    muerte: 'Un ataque rival destruye uno de tus monstruos.',
    nunca: 'El rival la destruye mientras está boca abajo.',
  };
  const CONDICION = {
    bottomless: 'Solo si el atacante tiene 1500 ATK o más.',
    judgment: 'Solo si el rival tiene 3 monstruos o más.',
    devilPact: 'Solo si el rival tiene menos de 500 LP. Se comprueba también al terminar cada turno.',
    echo: 'Solo si ya se activó otra trampa tuya de zona.',
    warCry: 'Solo si tienes monstruos en el tablero.',
    redirect: 'Solo si tienes otro monstruo con más DEF que el atacado.',
    swapStats: 'Solo si el atacante tiene más ATK que DEF.',
    negate1: 'También cuando activa una trampa.',
    timeLoop: 'También cuando activa una trampa.',
    lightBarrier: 'Contra un monstruo o contra tu avatar.',
  };
  const DURACION = {
    freeze: 'Lo que queda del turno y los 2 turnos siguientes del monstruo.',
    web: 'Lo que queda del turno y los 2 turnos siguientes del monstruo.',
    abyss: 'Lo que queda del turno y los 3 turnos siguientes del monstruo.',
    iceStorm: 'Lo que queda del turno y el turno siguiente del monstruo.',
    whirlTrap: 'Lo que queda del turno y 1 o 2 turnos siguientes del monstruo.', roots: 'Lo que queda del turno y 1 o 2 turnos siguientes del monstruo.', avalanche: 'La pérdida de ATK es permanente.',
    slow: 'El próximo turno del monstruo.',
    weaken800: 'Permanente.', gravityTrap: 'Permanente.',
    quake: 'Hasta el final de tu próximo turno.',
    noAtk: 'Ese turno.', id151: 'El daño es inmediato; la inmovilidad dura ese turno.',
    pushBack: 'Ese turno.', slip: 'Ese turno.', darkVortex: 'Ese turno.', warCry: 'Ese turno.', swapStats: 'Ese turno.', fakeTrap: 'Ese turno.',
    interrupt: 'El próximo turno del rival.', masterTrap: 'Hasta el final del próximo turno del rival.',
    fog: 'Hasta el final del próximo turno del rival.', dmgMirror: 'Hasta que recibas el próximo daño.',
    // Magias
    shield: 'Este turno y el turno siguiente del rival.', double: 'Hasta el final de tu turno.', noSummon: 'El próximo turno del rival.',
    tide: 'Este turno.', fury: 'Hasta el final de tu turno.', bastion: 'Hasta el final del próximo turno del rival.',
    revealTraps: 'Este turno.', alertReveal: 'Este turno.', weaken: 'Este turno.', stealPower: 'Hasta el final de tu turno.',
    massSummon: 'Este turno.', luckyDraw: 'Este turno.', defBarrier: '2 turnos.', extraMove: 'Este turno.', tailwind: 'Este turno.',
    paralyze: 'El próximo turno del monstruo.', crystalize: 'Los 2 próximos turnos del monstruo.', powerPotion: 'Hasta el final de tu turno.',
    forceShield: 'Hasta que recibas el próximo ataque.', changeTerrain: 'Este turno.',
  };
  const INMEDIATO = 'Inmediato: se resuelve al activarse.';

  // Monstruos: el momento se lee del propio texto de la carta
  // Dónde sale cada rareza (juego/rarezas.js, campaña y misiones)
  const ORIGEN = {
    common: 'Duelos, misiones y sobres', uncommon: 'Duelos y sobres', rare: 'Duelos, campaña, misiones y sobres',
    epic: 'Campaña y sobres Élite o Premium', legendary: 'Sobre Premium y Pase de Batalla',
  };
  const origen = (card, e) => (e === 'reserva' ? 'Llegará con su reino, en otra temporada'
    : e === 'progresion' && card.rarity !== 'legendary' ? `Sobre Premium. Desde Oro I, también: ${ORIGEN[card.rarity].toLowerCase().replace('élite', 'Élite').replace('premium', 'Premium')}` : ORIGEN[card.rarity] || ORIGEN.common);
  const CUANDO_MONSTRUO = [
    [/^boca arriba y en bosque/i, 'Siempre que esté boca arriba en bosque. La recuperación, al comenzar tu turno.'],
    [/^(sin efecto|unidad de combate básica)/i, null],
    [/no puede ser destruid[oa]/i, 'Siempre, mientras está en el tablero.'],
    [/^(al ser|al) invoca/i, 'Al ser invocado.'],
    [/al ser destruid|vez que sea destruid|que lo destruy/i, 'Al ser destruido.'],
    [/(cuando destruye|al destruir|que destruya?|monstruo que destruye)/i, 'Al destruir una carta rival en combate.'],
    [/al inicio de|inicio de cada/i, 'Al comenzar tu turno.'],
    [/turno del rival/i, 'Durante el turno del rival.'],
    [/turno 1 de la partida/i, 'En el primer turno del duelo.'],
    [/que la ataque|recibe un ataque|absorbe un ataque/i, 'Al ser atacado.'],
    [/magia/i, 'Cuando se activa una magia.'],
    [/trampa tuya|colocar una trampa/i, 'Cuando usas una trampa tuya.'],
    [/^al moverse|moverse|movimiento/i, 'Al moverse.'],
    [/al atacar|ataca|atacar|ataque/i, 'Al atacar.'],
  ];
  function cuandoMonstruo(txt) {
    const f = CUANDO_MONSTRUO.find(([re]) => re.test(txt));
    return f ? f[1] : 'Siempre, mientras está en el tablero.';
  }
  function duraMonstruo(txt, cuando) {
    if (!cuando) return null;
    if (/permanente/i.test(txt)) return 'Permanente.';
    const max = txt.match(/máximo (\d+) turnos/i);
    if (max) return `Hasta ${max[1]} turnos.`;
    if (/fin del turno siguiente/i.test(txt)) return 'Hasta el final del turno siguiente.';
    if (/fin del turno|ese turno|ese mismo turno|mismo turno|durante el turno en que/i.test(txt)) return 'Ese turno.';
    if (/turno siguiente|siguiente turno|por 1 turno|congelado 1 turno|durante 1 turno/i.test(txt)) return '1 turno.';
    if (/^Siempre/.test(cuando) || /mientras/i.test(txt)) return 'Mientras siga en el tablero.';
    return 'Se aplica cada vez que se cumple la condición.';
  }

  /** op: { regla, atk, def, habitatActivo } — los dos últimos, para una pieza en juego */
  function datos(card, op = {}) {
    const d = { id: card.id, nombre: card.name, tipo: TIPO[card.type], rareza: RAREZA[card.rarity] || '', efecto: card.effect || 'Sin efecto especial.', filas: [] };
    const k = card.special || 'id' + card.id;
    if (card.type === 'monster') {
      const n = R.sacrificios(card, op.regla);
      const normal = card.id === R.ESPECIAL.dosPasosSiempre ? 2 : 1;
      d.clase = CLASE[card.monType] || '';
      d.nivel = card.lv; d.atk = card.atk; d.def = card.def; d.sacrificios = n;
      d.pasos = { normal, habitat: 2 };
      d.habitat = TERRENO[card.habitat] || 'Ninguno';
      d.filas.push(['Hábitat natural', `${d.habitat}: +20 % de ATK y DEF`]);
      d.filas.push(['Movimiento', normal === 2 ? 'Hasta 2 pasos en cualquier terreno' : '1 paso; hasta 2 si empieza en su hábitat']);
      d.filas.push(['Ataque', alcanceTxt(card)]);
      d.filas.push(['Sacrificios', n ? `${n} ${n === 1 ? 'monstruo tuyo' : 'monstruos tuyos'}` : 'Ninguno']);
      d.cuando = cuandoMonstruo(d.efecto); d.dura = duraMonstruo(d.efecto, d.cuando);
    } else if (card.type === 'spell') {
      d.cuando = 'La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero.';
      if (card.id === 121) d.cuando += ' No sirve si el rival tiene menos de 1000 LP.';
      d.dura = DURACION[k] || INMEDIATO;
    } else {
      const T = root.DAL_TRAMPAS && root.DAL_TRAMPAS.T;
      const en = T && T[k] ? T[k].en : 'cerca';
      d.zona = en === 'cerca';
      d.cuando = CUANDO_TRAMPA[en] + (CONDICION[k] ? ' ' + CONDICION[k] : '');
      d.dura = DURACION[k] || INMEDIATO;
      d.filas.push(['Colocación', 'Boca abajo, en una casilla libre cerca de tu avatar']);
      d.filas.push(['Al activarse', k === 'multiTrap' ? 'Va al cementerio y deja una copia' : 'Se revela y va al cementerio']);
    }
    const N = root.DAL_REINOS;
    if (N && op.coleccion) {
      const r = N.reinoDe(card); const e = N.disponibilidad(card);
      if (r) d.filas.push([card.type === 'monster' ? 'Reino' : 'Afinidad', r.nombre]);
      if (card.type !== 'monster') d.filas.push(['Uso', N.clase(card) === 'especializada' ? `Especializada: pensada para monstruos o casillas de ${TERRENO[card.clan]}` : N.clase(card) === 'combinacion' ? 'De combinación: sirve en cualquier mazo' : 'Universal: sirve en cualquier mazo']);
      d.filas.push(['Cómo se consigue', origen(card, e)]);
    }
    if (d.cuando) d.filas.push(['Se activa', d.cuando]);
    if (d.dura) d.filas.push(['Duración', d.dura]);
    return d;
  }
  function alcanceTxt(card) {
    const base = '1 casilla; hasta 2 si empieza en su hábitat, sin diagonales';
    if (card.id === R.ESPECIAL.golpeADos) return base + '. En cualquier terreno, un monstruo a 2 en línea recta';
    if (R.ESPECIAL.tiroAvatar.includes(card.id)) return base + '. En cualquier terreno, el avatar rival en línea recta despejada';
    return base;
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  function html(card, op = {}) {
    const d = datos(card, op);
    const arte = root.DAL_ARTE && !op.sinArte ? root.DAL_ARTE.cardArt(card, { tag: 'ficha' }) : `<span class="fc-ico">${esc(card.ico)}</span>`;
    const estrella = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L10 15.1l-5.6 3.1 1.2-6.3L1 7.6l6.3-.8z"/></svg>';
    const zona = d.zona ? `<div class="fc-zona" role="img" aria-label="Zona de activación: las cuatro casillas contiguas en forma de signo más">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i class="${i === 4 ? 'fc-t' : i % 2 ? 'fc-on' : ''}"></i>`).join('')}</div>` : '';
    return `<div class="fc fc-${card.type} fc-${card.rarity}">
      <div class="fc-arte">${arte}</div>
      <div class="fc-datos">
        <h3 id="modalCardName">${esc(d.nombre)}</h3>
        <p class="fc-tipo">${[d.tipo, d.clase, d.rareza].filter(Boolean).map(esc).join(' · ')}</p>
        ${d.nivel ? `<p class="fc-nivel" aria-label="Nivel ${d.nivel}"><b>Nivel ${d.nivel}</b><span>${estrella.repeat(d.nivel)}</span></p>
        <div class="fc-valores"><div class="fc-atk"><small>ATK</small><b>${op.atk || d.atk}</b></div><div class="fc-def"><small>DEF</small><b>${op.def || d.def}</b></div></div>` : ''}
        <div class="fc-efecto"><small>Efecto</small><p>${esc(d.efecto)}</p></div>
        ${zona}
        <dl>${d.filas.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
        ${(op.estados || []).map((e) => `<p class="fc-estado">${esc(e.largo)}</p>`).join('')}
      </div></div>`;
  }

  const API = { datos, html, TERRENO, CLASE };
  root.DAL_FICHA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
