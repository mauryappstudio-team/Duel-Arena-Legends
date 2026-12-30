// Arnés: ejecuta el <script> real de index.html en Node con un DOM mínimo y
// un reloj controlado. No duplica lógica del juego ni usa dependencias.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const raiz = path.join(__dirname, '..', '..');

function crear(guardado, semilla = 7) {
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const motor = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const ia = fs.readFileSync(path.join(raiz, 'juego', 'ia.js'), 'utf8');

  const nada = () => {};
  const ctx2d = new Proxy({}, { get: () => () => ({ addColorStop: nada }), set: () => true });
  function elem() {
    const clases = new Set();
    return {
      style: { setProperty: nada }, dataset: {}, children: [], textContent: '', innerHTML: '', className: '',
      classList: { add: (...c) => c.forEach((x) => clases.add(x)), remove: (...c) => c.forEach((x) => clases.delete(x)), contains: (c) => clases.has(c), toggle: (c, v) => (v ? clases.add(c) : clases.delete(c)) },
      appendChild: nada, remove: nada, addEventListener: nada, removeEventListener: nada, querySelector: () => null, querySelectorAll: () => [],
      getContext: () => ctx2d, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }), setAttribute: nada, getAttribute: () => null,
    };
  }
  const els = {};
  const SIN = new Set(['rivalCardModal', 'moveOrModeModal', 'changeModeModal', 'fieldSpellModal', 'revealModal', 'fxCanvas']);
  const almacen = { ...(guardado ? { DAL_save_v1: JSON.stringify(guardado) } : {}) };
  // Reloj manual
  let ahora = 0; let sig = 1; const cola = new Map();
  const prog = (fn, ms, cada) => { cola.set(sig, { fn, en: ahora + (ms || 0), cada }); return sig++; };
  let s = semilla;
  const MathR = Object.create(Math); MathR.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  class FechaR extends Date { static now() { return ahora; } }
  const errores = [];
  const sb = {
    console: { log: nada, warn: nada, error: (...a) => errores.push(a.map((x) => (x && x.stack) || x).join(' ')) },
    document: { getElementById: (id) => (SIN.has(id) ? null : (els[id] = els[id] || elem())), querySelector: () => null, querySelectorAll: () => [], createElement: elem, body: elem(), addEventListener: nada, hidden: false },
    addEventListener: nada, history: { replaceState: nada, pushState: nada }, navigator: {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
    localStorage: { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => delete almacen[k] },
    setTimeout: (f, ms) => prog(f, ms), setInterval: (f, ms) => prog(f, ms, ms), clearTimeout: (i) => cola.delete(i), clearInterval: (i) => cola.delete(i),
    requestAnimationFrame: () => 0, cancelAnimationFrame: nada, performance: { now: () => ahora }, Math: MathR, Date: FechaR,
  };
  sb.window = sb; sb.globalThis = sb;
  const c = vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'reglas.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'cartas.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'rarezas.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'pase.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'reinos.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'ficha.js'), 'utf8'), c); vm.runInContext(ia, c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'historial.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'trampas.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'efectos.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'magias.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'campana.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'fin.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'clasificacion.js'), 'utf8'), c); vm.runInContext(fs.readFileSync(path.join(raiz, 'juego', 'pase-pantalla.js'), 'utf8'), c); vm.runInContext(motor, c);
  // Sonido y efectos visuales no intervienen en las reglas
  vm.runInContext('sfx=()=>{};stopMusic=()=>{};playBattleMusic=()=>{};playMenuMusic=()=>{};spawnExplosion=()=>{};spawnVictoryFX=()=>{};spawnAttackRay=()=>{};spawnSpellFX=()=>{};spawnTrapFX=()=>{};spawnLegendarySummonFX=()=>{};PLAYER.tutorialDone=true;', c);
  // Las elecciones del jugador toman la primera opción
  vm.runInContext('DAL_EFECTOS.elegir=(t,x,ops,cb)=>cb(ops[0].v)', c);
  const ej = (codigo) => vm.runInContext(codigo, c);
  function avanzar(ms) {
    const fin = ahora + ms;
    for (;;) {
      let prox = null; let id = null;
      for (const [k, t] of cola) if (t.en <= fin && (!prox || t.en < prox.en)) { prox = t; id = k; }
      if (!prox) break;
      ahora = Math.max(ahora, prox.en);
      if (prox.cada) prox.en = ahora + prox.cada; else cola.delete(id);
      prox.fn();
    }
    ahora = fin;
  }
  return { ej, avanzar, errores, almacen, els, doc: sb.document,
    // Duelo vacío: tablero de pradera, sin piezas salvo los avatares
    duelo(dif = 'medium') {
      ej(`PLAYER.starterDeckId='dragons'; PLAYER.dificultad='${dif}'; startBattle('dragons');
        for(const f of G.board) for(const x of f) x.terrain=TERRAINS.find(t=>t.id==='ice');
        G.p1Hand=[]; G.p2Hand=[]; G.p2Deck=G.p2Deck.filter(c=>c.id===-1).concat(Array.from({length:20},()=>({...CARDS.find(c=>c.id===41),id:-1,name:'Relleno',dmg:0,special:'nada'})));
        globalThis.poner=(j,id,r,c,modo,oculto)=>{const card={...CARDS.find(x=>x.id===id)};
          if(card.type!=='monster'){const p=makeFacedownPiece(j,card);G.board[r][c].piece=p;G[j+'Field'].push({card,r,c,revealed:false});return p;}
          const p=makeMonsterPiece(j,card,modo);if(!oculto)revelarPieza(p);G.board[r][c].piece=p;G[j+'Mons'].push({card,r,c,mode:modo,acted:false,frozen:false});return p;};
        globalThis.avatar=(j,r,c)=>{const o=G[j+'Pos'];const p=G.board[o.r][o.c].piece;G.board[o.r][o.c].piece=null;G.board[r][c].piece=p;G[j+'Pos']={r,c};};
        globalThis.carta=id=>({...CARDS.find(x=>x.id===id)});`);
    } };
}
module.exports = { crear, raiz };
