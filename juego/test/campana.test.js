// Campaña: mazos de los rivales y fragmentos del Sello
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crear, raiz } = require('./arnes.js');
const mesa = (g) => { const j = crear(g); j.ej("PLAYER.starterDeckId=PLAYER.starterDeckId||'reino_fuego';initCampaignState()"); return j; };
const J = (j, c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
const vencer = (j, n) => j.ej(`CAMPAIGN_STATE[${n}]=CAMPAIGN_STATE[${n}]==='completed'?'completed':'unlocked';startCampaignLevel(${n});endGame('p1')`);

test('cada nivel tiene un mazo propio y válido de 40 cartas, con su carta emblema', () => {
  const j = mesa(); const vistos = new Set();
  const cartas = Object.fromEntries(J(j, 'CARDS.map(c=>[c.id,c.type])')); const max = j.ej('MAX_COPIES_DECK');
  J(j, 'CAMPAIGN_WORLDS.flatMap(w=>w.levels.map(l=>({...l,m:DAL_CAMPANA.mazo(l.id)})))').forEach((l) => {
    const n = {}; l.m.cardIds.forEach((id) => { assert.ok(cartas[id], `${l.name}: carta ${id}`); n[id] = (n[id] || 0) + 1; });
    assert.equal(l.m.cardIds.length, 40, l.name); assert.ok(n[l.m.emblema], `${l.name}: emblema`);
    assert.ok(Math.max(...Object.values(n)) <= max, `${l.name}: copias`);
    assert.equal(l.m.cardIds.filter((id) => cartas[id] === 'monster').length, 24, l.name);
    vistos.add(l.m.cardIds.slice().sort().join());
  });
  assert.equal(vistos.size, 50, 'no hay dos rivales con el mismo mazo');
  assert.equal(j.ej('DAL_CAMPANA.mazo(50)'), null);
});
test('los reinos reservados solo aparecen en Oscuridad y las avanzadas, desde el territorio 9', () => {
  const j = mesa();
  J(j, "CAMPAIGN_WORLDS.map(w=>({w:w.world,a:w.arenaId,d:w.levels.flatMap(l=>DAL_CAMPANA.mazo(l.id).cardIds.map(i=>DAL_REINOS.disponibilidad(CARDS.find(c=>c.id===i))))}))").forEach((x) => {
    assert.equal(x.d.includes('reserva'), x.a === 'dark', `territorio ${x.w}`);
    if (x.w < 9) assert.ok(!x.d.includes('progresion'), `territorio ${x.w}`);
  });
});
test('el duelo usa el mazo del rival y conserva dificultad, LP y mazo del jugador', () => {
  const j = mesa();
  J(j, 'CAMPAIGN_WORLDS.flatMap(w=>w.levels)').forEach((l) => {
    j.ej(`CAMPAIGN_STATE[${l.id}]='unlocked';startCampaignLevel(${l.id})`);
    const orden = (a) => a.slice().sort((x, y) => x - y);
    assert.deepEqual(orden(J(j, 'G.p2Deck.concat(G.p2Hand).map(c=>c.id)')), orden(J(j, `DAL_CAMPANA.mazo(${l.id}).cardIds`)), l.name);
    assert.deepEqual(orden(J(j, 'G.p1Deck.concat(G.p1Hand).map(c=>c.id)')), orden(J(j, "DECKS.find(d=>d.id==='reino_fuego').cardIds")));
    assert.deepEqual(J(j, '[G.difficulty,G.p2LP,G.p1LP]'), [l.diff, l.lp, 4000]);
  });
  assert.deepEqual(j.errores, []);
});
test('solo el jefe da un fragmento, una vez, y se avisa al ganar', () => {
  const j = mesa(); const aviso = () => j.ej("DAL_FIN.html(DAL_FIN.resumen('p1',DAL_FIN.foto()))"); vencer(j, 3); assert.equal(j.ej('DAL_CAMPANA.reunidos()'), 0); assert.doesNotMatch(aviso(), /Fragmento/);
  vencer(j, 4); assert.equal(j.ej('DAL_CAMPANA.reunidos()'), 1); assert.match(aviso(), /Fragmento del Sello: 1 de 10/);
  vencer(j, 4); assert.equal(j.ej('DAL_CAMPANA.reunidos()'), 1); assert.doesNotMatch(aviso(), /Fragmento/);
  assert.deepEqual(j.errores, []);
});
test('perder contra el jefe no da el fragmento', () => {
  const j = mesa(); j.ej("CAMPAIGN_STATE[4]='unlocked';startCampaignLevel(4);endGame('p2')"); assert.equal(j.ej('DAL_CAMPANA.reunidos()'), 0);
});
test('los fragmentos sobreviven al cierre y una partida anterior recibe los que ya ganó', () => {
  const j = mesa(); vencer(j, 9); const k = mesa(JSON.parse(j.almacen.DAL_save_v1)); k.ej('loadGame()');
  assert.deepEqual(J(k, 'DAL_CAMPANA.fragmentos()').map(Number), [0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  const v = mesa({ starterDeckId: 'dragons', campaignState: { 4: 'completed', 9: 'completed', 14: 'unlocked' } }); v.ej('loadGame()'); assert.equal(v.ej('DAL_CAMPANA.reunidos()'), 2);
});
test('el panel cuenta los fragmentos y dice quién guarda el siguiente', () => {
  const j = mesa(); assert.match(j.ej('DAL_CAMPANA.panel()'), /0 de 10.*[\s\S]*El Señor del Amanecer/);
  j.ej("CAMPAIGN_WORLDS.forEach(w=>{CAMPAIGN_STATE[w.levels[4].id]='completed'})"); const p = j.ej('DAL_CAMPANA.panel()');
  assert.match(p, /Has reunido todos/); assert.equal(p.match(/class="si"/g).length, 10);
});
test('las dos pantallas de campaña muestran el Sello y el fragmento del jefe', () => {
  const j = mesa(); vencer(j, 4); j.ej('renderCampaign()'); assert.match(j.els.campaignList.innerHTML, /1 de 10/);
  j.ej("location={search:''};document.documentElement={classList:{add(){},contains:()=>true}}"); j.ej(fs.readFileSync(path.join(raiz, 'av', 'pantallas.js'), 'utf8')); j.ej('renderCampaign()');
  const h = j.els.campaignList.innerHTML; assert.match(h, /avp-map-card/); assert.match(h, /1 de 10/); assert.match(h, /Fragmento obtenido|Fragmento del Sello/); assert.deepEqual(j.errores, []);
});
test('sin ventaja: con 0 o 10 fragmentos el duelo empieza exactamente igual', () => {
  const duelo = (n) => { const j = crear(null, 99); j.ej(`PLAYER.starterDeckId='reino_fuego';initCampaignState();for(let i=0;i<${n};i++)CAMPAIGN_STATE[i*5+4]='completed';CAMPAIGN_STATE[20]='unlocked';startCampaignLevel(20)`); return j.ej('JSON.stringify(G)'); };
  assert.equal(duelo(0), duelo(10));
});
test('dos Drenajes del rival contra la última carta de la mano no rompen el duelo', () => {
  const j = crear(); j.duelo(); j.ej("G.turn='p2';G.p1Hand=[carta(41)];globalThis.d=[carta(134),carta(134)];G.p2Hand=[...d];d.forEach(c=>aiCastSpell(c))"); j.avanzar(8000);
  assert.equal(j.ej('G.p1Hand.length'), 0); assert.equal(j.ej('G.p1Grave.length'), 1); assert.equal(j.ej('G.p2Hand.filter(c=>c.id===134).length'), 1, 'conserva la segunda');
});
