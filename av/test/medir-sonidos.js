// Mide los sonidos reales de av/sfx.js en Chrome sin ventana ni servidor:
//   node av/test/medir-sonidos.js [ruta de Chrome]
// Para cada sonido: volumen y pico. Entre cada par: cuánto difieren sus
// espectros en el tiempo, tolerando 100 ms de desfase. Como referencia usa el
// mismo sonido un semitono más agudo y más grave, que se oye como «el mismo».
// No reemplaza escucharlos: av/test/muestrario.html.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function enPagina() {
  const SR = 44100, N = 2048, B = 24, F = 26, PASO = Math.round(SR * 0.05);
  const l = grupos.flatMap((g) => g[1]);
  const render = async (x, pitch) => {
    const c = new OfflineAudioContext(1, SR * 1.6, SR);
    if (!DAL_SFX.play(x.tipo, { ...x.op, ctx: c, time: 0, masterVolume: 1, pitch })) throw new Error('no suena ' + x.id);
    return (await c.startRendering()).getChannelData(0);
  };
  const fft = (re, im) => {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let s = 2; s <= N; s <<= 1) for (let i = 0; i < N; i += s) for (let k = 0; k < s / 2; k++) {
      const a = -2 * Math.PI * k / s, wr = Math.cos(a), wi = Math.sin(a), p = i + k, q = p + s / 2;
      const xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
    }
  };
  const mel = (f) => 2595 * Math.log10(1 + f / 700);
  // Peso aproximado del oído (curva A)
  const pesoA = (f) => { const q = f * f; return (12194 ** 2 * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2)) * 1.2589; };
  const analizar = (d) => {
    const m = [], nivel = []; let pico = 0; for (const v of d) pico = Math.max(pico, Math.abs(v));
    for (let k = 0; k < F; k++) {
      const re = new Float64Array(N), im = new Float64Array(N), fila = new Float64Array(B); let e = 0;
      for (let i = 0; i < N; i++) re[i] = (d[k * PASO + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
      fft(re, im);
      for (let i = 2; i < N / 2; i++) { const f = i * SR / N, p = (re[i] ** 2 + im[i] ** 2) * pesoA(f) ** 2; e += p; const b = Math.floor((mel(f) - mel(50)) / (mel(12000) - mel(50)) * B); if (b >= 0 && b < B) fila[b] += p; }
      m.push(fila); nivel.push(e);
    }
    const max = Math.max(...m.map((f) => Math.max(...f)));
    // Volumen: promedio de los 6 cuadros más fuertes (300 ms)
    const vol = 10 * Math.log10(nivel.slice().sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b) / 6);
    return { pico, vol, m: m.map((f) => Array.from(f, (v) => Math.max(-40, 10 * Math.log10(v / max + 1e-9)))) };
  };
  // Solo cuentan las zonas donde suena alguno de los dos: el silencio común no los hace parecidos
  const dist = (a, b) => { let mejor = Infinity; for (let s = -2; s <= 2; s++) { let t = 0, n = 0; for (let k = 0; k < F; k++) for (let i = 0; i < B; i++) { const x = a.m[k][i], y = b.m[k + s] ? b.m[k + s][i] : -40; if (x > -40 || y > -40) { t += (x - y) ** 2; n++; } } mejor = Math.min(mejor, Math.sqrt(t / n)); } return mejor; };
  const S = []; for (const x of l) { const a = analizar(await render(x)); a.id = x.id; a.igual = Math.max(dist(a, analizar(await render(x, 1.0595))), dist(a, analizar(await render(x, 1 / 1.0595)))); S.push(a); }
  const pares = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) pares.push([dist(S[i], S[j]), S[i].id, S[j].id]);
  return { sonidos: S.map(({ id, pico, vol, igual }) => ({ id, pico, vol, igual })), pares: pares.sort((a, b) => a[0] - b[0]) };
}

async function medir(chrome) {
  const exe = chrome || process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dal-sonidos-')); // perfil nuevo y vacío
  const url = pathToFileURL(path.join(__dirname, 'muestrario.html')).href;
  const ch = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + tmp, url], { stdio: ['ignore', 'ignore', 'pipe'] });
  const cerrado = new Promise((ok) => ch.once('exit', ok));
  try {
    const puerto = await new Promise((ok, mal) => { let t = ''; ch.stderr.on('data', (d) => { t += d; const m = t.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); ch.once('error', mal); setTimeout(() => mal(new Error('Chrome no abrió')), 15000).unref(); });
    let hoja; for (let i = 0; i < 40 && !hoja; i++) { hoja = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((x) => x.url === url); if (!hoja) await new Promise((ok) => setTimeout(ok, 100)); }
    const ws = new WebSocket(hoja.webSocketDebuggerUrl); await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
    const expression = `(async()=>{while(typeof grupos==="undefined")await new Promise((ok)=>setTimeout(ok,50));return JSON.stringify(await (${enPagina})());})()`;
    // Si la página aún se está cargando, Chrome descarta la consulta: se repite
    let r; for (let id = 1; id < 20 && !r; id++) {
      r = await new Promise((ok) => { ws.onmessage = (e) => ok(JSON.parse(e.data).result); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
      if (!r) await new Promise((ok) => setTimeout(ok, 100));
    }
    ws.send(JSON.stringify({ id: 99, method: 'Browser.close' })); // cierra también sus procesos auxiliares
    await cerrado;
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception));
    return JSON.parse(r.result.value);
  } finally {
    ch.kill(); await cerrado;
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error('Quedó una carpeta temporal: ' + tmp); }
  }
}

if (require.main === module) medir(process.argv[2]).then((r) => {
  if (process.env.JSON_SALIDA) fs.writeFileSync(process.env.JSON_SALIDA, JSON.stringify(r));
  const f = (n) => n.toFixed(1); const nuevos = r.sonidos.filter((s) => !s.id.startsWith('gen.')); const gen = r.sonidos.filter((s) => s.id.startsWith('gen.'));
  const rango = (l) => `${f(Math.min(...l.map((s) => s.vol)))} a ${f(Math.max(...l.map((s) => s.vol)))} dB`;
  console.log(`Volumen: nuevos ${rango(nuevos)} · genéricos ${rango(gen)}`);
  console.log(`Pico máximo a volumen 1: ${Math.max(...r.sonidos.map((s) => s.pico)).toFixed(2)}`);
  const igual = Object.fromEntries(r.sonidos.map((s) => [s.id, s.igual]));
  console.log(`«El mismo» sonido a un semitono: hasta ${f(Math.max(...r.sonidos.map((s) => s.igual)))}`);
  // Un par es dudoso si difiere menos que cualquiera de los dos respecto de sí mismo a un semitono
  const nuevo = r.pares.filter(([, a, b]) => !(a.startsWith('gen.') && b.startsWith('gen.')));
  const dudosos = nuevo.filter(([d, a, b]) => d <= Math.max(igual[a], igual[b]));
  console.log(`Pares con algún sonido nuevo: ${nuevo.length} · dudosos: ${dudosos.length}`); dudosos.forEach(([d, a, b]) => console.log(`  DUDOSO ${f(d)}  ${a} / ${b}`));
  console.log('Más parecidos:'); nuevo.slice(0, 12).forEach(([d, a, b]) => console.log(`  ${f(d)}  ${a} / ${b}`));
});
module.exports = { medir };
