// Pantalla de fin de duelo: qué pasó, qué ganaste y qué puedes hacer ahora.
// Solo presenta: compara el estado de antes y después de endGame() y no reparte nada.
(function (root) {
  /** Foto de lo que un duelo puede cambiar */
  function foto() {
    return {
      nivel: G._campaignLevel, copias: { ...CARD_COPIES }, gemas: PLAYER.gems || 0, monedas: PLAYER.coins || 0,
      puntos: PLAYER.rankPts || 0, xp: BP_STATE.xp, pase: getBPLevel(),
      misiones: DAILY_STATE.missions.filter((m) => m.completed).map((m) => m.missionId),
    };
  }

  /** Avance dentro de la liga: porcentaje y lo que falta para la siguiente */
  function liga(pts) {
    const r = getRank(pts); const sig = RANKS[r.id + 1];
    return { id: r.id, nombre: r.name, color: r.color, sig: sig ? sig.name : null, faltan: sig ? sig.minPts - pts : 0,
      pct: sig ? Math.round(((pts - r.minPts) / (sig.minPts - r.minPts)) * 100) : 100 };
  }

  /** Botones según el duelo: el primero es el principal */
  function acciones(ganador, nivel) {
    const mapa = { id: 'mapa', txt: 'Volver al mapa' };
    if (nivel === undefined) return [{ id: 'revancha', txt: 'Revancha' }, { id: 'mazo', txt: 'Cambiar mazo' }, { id: 'inicio', txt: 'Inicio' }];
    if (ganador !== 'p1') return [{ id: 'nivel', nivel, txt: 'Intentar de nuevo' }, { id: 'mazo', txt: 'Cambiar mazo' }, mapa];
    // El jefe deja un desenlace por leer: se muestra al volver al mapa
    if (PLAYER.historia && PLAYER.historia.pendiente != null) return [{ id: 'mapa', txt: 'Ver el desenlace' }, { id: 'nivel', nivel, txt: 'Repetir nivel' }];
    const l = CAMPAIGN_WORLDS.flatMap((w) => w.levels); const sig = l[l.findIndex((x) => x.id === nivel) + 1];
    return sig && CAMPAIGN_STATE[sig.id] !== 'locked' ? [{ id: 'nivel', nivel: sig.id, txt: `Siguiente: ${sig.name}` }, mapa] : [mapa];
  }

  function resumen(ganador, a) {
    const d = foto(); const antes = liga(a.puntos); const ahora = liga(d.puntos);
    const cartas = Object.keys(d.copias).filter((id) => d.copias[id] > (a.copias[id] || 0))
      .map((id) => ({ id: Number(id), n: d.copias[id] - (a.copias[id] || 0), nueva: !a.copias[id] }));
    const lp = (v) => Math.max(0, v); const nivel = a.nivel === undefined ? null : CAMPAIGN_WORLDS.flatMap((w) => w.levels).find((l) => l.id === a.nivel);
    const sinCartas = (j) => G[j + 'Deck'].length + G[j + 'Hand'].length === 0;
    return {
      ganador, titulo: ganador === 'p1' ? '¡Victoria!' : ganador === 'draw' ? 'Empate' : 'Derrota',
      motivo: G.p1LP > 0 && G.p2LP > 0 && (sinCartas('p1') || sinCartas('p2')) ? 'El duelo se decidió por LP al agotarse las cartas.'
        : ganador === 'p1' ? 'Dejaste al rival sin LP.' : ganador === 'draw' ? 'Terminaron con los mismos LP.' : 'Te quedaste sin LP.',
      rival: nivel ? nivel.name : 'Duelo rápido', turnos: G.turnNum || 1, lp1: lp(G.p1LP), lp2: lp(G.p2LP),
      cartas, gemas: d.gemas - a.gemas, monedas: d.monedas - a.monedas, puntos: d.puntos - a.puntos,
      liga: ahora, cambio: Math.sign(ahora.id - antes.id), xp: d.xp - a.xp, pase: d.pase, subePase: d.pase > a.pase,
      misiones: d.misiones.filter((m) => !a.misiones.includes(m)).map((id) => (MISSION_POOL.find((m) => m.id === id) || {}).name).filter(Boolean),
      fragmento: G._fragmento || 0, causa: root.DAL_HISTORIAL ? DAL_HISTORIAL.causa(G.hist) : '', acciones: acciones(ganador, a.nivel),
    };
  }

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const signo = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('es-CL');

  function html(r) {
    const carta = (x) => {
      const c = CARDS.find((k) => k.id === x.id); if (!c) return '';
      const arte = root.DAL_ARTE ? (DAL_ARTE.realMinSrc(c) ? `<img src="${DAL_ARTE.realMinSrc(c)}" alt="" width="192" height="256">` : DAL_ARTE.cardArt(c)) : '';
      return `<button type="button" class="fin-carta" data-carta="${c.id}" style="--rz:${(DAL_RAREZAS.INFO[c.rarity] || DAL_RAREZAS.INFO.common).color}" aria-label="${esc(c.name)}, ${esc(DAL_RAREZAS.nombre(c.rarity))}. Ver ficha">
        <span class="fin-arte">${arte}</span><b>${esc(c.name)}</b><small>${esc(DAL_RAREZAS.nombre(c.rarity))}${x.n > 1 ? ` ×${x.n}` : ''}</small>${x.nueva ? '<em>Nueva</em>' : ''}</button>`;
    };
    const total = Math.max(r.lp1, r.lp2, 1);
    const barra = (clase, txt, v) => `<div class="fin-lp ${clase}"><span>${txt}</span><i><u style="width:${Math.round((v / total) * 100)}%"></u></i><b>${v.toLocaleString('es-CL')} LP</b></div>`;
    const avisos = [
      r.cambio > 0 && `Subiste a ${r.liga.nombre}`, r.cambio < 0 && `Bajaste a ${r.liga.nombre}`,
      r.fragmento && `Fragmento del Sello: ${r.fragmento} de ${CAMPAIGN_WORLDS.length}`,
      r.subePase && `Pase de batalla: nivel ${r.pase}`, ...r.misiones.map((m) => `Misión cumplida: ${m}`),
    ].filter(Boolean);
    return `<header class="fin-cab"><span id="goIco" class="fin-ico" aria-hidden="true"></span><h2 id="goTitle">${r.titulo}</h2>
        <p id="goSub">${esc(r.motivo)}</p>${r.causa ? `<p class="fin-causa">${esc(r.causa)}</p>` : ''}<small>${esc(r.rival)} · ${r.turnos === 1 ? '1 turno' : `${r.turnos} turnos`}</small></header>
      <div class="fin-cuerpo">${barra('tu', 'Tú', r.lp1)}${barra('ri', 'Rival', r.lp2)}
        ${avisos.length ? `<ul class="fin-avisos">${avisos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${r.cartas.length ? `<h3>Cartas obtenidas</h3><div class="fin-cartas">${r.cartas.map(carta).join('')}</div>` : ''}
        <div class="fin-liga" style="--liga:${r.liga.color}"><div><b>${esc(r.liga.nombre)}</b><span id="goXp">${r.puntos ? `${signo(r.puntos)} pts` : 'Sin cambios'}</span></div>
          <i><u style="width:${r.liga.pct}%"></u></i><small>${r.liga.sig ? `${r.liga.faltan === 1 ? 'Falta 1 pt' : `Faltan ${r.liga.faltan.toLocaleString('es-CL')} pts`} para ${esc(r.liga.sig)}` : 'Liga más alta'}</small></div>
        <div class="fin-extra">${r.monedas > 0 ? `<span class="fin-mon">${signo(r.monedas)} monedas</span>` : ''}${r.gemas > 0 ? `<span class="fin-gem">${signo(r.gemas)} gemas</span>` : ''}${r.xp > 0 ? `<span>${signo(r.xp)} XP del pase</span>` : ''}</div></div>
      <div class="fin-bot">${r.acciones.map((x, i) => `<button type="button" class="${i ? 'fin-sec' : 'fin-pri'}" data-fin="${i}">${esc(x.txt)}</button>`).join('')}${root.DAL_HISTORIAL ? '<button type="button" class="fin-sec" data-historial>Historial</button>' : ''}</div>`;
  }

  function hacer(x) {
    document.getElementById('govlay').classList.remove('show');
    if (x.id === 'revancha') quickBattle();
    else if (x.id === 'nivel') startCampaignLevel(x.nivel);
    else goTo({ mapa: 'campaign', mazo: 'deckbuilder' }[x.id] || 'title');
  }

  function mostrar(ganador, antes) {
    const r = resumen(ganador, antes); const partida = G;
    const caja = document.querySelector('#govlay .gobox');
    if (caja) {
      caja.className = 'gobox fin'; caja.dataset.fin = ganador;
      caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'goTitle');
      caja.innerHTML = html(r);
      caja.onclick = (e) => {
        const c = e.target.closest('[data-carta]'); if (c) { showCardDetail(Number(c.dataset.carta)); return; }
        if (e.target.closest('[data-historial]')) { DAL_HISTORIAL.abrir(partida.hist.id); return; }
        const b = e.target.closest('[data-fin]'); if (b) hacer(r.acciones[b.dataset.fin]);
      };
    }
    setTimeout(() => {
      if (G !== partida) return; // ya empezó otro duelo
      document.getElementById('govlay').classList.add('show');
      const b = caja && caja.querySelector('.fin-pri'); if (b) b.focus({ preventScroll: true });
    }, 800);
    return r;
  }

  root.DAL_FIN = { foto, liga, acciones, resumen, html, mostrar, hacer };
})(typeof window !== 'undefined' ? window : globalThis);
