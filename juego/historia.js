/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Historia de la campaña (juego/historia.js)
 *
 *  Un capítulo por territorio, con tres escenas: `inicio` (antes del primer
 *  duelo), `jefe` (antes del último) y `fin` (al volver a la campaña tras
 *  vencer al jefe). Cada escena sale sola una vez y se puede releer desde el
 *  territorio. No cambia reglas, recompensas ni progreso.
 *
 *  PLAYER.historia = { vistas: ['0i','0j','0f'…], pendiente: índice | null }
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const CAPITULOS = [
    { titulo: 'El sello roto',
      inicio: ['Durante siglos, el Sello de las Arenas mantuvo en paz a los reinos: toda disputa se resolvía en un duelo justo.', 'Esta mañana el Sello amaneció partido en diez fragmentos, y con cada uno desapareció un guardián. Tu maestra te entrega un mazo gastado. «Empieza por el valle», dice. «Y no confíes en quien se alegre de verte ganar».'],
      jefe: ['El Señor del Amanecer sostiene el primer fragmento. Brilla con una luz enferma.', '«No lo robé», murmura. «Me eligió. Ya no sé soltarlo».'],
      fin: ['El fragmento se apaga en tu mano y el Señor del Amanecer despierta como de un mal sueño.', '«Alguien los repartió a propósito», te advierte. «Busca el siguiente donde no llega el sol».'] },
    { titulo: 'Raíces que recuerdan',
      inicio: ['En el Bosque de las Sombras los árboles susurran nombres de duelistas que nunca volvieron.', 'Los Guardianes del Bosque han cerrado los senderos. Para ellos, cualquiera que lleve un fragmento es una amenaza.'],
      jefe: ['El Guardián Ancestral abre los ojos por primera vez en mil años.', '«He visto romperse este sello antes. Demuéstrame que esta vez será distinto».'],
      fin: ['El árbol milenario inclina sus ramas y te deja pasar.', '«La primera vez, quien lo rompió también quería la paz», dice. «El fuego sabe el resto».'] },
    { titulo: 'La corona de brasas',
      inicio: ['El Cráter ruge. El Imperio del Fuego cree que el Sello roto es una señal: ha llegado la hora de conquistar.', 'Los dragones jóvenes te esperan en fila. Aquí nadie pregunta a qué vienes.'],
      jefe: ['El Señor del Fuego lleva su fragmento fundido en la corona.', '«Un reino sin rival se apaga», ruge. «Dame un duelo que valga la pena».'],
      fin: ['El dragón ríe por primera vez en años y arranca el fragmento de su corona.', '«Me lo trajo una sombra con voz amable. Huía hacia el norte, donde ni el humo la sigue».'] },
    { titulo: 'El silencio blanco',
      inicio: ['En la Tundra el frío guarda las palabras: a veces, al romper el hielo, se oye una conversación antigua.', 'Entre los ecos reconoces la voz de tu maestra. Está pidiendo perdón.'],
      jefe: ['El Rey del Ártico no levanta la vista de su trono helado.', '«Tu maestra estuvo aquí. Le hice una promesa, y la mantendré hasta que alguien me venza».'],
      fin: ['El hielo del trono se agrieta y dentro aparece otro fragmento.', '«Ella ayudó a forjar el Sello», confiesa el Rey. «Lo que encerraron dentro sigue despierto. Pregúntale al mar».'] },
    { titulo: 'Lo que guarda la marea',
      inicio: ['El Imperio del Océano no recibe visitas: las arrastra hasta el fondo.', 'La corriente te lleva entre barcos hundidos y arenas de duelo cubiertas de coral.'],
      jefe: ['Una sombra enorme tapa la poca luz que llega. El Leviatán no habla; el agua lo hace por él.', '«El primero que duele y el último que olvida».'],
      fin: ['El Leviatán deja caer el quinto fragmento sobre la arena.', 'En su reflejo ves un rostro: el Rey de las Sombras, el duelista que el Sello encerró. Media prisión ya está en tus manos.'] },
    { titulo: 'Engranajes sin dueño',
      inicio: ['La Ciudadela Mecánica sigue trabajando, aunque hace décadas que nadie da órdenes.', 'Los golems te miden, te pesan y te clasifican: «Intruso. Probabilidad de victoria: baja».'],
      jefe: ['El Arquitecto Supremo despliega los planos del Sello.', '«Un diseño perfecto con un solo fallo: necesitaba que los reinos confiaran entre sí. Corregiré ese fallo quitando a los reinos».'],
      fin: ['Las máquinas se detienen. En el silencio, el Arquitecto parece muy viejo.', '«Recalcula tú», dice, y te entrega el fragmento. «Yo nunca conté con alguien como tú».'] },
    { titulo: 'Arena en los ojos',
      inicio: ['El Desierto Maldito muestra a cada viajero lo que más desea.', 'A ti te muestra un duelo que ya ganaste. Al parpadear, tus huellas van en dirección contraria.'],
      jefe: ['El Dios del Desierto tiene cien rostros y ninguno es suyo.', '«Puedo darte la victoria final aquí mismo. Solo tienes que quedarte».'],
      fin: ['El espejismo se deshace y queda una estatua pequeña con un fragmento entre las manos.', 'Ahora entiendes la trampa: la sombra repartió los fragmentos para que alguien los reuniera por ella.'] },
    { titulo: 'Los que no descansan',
      inicio: ['En el Cementerio Eterno reposan los duelistas que cerraron el Sello. Reposar es una manera de decirlo.', 'Se levantan para probarte, uno por uno, con las mismas cartas con las que pelearon entonces.'],
      jefe: ['El Rey Liche fue el mejor amigo del Rey de las Sombras.', '«Yo lo encerré. He tenido mucho tiempo para pensar si hice bien».'],
      fin: ['«No lo encerramos por perder», dice el Liche. «Lo encerramos porque no sabía parar de ganar».', 'Te ofrece su fragmento y, por fin, cierra los ojos.'] },
    { titulo: 'La cima partida',
      inicio: ['En las Montañas del Caos el suelo cambia de opinión. Los Guardianes de la Montaña resisten a duras penas.', 'Con ocho fragmentos encima, las sombras ya te saludan por tu nombre.'],
      jefe: ['El Titán Primordial sostiene el cielo con una mano y el noveno fragmento con la otra.', '«Si te lo doy, él saldrá. Si no te lo doy, saldrá igual. Muéstrame qué harás cuando lo tengas delante».'],
      fin: ['El Titán baja la mano y el cielo, contra todo pronóstico, se queda en su sitio.', 'Tu maestra te espera en la cumbre. «Quise protegerte de esto», dice. «Ahora quiero que lo termines».'] },
    { titulo: 'El último duelo',
      inicio: ['El Reino de la Oscuridad no es un lugar: es la arena donde empezó todo.', 'Detrás de ti, por primera vez en siglos, los cuatro reinos miran juntos.'],
      jefe: ['El Rey de las Sombras baraja despacio. Tiene la voz amable que todos describieron.', '«Me has traído nueve fragmentos; el último lo tengo yo. Qué generosidad. ¿Jugamos, o vas a romperlos?»', '«Jugamos», respondes. «Así funcionan las arenas».'],
      fin: ['La última carta cae y no hay estruendo, solo silencio. El Rey de las Sombras mira el tablero y sonríe sin rabia.', '«Perder también era esto», dice. «Lo había olvidado».', 'El Sello no se vuelve a cerrar. No hace falta: los reinos han elegido confiar en las reglas. Y mañana habrá otro duelo.'] },
  ];
  const ESCENAS = { inicio: 'i', jefe: 'j', fin: 'f' };
  const NOMBRE = { inicio: 'Comienzo', jefe: 'Antes del jefe', fin: 'Desenlace' };

  const estado = () => { const h = PLAYER.historia = PLAYER.historia || {}; h.vistas = Array.isArray(h.vistas) ? h.vistas : []; return h; };
  const vista = (i, e) => estado().vistas.includes(i + ESCENAS[e]);
  const marcar = (i, e) => { if (!vista(i, e)) { estado().vistas.push(i + ESCENAS[e]); saveGame(); } };

  /** Escena que corresponde antes de un nivel: { i, e } o null */
  function escenaDe(mundos, nivel) {
    const i = mundos.findIndex((w) => w.levels.some((l) => l.id === nivel));
    if (i < 0 || !CAPITULOS[i]) return null;
    const l = mundos[i].levels; const e = l[0].id === nivel ? 'inicio' : l[l.length - 1].id === nivel ? 'jefe' : null;
    return e && { i, e };
  }

  // ── Ventana de lectura ──────────────────────────────────────────────
  let abierta = null;
  function mostrar(i, e, boton, seguir) {
    if (abierta) abierta.quitar();
    const c = CAPITULOS[i]; const w = CAMPAIGN_WORLDS[i]; const previo = document.activeElement;
    const nodo = (tag, clase, txt) => { const n = document.createElement(tag); if (clase) n.className = clase; if (txt) n.textContent = txt; return n; };
    const caja = nodo('div', 'dal-hist'); caja.id = 'historiaModal';
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', c.titulo);
    caja.style.setProperty('--hist', w.border);
    const d = nodo('div', 'dal-hist-caja');
    d.appendChild(nodo('div', 'dal-hist-ico', w.ico));
    d.appendChild(nodo('div', 'dal-hist-cap', `Capítulo ${i + 1} · ${NOMBRE[e]}`));
    d.appendChild(nodo('h3', '', c.titulo));
    c[e].forEach((t) => d.appendChild(nodo('p', '', t)));
    const b = nodo('button', '', boton); b.type = 'button'; d.appendChild(b); caja.appendChild(d);
    const tecla = (k) => { if (k.key === 'Escape') { k.preventDefault(); cerrar(); } else if (k.key === 'Tab') { k.preventDefault(); b.focus(); } };
    const quitar = () => { if (!abierta || abierta.caja !== caja) return false; abierta = null; document.removeEventListener('keydown', tecla); caja.remove(); return true; };
    const cerrar = () => { if (!quitar()) return; marcar(i, e); if (seguir) seguir(); else if (previo && previo.focus) previo.focus(); };
    b.onclick = cerrar; abierta = { caja, cerrar, quitar };
    document.addEventListener('keydown', tecla); document.body.appendChild(caja); if (b.focus) b.focus();
  }

  /** Antes de un duelo de campaña. true: se abrió una escena y `seguir` se llamará al cerrarla. */
  function antes(nivel, seguir) {
    const x = escenaDe(CAMPAIGN_WORLDS, nivel);
    if (!x || vista(x.i, x.e)) return false;
    mostrar(x.i, x.e, 'Al duelo', seguir);
    return true;
  }
  /** Tras ganar un nivel: si era el jefe, deja su desenlace pendiente. */
  function alGanar(nivel) {
    const x = escenaDe(CAMPAIGN_WORLDS, nivel);
    if (x && x.e === 'jefe' && !vista(x.i, 'fin')) estado().pendiente = x.i;
  }
  /** Al abrir la campaña: muestra el desenlace pendiente, si lo hay. */
  function alAbrirCampana() {
    const h = estado(); const i = h.pendiente;
    if (!CAPITULOS[i]) return false;
    h.pendiente = null; mostrar(i, 'fin', 'Continuar el viaje'); return true;
  }
  const leidas = (i) => Object.keys(ESCENAS).filter((e) => vista(i, e));
  /** Relee, en orden, las escenas ya vistas de un capítulo */
  function releer(i) {
    const l = leidas(i);
    const paso = (k) => { if (l[k]) mostrar(i, l[k], l[k + 1] ? 'Siguiente' : 'Cerrar', l[k + 1] ? () => paso(k + 1) : null); };
    paso(0);
  }

  root.DAL_HISTORIA = { CAPITULOS, escenaDe, antes, alGanar, alAbrirCampana, leidas, releer, cerrar: () => abierta && abierta.cerrar(), abierta: () => !!abierta };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DAL_HISTORIA;
})(typeof window !== 'undefined' ? window : globalThis);
