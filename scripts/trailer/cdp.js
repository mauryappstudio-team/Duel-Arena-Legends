// Graba el juego real con el Chrome instalado (perfil temporal, sin ventana) por CDP.
const { spawn } = require('node:child_process'); const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function abrir({ w, h, esc, puerto, url, solo }) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'dal-tr-'));
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let t; for (let i = 0; i < 60 && !t; i++) { await espera(250); try { t = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((x) => x.type === 'page'); } catch (e) { /* aún no */ } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const pend = new Map(); const oyentes = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (oyentes[d.method]) oyentes[d.method](d.params); };
  const cmd = (method, params = {}) => new Promise((a, b) => { pend.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Page.enable'); await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: esc, mobile: w < 700 });
  const js = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails).slice(0, 500)); return r.result.value; };
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{let R=1,b=0,v=0;const pn=performance.now.bind(performance),st=window.setTimeout.bind(window),ra=window.requestAnimationFrame.bind(window),D0=Date.now();b=pn();const n=()=>v+(pn()-b)*R;window.__vel=(r)=>{v=n();b=pn();R=r;};performance.now=n;Date.now=()=>D0+n();window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/R,...a);window.requestAnimationFrame=(f)=>ra(()=>f(n()));})()` });
  await cmd('Page.navigate', { url }); for (let i = 0; i < 100; i++) { await espera(300); if (i % 25 === 24) await cmd('Page.navigate', { url }); try { if (solo ? await js("typeof seek==='function'") : await js("typeof PLAYER!=='undefined'&&document.getElementById('splashScreen').style.display==='none'")) break; } catch (e) { /* cargando */ } }
  const foto = async (f) => fs.writeFileSync(f, Buffer.from((await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64'));
  let grab = null;
  oyentes['Page.screencastFrame'] = (p) => { if (grab) { const f = `f${String(grab.l.length).padStart(5, '0')}.jpg`; fs.writeFileSync(path.join(grab.d, f), Buffer.from(p.data, 'base64')); grab.l.push([f, p.metadata.timestamp]); } cmd('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {}); };
  const graba = async (d) => { fs.mkdirSync(d, { recursive: true }); grab = { d, l: [], t0: Date.now() / 1000 }; await cmd('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: Math.round(w * esc), maxHeight: Math.round(h * esc), everyNthFrame: 1 }); };
  const para = async () => { await cmd('Page.stopScreencast'); const g = grab; grab = null; const l = g.l; const fin = Date.now() / 1000;
    fs.writeFileSync(path.join(g.d, 'lista.txt'), l.map(([f, t], i) => `file '${f}'\nduration ${Math.max(0.001, (i + 1 < l.length ? l[i + 1][1] : fin) - t).toFixed(4)}`).join('\n') + `\nfile '${l.at(-1)[0]}'\n`); return { cuadros: l.length, seg: +(fin - l[0][1]).toFixed(1), t0: l[0][1] }; };
  const cierra = async () => { try { await cmd('Browser.close'); } catch (e) { /* ya cerrado */ } await espera(800); ch.kill(); try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (e) { /* temporal */ } };
  return { js, foto, graba, para, cierra, espera, cmd };
}
module.exports = { abrir, espera };
