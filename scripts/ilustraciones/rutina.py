"""Rutina diaria de ilustraciones de Duel Arena Legends (máximo 12 imágenes al día).

  python rutina.py siguiente [n]         cartas que tocan hoy (JSON) y cupo restante
  python rutina.py intento <id> <texto>  anota UNA imagen antes de pedirla a Gemini (sale con 2 si no hay cupo)
  python rutina.py anular <id> <motivo>  Gemini no entregó imagen: devuelve el cupo de ese intento
  python rutina.py rechazar <id> <motivo>  la imagen salió pero no sirve (el cupo queda gastado)
  python rutina.py procesar <bandeja>    integra carta_<id>.png: original, WebP, miniatura, arte.js, sw.js, inventario
  python rutina.py estado                resumen para el informe diario

Solo toca av/img/cartas, los bloques «rutina-diaria» de av/arte.js y sw.js, el registro y el inventario.
Nunca borra ni sobrescribe originales. No cambia reglas, nombres ni estadísticas.
"""
import datetime, glob, hashlib, json, os, re, shutil, subprocess, sys
from PIL import Image, ImageOps

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REG = os.path.join(RAIZ, "av", "ilustraciones-registro.json")
CARTAS = os.path.join(RAIZ, "av", "img", "cartas")
ORIGINALES = r"C:\Users\mmart\OneDrive\Documentos\Duel-Arena-Legends-Local\recursos-originales"
MAX_DIA, MEJORAS_DIA = 12, 2
RAREZA = ["legendary", "epic", "rare", "common"]
# De docs/direccion-artistica/CLASIFICACION-28.md. 3, 5, 9 y 64 ya tienen muestra nueva pendiente de aprobación.
MEJORAS = [80, 169, 1, 8, 15, 67, 69, 71, 82, 96, 63, 166, 61]
EN_APROBACION = [3, 5, 9, 64]
hoy = lambda: datetime.date.today().isoformat()

def leer():
    return json.load(open(REG, encoding="utf-8")) if os.path.exists(REG) else {"cartas": {}, "intentos": []}
def guardar(r):
    tmp = REG + ".tmp"
    json.dump(r, open(tmp, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
    os.replace(tmp, REG)
def catalogo():
    js = r"""const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const i=h.indexOf('const CARDS = [');
let d=0;const j=h.indexOf('[',i);for(let k=j;k<h.length;k++){if(h[k]==='[')d++;else if(h[k]===']'&&--d===0){
const C=Function('return '+h.slice(j,k+1))();const R=require('./av/arte.js').REAL;
console.log(JSON.stringify(C.map(c=>({id:c.id,nombre:c.name,tipo:c.type,clase:c.monType||'',rareza:c.rarity,nivel:c.lv||0,terreno:c.habitat||'',efecto:c.effect||'',arte:R[c.id]||''}))));break}}"""
    s = subprocess.run(["node", "-e", js], cwd=RAIZ, capture_output=True, check=True).stdout
    return json.loads(s.decode("utf-8"))
def usados(r): return sum(1 for i in r["intentos"] if i["fecha"] == hoy() and i["estado"] != "anulada")
def ultimo(r, cid):
    for i in reversed(r["intentos"]):
        if i["id"] == cid and i["estado"] == "pedida": return i
    sys.exit(f"no hay un intento abierto para la carta {cid}")

def siguiente(n=None):
    r = leer(); cupo = MAX_DIA - usados(r); n = min(int(n or cupo), cupo)
    hechas = {int(k) for k in r["cartas"]}
    C = catalogo(); por = {c["id"]: c for c in C}
    mejoras = [por[i] for i in MEJORAS if i not in hechas]
    nuevas = sorted((c for c in C if not c["arte"]), key=lambda c: (RAREZA.index(c["rareza"]), c["tipo"] != "monster", c["id"]))
    ya = sum(1 for i in r["intentos"] if i["fecha"] == hoy() and i["id"] in MEJORAS and i["estado"] == "lista")
    m = mejoras[:max(0, MEJORAS_DIA - ya)]
    lista = (nuevas[:max(0, n - len(m))] + m)[:n]
    if len(lista) < n: lista += [c for c in mejoras if c not in lista][:n - len(lista)]
    for c in lista: c["trabajo"] = "mejora" if c["arte"] else "nueva"
    print(json.dumps({"fecha": hoy(), "cupo_restante": cupo, "cartas": lista}, ensure_ascii=False, indent=1))

def intento(cid, texto):
    r = leer(); cid = int(cid)
    if usados(r) >= MAX_DIA: print("SIN CUPO: ya se usaron 12 imágenes hoy"); sys.exit(2)
    if cid in EN_APROBACION: sys.exit("esa carta ya tiene una muestra pendiente de aprobación de Mauricio")
    if str(cid) in r["cartas"]: sys.exit("esa carta ya la hizo la rutina: no duplicar")
    if any(i["id"] == cid and i["estado"] == "pedida" for i in r["intentos"]): sys.exit("esa carta ya tiene un intento abierto")
    if next(c for c in catalogo() if c["id"] == cid)["arte"] and cid not in MEJORAS: sys.exit("esa carta ya tiene ilustración: no duplicar")
    r["intentos"].append({"fecha": hoy(), "id": cid, "estado": "pedida", "descripcion": texto}); guardar(r)
    print(f"anotada {cid}; usadas hoy {usados(r)}/{MAX_DIA}")
def cerrar(cid, estado, motivo):
    r = leer(); i = ultimo(r, int(cid)); i["estado"] = estado; i["motivo"] = motivo; guardar(r); print("ok", usados(r), "usadas hoy")

def bloque(ruta, ini, fin, cuerpo, ancla):
    t = open(ruta, encoding="utf-8", newline="").read(); nl = "\r\n" if "\r\n" in t else "\n"
    nuevo = (ini + "\n" + cuerpo + fin).replace("\n", nl)
    if ini in t: t = t[:t.index(ini)] + nuevo + t[t.index(fin) + len(fin):]
    else:
        assert t.count(ancla) == 1, f"ancla no única en {ruta}"
        t = t.replace(ancla, nuevo + nl + ancla)
    open(ruta, "w", encoding="utf-8", newline="").write(t)

def procesar(bandeja):
    r = leer(); C = {c["id"]: c for c in catalogo()}; hechas = []
    for f in sorted(glob.glob(os.path.join(bandeja, "carta_*.png"))):
        m = re.fullmatch(r"carta_(\d+)\.png", os.path.basename(f))
        if not m or int(m[1]) not in C: print("ignorado", f); continue
        cid = int(m[1]); i = ultimo(r, cid)
        datos = open(f, "rb").read(); sha = hashlib.sha256(datos).hexdigest()
        if any(c["sha256"] == sha for c in r["cartas"].values()): sys.exit(f"{cid}: imagen repetida, revisar")
        im = Image.open(f).convert("RGB"); w, h = im.size
        if h <= w or w < 600: sys.exit(f"{cid}: tamaño inesperado {w}x{h}")
        carpeta = os.path.join(ORIGINALES, "gemini-" + i["fecha"].replace("-", "")); os.makedirs(carpeta, exist_ok=True)
        orig = os.path.join(carpeta, f"carta_{cid}.png"); k = 2
        while os.path.exists(orig) and open(orig, "rb").read() != datos: orig = os.path.join(carpeta, f"carta_{cid}-{k}.png"); k += 1
        if not os.path.exists(orig): shutil.copy2(f, orig)
        base = f"c{cid}v2" if C[cid]["arte"] else f"c{cid}"
        ImageOps.fit(im, (600, 800), Image.LANCZOS, centering=(.5, .35)).save(os.path.join(CARTAS, base + ".webp"), "WEBP", quality=82, method=6)
        ImageOps.fit(im, (192, 256), Image.LANCZOS, centering=(.5, .25)).save(os.path.join(CARTAS, "min", base + ".webp"), "WEBP", quality=82, method=6)
        i["estado"] = "lista"
        r["cartas"][str(cid)] = {"nombre": C[cid]["nombre"], "archivo": base, "trabajo": "mejora" if C[cid]["arte"] else "nueva",
            "reemplaza": C[cid]["arte"], "fecha": i["fecha"], "herramienta": "Gemini / Nano Banana", "original": os.path.relpath(orig, ORIGINALES).replace("\\", "/"), "sha256": sha}
        hechas.append((cid, base)); os.remove(f)
    guardar(r)
    arch = {int(k): v["archivo"] for k, v in r["cartas"].items()}
    bloque(os.path.join(RAIZ, "av", "arte.js"), "  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)", "  // rutina-diaria: fin",
           "  Object.assign(REAL, {\n" + "".join(f"    {k}: '{v}',\n" for k, v in sorted(arch.items())) + "  });\n", "  const REAL_DIR = 'av/img/cartas/';")
    bloque(os.path.join(RAIZ, "sw.js"), "  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)", "  // rutina-diaria: fin",
           "".join(f"  './av/img/cartas/{v}.webp',\n  './av/img/cartas/min/{v}.webp',\n" for _, v in sorted(arch.items())), "  './av/img/terrenos/prairie.webp',")
    subprocess.run(["node", "scripts/inventario_arte.js"], cwd=RAIZ, check=True)
    if hechas:
        hoja = Image.new("RGB", (300 * min(4, len(hechas)), 400 * ((len(hechas) + 3) // 4)))
        for k, (_, b) in enumerate(hechas): hoja.paste(Image.open(os.path.join(CARTAS, b + ".webp")).resize((300, 400)), (k % 4 * 300, k // 4 * 400))
        d = os.path.join(RAIZ, "docs", "ilustraciones"); os.makedirs(d, exist_ok=True); n = 1
        while os.path.exists(p := os.path.join(d, f"{hoy()}-{n}.jpg")): n += 1
        hoja.save(p, quality=85); print("hoja:", p)
    print("integradas:", hechas)

def estado():
    r = leer(); C = catalogo(); con = [c for c in C if c["arte"]]; de_hoy = [i for i in r["intentos"] if i["fecha"] == hoy()]
    print(json.dumps({"fecha": hoy(), "imagenes_usadas_hoy": usados(r), "maximo_diario": MAX_DIA,
        "hoy": [{k: v for k, v in i.items() if k != "descripcion"} for i in de_hoy], "con_ilustracion": len(con), "pendientes": len(C) - len(con),
        "mejoras_hechas": sum(1 for v in r["cartas"].values() if v["trabajo"] == "mejora"),
        "mejoras_pendientes": [i for i in MEJORAS if str(i) not in r["cartas"]], "muestras_en_aprobacion": EN_APROBACION}, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    cmd, *a = sys.argv[1:] or ["estado"]
    {"siguiente": siguiente, "intento": intento, "anular": lambda i, m: cerrar(i, "anulada", m),
     "rechazar": lambda i, m: cerrar(i, "rechazada", m), "procesar": procesar, "estado": estado}[cmd](*a)
