/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Cartas nuevas (juego/cartas.js)
 *
 *  Se suman al catálogo original de index.html, que no cambia. Primer lote
 *  (24/12/2026): 15 monstruos y las primeras magias y trampas ligadas a un
 *  reino. La 224 es la legendaria de Bosque. `clan` es el hábitat al que está ligada una magia o una trampa.
 *  Los efectos están en efectos.js, reglas.js, trampas.js y magias.js.
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const BASICA = 'Unidad de combate básica. Sin efecto especial.';
  const m = (id, name, monType, rarity, lv, atk, def, ico, habitat, bg, effect) => ({ id, name, type: 'monster', monType, rarity, lv, atk, def, ico, habitat, bg, effect });
  const magia = (id, name, rarity, ico, clan, special, effect) => ({ id, name, type: 'spell', rarity, ico, bg: 'bg-magic-spell', effect, special, clan });
  const trampa = (id, name, rarity, ico, clan, special, effect, mas) => ({ id, name, type: 'trap', rarity, ico, bg: 'bg-trap-art', effect, special, clan, ...mas });
  const LISTA = [
    m(201, 'Recluta de Coral', 'warrior', 'common', 2, 1350, 900, '🪸', 'ocean', 'bg-machine', BASICA),
    m(202, 'Raya Centinela', 'aqua', 'common', 2, 950, 1150, '🐟', 'ocean', 'bg-machine', 'Mientras está en océano gana +200 DEF.'),
    m(203, 'Arponero Abisal', 'warrior', 'rare', 4, 1750, 1200, '🔱', 'ocean', 'bg-machine', 'El monstruo que ataca y sobrevive al combate no puede moverse en su próximo turno.'),
    m(204, 'Guardián de la Fosa', 'aqua', 'epic', 7, 2300, 2200, '🐋', 'ocean', 'bg-machine', 'Mientras está boca arriba, los monstruos rivales que empiezan contiguos a él se mueven un paso como máximo.'),
    m(205, 'Chispa Errante', 'spellcaster', 'common', 1, 850, 500, '✨', 'volcano', 'bg-fire', BASICA),
    m(206, 'Salamandra de Ceniza', 'beast', 'common', 3, 1400, 900, '🦎', 'volcano', 'bg-fire', 'Al destruir un monstruo rival en combate, el rival pierde 150 LP.'),
    m(207, 'Forjador de Brasas', 'warrior', 'common', 3, 1450, 1200, '🔨', 'volcano', 'bg-fire', BASICA),
    m(208, 'Jinete de Magma', 'warrior', 'common', 4, 1950, 1000, '🏇', 'volcano', 'bg-fire', BASICA),
    m(209, 'Sacerdotisa de la Llama', 'spellcaster', 'rare', 4, 1400, 1400, '🕯️', 'volcano', 'bg-fire', 'Cada vez que usas una magia de daño, recuperas 100 LP.'),
    m(210, 'Ciervo de Musgo', 'beast', 'common', 3, 1200, 1300, '🦌', 'forest', 'bg-beast', 'Mientras está en bosque, tus monstruos contiguos ganan +100 DEF.'),
    m(211, 'Cazadora de Zarzas', 'warrior', 'common', 3, 1450, 1000, '🏹', 'forest', 'bg-warrior', BASICA),
    m(212, 'Guardabosques', 'warrior', 'common', 3, 1250, 1200, '🪓', 'forest', 'bg-warrior', 'Gana +150 ATK mientras tenga contiguo otro monstruo tuyo de Bosque.'),
    m(213, 'Ent Centenario', 'beast', 'rare', 6, 1800, 2400, '🌳', 'forest', 'bg-beast', 'Cada vez que recibe un ataque y no es destruido, recuperas 100 LP.'),
    m(214, 'Cabra de Risco', 'beast', 'common', 1, 850, 800, '🐐', 'mountain', 'bg-ice', BASICA),
    m(215, 'Vigía de la Cumbre', 'warrior', 'common', 3, 1200, 1400, '🏔️', 'mountain', 'bg-ice', 'Mientras está en montaña, los efectos de las cartas rivales no pueden moverlo.'),
    m(224, 'Dragón Esmeralda', 'dragon', 'legendary', 8, 2800, 2800, '🐉', 'forest', 'bg-beast', 'Boca arriba y en bosque: tus otros monstruos de Bosque contiguos ganan +200 ATK y DEF y, al inicio de tu turno, recuperas 100 LP por cada monstruo tuyo de Bosque boca arriba, hasta 300.'),
    magia(216, 'Marea Alta', 'rare', '🌊', 'ocean', 'tide', 'Tus monstruos de Océano pueden moverse 1 casilla más este turno.'),
    trampa(217, 'Remolino Oculto', 'rare', '🌀', 'ocean', 'whirlTrap', 'El monstruo que active esta trampa queda congelado 1 turno. Si la trampa está sobre océano: 2 turnos.'),
    magia(218, 'Furia Volcánica', 'rare', '🌋', 'volcano', 'fury', 'Tus monstruos de Volcán ganan +300 ATK hasta el fin del turno.'),
    trampa(219, 'Géiser de Lava', 'common', '♨️', 'volcano', 'geyser', 'El monstruo que active esta trampa recibe 200 de daño. Si la trampa está sobre volcán: 400.', { dmg: 200 }),
    magia(220, 'Savia Vital', 'common', '🍃', 'forest', 'sap', 'Recuperas 150 LP por cada monstruo tuyo de Bosque en el tablero, hasta 600 LP.'),
    trampa(221, 'Raíces Vivas', 'rare', '🌱', 'forest', 'roots', 'El monstruo que active esta trampa no puede moverse ni atacar por 1 turno. Si la trampa está sobre bosque: 2 turnos.'),
    magia(222, 'Bastión de Roca', 'rare', '🏰', 'mountain', 'bastion', 'Tus monstruos de Montaña boca arriba ganan +200 ATK y +200 DEF hasta el fin del próximo turno del rival.'),
    trampa(223, 'Alud', 'common', '🏔️', 'mountain', 'avalanche', 'El monstruo que active esta trampa pierde 300 ATK. Si la trampa está sobre montaña, además retrocede 1 casilla y se detiene.'),
  ];
  // Cartas del catálogo original corregidas el 24/12/2026. 117 y 172: básicas
  // que otra carta con efecto igualaba en ATK. 157: demasiado ATK sin sacrificio.
  // 159: pedía casillas de hielo, que los tableros de reinos no tienen.
  const AJUSTES = {
    117: { atk: 1250 }, 172: { atk: 1200 }, 157: { atk: 1850 },
    159: { effect: 'Gana +150 ATK por cada casilla de montaña adyacente a su posición.' },
  };
  function sumar(CARDS) {
    CARDS.forEach((c) => Object.assign(c, AJUSTES[c.id]));
    LISTA.forEach((c) => { if (!CARDS.some((k) => k.id === c.id)) CARDS.push(c); });
  }
  const API = { LISTA, AJUSTES, sumar };
  root.DAL_CARTAS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
