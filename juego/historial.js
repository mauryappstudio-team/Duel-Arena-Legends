/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Historial de combate (juego/historial.js)
 *
 *  Registro ordenado de cada duelo, igual para el jugador (p1) y la IA (p2).
 *  Solo observa: no cambia reglas y la IA no lo lee.
 *
 *  ev(tipo, datos)   añade un suceso con su turno y número de secuencia
 *  con(suceso, f)    lo que ocurra dentro de f queda encadenado a ese suceso
 *  lp(j, a, b, info) lo llama DAL_TRAMPAS.ponerLP, el único lugar que escribe
 *                    LP: cada cambio produce un solo suceso
 *  Si los LP cambian por otra vía aparece un suceso «sin_fuente».
 *
 *  Durante el duelo, las cartas que el rival tenía ocultas salen como «Carta
 *  oculta», también al exportar. Al terminar se muestran.
 *  Se guardan los últimos MAX duelos en este dispositivo.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const MAX = 10; const MAX_SUCESOS = 1500;
  const clave = (s) => { const b = 'DAL_historial_v1' + s; return root.DAL_PRUEBA ? root.DAL_PRUEBA.clave(b) : b; };
  const lee = (s) => { try { return JSON.parse(root.localStorage.getItem(clave(s))); } catch (e) { return null; } };
  const escribe = (s, v) => { try { root.localStorage.setItem(clave(s), JSON.stringify(v)); return true; } catch (e) { return false; } };
  const borra = (s) => { try { root.localStorage.removeItem(clave(s)); } catch (e) { /* sin almacenamiento */ } };
  const act = () => (typeof G !== 'undefined' && G && G.hist) || null;
  let pila = []; let serie = 0; // sin azar: el del duelo no debe cambiar por registrar

  // ── Registro ────────────────────────────────────────────────────────
  function guardadas() { const l = lee(''); return Array.isArray(l) ? l.filter((h) => h && Array.isArray(h.eventos)) : []; }
  function archivar(h) {
    const l = [h].concat(guardadas().filter((x) => x.id !== h.id)).slice(0, MAX);
    while (l.length && !escribe('', l)) l.pop(); // sin espacio: se van las más antiguas
    borra('_curso');
  }
  function iniciar(datos) {
    const previa = lee('_curso'); // se cerró el juego o se abandonó el duelo
    if (previa && Array.isArray(previa.eventos) && previa.eventos.length) archivar(previa);
    const E = root.DAL_ENTORNO || {}; pila = [];
    G.hist = { id: `${Date.now().toString(36)}-${++serie}`, fecha: new Date(Date.now()).toISOString().slice(0, 16) + 'Z', version: E.version || '', commit: E.commit || '', ...datos, inicio: { p1: G.p1LP, p2: G.p2LP }, final: null, recortados: 0, eventos: [] };
    G.histSec = 0; G.histLP = { p1: G.p1LP, p2: G.p2LP };
  }
  /** Los LP de partida cambiaron antes de empezar (niveles de campaña) */
  function reiniciarLP() { const h = act(); if (h) { h.inicio = { p1: G.p1LP, p2: G.p2LP }; G.histLP = { ...h.inicio }; } }

  function anade(tipo, d) {
    const h = act(); if (!h || h.final) return { tipo, ...d };
    const padre = pila[pila.length - 1];
    const e = { n: ++G.histSec, turno: G.turnNum, de: G.turn, tipo, ...d };
    if (padre && padre.n) e.cadena = padre.n;
    h.eventos.push(e);
    if (h.eventos.length > MAX_SUCESOS) { h.eventos.shift(); h.recortados++; }
    return e;
  }
  // Ningún cambio de LP puede pasar sin suceso
  function revisar() {
    const h = act(); if (!h || h.final) return;
    ['p1', 'p2'].forEach((j) => {
      const a = G.histLP[j]; const b = G[j + 'LP'];
      if (a === b) return;
      G.histLP[j] = b; anade('sin_fuente', { a: j, lp: { antes: a, despues: b }, neto: Math.abs(b - a) });
    });
  }
  const ev = (tipo, d) => { revisar(); return anade(tipo, d || {}); };
  function con(e, f) { pila.push(e); try { return f(); } finally { pila.pop(); } }
  /** Suceso abierto más cercano de ese tipo */
  function abierto(tipo) { for (let i = pila.length - 1; i >= 0; i--) if (pila[i].tipo === tipo) return pila[i]; return null; }
  function fuente() { for (let i = pila.length - 1; i >= 0; i--) if (pila[i].carta) return pila[i].carta; return null; }

  /** Referencia a una pieza del tablero */
  function pieza(p, r, c) {
    if (!p) return null;
    const d = { j: p.player }; if (r !== undefined) { d.r = r; d.c = c; }
    if (p.type === 'avatar') return { ...d, nombre: 'Avatar', avatar: true };
    const oculta = p.player === 'p2' && (p.type === 'facedown' || !!p.facedown) && !p.asomada && !(G.p2Field || []).some((f) => f.card === p.card && f.revealed);
    return { ...d, id: p.card.id, nombre: p.card.name, ...(oculta ? { oculta: true } : {}) };
  }
  const carta = (j, k, r, c) => ({ j, id: k.id, nombre: k.name, ...(r === undefined ? {} : { r, c }) });

  function lp(j, antes, despues, info) {
    const h = act(); if (!h || h.final) return;
    // Lo que se haya escrito por fuera se anota antes que este cambio
    if (G.histLP[j] !== antes) { anade('sin_fuente', { a: j, lp: { antes: G.histLP[j], despues: antes }, neto: Math.abs(antes - G.histLP[j]) }); }
    G.histLP[j] = despues;
    const i = info || {}; const neto = Math.abs(despues - antes);
    if (!neto && !i.bruto) return;
    anade('lp', { a: j, clase: i.clase || (despues > antes ? 'curacion' : 'efecto'), carta: i.por || fuente(), ...(i.efecto ? { efecto: i.efecto } : {}), ...(i.formula ? { formula: i.formula } : {}),
      bruto: i.bruto === undefined ? neto : i.bruto, neto, signo: despues < antes ? -1 : 1, lp: { antes, despues } });
  }

  function guardarCurso() { revisar(); const h = act(); if (h && !h.final) escribe('_curso', h); }
  function terminar(ganador) {
    const h = act(); if (!h || h.final) return;
    revisar();
    const pierde = ganador === 'draw' ? null : ganador === 'p1' ? 'p2' : 'p1';
    const golpe = pierde && G[pierde + 'LP'] <= 0 ? h.eventos.filter((e) => e.lp && e.a === pierde && e.lp.despues <= 0).pop() : null;
    const motivo = golpe ? 'lp' : G.finPendiente ? 'mazo' : 'cierre';
    const f = anade('fin', { ganador, motivo, ...(golpe ? { causa: golpe.n } : {}) });
    h.final = { ganador, motivo, turno: G.turnNum, lp1: G.p1LP, lp2: G.p2LP, ...(golpe ? { causa: golpe.n } : {}), n: f.n };
    archivar(h);
  }

  // ── Lectura ─────────────────────────────────────────────────────────
  const enCurso = (h) => !!h && h === act() && !h.final;
  const TAPADA = 'Carta oculta';
  /** Copia que se puede mostrar o exportar: en un duelo en curso no dice qué cartas tenía ocultas el rival */
  function publica(h) {
    const x = JSON.parse(JSON.stringify(h));
    if (!enCurso(h)) return x;
    x.enCurso = true;
    const tapar = (k) => { if (k && k.oculta) { delete k.id; k.nombre = TAPADA; } };
    x.eventos.forEach((e) => { ['carta', 'objetivo'].forEach((q) => { if (e[q] && e[q].oculta) { tapar(e[q]); ['atk', 'def', 'formula'].forEach((d) => delete e[d]); } }); });
    return x;
  }
  function lista() { const h = act(); const l = guardadas(); return h && !h.final && h.eventos.length ? [h].concat(l.filter((x) => x.id !== h.id)) : l; }

  // ── Texto ───────────────────────────────────────────────────────────
  const quien = (j) => (j === 'p1' ? 'Tú' : 'Rival');
  const hora = (h) => { const d = new Date(h.fecha); const z = (n) => String(n).padStart(2, '0'); return isNaN(d) ? '' : `${z(d.getDate())}/${z(d.getMonth() + 1)} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const pos = (k) => (k && k.r !== undefined ? ` (fila ${k.r + 1}, col. ${k.c + 1})` : '');
  const nom = (k) => (!k ? 'Origen no identificado' : k.avatar ? (k.j === 'p1' ? 'tu avatar' : 'el avatar rival') : `${k.nombre}${k.j ? (k.j === 'p1' ? ' (tuya)' : ' (rival)') : ''}`);
  const suma = (l) => l.map((m, i) => (i ? (m.n < 0 ? ' − ' : ' + ') + Math.abs(m.n) : m.n) + ' ' + m.t).join('');
  const valor = (v) => `${suma(v.partes)}${v.partes.length > 1 ? ` = ${v.total}` : ''}`;
  const CLASE = { directo: 'daño directo', combate: 'daño de combate', reflejado: 'daño reflejado', efecto: 'daño de efecto', costo: 'costo', curacion: 'curación', intercambio: 'intercambio de LP' };

  /** Una línea principal y detalles */
  function frase(e) {
    const f = armar(e); const junta = (s) => s.replace(/\) \(/g, ', ');
    return { ...f, t: junta(f.t).replace(' a el avatar', ' al avatar'), d: f.d.map(junta) };
  }
  function armar(e) {
    const d = [];
    if (e.lp) {
      const s = e.lp.despues - e.lp.antes; const t = `${quien(e.a)}: ${s < 0 ? '−' : '+'}${Math.abs(s)} LP (${e.lp.antes} → ${e.lp.despues})`;
      if (e.tipo === 'sin_fuente') return { t, d: ['Cambio sin fuente registrada: avisar del error'], clase: 'raro' };
      d.push(`${CLASE[e.clase] || e.clase} · ${nom(e.carta)}${pos(e.carta)}`);
      if (e.efecto) d.push(e.efecto);
      if (e.formula) d.push(`Cálculo: ${e.formula}`);
      if (e.bruto !== e.neto) d.push(`Bruto ${e.bruto}, aplicado ${e.neto}`);
      return { t, d, clase: s < 0 ? (e.a === 'p1' ? 'pierdes' : 'pierde') : 'gana' };
    }
    const c = nom(e.carta);
    if (e.tipo === 'ataque') {
      if (e.atk) d.push(`ATK: ${valor(e.atk)}`);
      if (e.def) d.push(`${e.def.dato}: ${valor(e.def)}`);
      if (e.resultado) d.push(e.resultado);
      return { t: `${c}${pos(e.desde)} ataca a ${nom(e.objetivo)}${pos(e.objetivo)}`, d, clase: 'ataque' };
    }
    if (e.condicion) d.push(`Condición: ${e.condicion}`);
    if (e.resultado) d.push(e.resultado);
    const T = {
      turno: () => `Turno ${e.turno}: ${e.de === 'p1' ? 'tuyo' : 'del rival'}`,
      mueve: () => `${c} se mueve${pos(e.desde)} →${pos(e.hasta)}`,
      invoca: () => `${quien(e.carta.j)}: invoca ${c}${pos(e.carta)}${e.modo ? ` en ${e.modo === 'atk' ? 'Ataque' : 'Defensa'}` : ''}`,
      coloca: () => `${quien(e.carta.j)}: coloca boca abajo ${c}${pos(e.carta)}`,
      destruida: () => `${c}${pos(e.carta)} es destruida`,
      trampa: () => `Se activa la trampa ${c}${pos(e.carta)}${e.objetivo ? ` contra ${nom(e.objetivo)}${pos(e.objetivo)}` : ''}`,
      magia: () => `Magia ${c}`,
      efecto: () => e.texto,
      fin: () => `Fin del duelo: ${e.ganador === 'draw' ? 'empate' : e.ganador === 'p1' ? 'ganas' : 'gana el rival'}`,
    };
    if (e.tipo === 'fin') d.push(e.motivo === 'lp' ? `Golpe final: suceso ${e.causa}` : e.motivo === 'mazo' ? 'Se agotaron las cartas: decide quién tiene más LP' : 'Duelo cerrado sin llegar a 0 LP');
    return { t: (T[e.tipo] || (() => e.tipo))(), d, clase: e.tipo };
  }
  /** El golpe que terminó el duelo, en una frase; '' si no lo hubo */
  function causa(h) {
    const e = h && h.final && h.final.causa && h.eventos.find((x) => x.n === h.final.causa); if (!e) return '';
    if (!e.carta) return `Golpe final: −${e.neto} LP, sin fuente registrada`;
    return `Golpe final: ${nom(e.carta)}, ${CLASE[e.clase] || e.clase} de ${e.bruto}`;
  }
  function titulo(h) { return `${h.rival || 'Duelo rápido'} · ${!h.final ? (enCurso(h) ? 'en curso' : 'sin terminar') : h.final.ganador === 'p1' ? 'victoria' : h.final.ganador === 'draw' ? 'empate' : 'derrota'}`; }
  function texto(h) {
    const x = publica(h); const l = ['Duel Arena Legends — Historial de combate', `${titulo(h)} · ${x.fecha.replace('T', ' ')}`, `Versión ${x.version || '?'} ${x.commit || ''} · dificultad ${x.dificultad || '?'} · zona ${x.zona || '?'}`, `LP al empezar: Tú ${x.inicio.p1}, Rival ${x.inicio.p2}`];
    if (x.final) l.push(`LP al terminar: Tú ${x.final.lp1}, Rival ${x.final.lp2}`, causa(h));
    if (x.recortados) l.push(`(se omiten los ${x.recortados} sucesos más antiguos)`);
    x.eventos.forEach((e) => {
      const f = frase(e);
      if (e.tipo === 'turno') { l.push('', `— ${f.t} —`); return; }
      l.push(`${e.cadena ? '   ↳ ' : ''}${e.n}. ${f.t}${e.cadena ? ` [por el ${e.cadena}]` : ''}`); f.d.forEach((k) => l.push(`${e.cadena ? '   ' : ''}      ${k}`));
    });
    return l.filter((k, i) => k !== '' || i > 4).join('\n') + '\n';
  }
  const json = (h) => JSON.stringify({ formato: 'dal-historial', esquema: 1, ...publica(h) }, null, 2);

  // ── Ventana ─────────────────────────────────────────────────────────
  const esc = (t) => String(t).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]));
  let ver = { id: null, todo: false };
  function sucesosHTML(h, todo) {
    const x = publica(h); const cab = new Set(); const final = x.final && x.final.causa; let turno = '';
    // «Daño»: los cambios de LP y los sucesos de los que vienen
    if (!todo) { const por = new Map(x.eventos.map((e) => [e.n, e])); x.eventos.filter((e) => e.lp || e.tipo === 'fin').forEach((e) => { for (let k = e; k && !cab.has(k.n); k = por.get(k.cadena)) cab.add(k.n); }); }
    const l = x.eventos.filter((e) => e.tipo === 'turno' || todo || cab.has(e.n)).map((e) => {
      const f = frase(e);
      if (e.tipo === 'turno') { turno = `<li class="hi-turno">${esc(f.t)}</li>`; return ''; }
      const antes = turno; turno = '';
      return `${antes}<li class="hi-s hi-${f.clase}${e.cadena ? ' hi-cad' : ''}${e.n === final ? ' hi-final' : ''}"><small>${e.n}</small><div><b>${esc(f.t)}</b>${f.d.map((k) => `<span>${esc(k)}</span>`).join('')}</div></li>`;
    }).join('');
    return l || '<li class="hi-nada">Todavía no hay cambios de LP en este duelo.</li>';
  }
  function html() {
    const l = lista(); const h = l.find((x) => x.id === ver.id) || l[0];
    if (!h) return '<header class="hi-cab"><h2 id="hiTit">Historial</h2><button type="button" data-h="cerrar">Cerrar</button></header><p class="hi-nada">Aún no hay duelos guardados.</p>';
    ver.id = h.id;
    return `<header class="hi-cab"><h2 id="hiTit">Historial</h2><button type="button" data-h="cerrar">Cerrar</button></header>
      <div class="hi-ctl"><select id="hiSel" aria-label="Duelo">${l.map((x) => `<option value="${x.id}"${x === h ? ' selected' : ''}>${esc(titulo(x))} · ${esc(hora(x))}</option>`).join('')}</select>
        <div role="group" aria-label="Qué mostrar"><button type="button" data-h="dano" aria-pressed="${!ver.todo}">Daño y LP</button><button type="button" data-h="todo" aria-pressed="${ver.todo}">Todo</button></div></div>
      ${causa(h) ? `<p class="hi-causa">${esc(causa(h))}</p>` : ''}${enCurso(h) ? '<p class="hi-nota">Las cartas ocultas del rival se nombran al terminar el duelo.</p>' : ''}
      <ol class="hi-lista" tabindex="0">${sucesosHTML(h, ver.todo)}</ol>
      <footer class="hi-pie"><button type="button" data-h="copiar">Copiar texto</button><button type="button" data-h="txt">Guardar texto</button><button type="button" data-h="json">Guardar JSON</button></footer>`;
  }
  function bajar(nombre, tipo, cuerpo) {
    const u = URL.createObjectURL(new Blob([cuerpo], { type: tipo })); const a = document.createElement('a');
    a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function abrir(id) {
    ver = { id: id || (act() && act().id) || null, todo: false };
    let v = document.getElementById('modalHist'); const vuelve = document.activeElement;
    if (!v) { v = document.createElement('div'); v.id = 'modalHist'; v.className = 'modal-overlay hi-velo'; document.body.appendChild(v); }
    const pinta = (foco) => {
      v.innerHTML = `<div class="hi-caja" role="dialog" aria-modal="true" aria-labelledby="hiTit">${html()}</div>`;
      const s = v.querySelector('#hiSel'); if (s) s.onchange = () => { ver.id = s.value; pinta('#hiSel'); };
      const o = v.querySelector('.hi-lista'); const g = o && o.querySelector('.hi-final'); // el golpe final o, si no, lo último
      if (o) o.scrollTop = g ? Math.max(0, g.offsetTop - o.offsetTop - 120) : o.scrollHeight;
      const b = v.querySelector(foco || '[data-h=cerrar]'); if (b) b.focus({ preventScroll: true });
    };
    const cerrar = () => { v.classList.remove('show'); if (vuelve && vuelve.focus) vuelve.focus({ preventScroll: true }); };
    v.onkeydown = (e) => { if (e.key === 'Escape') cerrar(); };
    v.onclick = (e) => {
      if (e.target === v) { cerrar(); return; }
      const b = e.target.closest('[data-h]'); if (!b) return; const q = b.dataset.h; const h = lista().find((x) => x.id === ver.id);
      if (q === 'cerrar') cerrar();
      else if (q === 'dano' || q === 'todo') { ver.todo = q === 'todo'; pinta(`[data-h=${q}]`); } else if (h && q === 'json') bajar(`duelo-${h.id}.json`, 'application/json', json(h));
      else if (h && q === 'txt') bajar(`duelo-${h.id}.txt`, 'text/plain;charset=utf-8', texto(h));
      else if (h && q === 'copiar') {
        const listo = (t) => { b.textContent = t; };
        if (navigator.clipboard) navigator.clipboard.writeText(texto(h)).then(() => listo('Copiado'), () => listo('No se pudo copiar')); else listo('No se pudo copiar');
      }
    };
    v.classList.add('show'); pinta();
  }

  root.DAL_HISTORIAL = { MAX, MAX_SUCESOS, iniciar, reiniciarLP, ev, con, abierto, pieza, carta, lp, guardarCurso, terminar, lista, publica, frase, causa, texto, json, sucesosHTML, abrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DAL_HISTORIAL;
})(typeof window !== 'undefined' ? window : globalThis);
