/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Portada, navegación y centro de batalla
 *  (av/portada.js · orden 20261222-904)
 *
 *  Presentación: portada con dos duelistas y tablero 7×7, cabecera, banner
 *  de temporada, barra inferior de cinco accesos, pantallas Batalla, Clan,
 *  Más y Ajustes, y Zonas ilustradas. Lee el estado del motor; las acciones
 *  usan sus funciones (goTo, startBattle, setDiff, selectArena, toggleMute).
 *  Se desactiva con ?av=0, igual que el resto de la capa.
 *
 *  Orden 20261223-908: estructura según la portada oficial (banner sobre el
 *  botón, «DUELO RÁPIDO VS IA», ocho accesos y barra inferior) con un lugar
 *  reservado para cada pieza ilustrada. Mientras una pieza no figure en
 *  PIEZAS_LISTAS se ve lo que ya existía. Los duelistas SVG son PROVISIONALES.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  // Banner intercambiable: agregar aquí la temporada siguiente y cambiar BP_SEASON
  const TEMPORADAS = {
    1: { nombre: 'El Despertar de los Dragones', arte: 'av/img/cartas/dragon.webp', foco: '50% 22%' },
  };
  const ESLOGAN = 'EL MUNDO ES TU TABLERO';

  // Territorios del tablero de portada: P pradera, B bosque, O océano, V volcán,
  // M montaña, T tierra, H hielo, S oscuridad
  const MAPA = ['HHMMSSS', 'HHMMSSV', 'BBMTSVV', 'BBPTTVV', 'BPPPTTV', 'OOPPTMM', 'OOOPPMM'];
  const TERRENO = { P: 'prairie', B: 'forest', O: 'ocean', V: 'volcano', M: 'mountain', T: 'earth', H: 'ice', S: 'dark' };

  const NAV = [
    { id: 'title', txt: 'Inicio', grupo: ['title'], d: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z' },
    { id: 'album', txt: 'Cartas', grupo: ['album', 'deckbuilder', 'deckselect'], d: 'M8 3h11v15H8zM5 6v15h11' },
    { id: 'batalla', txt: 'Batalla', grupo: ['batalla', 'arenaselect', 'campaign'], d: 'M4 3l11 11M4 3v4m0-4h4M20 3L9 14M20 3v4m0-4h-4M6 15l4 4m8-4l-4 4M5 20l3-3m11 3l-3-3' },
    { id: 'clan', txt: 'Clan', grupo: ['clan'], d: 'M12 3l8 3v6c0 5-3.5 7.8-8 9-4.5-1.2-8-4-8-9V6zM12 8v7M9 11h6' },
    { id: 'mas', txt: 'Más', grupo: ['mas', 'ajustes', 'dailymissions', 'battlepass', 'ranking', 'shop'], d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  ];

  // Piezas ilustradas de la portada: hojas de columnas × filas en
  // av/portada-img/<id>.webp (encargos en scripts/ilustraciones/portada.json).
  const PIEZAS = {
    fondo: [1, 1], caballero: [1, 1], hechicera: [1, 1], logotipo: [1, 1], 'marco-temporada': [1, 1],
    estandartes: [2, 1], criaturas: [2, 1], 'iconos-1': [2, 2], 'iconos-2': [2, 2], 'iconos-3': [3, 3], 'boton-y-barra': [1, 2],
  };
  // Tamaño de cada archivo: reserva el lugar exacto antes de que la imagen cargue,
  // así la portada no se reacomoda. Si un archivo cambia de proporción, actualizarlo.
  const MEDIDAS = {
    fondo: [756, 1344], caballero: [830, 1057], hechicera: [829, 994], logotipo: [1168, 593], 'marco-temporada': [1244, 357],
    estandartes: [1012, 790], criaturas: [1202, 661], 'iconos-1': [826, 762], 'iconos-2': [790, 770], 'iconos-3': [780, 756], 'boton-y-barra': [672, 620],
  };
  // Para activar una pieza aprobada: agregar aquí su id, su medida y su archivo a sw.js.
  const PIEZAS_LISTAS = Object.keys(PIEZAS);

  // Los ocho accesos, en el orden de la referencia. icono: [hoja, celda]
  const ACCESOS = [
    { ir: 'campaign', txt: 'Campaña', glifo: 'mapa', icono: ['iconos-1', 0] },
    { ir: 'dailymissions', txt: 'Misiones diarias', glifo: 'mision', icono: ['iconos-1', 1] },
    { ir: 'battlepass', txt: 'Pase de batalla', glifo: 'pase', icono: ['iconos-1', 2] },
    { ir: 'deckbuilder', txt: 'Crear mazo', glifo: 'cartas', icono: ['iconos-1', 3] },
    { ir: 'album', txt: 'Mi álbum de cartas', glifo: 'cartas', icono: ['iconos-2', 0] },
    { ir: 'arenaselect', txt: 'Zona de batalla', glifo: 'zona', icono: ['iconos-2', 1] },
    { ir: 'ranking', txt: 'Mi ranking', glifo: 'liga', icono: ['iconos-2', 2] },
    { ir: 'shop', txt: 'Tienda', glifo: 'tienda', icono: ['iconos-2', 3] },
  ];

  const API = { TEMPORADAS, ESLOGAN, MAPA, TERRENO, NAV, PIEZAS, MEDIDAS, PIEZAS_LISTAS, ACCESOS, duelista };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /** Duelista original de perfil, mirando a la derecha, con un celular en la mano. */
  function duelista(k, c) {
    const pelo = c.largo
      ? `<path d="M60 44C40 40 24 62 26 92c1 26-10 44-20 58 20 4 38-6 46-26 6-16 4-34 12-48z" fill="url(#${k}h)"/><path d="M30 96c-1 20-8 34-16 46M40 98c0 16-5 30-14 42" stroke="${c.brilloPelo}" stroke-width="1.6" fill="none" opacity=".5"/>`
      : '';
    const flequillo = c.largo
      ? '<path d="M54 82C44 60 54 36 82 34c22-1 34 12 35 28-8-7-17-10-27-9-4 9-12 13-20 14-2 8-6 13-16 15z"/>'
      : '<path d="M52 84C40 74 40 60 46 52l-10-2 14-8-6-10 16 4 2-13 13 9 10-12 6 13 15-6-3 12 13 3-9 7c5 4 7 9 7 15-9-7-20-9-30-6-3 8-9 12-17 13 0 6-4 12-11 13-1-4-6-6-8-2z"/>';
    return `<svg viewBox="0 0 220 330" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.pelo[0]}"/><stop offset="1" stop-color="${c.pelo[1]}"/></linearGradient>
        <linearGradient id="${k}s" x1="1" y1="0" x2="0" y2=".6"><stop offset="0" stop-color="${c.piel[0]}"/><stop offset=".55" stop-color="${c.piel[1]}"/><stop offset="1" stop-color="${c.piel[2]}"/></linearGradient>
        <linearGradient id="${k}j" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ropa[0]}"/><stop offset=".45" stop-color="${c.ropa[1]}"/><stop offset="1" stop-color="${c.ropa[2]}"/></linearGradient>
        <linearGradient id="${k}m" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ropa[0]}"/><stop offset="1" stop-color="${c.ropa[1]}"/></linearGradient>
        <radialGradient id="${k}g"><stop offset="0" stop-color="${c.luz}" stop-opacity=".95"/><stop offset="1" stop-color="${c.luz}" stop-opacity="0"/></radialGradient>
      </defs>
      ${pelo}
      <path d="M66 100l30 4 2 34-38 2z" fill="${c.piel[2]}"/>
      <path d="M58 134C30 142 14 164 10 204L4 330h132l-4-122c-1-34-14-62-36-72l-16 10z" fill="url(#${k}j)"/>
      <path d="M62 132l18 26 20-22 8 6-22 40-34-40z" fill="${c.ropa[2]}"/>
      <path d="M80 160l6 20 1 150" stroke="${c.oro}" stroke-width="3" fill="none"/>
      <path d="M22 250l112-6" stroke="${c.oro}" stroke-width="5" opacity=".85"/><rect x="78" y="237" width="20" height="18" rx="4" fill="${c.oro}"/><path d="M88 240l5 6-5 6-5-6z" fill="${c.luz}"/>
      <path d="M96 138c22 10 34 38 36 70" stroke="${c.luz}" stroke-width="2.5" fill="none" opacity=".8"/>
      <path d="M52 80C48 54 64 40 86 41c20 1 30 14 30 30 0 5 1 8 4 13 2 3 1 5-3 6 1 4 0 6-2 7 1 3 0 5-3 6 0 8-4 12-14 11l-8-1c-6 6-14 6-20 0C60 106 54 94 52 80z" fill="url(#${k}s)"/>
      <path d="M66 82c-6-4-10 2-7 9 2 5 7 7 10 4z" fill="${c.piel[1]}"/><path d="M65 86c-3 0-3 4 0 6" stroke="${c.piel[2]}" stroke-width="1.5" fill="none"/>
      <path d="M97 75c4-4 11-4 14-1-1 6-4 9-8 9-3 0-5-3-6-8z" fill="#fff"/><ellipse cx="106" cy="77.5" rx="3.3" ry="5" fill="${c.ojo}"/><circle cx="107" cy="75.5" r="1.3" fill="#fff"/>
      <path d="M95 75c4-5 12-6 17-2" stroke="#1a1020" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M94 66c5-4 12-4 17 0" stroke="${c.pelo[1]}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M104 101c4 1 7 0 9-2" stroke="${c.piel[2]}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <g fill="url(#${k}h)">${flequillo}</g>
      <path d="M60 50c10-9 24-13 38-11M56 60c5-6 11-10 18-13" stroke="${c.brilloPelo}" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>
      <circle cx="176" cy="150" r="54" fill="url(#${k}g)" opacity=".75"/>
      <path d="M34 164c-12 22-10 48 6 60 18 12 62 2 100-24l-12-26c-24 12-42 18-50 16 4-14 4-30-4-42-12-12-30-6-40 16z" fill="url(#${k}m)"/>
      <path d="M44 214c24 8 58-2 88-22" stroke="${c.ropa[2]}" stroke-width="3" fill="none" opacity=".5"/>
      <path d="M124 170l18 32 10-6-16-33z" fill="${c.oro}"/>
      <path d="M134 168c10-8 22-12 32-10l10 6c4 4 2 9-3 9l4 5c1 5-2 7-6 6 0 5-3 7-7 5-6 6-14 9-22 9z" fill="url(#${k}s)"/>
      <g transform="rotate(14 170 140)"><rect x="156" y="104" width="30" height="58" rx="5" fill="#14121c" stroke="${c.oro}" stroke-width="1.5"/><rect x="159" y="109" width="24" height="47" rx="2" fill="${c.luz}"/><path d="M171 118l8 14-8 14-8-14z" fill="#fff" opacity=".85"/></g>
      <path d="M150 166c8-4 16-5 24-2" stroke="${c.piel[2]}" stroke-width="2" fill="none"/>
    </svg>`;
  }

  if (typeof document === 'undefined' || !document.documentElement.classList.contains('av-on') || typeof goTo !== 'function') return;

  const $id = (i) => document.getElementById(i);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const I = {
    moneda: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f0b42c"/><circle cx="12" cy="12" r="7.5" fill="#ffd866"/><path d="M12 7l4 5-4 5-4-5z" fill="#c07d0c"/></svg>',
    gema: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#2aa8f5"/><path d="M6 3l6 6 6-6zM2 9h20" fill="#8fe0ff"/><path d="M8 9h8l-4 12z" fill="#5cc8ff"/></svg>',
    campana: svg('M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4'),
    ajustes: svg('M12 8.500a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M19 5l-2 2M7 17l-2 2'),
    mapa: svg('M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14m6-12v14'),
    mision: svg('M9 3h6v4H9zM7 5H5v16h14V5h-2M8 13l3 3 5-6'),
    pase: svg('M5 8l3.5 3L12 5l3.5 6L19 8l-2 10H7zM7 21h10'),
    liga: svg('M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4m10-4h3a3 3 0 01-3 4M12 14v4m-4 3h8'),
    tienda: svg('M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2'),
    zona: svg('M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 7.500a2.5 2.5 0 100 5 2.5 2.5 0 000-5z'),
    rayo: svg('M13 2L4 14h7l-1 8 9-12h-7z'),
    candado: svg('M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z'),
    volver: svg('M15 5l-7 7 7 7'),
    cartas: svg(NAV[1].d),
    espadas: svg(NAV[2].d),
  };
  const COL_A = { pelo: ['#4a3a6e', '#17122a'], brilloPelo: '#8fb8ff', piel: ['#ffe3c8', '#eeb48c', '#a8674c'], ropa: ['#4f9dff', '#1f4fb8', '#0d1f52'], oro: '#f2ca50', luz: '#5cc8ff', ojo: '#1f6fd0' };
  const COL_B = { pelo: ['#f0703a', '#7a1f1a'], brilloPelo: '#ffd9a0', piel: ['#ffdcbc', '#dc9a70', '#8a4a38'], ropa: ['#ff6a4a', '#b0243a', '#4a0c26'], oro: '#f2ca50', luz: '#ffb347', ojo: '#b0541a', largo: true };

  // Lugar reservado para una pieza. El respaldo se ve si la pieza no está en
  // PIEZAS_LISTAS o si su archivo no se puede cargar.
  const lugar = (pieza, celda) => `data-pieza="${pieza}" data-celda="${celda || 0}"`;
  const hueco = (cls, pieza, celda, respaldo) => `<span class="pt-hueco ${cls}" ${lugar(pieza, celda)}>${respaldo ? `<span class="pt-respaldo">${respaldo}</span>` : ''}</span>`;
  // Cada imagen se pide una vez; después se coloca al instante
  const imagenes = {};
  function vestir(id) {
    const im = imagenes[id];
    if (im.estado === 'falla') return;
    const [cols, filas] = PIEZAS[id]; const [an, al] = im.estado === 'lista' ? [im.img.naturalWidth, im.img.naturalHeight] : MEDIDAS[id];
    document.querySelectorAll(`[data-pieza="${id}"]`).forEach((el) => {
      const n = Number(el.dataset.celda); const c = n % cols; const f = Math.floor(n / cols);
      el.style.backgroundSize = `${cols * 100}% ${filas * 100}%`;
      el.style.backgroundPosition = `${cols > 1 ? (c * 100) / (cols - 1) : 0}% ${filas > 1 ? (f * 100) / (filas - 1) : 0}%`;
      el.style.setProperty('--prop', (an / cols) / (al / filas));
      if (im.estado === 'lista') el.style.backgroundImage = `url("${im.img.src}")`;
      el.classList.add('lista');
    });
  }
  function ponerPiezas() {
    PIEZAS_LISTAS.forEach((id) => {
      if (!imagenes[id]) {
        const img = new Image(); imagenes[id] = { img, estado: 'pidiendo' };
        img.onload = () => { imagenes[id].estado = 'lista'; vestir(id); };
        img.onerror = () => { imagenes[id].estado = 'falla'; document.querySelectorAll(`[data-pieza="${id}"]`).forEach((el) => el.classList.remove('lista')); };
        img.src = `av/portada-img/${id}.webp`;
      }
      vestir(id);
    });
  }

  function envolver(nombre, despues) {
    const orig = root[nombre];
    if (typeof orig !== 'function') return;
    root[nombre] = function () {
      const res = orig.apply(this, arguments);
      try { despues.apply(this, arguments); } catch (e) { root.DAL_AV.errores.push('portada:' + nombre + ':' + e.message); }
      return res;
    };
  }

  // ── Pantallas nuevas ────────────────────────────────────────────────
  function pantalla(id, titulo) {
    const s = document.createElement('div');
    s.id = 'scr-' + id; s.className = 'screen pt-scr';
    s.innerHTML = `<div class="ds-hdr"><button type="button" class="back-btn" onclick="goTo('title')" aria-label="Volver al inicio">${I.volver}</button><div class="ds-htitle">${titulo}</div></div><div class="pt-cuerpo" id="${id}Cuerpo"></div>`;
    $id('scr-title').after(s);
  }
  pantalla('batalla', 'Batalla'); pantalla('clan', 'Clan'); pantalla('mas', 'Más'); pantalla('ajustes', 'Ajustes');

  // Lo que el jugador tiene por reclamar, leído del estado real
  function avisos() {
    const l = [];
    try {
      const hoy = getTodayStr();
      const m = DAILY_STATE.date === hoy ? DAILY_STATE.missions.filter((x) => x.completed && !x.rewardClaimed).length : 0;
      if (m) l.push({ txt: `${m} ${m === 1 ? 'misión completada' : 'misiones completadas'} por reclamar`, ir: 'dailymissions' });
      if (DAILY_STATE.date !== hoy) l.push({ txt: 'Hay misiones diarias nuevas', ir: 'dailymissions' });
    } catch (e) { /* sin misiones */ }
    if (!PLAYER.starterDeckId) l.push({ txt: 'Elige tu reino para empezar', ir: 'deckselect' });
    return l;
  }

  // ── Portada ─────────────────────────────────────────────────────────
  function tableroHtml() {
    const piezas = { 9: 'golem', 18: 'fenix', 29: 'kraken', 39: 'bestia' };
    return MAPA.map((fila, r) => [...fila].map((t, c) => {
      const p = piezas[r * 7 + c];
      return `<i class="pt-t-${TERRENO[t]}">${p ? `<b><img src="av/img/cartas/min/${p}.webp" alt="" draggable="false"></b>` : ''}</i>`;
    }).join('')).join('');
  }

  // Duelo inmediato con el mazo y la dificultad guardados
  function duelar() {
    const deck = DECKS.find((d) => d.id === PLAYER.starterDeckId);
    if (!deck) goTo('deckselect');
    else if (PLAYER.mazos.length || sanearMazo(CUSTOM_DECK).length === TAM_MAZO) playCustomDeck();
    else startBattle(deck.id);
  }

  let pintada = '';
  function pintarPortada() {
    const scr = $id('scr-title');
    const temp = TEMPORADAS[BP_SEASON] || TEMPORADAS[1];
    const rango = getRank(PLAYER.rankPts || 0);
    const av = avisos(); const n = av.length;
    const mision = av.some((a) => a.ir === 'dailymissions');
    let caja = $id('ptPortada');
    if (!caja) { caja = document.createElement('div'); caja.id = 'ptPortada'; scr.appendChild(caja); scr.classList.add('pt-activa'); }
    const nueva = `
      <div class="pt-fondo" ${lugar('fondo')}></div>
      <header class="pt-cab">
        <button type="button" class="pt-perfil" onclick="goTo('ajustes')" aria-label="Perfil de ${esc(PLAYER.nombre)}">
          <span class="pt-cara">${duelista('ptc', COL_A)}</span>
          <span class="pt-quien"><b>${esc(PLAYER.nombre)}</b><small style="color:${rango.color}">${esc(rango.name)}</small></span>
        </button>
        <button type="button" class="pt-mon" onclick="goTo('shop')" aria-label="${PLAYER.coins} monedas">${hueco('pt-i', 'iconos-3', 5, I.moneda)}<span>${(PLAYER.coins || 0).toLocaleString('es-CL')}</span><i class="pt-mas" aria-hidden="true">+</i></button>
        <button type="button" class="pt-mon" onclick="goTo('shop')" aria-label="${PLAYER.gems} diamantes">${hueco('pt-i', 'iconos-3', 6, I.gema)}<span>${(PLAYER.gems || 0).toLocaleString('es-CL')}</span><i class="pt-mas" aria-hidden="true">+</i></button>
        <button type="button" class="pt-ico" id="ptCampana" aria-label="Notificaciones: ${n}">${hueco('pt-i', 'iconos-3', 7, I.campana)}${n ? `<em>${n}</em>` : ''}</button>
        <button type="button" class="pt-ico" onclick="goTo('ajustes')" aria-label="Ajustes">${hueco('pt-i', 'iconos-3', 8, I.ajustes)}</button>
      </header>
      <div class="pt-logo"><div class="pt-marca" ${lugar('logotipo')}><h1>Duel Arena</h1><h2>Legends</h2></div><p>${ESLOGAN}</p></div>
      <div class="pt-escena">
        <div class="pt-tablero"><div class="pt-plano">${tableroHtml()}</div></div>
        ${hueco('pt-criatura pt-c-izq', 'criaturas', 0)}${hueco('pt-criatura pt-c-der', 'criaturas', 1)}
        ${hueco('pt-duelista pt-izq', 'caballero', 0, duelista('pta', COL_A))}
        ${hueco('pt-duelista pt-der', 'hechicera', 0, duelista('ptb', COL_B))}
      </div>
      <div class="pt-franja">
        ${hueco('pt-estandarte', 'estandartes', 0)}
        <button type="button" class="pt-temp" ${lugar('marco-temporada')} onclick="goTo('battlepass')" aria-label="Temporada ${BP_SEASON}: ${esc(temp.nombre)}. Ver pase de batalla">
          <small>Temporada ${BP_SEASON}</small><b>${esc(temp.nombre)}</b>
        </button>
        ${hueco('pt-estandarte', 'estandartes', 1)}
      </div>
      <button type="button" class="pt-batalla pt-rapido" id="ptRapido" ${lugar('boton-y-barra', 0)}>${hueco('pt-i', 'iconos-3', 2, I.espadas)}<span>Duelo rápido vs IA</span></button>
      <div class="pt-atajos">${ACCESOS.map((x) => `
        <button type="button" data-ir="${x.ir}">${hueco('pt-i', x.icono[0], x.icono[1], I[x.glifo])}<span>${x.txt}</span>${x.ir === 'dailymissions' && mision ? '<em aria-label="Hay novedades">!</em>' : ''}</button>`).join('')}
      </div>`;
    // Solo se reconstruye si cambió algo de lo que muestra
    if (nueva === pintada) return;
    pintada = nueva; caja.innerHTML = nueva;
    $id('ptRapido').onclick = duelar;
    caja.querySelector('.pt-atajos').onclick = (e) => {
      const b = e.target.closest('[data-ir]');
      if (b) goTo(b.dataset.ir === 'deckbuilder' && !PLAYER.starterDeckId ? 'deckselect' : b.dataset.ir);
    };
    ponerPiezas();
    $id('ptCampana').onclick = verAvisos;
  }

  function verAvisos() {
    const l = avisos();
    const ov = document.createElement('div');
    ov.className = 'pt-velo';
    ov.innerHTML = `<div class="pt-hoja" role="dialog" aria-label="Notificaciones"><h3>Notificaciones</h3>${l.length
      ? l.map((a) => `<button type="button" class="pt-fila" data-ir="${a.ir}">${esc(a.txt)}</button>`).join('')
      : '<p>No tienes nada pendiente.</p>'}<button type="button" class="pt-sec" data-ir="">Cerrar</button></div>`;
    ov.onclick = (e) => {
      const b = e.target.closest('[data-ir]');
      if (!b && e.target !== ov) return;
      ov.remove();
      if (b && b.dataset.ir) goTo(b.dataset.ir);
    };
    document.body.appendChild(ov);
  }

  // ── Batalla ─────────────────────────────────────────────────────────
  const DIF = [['easy', 'Fácil', '+24'], ['medium', 'Media', '+30'], ['hard', 'Difícil', '+39']];
  function pintarBatalla() {
    const deck = DECKS.find((d) => d.id === PLAYER.starterDeckId);
    const propio = CUSTOM_DECK.length >= 20;
    const arena = ARENAS.find((a) => a.id === PLAYER.currentArena) || ARENAS[0];
    const hero = deck && CARDS.find((c) => c.id === deck.cardIds.find((id) => root.DAL_ARTE.REAL[id]));
    $id('batallaCuerpo').innerHTML = `
      <section class="pt-panel pt-mazo">
        <div class="pt-mazo-arte">${hero ? root.DAL_ARTE.cardArt(hero, { tag: 'bt' }) : ''}</div>
        <div><small>Tu mazo</small><h3>${esc(propio ? (PLAYER.mazos[PLAYER.mazoSel] || {}).nombre || 'Mazo personalizado' : deck ? deck.name : 'Sin mazo elegido')}</h3>
        <button type="button" class="pt-sec" onclick="goTo('${deck ? 'deckbuilder' : 'deckselect'}')">${deck ? 'Editar mazo' : 'Elegir mazo'}</button></div>
      </section>
      <section class="pt-panel pt-zona-act pt-t-${arena.mainTerrain || 'prairie'}">
        <div><small>Zona de batalla</small><h3>${esc(arena.name)}</h3><p>${esc(arena.special)}</p></div>
        <button type="button" class="pt-sec" onclick="goTo('arenaselect')">Cambiar</button>
      </section>
      <section class="pt-panel"><small>Rival</small>
        <div class="pt-dif" role="radiogroup" aria-label="Dificultad del rival">${DIF.map(([k, t, p]) => `<button type="button" role="radio" aria-checked="${PLAYER.dificultad === k}" data-dif="${k}"><b>${t}</b><span>${p} pts por victoria</span></button>`).join('')}</div>
      </section>
      <button type="button" class="pt-batalla" id="ptDuelo">${deck ? 'Comenzar duelo' : 'Elegir mazo'}</button>
      <button type="button" class="pt-sec pt-ancho" onclick="goTo('campaign')">Jugar campaña</button>`;
    $id('batallaCuerpo').querySelectorAll('[data-dif]').forEach((b) => { b.onclick = () => { PLAYER.dificultad = b.dataset.dif; saveGame(); pintarBatalla(); }; });
    $id('ptDuelo').onclick = duelar;
  }

  function pintarClan() {
    $id('clanCuerpo').innerHTML = `<section class="pt-panel pt-clan">
      <div class="pt-escudo">${svg(NAV[3].d)}</div>
      <h3>Los clanes aún no están abiertos</h3>
      <p>Necesitan partidas en línea y cuentas de jugador, que esta versión todavía no tiene. Aquí no se muestran clanes ni miembros de ejemplo.</p>
      <button type="button" class="pt-sec" onclick="goTo('ranking')">Ver mi liga</button></section>`;
  }

  function pintarMas() {
    const l = [['campaign', I.mapa, 'Campaña'], ['dailymissions', I.mision, 'Misiones diarias'], ['battlepass', I.pase, 'Pase de batalla'], ['ranking', I.liga, 'Clasificación'], ['shop', I.tienda, 'Tienda'], ['arenaselect', I.zona, 'Zonas'], ['ajustes', I.ajustes, 'Ajustes']];
    $id('masCuerpo').innerHTML = `<div class="pt-rejilla">${l.map(([id, i, t]) => `<button type="button" onclick="goTo('${id}')">${i}<b>${t}</b></button>`).join('')}</div>`;
  }

  function pintarAjustes() {
    $id('ajustesCuerpo').innerHTML = `
      <section class="pt-panel"><label for="ptNombre">Nombre del duelista</label>
        <div class="pt-linea"><input id="ptNombre" maxlength="14" value="${esc(PLAYER.nombre)}" autocomplete="off"><button type="button" class="pt-sec" id="ptGuardar">Guardar</button></div></section>
      <section class="pt-panel pt-linea"><span>Sonido y música</span><button type="button" class="pt-sec" id="ptSonido" aria-pressed="${!MUTED}">${MUTED ? 'Desactivado' : 'Activado'}</button></section>
      <section class="pt-panel pt-linea"><span>Tutorial en el próximo duelo</span><button type="button" class="pt-sec" id="ptTutorial" aria-pressed="${!PLAYER.tutorialDone}">${PLAYER.tutorialDone ? 'No mostrar' : 'Mostrar'}</button></section>
      <section class="pt-panel"><label>Sacrificios para invocar</label>
        <div class="pt-dif pt-dos" role="radiogroup" aria-label="Regla de sacrificios">${[['nueva', 'Nueva', 'Niv. 5-6: 1 · 7-8: 2 · 9: 3'], ['anterior', 'Anterior', 'Niv. 4-5: 1 · 6-7: 2 · 8-9: 3']].map(([k, t, d]) => `<button type="button" role="radio" aria-checked="${PLAYER.reglaSacrificios === k}" data-regla="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
        <p>Vale igual para ti y para el rival. Se aplica desde el próximo duelo.</p></section>`;
    $id('ajustesCuerpo').querySelectorAll('[data-regla]').forEach((b) => { b.onclick = () => { PLAYER.reglaSacrificios = b.dataset.regla; saveGame(); pintarAjustes(); }; });
    $id('ptGuardar').onclick = () => {
      const n = $id('ptNombre').value.trim().slice(0, 14);
      if (!n) { showToast('Escribe un nombre', '#ff9800'); return; }
      PLAYER.nombre = n; saveGame(); showToast('Nombre guardado', '#ffd700');
    };
    $id('ptSonido').onclick = () => { toggleMute(); pintarAjustes(); };
    $id('ptTutorial').onclick = () => { PLAYER.tutorialDone = !PLAYER.tutorialDone; saveGame(); pintarAjustes(); };
  }

  // ── Zonas ilustradas ────────────────────────────────────────────────
  envolver('renderArenaSelect', () => {
    const rango = getRank(PLAYER.rankPts || 0);
    $id('arenaRankBadge').textContent = rango.name;
    $id('arenaList').innerHTML = ARENAS.map((a) => {
      const ok = isArenaUnlocked(a.id); const act = PLAYER.currentArena === a.id;
      return `<button type="button" class="pt-zona pt-t-${a.mainTerrain || 'mixto'}${act ? ' act' : ''}" ${ok ? `onclick="selectArena('${a.id}')"` : 'disabled'}>
        <span class="pt-zona-txt"><b>${esc(a.name)}</b><span>${esc(a.desc)}</span><em>${esc(a.special)}</em></span>
        <span class="pt-zona-est">${act ? 'Actual' : ok ? 'Elegir' : `${I.candado}${esc(RANKS[a.unlockRank].name)}`}</span></button>`;
    }).join('');
  });

  // ── Cartas: copias visibles en álbum y detalle, y pestañas comunes ──
  envolver('renderAlbum', () => {
    $id('albumGrid').querySelectorAll('.av-carta[onclick]').forEach((el) => {
      const id = Number((el.getAttribute('onclick').match(/\d+/) || [])[0]);
      const e = estadoCopias(id);
      if (!e.total) return;
      const v = el.querySelector('.av-c-cnt'); if (v) v.remove();
      const t = document.createElement('div');
      t.className = 'db-copias' + (e.agotada ? ' agotada' : '');
      t.innerHTML = `<span>Total <b>${e.total}</b></span><span>Usadas <b>${e.usadas}</b></span><span>Libres <b>${e.disponibles}</b></span>`;
      el.appendChild(t);
    });
  });
  ['album', 'deckbuilder', 'deckselect'].forEach((id) => {
    const h = $id('scr-' + id).querySelector('.ds-hdr');
    const t = document.createElement('div');
    t.className = 'pt-pest';
    t.innerHTML = [['album', 'Álbum'], ['deckbuilder', 'Mi mazo'], ['deckselect', 'Reinos']].map(([k, x]) => `<button type="button" ${k === id ? 'aria-current="page"' : ''} onclick="goTo('${k}')">${x}</button>`).join('');
    h.after(t);
  });

  // Rótulos sin emojis
  const TIT = { deckselect: 'Elige tu mazo', deckbuilder: 'Mi mazo', album: 'Mi álbum', arenaselect: 'Zonas de batalla' };
  Object.entries(TIT).forEach(([k, t]) => { $id('scr-' + k).querySelector('.ds-htitle').textContent = t; });
  const rotulos = (sel, l) => document.querySelectorAll(sel).forEach((e, i) => { if (l[i]) e.textContent = l[i]; });
  rotulos('.alb-tab', ['Todas', 'Monstruos', 'Magias', 'Trampas', 'Tengo']);
  rotulos('.db-fil', ['Todas', 'Monstruos', 'Magias', 'Trampas']);
  rotulos('#scr-deckbuilder .ds-hdr button', ['Guardar', 'Jugar']);
  document.querySelectorAll('.diff-btn').forEach((b, i) => { b.textContent = ['F', 'M', 'D'][i]; b.setAttribute('aria-label', 'Rival ' + DIF[i][1]); });

  // ── Barra inferior ──────────────────────────────────────────────────
  const nav = document.createElement('nav');
  nav.id = 'ptNav'; nav.setAttribute('aria-label', 'Principal');
  nav.dataset.pieza = 'boton-y-barra'; nav.dataset.celda = '1';
  nav.innerHTML = NAV.map((n, i) => `<button type="button" data-ir="${n.id}">${hueco('pt-i', 'iconos-3', i, svg(n.d))}<span>${n.txt}</span></button>`).join('');
  nav.onclick = (e) => { const b = e.target.closest('[data-ir]'); if (b) goTo(b.dataset.ir); };
  document.body.appendChild(nav);

  const PINTAR = { title: pintarPortada, batalla: pintarBatalla, clan: pintarClan, mas: pintarMas, ajustes: pintarAjustes };
  function alEntrar(s) {
    document.documentElement.classList.toggle('pt-en-duelo', s === 'battle');
    if (PINTAR[s]) PINTAR[s]();
    nav.querySelectorAll('button').forEach((b, i) => { if (NAV[i].grupo.includes(s)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  envolver('goTo', alEntrar);
  // loadGame() corre en DOMContentLoaded, después de esta capa
  root.addEventListener('DOMContentLoaded', () => alEntrar('title'));
  root.DAL_PORTADA = API;
})(typeof window !== 'undefined' ? window : globalThis);
