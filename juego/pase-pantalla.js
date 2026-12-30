// Pantalla del Pase de Batalla: los dos recorridos juntos, gratis a la izquierda y
// Premium a la derecha, con la línea de los 50 niveles en el centro.
// Solo presenta: los premios están en BP_LEVELS y los entrega claimBPReward().
(function (root) {
  const VIAS = [['free', 'Gratis'], ['prem', 'Premium']];
  const SOBRE = { common: 'sobre-comun', elite: 'sobre-elite', premium: 'sobre-premium' };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => n.toLocaleString('es-CL');
  const HITO = (n) => n % 10 === 0 || n === 25;

  const premio = (i, via) => BP_LEVELS[i][via === 'free' ? 'free' : 'premium'];
  /** 'reclamado' | 'disponible' | 'premium' (nivel alcanzado, falta el pase) | 'bloqueado' */
  function estado(i, via) {
    if (BP_STATE.claimed[`${i}_${via}`]) return 'reclamado';
    if (i >= getBPLevel()) return 'bloqueado';
    return via === 'prem' && !BP_STATE.premium ? 'premium' : 'disponible';
  }
  const pendientes = () => BP_LEVELS.flatMap((_, i) => VIAS.filter(([v]) => estado(i, v) === 'disponible').map(([v]) => [i, v]));
  function avance() {
    const nivel = getBPLevel(); const xp = BP_STATE.xp || 0; const max = nivel >= BP_LEVELS.length;
    const desde = getBPXPForLevel(nivel); const hasta = max ? desde : getBPXPForLevel(nivel + 1);
    return { nivel, xp, max, desde, hasta, faltan: Math.max(0, hasta - xp), pct: max ? 100 : Math.floor(((xp - desde) / (hasta - desde)) * 100) };
  }

  function nombre(r) { return r.type === 'gems' ? `${r.amount} gemas` : r.label.replace(/^[^\p{L}\d]+/u, ''); }
  const detalle = (r) => (r.type === 'gems' ? 'Para la tienda' : r.type === 'pack' ? `${r.cards} cartas al azar` : r.desc);
  function arte(r) {
    if (r.type === 'gems') return '<i class="pp-gema"></i>';
    if (r.type === 'pack') return `<img src="av/pantallas-img/${SOBRE[r.packType] || SOBRE.common}.webp" alt="" loading="lazy" decoding="async">`;
    const c = CARDS.find((x) => x.id === r.ids[0]); const A = root.DAL_ARTE; if (!A) return '';
    const src = A.realMinSrc(c);
    return src ? `<img src="${src}" alt="" width="192" height="256" loading="lazy" decoding="async">` : A.cardArt(c);
  }
  const ICO = {
    reclamado: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.2 5.2L20 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bloqueado: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10V8a6 6 0 0112 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H5a1 1 0 01-1-1v-9a1 1 0 011-1zm3 0h6V8a3 3 0 00-6 0z" fill="currentColor"/></svg>',
  };
  const TXT = { reclamado: 'Reclamado', disponible: 'Disponible', premium: 'Requiere Premium', bloqueado: 'Bloqueado' };

  function celda(i, via) {
    const r = premio(i, via); const e = estado(i, via); const n = i + 1;
    const rz = r.type === 'cards' ? ` style="--rz:${DAL_RAREZAS.INFO[r.rarity].color}"` : '';
    const pie = e === 'disponible' ? `<button type="button" class="pp-reclama" data-reclama="${i}" data-via="${via}" aria-label="Reclamar ${esc(nombre(r))}, nivel ${n}">Reclamar</button>`
      : `<span class="pp-est">${ICO[e === 'reclamado' ? e : 'bloqueado']}${e === 'bloqueado' ? `Nivel ${n}` : e === 'premium' ? 'Premium' : TXT[e]}</span>`;
    return `<div class="pp-celda pp-${via} es-${e}"${rz}>
      <button type="button" class="pp-premio" data-ver="${i}" data-via="${via}" aria-label="Nivel ${n}, ${via === 'free' ? 'gratis' : 'Premium'}: ${esc(nombre(r))}. ${TXT[e]}. Ver premio">
        <span class="pp-arte pp-${r.type}">${arte(r)}</span><span class="pp-txt"><b>${esc(nombre(r))}</b><small>${esc(detalle(r))}</small></span></button>${pie}</div>`;
  }

  function html(temporada) {
    const a = avance(); const p = pendientes().length;
    // Tramo de línea: la mitad de arriba de una fila es el final del camino a ese nivel
    const lleno = (n, mitad) => {
      if (n <= a.nivel - (mitad ? 1 : 0)) return 100;
      const falta = mitad ? n === a.nivel : n === a.nivel + 1; if (!falta) return 0;
      if (mitad) return Math.min(100, a.pct * 2);
      return n === 1 ? a.pct : Math.max(0, a.pct * 2 - 100);
    };
    const filas = BP_LEVELS.map((l, i) => {
      const n = l.level; const cls = [n <= a.nivel ? 'ok' : '', n === a.nivel ? 'act' : '', HITO(n) ? 'hito' : ''].filter(Boolean).join(' ');
      return `<li class="pp-fila ${cls}" data-nivel="${n}" style="--a:${lleno(n)}%;--b:${n === 50 ? 0 : lleno(n, true)}%"${n === a.nivel ? ' aria-current="step"' : ''}>
        ${celda(i, 'free')}<span class="pp-nodo"><b>${n}</b></span>${celda(i, 'prem')}</li>`;
    }).join('');
    const E = root.DAL_ENTORNO || {};
    const prem = BP_STATE.premium ? '<p class="pp-aviso pp-si"><b>Pase Premium activo.</b> Reclama los premios de los dos lados.</p>'
      : `<div class="pp-aviso"><p><b>El Pase Premium aún no está a la venta.</b> Al activarlo, podrás reclamar también los premios de los niveles que ya alcanzaste.</p>${E.pruebas ? '<button type="button" data-activar>Activar para probar, sin cobro</button>' : ''}</div>`;
    return `<div class="pp">
      <section class="pp-cab">
        <span class="pp-nivel"><b>${a.nivel}</b><small>Nivel</small></span>
        <div class="pp-prog"><h2>${esc(temporada)}</h2>
          <i role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${a.pct}" aria-label="Avance hacia el siguiente nivel"><u style="width:${a.pct}%"></u></i>
          <p>${a.max ? `<b>${num(a.xp)} XP</b><span>Llegaste al nivel máximo</span>` : `<b>${num(a.xp)} / ${num(a.hasta)} XP</b><span>Faltan ${num(a.faltan)} XP para el nivel ${a.nivel + 1}</span>`}</p></div>
        <p class="pp-gana">Ganas <b>${BP_XP_PER_WIN} XP</b> por victoria, <b>${BP_XP_PER_CAMP}</b> en campaña y <b>${BP_XP_PER_LOSS}</b> por derrota.</p>
        ${prem}
      </section>
      <div class="pp-cols"><b>Gratis</b>${p ? `<button type="button" data-ir>${p} por reclamar</button>` : '<span>Niveles</span>'}<b><i class="pp-corona"></i>Premium</b>
        <p class="pp-mini" aria-hidden="true"><u style="width:${a.pct}%"></u><span>${a.max ? `Nivel ${a.nivel} · ${num(a.xp)} XP` : `Nivel ${a.nivel} · ${num(a.xp)} / ${num(a.hasta)} XP`}</span></p></div>
      <ol class="pp-camino" aria-label="Los 50 niveles del pase">${filas}</ol></div>`;
  }

  const lista = () => document.getElementById('bpLevelList');
  const mueve = (n, suave) => {
    const l = lista(); const f = l.querySelector(`[data-nivel="${n}"]`); if (!f) return;
    const d = f.getBoundingClientRect(); const c = l.getBoundingClientRect();
    l.scrollTo({ top: l.scrollTop + d.top - c.top - (c.height - d.height) / 2, behavior: suave ? 'smooth' : 'auto' });
  };
  /** centrar: al abrir la pantalla, lleva al nivel actual; si no, conserva el lugar */
  function pintar(centrar) {
    const l = lista(); if (!l) return; const y = l.scrollTop;
    const T = root.DAL_PORTADA && DAL_PORTADA.TEMPORADAS[BP_SEASON];
    l.innerHTML = html(T ? T.nombre : `Temporada ${BP_SEASON}`); l.onclick = toque;
    const n = getBPLevel();
    if (centrar) { l.scrollTop = 0; if (n > 1) mueve(n); } else l.scrollTop = y;
  }
  function toque(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.ver) ver(Number(d.ver), d.via);
    else if (d.reclama) claimBPReward(Number(d.reclama), d.via);
    else if ('ir' in d) { const p = pendientes()[0]; if (p) mueve(p[0] + 1, true); } else if ('activar' in d) buyBattlePass();
  }
  /** Ficha del premio, con el botón de reclamar solo si está disponible */
  function ver(i, via) {
    const r = premio(i, via); const e = estado(i, via); const n = i + 1;
    const info = { reclamado: 'Ya reclamaste este premio.', disponible: `Premio del nivel ${n}, listo para reclamar.`, premium: `Ya alcanzaste el nivel ${n}. Este premio requiere el Pase Premium.`,
      bloqueado: `Se desbloquea en el nivel ${n}: te faltan ${num(getBPXPForLevel(n) - BP_STATE.xp)} XP${via === 'prem' && !BP_STATE.premium ? ' y el Pase Premium' : ''}.` }[e];
    const boton = e === 'disponible' ? `<button type="button" class="modal-btn pp-modal" onclick="closeModal('modalCard');claimBPReward(${i},'${via}')">Reclamar</button>` : '';
    if (r.type === 'cards') { pintarFicha(CARDS.find((c) => c.id === r.ids[0]), { coleccion: true }, `${r.ids.length > 1 ? `Recibes ${r.ids.length} copias. ` : ''}${info}`, boton); return; }
    const o = r.type === 'pack' ? DAL_RAREZAS.probabilidades(r.packType) : null;
    document.getElementById('modalCuerpo').innerHTML = `<div class="pp-ficha"><span class="pp-arte pp-${r.type}">${arte(r)}</span><h3 id="modalCardName">${esc(nombre(r))}</h3>
      ${o ? `<p>Trae ${r.cards} cartas al azar. Lo ganas jugando, sin pagar.</p><dl><div><dt>Primera carta</dt><dd>${o.primera}</dd></div><div><dt>Cada una de las demás</dt><dd>${o.resto}</dd></div></dl>` : '<p>Sirven para abrir sobres en la tienda. Solo se ganan jugando.</p>'}</div>`;
    document.getElementById('modalSacInfo').textContent = info;
    document.getElementById('modalOpts').innerHTML = `${boton}<button type="button" class="modal-btn modal-cancel" onclick="closeModal('modalCard')">${boton ? 'Volver' : 'Cerrar'}</button>`;
    document.getElementById('modalCard').classList.add('show');
  }

  root.DAL_PASE_PANTALLA = { estado, pendientes, avance, html, pintar, ver };
})(typeof window !== 'undefined' ? window : globalThis);
