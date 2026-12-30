// node render.js <v|h> fotos          hoja de revisión
// node render.js <v|h> <desde> <hasta> <salida.mp4>
const { abrir } = require('./cdp.js'); const { spawn, execFileSync } = require('node:child_process'); const fs = require('node:fs');
const [, , f, a, b, sal] = process.argv; const [w, h] = f === 'v' ? [1080, 1920] : [1920, 1080]; const FPS = 30;
(async () => {
  const p = await abrir({ w, h, esc: 1, puerto: 9400 + Math.floor(Number(a) * 3 || 0) + (f === 'v' ? 0 : 200), url: 'http://127.0.0.1:8796/trailer.html', solo: true });
  try {
    console.log(f, 'ilustraciones', await p.js('listo'));
    const foto = async (t) => { await p.js(`seek(${t})`); return Buffer.from((await p.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true })).data, 'base64'); };
    if (a === 'fotos') {
      const T = process.env.T ? process.env.T.split(',').map(Number) : [1.4, 3.6, 5.2, 7.2, 9.2, 11.2, 13, 15.6, 19, 20.5, 22.6, 26, 28.7, 31, 34.4, 40]; fs.mkdirSync('fotos-' + f, { recursive: true });
      for (let i = 0; i < T.length; i++) fs.writeFileSync(`fotos-${f}/${String(i).padStart(2, '0')}.jpg`, await foto(T[i]));
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `fotos-${f}/%02d.jpg`, '-vf', f === 'v' ? 'scale=250:-1,tile=8x2' : 'scale=480:-1,tile=4x4', '-frames:v', '1', `hoja-${f}.jpg`]);
    } else {
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-threads', '1', sal], { stdio: ['pipe', 'inherit', 'inherit'] });
      const t0 = Date.now(); const n0 = Math.round(a * FPS), n1 = Math.round(b * FPS);
      for (let n = n0; n < n1; n++) { const d = await foto(n / FPS); if (!ff.stdin.write(d)) await new Promise((r) => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(sal, n1 - n0, 'cuadros', Math.round((Date.now() - t0) / 1000), 's');
    }
  } finally { await p.cierra(); }
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
