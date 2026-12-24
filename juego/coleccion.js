/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Elección de reino, álbum y mazos (juego/coleccion.js)
 *
 *  Pantallas. Los datos salen de juego/reinos.js y del estado guardado;
 *  aquí no hay reglas. Se carga después de la capa audiovisual.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const R = root.DAL_REINOS;
  const $id = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const carta = (id) => CARDS.find((c) => c.id === id);
  const arte = (c, tag) => (root.DAL_ARTE ? root.DAL_ARTE.cardArt(c, { tag }) : esc(c.ico));
  const vieja = () => !!PLAYER.starterDeckId && !R.porId(PLAYER.starterDeckId);
  const cuenta = (ids) => ['monster', 'spell', 'trap'].map((t) => ids.filter((i) => carta(i).type === t).length);

  // ── Elección de reino y lista de mazos ──────────────────────────────
  function tarjetaReino(r) {
    const ids = R.lista(r.mazo); const [m, s, t] = cuenta(ids);
    const mio = PLAYER.starterDeckId === r.id;
    const elegible = !PLAYER.starterDeckId || vieja();
    return `<article class="rn-reino" style="--rn:${r.borde}">
      <div class="rn-arte pt-t-${r.habitat}">${arte(carta(r.insignia), 'rn')}</div>
      <div class="rn-txt">
        <h3>${esc(r.nombre)}</h3><p class="rn-lema">${esc(r.lema)}</p>
        <p class="rn-tags"><span>Hábitat: ${esc(R.HABITATS[r.habitat].nombre)}</span><span>${esc(r.estilo)}</span></p>
        <ul>${r.fuertes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="rn-ej" aria-label="Criaturas del reino">${r.ejemplos.map((i) => `<button type="button" onclick="showCardDetail(${i})"><span>${arte(carta(i), 'rne')}</span>${esc(carta(i).name)}</button>`).join('')}</div>
        <p class="rn-num">Mazo de 40: ${m} monstruos, ${s} magias y ${t} trampas. Más 10 cartas para personalizarlo.</p>
        ${elegible ? `<button type="button" class="rn-si" onclick="DAL_COLECCION.elegir('${r.id}')">${vieja() ? 'Recibir esta baraja' : 'Elegir este reino'}</button>` : `<p class="rn-estado">${mio ? 'Tu reino inicial' : 'Consigue sus cartas en duelos, campaña y sobres'}</p>`}
      </div></article>`;
  }
  function tarjetaMazo(m, i) {
    const ids = i === PLAYER.mazoSel ? CUSTOM_DECK : m.ids; const ok = ids.length === TAM_MAZO;
    return `<li class="${i === PLAYER.mazoSel ? 'rn-activo' : ''}"><div><b>${esc(m.nombre)}</b><small>${ids.length} de ${TAM_MAZO} cartas${i === PLAYER.mazoSel ? ' · en uso' : ''}</small></div>
      <button type="button" onclick="usarMazo(${i});goTo('deckbuilder')">Editar</button>
      <button type="button" class="rn-si" ${ok ? '' : 'disabled'} onclick="usarMazo(${i});playCustomDeck()">Jugar</button></li>`;
  }
  root.renderDeckSelect = function () {
    const l = $id('deckList'); if (!l) return;
    sincronizarMazos();
    const nuevo = !PLAYER.starterDeckId;
    l.className = 'ds-list rn-lista';
    l.innerHTML = `${nuevo ? '<p class="rn-intro">Elige el reino con el que empiezas. Recibes 50 cartas y un mazo listo para jugar; después podrás conseguir cartas de todos los reinos.</p>' : ''}
      ${PLAYER.mazos.length ? `<section class="rn-mazos"><h2>Tus mazos</h2><ul>${PLAYER.mazos.map(tarjetaMazo).join('')}</ul></section>` : ''}
      ${vieja() && !PLAYER.mazos.length ? `<section class="rn-mazos"><h2>Tu mazo anterior</h2><ul><li><div><b>${esc((DECKS.find((d) => d.id === PLAYER.starterDeckId) || {}).name)}</b><small>Sigue siendo tuyo</small></div><button type="button" class="rn-si" onclick="startBattle('${esc(PLAYER.starterDeckId)}')">Jugar</button></li></ul></section>` : ''}
      ${nuevo ? '' : `<h2 class="rn-h">${vieja() ? 'Elige un reino: se suma a lo que ya tienes' : 'Los reinos'}</h2>`}
      <div class="rn-reinos">${R.REINOS.map(tarjetaReino).join('')}</div>
      <p class="rn-futuro">Reinos por descubrir: ${Object.values(R.HABITATS).filter((h) => !h.activo).map((h) => h.nombre).join(', ')}.</p>`;
    const t = $id('scr-deckselect').querySelector('.ds-htitle'); if (t) t.textContent = nuevo ? 'Elige tu reino' : 'Mazos y reinos';
  };
  function elegir(id) {
    const r = R.porId(id); if (!r || (PLAYER.starterDeckId && !vieja())) return;
    if (!PLAYER.starterDeckId) UNLOCKED_SLOTS.clear();
    PLAYER.starterDeckId = id; unlockStarterDeck(id); saveGame();
    showToast(`${r.nombre}: recibiste 50 cartas`, '#f2ca50');
    root.renderDeckSelect(); $id('deckList').scrollTop = 0;
  }

  // ── Álbum ───────────────────────────────────────────────────────────
  const ESTADO = { mia: 'La tienes', falta: 'Por conseguir', progresion: 'Se abre en Oro I', reserva: 'Próxima temporada' };
  function estado(c) {
    if (copiesOwned(c.id) > 0) return 'mia';
    if (R.obtenible(c, { rango: getRank(PLAYER.rankPts || 0).id })) return 'falta';
    return R.disponibilidad(c);
  }
  let fEstado = '', fHabitat = '';
  function filtros() {
    if ($id('rnFiltros')) return;
    const d = document.createElement('div'); d.id = 'rnFiltros';
    d.innerHTML = `<label>Estado <select id="rnEstado"><option value="">Todas</option>${Object.entries(ESTADO).map(([k, x]) => `<option value="${k}">${x}</option>`).join('')}</select></label>
      <label>Hábitat <select id="rnHabitat"><option value="">Todos</option>${Object.entries(R.HABITATS).map(([k, h]) => `<option value="${k}">${h.nombre}</option>`).join('')}</select></label>`;
    $id('albumGrid').before(d);
    $id('rnEstado').onchange = (e) => { fEstado = e.target.value; root.renderAlbum(); };
    $id('rnHabitat').onchange = (e) => { fHabitat = e.target.value; root.renderAlbum(); };
  }
  const previo = root.renderAlbum;
  root.renderAlbum = function () {
    previo.apply(this, arguments);
    const g = $id('albumGrid'); if (!g || !root.DAL_AV || !root.DAL_AV.carta) return;
    filtros();
    const n = { mia: 0, falta: 0, progresion: 0, reserva: 0 }; let hoy = 0, copias = 0;
    CARDS.forEach((c) => { const e = estado(c); n[e]++; copias += copiesOwned(c.id); if (R.disponibilidad(c) !== 'reserva') hoy++; });
    const mias = CARDS.filter((c) => copiesOwned(c.id) > 0 && R.disponibilidad(c) !== 'reserva').length;
    const pct = Math.floor(100 * mias / hoy);
    $id('albumCounter').textContent = `${mias} / ${hoy}`;
    $id('albumBar').style.width = pct + '%';
    $id('albumBarTxt').textContent = `${pct} % de la temporada · ${copias} copias · ${n.reserva} cartas de reinos futuros`;
    const tipo = ALBUM_FILTER; const ro = { mia: 0, falta: 1, progresion: 2, reserva: 3 }; const rr = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
    const l = CARDS.map((c) => ({ c, e: estado(c) })).filter(({ c, e }) => (tipo === 'all' || (tipo === 'unlocked' ? e === 'mia' : c.type === tipo)) && (!fEstado || e === fEstado) && (!fHabitat || R.afinidad(c) === fHabitat))
      .sort((a, b) => ro[a.e] - ro[b.e] || rr[a.c.rarity] - rr[b.c.rarity] || a.c.id - b.c.id);
    g.classList.add('av-vitrina');
    g.innerHTML = l.map(({ c, e }) => {
      const k = estadoCopias(c.id);
      const pie = e === 'mia' ? `<div class="db-copias${k.agotada ? ' agotada' : ''}"><span>Total <b>${k.total}</b></span><span>En mazo <b>${k.usadas}</b></span><span>Libres <b>${k.disponibles}</b></span></div>` : `<div class="rn-falta rn-${e}">${ESTADO[e]}</div>`;
      return root.DAL_AV.carta(c, { tag: 'al', dim: e !== 'mia', onclick: `showCardDetail(${c.id})` }).replace('class="av-carta', `class="rn-c-${e} av-carta`).replace(/<\/div>\s*$/, pie + '</div>');
    }).join('') || '<p class="rn-vacio">No hay cartas con estos filtros.</p>';
  };

  // ── Constructor: varios mazos y estadísticas ────────────────────────
  const RAR = { common: 'Comunes', uncommon: 'Poco comunes', rare: 'Raras', epic: 'Épicas', legendary: 'Legendarias' };
  let borrar = false;
  function barra() {
    let b = $id('rnBarra');
    if (!b) { b = document.createElement('div'); b.id = 'rnBarra'; $id('scr-deckbuilder').querySelector('.db-fil').parentElement.before(b); }
    if (!PLAYER.mazos.length) { b.innerHTML = ''; return; }
    const m = PLAYER.mazos[PLAYER.mazoSel];
    const a = R.analizar(CUSTOM_DECK.map(carta).filter(Boolean), sacRequired);
    const abierto = b.querySelector('details') ? b.querySelector('details').open : root.innerHeight > 760;
    const fila = (t, o) => `<p><b>${t}</b> ${o || 'ninguno'}</p>`;
    b.innerHTML = `<div class="rn-sel"><label class="rn-ocu" for="rnMazo">Mazo</label><select id="rnMazo">${PLAYER.mazos.map((x, i) => `<option value="${i}" ${i === PLAYER.mazoSel ? 'selected' : ''}>${esc(x.nombre)} (${i === PLAYER.mazoSel ? CUSTOM_DECK.length : x.ids.length})</option>`).join('')}</select>
      <label class="rn-ocu" for="rnNombre">Nombre del mazo</label><input id="rnNombre" maxlength="24" value="${esc(m.nombre)}">
      <button type="button" id="rnNuevo">Nuevo</button>${PLAYER.mazos.length > 1 ? `<button type="button" id="rnBorrar">${borrar ? '¿Borrar mazo?' : 'Borrar'}</button>` : ''}</div>
      <details ${abierto ? 'open' : ''}><summary>${a.monster} monstruos · ${a.spell} magias · ${a.trap} trampas${a.avisos.length ? ` · ${a.avisos.length} ${a.avisos.length > 1 ? 'consejos' : 'consejo'}` : ' · equilibrado'}</summary>
      <div class="rn-stats">${fila('Sacrificios:', `${a.niveles[0]} sin sacrificio, ${a.niveles[1]} con uno, ${a.niveles[2]} con dos, ${a.niveles[3]} con tres`)}
      ${fila('Hábitats:', Object.entries(a.habitat).sort((x, y) => y[1] - x[1]).map(([h, n]) => `${R.HABITATS[h] ? R.HABITATS[h].nombre : h} ${n}`).join(', '))}
      ${fila('Rareza:', Object.keys(RAR).filter((r) => a.rareza[r]).map((r) => `${RAR[r]} ${a.rareza[r]}`).join(', '))}
      ${a.avisos.map((x) => `<p class="rn-aviso">${esc(x)}</p>`).join('')}</div></details>`;
    $id('rnMazo').onchange = (e) => { borrar = false; usarMazo(Number(e.target.value)); renderDbGrid(); };
    $id('rnNombre').onchange = (e) => { renombrarMazo(e.target.value); barra(); };
    $id('rnNuevo').onclick = () => { borrar = false; nuevoMazo(); setDbTab('col'); };
    if ($id('rnBorrar')) $id('rnBorrar').onclick = () => { if (!borrar) { borrar = true; barra(); return; } borrar = false; borrarMazo(PLAYER.mazoSel); renderDbGrid(); };
  }
  const previoDb = root.renderDbGrid;
  root.renderDbGrid = function () { previoDb.apply(this, arguments); sincronizarMazos(); barra(); };

  root.DAL_COLECCION = { elegir, estado, ESTADO };
})(typeof window !== 'undefined' ? window : globalThis);
