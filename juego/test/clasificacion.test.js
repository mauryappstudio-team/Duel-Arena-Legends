// Clasificación: lo que dice la pantalla coincide con lo que hace el motor
const test = require('node:test');
const assert = require('node:assert');
const { crear } = require('./arnes.js');
const mesa = () => { const j = crear(); j.ej("PLAYER.starterDeckId='reino_fuego';initCampaignState()"); return j; };
const J = (j, c) => JSON.parse(j.ej(`JSON.stringify(${c})`));
const pinta = (j) => j.ej("DAL_CLASIF.html(k=>'<svg data-l=\"'+k.id+'\"></svg>')");

test('la tabla de puntos es la que aplica el motor, también en el empate', () => {
  const j = mesa();
  J(j, 'DAL_CLASIF.DIFICULTADES').forEach((d) => {
    [['p1', d.gana], ['p2', d.pierde], ['draw', j.ej('DAL_CLASIF.EMPATE')]].forEach(([g, pts]) => {
      j.ej(`PLAYER.rankPts=1000;PLAYER.dificultad='${d.id}';startBattle('reino_fuego');endGame('${g}')`);
      assert.equal(j.ej('PLAYER.rankPts') - 1000, pts, `${d.nombre} ${g}`);
    });
  });
});
test('cada liga anuncia justo las zonas y territorios que el motor abre en ella', () => {
  const j = mesa();
  J(j, 'RANKS').forEach((r) => {
    const abiertas = (pts) => { j.ej(`PLAYER.rankPts=${pts}`); return J(j, 'ARENAS.filter(a=>isArenaUnlocked(a.id)).map(a=>a.name)'); };
    const antes = r.minPts ? abiertas(r.minPts - 1) : []; const nuevas = abiertas(r.minPts).filter((n) => !antes.includes(n));
    const dicho = J(j, `DAL_CLASIF.abre(${r.id})`); const z = dicho.find((x) => /^Zona/.test(x.tipo));
    assert.equal(z ? z.txt : '', nuevas.join(', '), r.name);
    const c = dicho.find((x) => x.tipo === 'Campaña'); assert.equal(c ? c.txt : '', J(j, `CAMPAIGN_WORLDS.filter(w=>w.unlockRank===${r.id}).map(w=>w.name)`).join(', '));
    assert.equal(dicho.some((x) => x.tipo === 'Cartas'), r.id === j.ej('DAL_REINOS.RANGO_AVANZADAS'));
  });
});
test('las victorias que faltan alcanzan de verdad para subir, y con una menos no', () => {
  const j = mesa();
  [[0, 'easy'], [299, 'hard'], [310, 'medium'], [1401, 'hard'], [5499, 'easy']].forEach(([p, d]) => {
    j.ej(`PLAYER.rankPts=${p};PLAYER.dificultad='${d}'`); const e = J(j, 'DAL_CLASIF.estado()'); const id = (n) => j.ej(`getRank(${p + n * e.dif.gana}).id`);
    assert.ok(id(e.duelos) > e.liga.id, `${p} ${d}`); assert.equal(id(e.duelos - 1), e.liga.id, `${p} ${d}`);
  });
});
test('pantalla: once ligas, una actual, y avisa que es personal', () => {
  const j = mesa(); j.ej('PLAYER.rankPts=700;PLAYER.wins=3;PLAYER.losses=1'); const h = pinta(j);
  assert.equal((h.match(/class="cl-liga/g) || []).length, 11); assert.equal((h.match(/aria-current/g) || []).length, 1);
  assert.match(h, /75 %/); assert.match(h, /no te compara con otros jugadores/); assert.doesNotMatch(h, /undefined|NaN/);
});
test('casos límite: sin duelos y en la liga más alta', () => {
  const j = mesa(); let h = pinta(j); assert.match(h, /<dd>—<\/dd>/); assert.match(h, /Liga inicial/);
  j.ej('PLAYER.rankPts=6000'); h = pinta(j); assert.match(h, /liga más alta/); assert.doesNotMatch(h, /cl-prox|undefined|NaN|null/);
});
