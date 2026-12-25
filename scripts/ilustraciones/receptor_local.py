"""Receptor local de recursos generados (solo 127.0.0.1).
Sirve /receptor.html; esa página recibe imágenes por postMessage desde la pestaña
del generador (Gemini, Flow…) y las guarda vía POST /guardar?nombre=... en la carpeta destino.
Uso: python -E receptor_local.py <carpeta_destino> [puerto]"""
import http.server, os, re, sys, base64, json
dest = os.path.abspath(sys.argv[1]); port = int(sys.argv[2]) if len(sys.argv) > 2 else 8767
os.makedirs(dest, exist_ok=True)
PAGE = b"""<!doctype html><meta charset=utf-8><title>Receptor DAL</title>
<body style="font:16px sans-serif;background:#111;color:#eee"><h3>Receptor local activo</h3><pre id=log></pre>
<script>
const log=t=>document.getElementById('log').textContent+=t+'\\n';
window.addEventListener('message',async e=>{
  if(!/^https:\\/\\/([a-z0-9-]+\\.)*(google\\.com|flowmusic\\.app|withgoogle\\.com)$/.test(e.origin)){log('origen rechazado '+e.origin);return;}
  const {nombre,datos}=e.data||{}; if(!nombre||!datos)return;
  const r=await fetch('/guardar?nombre='+encodeURIComponent(nombre),{method:'POST',body:datos});
  const t=await r.text(); log(nombre+' -> '+t); e.source.postMessage({nombre,ok:r.ok,t},e.origin);
});
if(window.opener) window.opener.postMessage({receptor:'listo'},'*');
</script>"""
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Type","text/html; charset=utf-8"); self.end_headers(); self.wfile.write(PAGE)
    def do_POST(self):
        from urllib.parse import urlparse, parse_qs
        q = parse_qs(urlparse(self.path).query); nombre = (q.get("nombre") or [""])[0]
        if not re.fullmatch(r"[A-Za-z0-9_\-]{1,60}\.(png|jpg|webp|mp3|m4a|wav|txt|html|zip)", nombre):
            self.send_response(400); self.end_headers(); self.wfile.write(b"nombre invalido"); return
        n = int(self.headers.get("Content-Length", 0))
        if n > 30_000_000: self.send_response(413); self.end_headers(); return
        body = self.rfile.read(n)
        if body[:5] == b"data:": body = base64.b64decode(body.split(b",",1)[1])
        open(os.path.join(dest, nombre), "wb").write(body)
        self.send_response(200); self.end_headers(); self.wfile.write(f"ok {len(body)}".encode())
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
