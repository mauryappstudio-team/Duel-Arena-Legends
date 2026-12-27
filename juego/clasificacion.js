// Clasificación: tu liga, lo que falta, lo que abre cada liga y cómo se ganan los puntos.
// Solo presenta. Los requisitos salen de ARENAS, CAMPAIGN_WORLDS y DAL_REINOS; la prueba
// clasificacion.test.js comprueba que la tabla de puntos coincide con awardRankPoints().
(function (root) {
  const DIFICULTADES = [
    { id: 'easy', nombre: 'Fácil', gana: 24, pierde: -12 },
    { id: 'medium', nombre: 'Normal', gana: 30, pierde: -15 },
    { id: 'hard', nombre: 'Difícil', gana: 39, pierde: -19 },
  ];
  const EMPATE = 10;

  /** Lo que se abre al llegar a una liga */
  function abre(id) {
    const l = [];
    const zonas = ARENAS.filter((a) => a.unlockRank === id).map((a) => a.name);
    const mundos = CAMPAIGN_WORLDS.filter((w) => w.unlockRank === id).map((w) => w.name);
    if (zonas.length) l.push({ tipo: zonas.length > 1 ? 'Zonas' : 'Zona', txt: zonas.join(', ') });
    if (mundos.length) l.push({ tipo: 'Campaña', txt: mundos.join(', ') });
    if (id === DAL_REINOS.RANGO_AVANZADAS) l.push({ tipo: 'Cartas', txt: `${DAL_REINOS.AVANZADAS.length} cartas avanzadas entre las que puedes conseguir` });
    return l;
  }

  function estado() {
    const pts = PLAYER.rankPts || 0; const liga = DAL_FIN.liga(pts);
    const dif = DIFICULTADES.find((d) => d.id === (PLAYER.dificultad || 'easy')) || DIFICULTADES[0];
    const g = PLAYER.wins || 0; const p = PLAYER.losses || 0;
    return { pts, liga, dif, victorias: g, derrotas: p, pct: g + p ? Math.round((g / (g + p)) * 100) : null,
      duelos: liga.sig ? Math.ceil(liga.faltan / dif.gana) : 0, abre: liga.sig ? abre(liga.id + 1) : [] };
  }

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => n.toLocaleString('es-CL');
  const signo = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
  const lista = (l) => l.map((x) => `<li><b>${x.tipo}</b> ${esc(x.txt)}</li>`).join('');

  function html(insignia) {
    const e = estado(); const r = e.liga;
    const filas = RANKS.map((k) => {
      const act = k.id === r.id; const hecha = k.id < r.id; const a = abre(k.id);
      return `<li class="cl-liga${act ? ' act' : hecha ? ' ok' : ''}" style="--liga:${k.color}"${act ? ' aria-current="step"' : ''}>
        <span class="cl-ins" aria-hidden="true">${insignia(k)}</span>
        <div><b>${esc(k.name)}</b><small>${k.minPts ? `Desde ${num(k.minPts)} pts` : 'Liga inicial'}</small>${a.length ? `<ul>${lista(a)}</ul>` : ''}</div>
        <em>${act ? 'Tu liga' : hecha ? 'Superada' : 'Por alcanzar'}</em></li>`;
    }).join('');
    return `<div class="cl">
      <section class="cl-cab" style="--liga:${r.color}">
        <span class="cl-gran" aria-hidden="true">${insignia(RANKS[r.id])}</span>
        <div><h2>${esc(r.nombre)}</h2><p>${num(e.pts)} puntos</p></div>
        <i role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.pct}" aria-label="Avance hacia la siguiente liga"><u style="width:${r.pct}%"></u></i>
        <p class="cl-falta">${r.sig ? `${r.faltan === 1 ? 'Falta 1 punto' : `Faltan ${num(r.faltan)} puntos`} para ${esc(r.sig)}: ${e.duelos === 1 ? '1 victoria' : `${num(e.duelos)} victorias`} en ${e.dif.nombre}.` : 'Llegaste a la liga más alta.'}</p>
        <dl><div><dt>Victorias</dt><dd>${num(e.victorias)}</dd></div><div><dt>Derrotas</dt><dd>${num(e.derrotas)}</dd></div><div><dt>Ganas</dt><dd>${e.pct === null ? '—' : `${e.pct} %`}</dd></div></dl>
        <button type="button" onclick="quickBattle()">Jugar un duelo</button>
      </section>
      ${r.sig ? `<section class="cl-prox"><h3>Al llegar a ${esc(r.sig)}</h3>${e.abre.length ? `<ul>${lista(e.abre)}</ul>` : '<p>Subes de insignia. Esta liga no abre contenido nuevo.</p>'}</section>` : ''}
      <section class="cl-puntos"><h3>Puntos por duelo</h3>
        <table><thead><tr><th scope="col">Dificultad</th><th scope="col">Ganas</th><th scope="col">Pierdes</th></tr></thead>
        <tbody>${DIFICULTADES.map((d) => `<tr${d.id === e.dif.id ? ' class="act"' : ''}><th scope="row">${d.nombre}</th><td>${signo(d.gana)}</td><td>${signo(d.pierde)}</td></tr>`).join('')}</tbody></table>
        <p>Un empate suma ${EMPATE}. Si cambias la dificultad durante un duelo, cuenta la más baja. Nunca bajas de 0 puntos.</p></section>
      <section class="cl-camino"><h3>Camino de ligas</h3><p>Si bajas de liga, sus zonas y territorios se cierran hasta que la recuperes. Tus cartas no se pierden.</p><ol>${filas}</ol></section>
      <p class="cl-nota">Por ahora es una clasificación personal: se guarda en este dispositivo y no te compara con otros jugadores.</p>
    </div>`;
  }

  root.DAL_CLASIF = { DIFICULTADES, EMPATE, abre, estado, html };
})(typeof window !== 'undefined' ? window : globalThis);
