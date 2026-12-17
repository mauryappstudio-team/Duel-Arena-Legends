/*
 * Duel Arena Legends — catálogo táctico original (v0.1)
 *
 * Todas las cartas, nombres y textos son originales. Las estadísticas NO se
 * escriben a mano: se derivan de un presupuesto por nivel para que el
 * equilibrio sea verificable (ver docs/CATALOGO.md y test/catalogo.test.js).
 *
 *   presupuesto(L) = 1000 + 450·L           (ATK + DEF + coste de palabras clave)
 *   ATK = presupuesto·cuotaAtk(rol) − costes de palabras clave
 *   DEF = resto, con tope DEF ≤ 0,62·presupuesto y DEF ≤ ATK + 1200
 *
 * Funciona en navegador (window.DAL_CATALOGO) y en Node (module.exports).
 */
(function (raiz) {
  'use strict';

  // ── Tipos y terrenos ─────────────────────────────────────────────
  const TIPOS = ['guerrero', 'bestia', 'dragon', 'espectro', 'automata',
    'marino', 'arcano', 'demonio', 'alado', 'gelido'];

  // + favorece (+400 ATK/DEF), − penaliza (−300 ATK/DEF). "normal" es neutro.
  const TERRENOS = {
    normal:   { nombre: 'Llano',    favorece: [],                     penaliza: [] },
    pradera:  { nombre: 'Pradera',  favorece: ['guerrero', 'bestia'], penaliza: ['espectro'] },
    bosque:   { nombre: 'Bosque',   favorece: ['bestia', 'arcano'],   penaliza: ['dragon'] },
    montana:  { nombre: 'Montaña',  favorece: ['alado', 'gelido'],    penaliza: ['marino'] },
    mar:      { nombre: 'Mar',      favorece: ['marino'],             penaliza: ['bestia', 'automata'] },
    sombra:   { nombre: 'Sombra',   favorece: ['espectro', 'demonio'], penaliza: ['alado', 'guerrero'] },
    volcan:   { nombre: 'Volcán',   favorece: ['dragon'],            penaliza: ['gelido', 'marino'] },
    roca:     { nombre: 'Roca',     favorece: ['automata', 'guerrero'], penaliza: ['alado'] },
    hielo:    { nombre: 'Hielo',    favorece: ['gelido', 'marino'],   penaliza: ['dragon', 'demonio'] },
  };

  // ── Palabras clave (coste en puntos de presupuesto) ─────────────
  const PALABRAS_CLAVE = {
    veloz:      { coste: 200, texto: 'Puede moverse hasta 2 casillas en línea recta (sin saltar piezas).' },
    volador:    { coste: 500, texto: 'Se mueve también en diagonal e ignora las penalizaciones de terreno.' },
    perforante: { coste: 300, texto: 'Si destruye a un monstruo en Defensa, la diferencia daña al líder rival.' },
    guardian:   { coste: 100, texto: 'Mientras esté junto a su líder, los enemigos no pueden atacar a ese líder.' },
    carga:      { coste: 250, texto: 'Puede actuar el mismo turno en que es invocado.' },
    aura:       { coste: 200, texto: 'Los aliados adyacentes ganan +200 ATK.' },
    sanador:    { coste: 150, texto: 'Al inicio de tu turno, tu líder recupera 200 LP.' },
    asedio:     { coste: 200, texto: 'Inflige +300 de daño al atacar directamente al líder.' },
    robusto:    { coste: 100, texto: 'No sufre desgaste al bloquear ataques.' },
    represalia: { coste: 150, texto: 'Al ser destruido en combate, inflige 300 de daño al líder rival.' },
  };

  // Cuota de ATK por rol (el resto del presupuesto va a DEF).
  const CUOTA_ATK = { ofensivo: 0.62, especialista: 0.55, apoyo: 0.5, defensivo: 0.42 };

  const presupuesto = (nivel) => 1000 + 450 * nivel;
  const red50 = (v) => Math.round(v / 50) * 50;

  function estadisticas(nivel, rol, claves) {
    const total = presupuesto(nivel);
    const costeClaves = claves.reduce((s, k) => s + PALABRAS_CLAVE[k].coste, 0);
    const util = total - costeClaves;
    let atk = red50(util * CUOTA_ATK[rol]);
    let def = red50(util - atk);
    const topeDef = Math.min(red50(total * 0.62), atk + 1200);
    if (def > topeDef) def = topeDef;
    return { atk: Math.max(0, atk), def: Math.max(0, def) };
  }

  // [nombre, tipo, nivel, rol, palabras clave]
  const MONSTRUOS = [
    ['Recluta de la Frontera', 'guerrero', 1, 'ofensivo', []],
    ['Lancera del Valle', 'guerrero', 2, 'ofensivo', ['veloz']],
    ['Escudero Tenaz', 'guerrero', 3, 'defensivo', ['guardian']],
    ['Capitana de Estandarte', 'guerrero', 4, 'apoyo', ['aura']],
    ['Espadachín Errante', 'guerrero', 5, 'ofensivo', ['carga']],
    ['Paladín de Bronce', 'guerrero', 6, 'defensivo', ['guardian', 'robusto']],
    ['Comandante del Alba', 'guerrero', 8, 'ofensivo', ['aura', 'asedio']],

    ['Zorro Ceniciento', 'bestia', 1, 'ofensivo', ['veloz']],
    ['Jabalí de Matorral', 'bestia', 2, 'ofensivo', ['carga']],
    ['Manada Aullante', 'bestia', 3, 'apoyo', ['aura']],
    ['Oso Musgoso', 'bestia', 4, 'defensivo', []],
    ['Pantera Nocturna', 'bestia', 5, 'especialista', ['veloz', 'perforante']],
    ['Mamut de Estepa', 'bestia', 7, 'defensivo', ['robusto']],
    ['Quimera Salvaje', 'bestia', 9, 'ofensivo', ['veloz', 'represalia']],

    ['Dragoncillo de Brasa', 'dragon', 2, 'ofensivo', []],
    ['Draco de Cumbre', 'dragon', 4, 'ofensivo', ['volador']],
    ['Sierpe de Ceniza', 'dragon', 5, 'especialista', ['perforante']],
    ['Dragón Centinela', 'dragon', 6, 'defensivo', ['guardian']],
    ['Wyrm del Ocaso', 'dragon', 8, 'ofensivo', ['volador', 'perforante']],
    ['Dragón Primigenio', 'dragon', 9, 'ofensivo', ['asedio']],

    ['Ánima Errante', 'espectro', 1, 'especialista', ['volador']],
    ['Sombra Hambrienta', 'espectro', 2, 'ofensivo', []],
    ['Centinela Hueco', 'espectro', 3, 'defensivo', []],
    ['Lamento de Cripta', 'espectro', 4, 'especialista', ['represalia']],
    ['Caballero Sin Rostro', 'espectro', 6, 'ofensivo', ['perforante']],
    ['Señora de las Tumbas', 'espectro', 8, 'apoyo', ['aura', 'represalia']],

    ['Engranaje Vigía', 'automata', 1, 'defensivo', []],
    ['Araña Mecánica', 'automata', 2, 'ofensivo', ['veloz']],
    ['Torreta de Latón', 'automata', 3, 'especialista', ['perforante']],
    ['Gólem de Remaches', 'automata', 4, 'defensivo', ['robusto']],
    ['Ingenio de Asedio', 'automata', 6, 'ofensivo', ['asedio']],
    ['Coloso de Vapor', 'automata', 7, 'defensivo', ['guardian', 'robusto']],

    ['Cangrejo Coraza', 'marino', 1, 'defensivo', []],
    ['Tritón Explorador', 'marino', 2, 'ofensivo', ['veloz']],
    ['Sirena del Arrecife', 'marino', 4, 'apoyo', ['sanador']],
    ['Tiburón Martillo', 'marino', 5, 'ofensivo', ['carga']],
    ['Tortuga Abisal', 'marino', 6, 'defensivo', ['guardian']],
    ['Leviatán de las Mareas', 'marino', 9, 'ofensivo', ['represalia', 'robusto']],

    ['Aprendiz Rúnico', 'arcano', 1, 'apoyo', ['sanador']],
    ['Oráculo del Bosque', 'arcano', 3, 'apoyo', ['aura']],
    ['Hechicera de Ámbar', 'arcano', 4, 'especialista', ['perforante']],
    ['Druida de Raíces', 'arcano', 5, 'defensivo', ['sanador']],
    ['Guardiana de Runas', 'arcano', 6, 'defensivo', ['guardian']],
    ['Archimago Estelar', 'arcano', 7, 'ofensivo', ['perforante']],

    ['Diablillo Burlón', 'demonio', 1, 'ofensivo', ['veloz']],
    ['Íncubo Ladino', 'demonio', 3, 'especialista', ['represalia']],
    ['Bestia Infernal', 'demonio', 4, 'ofensivo', []],
    ['Demonio de Forja', 'demonio', 5, 'ofensivo', ['carga']],
    ['Marqués Carmesí', 'demonio', 7, 'ofensivo', ['asedio']],
    ['Señor del Abismo', 'demonio', 9, 'ofensivo', ['perforante', 'aura']],

    ['Gorrión de Tormenta', 'alado', 1, 'ofensivo', ['volador']],
    ['Halcón Peregrino', 'alado', 2, 'ofensivo', ['volador', 'veloz']],
    ['Harpía Chillona', 'alado', 3, 'especialista', ['volador', 'represalia']],
    ['Grifo Vigía', 'alado', 4, 'defensivo', ['volador', 'guardian']],
    ['Roc de las Cumbres', 'alado', 6, 'ofensivo', ['volador']],
    ['Ave del Trueno', 'alado', 8, 'ofensivo', ['volador', 'veloz', 'perforante']],

    ['Duende de Escarcha', 'gelido', 1, 'ofensivo', []],
    ['Sílfide Polar', 'gelido', 2, 'apoyo', ['sanador']],
    ['Lobo Glaciar', 'gelido', 3, 'ofensivo', ['veloz']],
    ['Yeti de Ventisca', 'gelido', 5, 'defensivo', ['robusto']],
    ['Caballero de Hielo Eterno', 'gelido', 6, 'especialista', ['perforante', 'guardian']],
    ['Reina del Invierno', 'gelido', 8, 'apoyo', ['aura', 'sanador']],
  ];

  // Magias y trampas. "coste" en Esencia.
  const MAGIAS = [
    { clave: 'chispa', nombre: 'Chispa', clase: 'magia', coste: 1, objetivo: 'ninguno', texto: 'Inflige 500 de daño al líder rival.', dano: 500 },
    { clave: 'rayo', nombre: 'Rayo Ígneo', clase: 'magia', coste: 3, objetivo: 'ninguno', texto: 'Inflige 900 de daño al líder rival.', dano: 900 },
    { clave: 'balsamo', nombre: 'Bálsamo', clase: 'magia', coste: 2, objetivo: 'ninguno', texto: 'Tu líder recupera 800 LP (máximo 4000).', cura: 800 },
    { clave: 'destierro', nombre: 'Destierro', clase: 'magia', coste: 4, objetivo: 'enemigo', texto: 'Destruye un monstruo rival de nivel 5 o menor.' },
    { clave: 'furia', nombre: 'Furia', clase: 'magia', coste: 1, objetivo: 'aliado', texto: 'Un monstruo aliado gana +600 ATK hasta el fin del turno.' },
    { clave: 'grieta', nombre: 'Grieta', clase: 'magia', coste: 2, objetivo: 'enemigo', texto: 'Un monstruo rival pierde 800 DEF de forma permanente.' },
    { clave: 'terraformar', nombre: 'Terraformar', clase: 'magia', coste: 1, objetivo: 'casilla', texto: 'Cambia el terreno de una casilla vacía o propia al terreno elegido.' },
    { clave: 'vision', nombre: 'Visión', clase: 'magia', coste: 2, objetivo: 'ninguno', texto: 'Roba 2 cartas.' },
    { clave: 'revelacion', nombre: 'Revelación', clase: 'magia', coste: 1, objetivo: 'ninguno', texto: 'Revela todos los monstruos rivales boca abajo y destruye sus trampas de casilla.' },
    { clave: 'cepo', nombre: 'Cepo', clase: 'trampa_casilla', coste: 1, objetivo: 'casilla_vacia', texto: 'Oculta en una casilla junto a tu líder. El primer monstruo rival que entre: si es de nivel 4 o menor, se destruye; si no, pierde 500 ATK.' },
    { clave: 'fango', nombre: 'Fango', clase: 'trampa_casilla', coste: 1, objetivo: 'casilla_vacia', texto: 'Oculta en una casilla junto a tu líder. El monstruo rival que entre queda inmovilizado 1 turno.' },
    { clave: 'muro', nombre: 'Muro Súbito', clase: 'trampa_reactiva', coste: 2, objetivo: 'ninguno', texto: 'Se prepara oculta. Cancela el primer ataque contra uno de tus monstruos.' },
    { clave: 'espejo', nombre: 'Espejo Roto', clase: 'trampa_reactiva', coste: 3, objetivo: 'ninguno', texto: 'Se prepara oculta. Cuando un monstruo ataque a tu líder, ese monstruo es destruido y el ataque se cancela.' },
  ];

  const CARTAS = [];
  MONSTRUOS.forEach(([nombre, tipo, nivel, rol, claves], i) => {
    const { atk, def } = estadisticas(nivel, rol, claves);
    CARTAS.push({ id: 'm' + String(i + 1).padStart(2, '0'), clase: 'monstruo', nombre, tipo, nivel, rol, claves: claves.slice(), atk, def, coste: nivel });
  });
  MAGIAS.forEach((m, i) => CARTAS.push(Object.assign({ id: 's' + String(i + 1).padStart(2, '0') }, m)));

  const porId = (id) => CARTAS.find((c) => c.id === id);
  const porClave = (k) => CARTAS.find((c) => c.clave === k);

  // ── Mazos temáticos (30 cartas: 22 monstruos + 8 magias/trampas) ─
  const SOPORTE = ['chispa', 'rayo', 'balsamo', 'destierro', 'grieta', 'furia', 'cepo', 'muro'];
  const MAZOS_DEF = {
    vanguardia: { nombre: 'Vanguardia', tipos: ['guerrero', 'bestia'] },
    brasa:      { nombre: 'Brasa', tipos: ['dragon', 'demonio'] },
    cripta:     { nombre: 'Cripta', tipos: ['espectro', 'arcano'] },
    hierro:     { nombre: 'Hierro', tipos: ['automata', 'guerrero'] },
    mareas:     { nombre: 'Mareas', tipos: ['marino', 'gelido'] },
    cielos:     { nombre: 'Cielos', tipos: ['alado', 'arcano'] },
  };

  // Curva fija por franjas de nivel (regla de construcción de mazos):
  // 10 monstruos de nivel 1–3, 8 de nivel 4–6 y 4 de nivel 7–9 = 22,
  // y un tope de coste total de monstruos (COSTE_MAX_MAZO).
  const CURVA = [{ min: 1, max: 3, n: 10 }, { min: 4, max: 6, n: 8 }, { min: 7, max: 9, n: 4 }];
  const COSTE_MAX_MAZO = 95;

  function construirMazo(tipos, catalogo, soporte) {
    const cat = catalogo || CARTAS;
    const mons = cat.filter((c) => c.clase === 'monstruo' && tipos.includes(c.tipo))
      .sort((a, b) => a.nivel - b.nivel || a.id.localeCompare(b.id));
    const ids = [];
    for (const franja of CURVA) {
      let grupo = mons.filter((m) => m.nivel >= franja.min && m.nivel <= franja.max);
      if (!grupo.length) grupo = mons; // tipo sin cartas en la franja: se usa todo
      // reparte alternando tipos para que ambos aporten
      const porTipo = tipos.map((t) => grupo.filter((m) => m.tipo === t)).filter((g) => g.length);
      for (let k = 0; ids.length < CURVA.slice(0, CURVA.indexOf(franja) + 1).reduce((s, f) => s + f.n, 0); k++) {
        const g = porTipo[k % porTipo.length];
        ids.push(g[Math.floor(k / porTipo.length) % g.length].id);
      }
    }
    // Respeta el tope de coste cambiando la carta más cara por la más barata de su tipo
    const coste = () => ids.reduce((s, id) => s + cat.find((c) => c.id === id).coste, 0);
    let guardia = 0;
    while (coste() > COSTE_MAX_MAZO && guardia++ < 50) {
      let iMax = 0; ids.forEach((id, i) => { if (cat.find((c) => c.id === id).coste > cat.find((c) => c.id === ids[iMax]).coste) iMax = i; });
      const tipo = cat.find((c) => c.id === ids[iMax]).tipo;
      ids[iMax] = mons.find((m) => m.tipo === tipo).id;
    }
    for (const s of (soporte || SOPORTE)) ids.push(porClave(s).id);
    return ids;
  }

  const MAZOS = {};
  for (const [id, d] of Object.entries(MAZOS_DEF)) MAZOS[id] = { id, nombre: d.nombre, tipos: d.tipos, cartas: construirMazo(d.tipos) };

  const API = { CURVA, COSTE_MAX_MAZO, TIPOS, TERRENOS, PALABRAS_CLAVE, CUOTA_ATK, CARTAS, MAZOS, SOPORTE,
    presupuesto, estadisticas, porId, porClave, construirMazo };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.DAL_CATALOGO = API;
})(typeof window !== 'undefined' ? window : globalThis);
