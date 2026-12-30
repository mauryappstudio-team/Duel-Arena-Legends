/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Perfil de prueba (juego/prueba.js)
 *
 *  Solo existe en las entregas de prueba (juego/entorno.js). Guarda en su
 *  propia clave: el progreso normal nunca se lee ni se cambia desde aquí.
 *  No altera reglas: solo prepara el estado y añade el panel de Ajustes.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const E = root.DAL_ENTORNO || {};
  const CLAVE_PERFIL = 'dal_perfil';
  const lee = () => { try { return root.localStorage.getItem(CLAVE_PERFIL); } catch (e) { return null; } };
  const perfil = E.pruebas ? lee() : null;
  const activo = perfil === 'prueba';
  const clave = (base) => (activo ? base + '_prueba' : base);
  const RECURSOS = 50000;
  root.DAL_PRUEBA = { activo, perfil, clave, sembrar, recursos, misiones, rango, pase, terminar };

  function recursos() { PLAYER.coins = Math.max(PLAYER.coins, RECURSOS); PLAYER.gems = Math.max(PLAYER.gems, RECURSOS); saveGame(); }
  function misiones() {
    generateDailyMissions();
    DAILY_STATE.missions.forEach((m) => { m.progress = MISSION_POOL.find((d) => d.id === m.missionId).goal; m.completed = true; });
    saveGame();
  }
  function rango(id) { PLAYER.rankPts = RANKS[id].minPts; if (!isArenaUnlocked(PLAYER.currentArena)) PLAYER.currentArena = ARENAS[0].id; saveGame(); }
  // Pase en un nivel dado, con sus premios sin reclamar y algo de avance hacia el siguiente
  function pase(nivel, premium) { BP_STATE.xp = getBPXPForLevel(nivel) + (nivel < 50 ? 80 : 0); BP_STATE.premium = premium; BP_STATE.claimed = {}; saveGame(); }
  // Todo lo jugable abierto. Las cartas de reinos futuros siguen reservadas: su ficha se ve en el álbum.
  function sembrar() {
    const R = root.DAL_REINOS;
    CARDS.forEach((c) => { if (R.disponibilidad(c) !== 'reserva') CARD_COPIES[c.id] = Math.max(CARD_COPIES[c.id] || 0, 5); });
    PLAYER.starterDeckId = PLAYER.starterDeckId || R.REINOS[0].id;
    R.REINOS.forEach((r) => { if (!PLAYER.mazos.some((m) => m.nombre === r.nombre.slice(0, 24))) PLAYER.mazos.push({ nombre: r.nombre.slice(0, 24), ids: R.lista(r.mazo) }); });
    if (!CUSTOM_DECK.length) CUSTOM_DECK = sanearMazo(PLAYER.mazos[PLAYER.mazoSel || 0].ids); // antes de sincronizar, o vaciaría el mazo
    PLAYER.rankPts = Math.max(PLAYER.rankPts || 0, RANKS[RANKS.length - 1].minPts);
    PLAYER.tutorialDone = true;
    initCampaignState();
    Object.keys(CAMPAIGN_STATE).forEach((k) => { if (CAMPAIGN_STATE[k] === 'locked') CAMPAIGN_STATE[k] = 'unlocked'; });
    BP_STATE.xp = Math.max(BP_STATE.xp, BP_LEVELS[BP_LEVELS.length - 1].xpRequired); BP_STATE.premium = true;
    recursos(); misiones();
  }
  function terminar(gana) { if (activo && G.board && !G.gameOver) endGame(gana ? 'p1' : 'p2'); }

  if (!E.pruebas || !root.document || !root.document.body || !root.document.body.append) return;
  // ── Interfaz (solo en entregas de prueba) ───────────────────────────
  const $id = (id) => document.getElementById(id);
  const el = (t, cls, html) => { const e = document.createElement(t); e.className = cls; e.innerHTML = html; return e; };
  const recarga = () => root.location.replace(root.location.pathname);
  function cambiar(p) { try { root.localStorage.setItem(CLAVE_PERFIL, p); } catch (e) { return; } recarga(); }
  function reiniciar() { try { root.localStorage.removeItem(SAVE_KEY); } catch (e) { /* sin almacenamiento */ } recarga(); }

  function bienvenida() {
    const v = el('div', 'pr-velo', `<div class="pr-caja" role="dialog" aria-modal="true" aria-labelledby="prTit">
      <h2 id="prTit">Versión de prueba</h2><p>Elige cómo quieres probar el juego. Puedes cambiar cuando quieras en <b>Más → Ajustes</b>.</p>
      <button type="button" class="pr-op pr-si" data-p="prueba"><b>Todo desbloqueado</b><span>Cartas, monedas, gemas, campaña, zonas y pase listos para revisar.</span></button>
      <button type="button" class="pr-op" data-p="normal"><b>Jugador nuevo</b><span>Empiezas desde cero: eliges reino, recibes tu baraja y progresas.</span></button>
      <small>Los dos avances se guardan por separado en este dispositivo. No hay compras reales.</small></div>`);
    v.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) cambiar(b.dataset.p); };
    document.body.append(v); v.querySelector('button').focus();
  }

  let seguro = false;
  function panel() {
    const c = $id('ajustesCuerpo'); if (!c || $id('prPanel')) return;
    const p = el('section', 'pt-panel pr-panel', `<h3>Versión de prueba</h3>
      <p>${activo ? 'Perfil actual: <b>todo desbloqueado</b>.' : 'Perfil actual: <b>jugador nuevo</b>, con progreso normal.'}</p>
      <div class="pr-bot">${activo ? `<button type="button" class="pt-sec" data-a="recursos">Reponer monedas y gemas</button>
        <button type="button" class="pt-sec" data-a="misiones">Completar misiones de hoy</button>
        <button type="button" class="pt-sec" data-a="sembrar">Desbloquear todo otra vez</button>
        <label>Liga para probar <select id="prRango">${RANKS.map((r) => `<option value="${r.id}" ${getRank(PLAYER.rankPts || 0).id === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label>
        <label>Pase para probar <select id="prPase"><option value="">Elegir…</option><option value="0">Nivel 0, gratis</option><option value="12">Nivel 12, gratis</option><option value="12p">Nivel 12, Premium</option><option value="50p">Nivel 50, Premium</option></select></label>` : ''}
        <button type="button" class="pt-sec" data-a="cambiar">${activo ? 'Probar como jugador nuevo' : 'Probar con todo desbloqueado'}</button>
        <button type="button" class="pt-sec" data-a="reiniciar">${seguro ? '¿Seguro? Toca otra vez' : 'Reiniciar este perfil'}</button></div>
      <p class="pr-ver">Versión ${E.version} · commit ${E.commit} · ${E.fecha}</p>`);
    p.id = 'prPanel'; p.dataset.pr = '1'; c.prepend(p);
    const hecho = (t) => { root.showToast(t, '#ffd700'); p.remove(); panel(); };
    p.onclick = (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'reiniciar') { if (seguro) reiniciar(); else { seguro = true; p.remove(); panel(); } return; }
      seguro = false;
      if (a === 'cambiar') cambiar(activo ? 'normal' : 'prueba');
      if (a === 'recursos') { recursos(); hecho('Monedas y gemas repuestas'); }
      if (a === 'misiones') { misiones(); hecho('Misiones completadas: reclama los premios'); }
      if (a === 'sembrar') { sembrar(); hecho('Todo desbloqueado'); }
    };
    const s = p.querySelector('#prRango'); if (s) s.onchange = () => { rango(Number(s.value)); hecho('Liga cambiada'); };
    const v = p.querySelector('#prPase'); if (v) v.onchange = () => { pase(parseInt(v.value, 10) || 0, /p$/.test(v.value)); hecho('Pase preparado: míralo en Pase de batalla'); };
  }

  // Sin cobros ni avisos de precio en una versión de prueba
  const paseSinCobro = function () { BP_STATE.premium = true; saveGame(); root.showToast('Pase Premium activado para probar, sin cobro', '#ffd700'); renderBattlePass(); };

  // El motor carga la partida en DOMContentLoaded; esto va justo después
  const inicio = () => {
    root.buyBattlePass = paseSinCobro;
    if (activo && !PLAYER.starterDeckId) { sembrar(); goTo('title'); }
    const c = $id('ajustesCuerpo'); if (c) new MutationObserver(panel).observe(c, { childList: true });
    if (activo) {
      const d = el('details', 'pr-duelo', '<summary>Prueba</summary><button type="button" data-g="1">Ganar ya</button><button type="button" data-g="0">Perder ya</button>');
      d.onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { d.open = false; terminar(b.dataset.g === '1'); } };
      const m = $id('muteBtn'); if (m) m.before(d); // en la barra del duelo, sin tapar nada
    }
    if (!perfil) bienvenida();
  };
  root.addEventListener('DOMContentLoaded', () => setTimeout(inicio, 0));
})(typeof window !== 'undefined' ? window : globalThis);
