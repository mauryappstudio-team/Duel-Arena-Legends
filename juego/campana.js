/* ══════════════════════════════════════════════════════════════════
 *  Duel Arena Legends — Campaña (juego/campana.js)
 *
 *  1. Mazo de cada rival: 40 cartas acordes a su nombre.
 *  2. Fragmentos del Sello: uno por jefe vencido. Se deducen del avance
 *     guardado, no dan recompensas y el duelo nunca los consulta.
 *
 *  No cambia cartas, dificultad, LP ni recompensas. Los monstruos de reinos
 *  reservados solo aparecen en los territorios de Oscuridad (8 y 10).
 *  Medir: node juego/test/campana-dificultad.js
 * ══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  // ── Magias y trampas: 6 del estilo del rival + 10 según lo avanzado que esté ──
  const ESTILO = {
    comun: '44 185 132 56 58 59', bosque: '220 221 52 56 151 197', fuego: '218 219 35 147 150 194',
    montana: '222 223 193 59 144 132', oceano: '216 217 57 152 50 146', sombra: '145 126 188 134 52 183', arena: '125 149 60 196 52 155',
  };
  const APOYO = {
    1: '42 136 135 41 44 58 56 155 153 154', 2: '42 41 44 35 185 58 151 57 60 132', 3: '36 41 44 35 129 45 50 146 192 57',
    4: '36 44 129*2 45 126 48 188 49 130', 5: '36 44 129*2 31 126 48 188 46 47', // 31, 46 y 47 son avanzadas: territorios 9 y 10
  };
  // nivel: [carta emblema, estilo, apoyo, 24 monstruos (id*copias)]
  const RIVALES = {
    // 1. Tierras del Amanecer
    0: [201, 'comun', 1, '108*2 201*2 117*2 207*2 211*2 172*2 110*2 205*2 112*2 214*2 22*2 202*2'],
    1: [163, 'montana', 3, '163*3 173 172*2 215*3 214 120*2 202 180*2 27 210 207*2 15*2 10 18*2'],
    2: [8, 'bosque', 3, '108*2 210*2 26*2 19*3 114 212*2 211*3 83*2 91*2 88*2 100*2 8'],
    3: [90, 'comun', 3, '201*2 211*2 207*2 172 120*2 115 90*3 203*3 208*2 157*2 13*2 100*2'],
    4: [62, 'comun', 3, '209*3 205*2 112*2 207*2 177*3 18*2 94 164*2 115*2 172*2 72 81 62'],
    // 2. Bosque de las Sombras
    5: [13, 'bosque', 1, '13*3 211*3 212*3 26*2 210*2 108*2 174*2 91 100*2 88 19*2 74'],
    6: [83, 'bosque', 2, '83*3 19*3 106*3 114*3 210*2 108*2 26*2 211*2 88 165*2 74'],
    7: [165, 'bosque', 3, '165*3 91*3 19*3 114*3 106*2 210*3 174*2 212*2 213*2 167'],
    8: [167, 'bosque', 1, '167*2 159*2 117*3 26*3 108*3 210*3 212*2 211*2 88*2 8 74'],
    9: [213, 'bosque', 2, '213*3 224 91*3 210*3 212*3 83*2 211*2 19*2 165*2 167 8 74'],
    // 3. Cráter de Fuego
    10: [96, 'fuego', 2, '96*3 205*3 112*3 178*3 206*3 120*2 207*2 208 15*2 69 12'],
    11: [9, 'fuego', 1, '9*2 178*3 206*3 207*2 112*3 120*3 208 209 205*2 15*2 166 12'],
    12: [209, 'fuego', 1, '209*3 112*3 205*2 89*2 206*2 207*2 120*2 178*2 15*3 7 166*2'],
    13: [12, 'fuego', 1, '96*3 12 69 206*3 205*3 178*3 207*2 112*3 120*3 15 1'],
    14: [1, 'fuego', 1, '96*3 1 69 12 206*3 205*2 207*3 178*3 208 209*3 9 112*2'],
    // 4. Tundra Helada
    15: [172, 'montana', 4, '172*3 215*3 117 180*2 115*2 157*3 18*3 17*2 10*3 164*2'],
    16: [17, 'montana', 4, '17*3 177*3 22*3 89*3 180*3 117*2 115*2 81*2 7*2 78'],
    17: [158, 'oceano', 4, '158*3 202*3 110 119*2 85*3 201*2 90*3 203*2 75*2 78 168 156'],
    18: [168, 'montana', 2, '168*2 163*3 215*3 172*2 180*2 117*2 214*2 157*2 18 10*3 82 17'],
    19: [159, 'montana', 3, '159*3 157*3 18*2 215*3 180*3 117*2 115*2 10*2 17 78 168 82'],
    // 5. Abismo Marino
    20: [110, 'oceano', 3, '110*3 90*3 201*3 203*3 202*3 119*2 85*2 156*2 75 158 204'],
    21: [85, 'oceano', 3, '85*3 202*3 119*3 110*2 201*2 90*2 203*2 158*3 75*2 156 204'],
    22: [63, 'oceano', 3, '63 105*2 119*3 202*3 110*2 201*2 90*3 203*2 156*2 158*2 75 204'],
    23: [203, 'sombra', 2, '203*3 90*3 201*3 119*3 202*2 110*2 156*3 158*2 75 204*2'],
    24: [65, 'oceano', 3, '65 61 90*3 203*3 119*3 202*3 85*2 201*2 156*3 158*2 204'],
    // 6. Ciudadela Mecánica
    25: [215, 'montana', 4, '215*3 163*3 173 120 180*2 207*2 157*3 208*3 15*2 10*2 82 166'],
    26: [207, 'fuego', 3, '207*3 120*3 163*2 15*3 208*2 206*2 209*2 157*2 215*2 166*2 9'],
    27: [27, 'montana', 4, '27*2 163*3 173*2 215*3 18*2 85*2 157*2 208*2 10*2 81*2 168*2'],
    28: [166, 'fuego', 3, '166*3 163*3 120*2 207*3 208*3 157*2 215*2 15*3 10*2 82'],
    29: [82, 'montana', 4, '163*3 15*3 166*2 168*2 82 157*2 208*3 207*2 215*2 18*2 10*2'],
    // 7. Desierto Maldito
    30: [157, 'arena', 2, '208*3 157*3 211*2 207*2 120*3 90*2 203*2 13*2 100*3 9 10'],
    31: [19, 'arena', 3, '19*3 106*2 114*2 83*3 206*3 211*2 13*2 18 88*2 100 8 74 167'],
    32: [2, 'fuego', 2, '2*2 94*2 18*3 164*3 177*2 209*2 206*2 208*2 207*2 72*2 9 12'],
    33: [188, 'sombra', 2, '163*2 19*3 206*3 157*2 208*2 211*2 120*2 15*2 9*2 10 17 82 166'],
    34: [125, 'arena', 2, '1 2 9*2 69*2 12 96*3 208*3 157*3 18*3 94*2 13*2 207'],
    // 8. Cementerio Eterno
    35: [170, 'sombra', 1, '170*2 14*2 109*3 28*3 179*3 118*3 101*2 176*2 20*2 73 77'],
    36: [87, 'sombra', 2, '87*2 118*3 179*3 28*3 109*3 176*2 93*2 95*2 77 73 97 64'],
    37: [99, 'sombra', 1, '99*3 176*3 14*2 16*2 109*3 116*3 28*2 97*2 71 6 64 93'],
    38: [73, 'sombra', 2, '73*2 14*2 16*2 93*2 109*3 28*3 118*3 20*2 87*2 77 170 179'],
    39: [3, 'sombra', 1, '3 73*2 14*3 16*2 93*2 99*2 109*3 28*2 20*2 71 6 64 170 118'],
    // 9. Montañas del Caos
    40: [9, 'fuego', 3, '9*3 206*3 207*3 208*3 157*2 178*2 209*2 15*2 80 12 94 18'],
    41: [67, 'fuego', 4, '9*3 1 67 69 208*3 157*3 96*3 207*2 206*2 209 18*2 94*2'],
    42: [80, 'arena', 3, '80*2 8 88*2 167 159*3 19*3 83*2 13*2 206*2 208*2 18*2 74 10'],
    43: [62, 'sombra', 4, '62 80 9*2 156 10*2 208*3 90*3 13*2 157*3 18*3 94*2 203'],
    44: [168, 'montana', 5, '168*2 82*2 166 163*2 15*2 10*2 157*3 208*3 18*3 94*2 90*2'],
    // 10. Reino de la Oscuridad
    45: [5, 'sombra', 2, '5 64 87*3 28*3 118*3 179*3 16 14*2 93*2 99*2 71 6 97'],
    46: [68, 'sombra', 2, '68*2 95*2 97*2 71 77 16*2 99*2 87*2 93*2 14*2 118*3 109*3'],
    47: [6, 'sombra', 2, '3 68 64 6*2 71 16*2 14*2 93*2 99*2 87*2 97 73 109*3 118*3'],
    48: [64, 'sombra', 2, '64*2 5 6*2 71 97 16*2 14*3 93*2 99*2 87*2 73 68 109*2 28*2'],
    49: [3, 'sombra', 5, '3 5 68 64 6 71 73 16*2 14*3 93*2 99*2 87*2 109*3 28*2 118'],
  };
  const lista = (t) => t.split(' ').flatMap((x) => { const [id, n] = x.split('*').map(Number); return Array(n || 1).fill(id); });
  /** Mazo del rival de un nivel, con la forma que usa initGame(); null si no existe */
  function mazo(nivel) {
    const x = RIVALES[nivel];
    return x ? { id: 'campana_' + nivel, emblema: x[0], cardIds: [...lista(x[3]), ...lista(ESTILO[x[1]]), ...lista(APOYO[x[2]])] } : null;
  }

  // ── Sello de las Arenas ─────────────────────────────────────────────
  const jefe = (w) => w.levels[w.levels.length - 1];
  /** Un valor por territorio: ¿se venció a su jefe? */
  const fragmentos = () => CAMPAIGN_WORLDS.map((w) => CAMPAIGN_STATE[jefe(w).id] === 'completed');
  const reunidos = () => fragmentos().filter(Boolean).length;
  /** ¿Ganar este nivel da un fragmento que aún no se tiene? Se pregunta antes de completarlo. */
  const daFragmento = (nivel) => CAMPAIGN_WORLDS.some((w) => jefe(w).id === nivel) && CAMPAIGN_STATE[nivel] !== 'completed';

  /** Panel con el Sello, sus fragmentos y el jefe que guarda el siguiente */
  function panel() {
    const f = fragmentos(); const n = reunidos(); const total = f.length; const paso = 2 * Math.PI / total;
    const punto = (a, r) => `${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`;
    const gajo = (i) => { const a = i * paso + 0.05, b = (i + 1) * paso - 0.05; return `M${punto(a, 18)}L${punto(a, 46)}A46 46 0 0 1 ${punto(b, 46)}L${punto(b, 18)}A18 18 0 0 0 ${punto(a, 18)}Z`; };
    const sig = CAMPAIGN_WORLDS[f.indexOf(false)];
    return `<section class="dal-sello" aria-label="Sello de las Arenas: ${n} de ${total} fragmentos">
      <svg viewBox="0 0 100 100" aria-hidden="true">${f.map((si, i) => `<path d="${gajo(i)}"${si ? ` class="si" style="--frag:${CAMPAIGN_WORLDS[i].border}"` : ''}/>`).join('')}</svg>
      <div><h3>Sello de las Arenas</h3><p><b>${n} de ${total}</b> fragmentos</p>
      <p>${sig ? `El siguiente lo guarda ${jefe(sig).name}, en ${sig.name}.` : 'Has reunido todos los fragmentos.'}</p></div></section>`;
  }

  const API = { RIVALES, mazo, fragmentos, reunidos, daFragmento, panel };
  root.DAL_CAMPANA = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
