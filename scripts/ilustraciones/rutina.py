"""Rutina diaria de ilustraciones de Duel Arena Legends (máximo 12 imágenes al día).

  python rutina.py siguiente [n]         cartas que tocan hoy (JSON) y cupo restante
  python rutina.py intento <id> <texto>  anota UNA imagen antes de pedirla a Gemini (sale con 2 si no hay cupo)
  python rutina.py anular <id> <motivo>  Gemini no entregó imagen: devuelve el cupo de ese intento
  python rutina.py rechazar <id> <motivo>  la imagen salió pero no sirve (el cupo queda gastado)
  python rutina.py procesar <bandeja>    integra carta_<id>.png: original, WebP, miniatura, arte.js, sw.js, inventario
  python rutina.py portada               encargos de la portada que faltan y cupo restante
  python rutina.py intento-portada <pieza>   anota UNA imagen de portada (mismo máximo diario)
  python rutina.py procesar-portada <bandeja>  integra portada_<pieza>.png en av/portada-img (recorta el fondo verde)
  python rutina.py sobres                encargos de los sobres de reino que faltan y cupo apartado para hoy
  python rutina.py intento-sobre <reino>     anota UNA imagen de sobre (solo dentro del cupo apartado)
  python rutina.py procesar-sobres <bandeja>  integra sobre_<reino>.png en av/pantallas-img
  python rutina.py cuenta "<salida>"     anota lo que devolvió verificar_cuenta.js; sin un OK reciente no se puede pedir ninguna imagen
  python rutina.py estado                resumen para el informe diario

Un día reservado para la portada («reservas» del registro) no genera cartas.
«apartadas» guarda solo una parte del día para los sobres: las cartas usan el resto.
Solo toca av/img/cartas, av/portada-img, av/pantallas-img/sobre-<reino>.webp, los bloques «rutina-diaria» de av/arte.js y sw.js, el registro y el inventario.
Nunca borra ni sobrescribe originales. No cambia reglas, nombres ni estadísticas.
"""
import datetime, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time
from PIL import Image, ImageOps

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REG = os.path.join(RAIZ, "av", "ilustraciones-registro.json")
CARTAS = os.path.join(RAIZ, "av", "img", "cartas")
ORIGINALES = r"C:\Users\mmart\OneDrive\Documentos\Duel-Arena-Legends-Local\recursos-originales"
MAX_DIA, MEJORAS_DIA = 12, 2
# De docs/direccion-artistica/CLASIFICACION-28.md. 3, 5, 9 y 64 ya tienen muestra nueva pendiente de aprobación.
MEJORAS = [80, 169, 1, 8, 15, 67, 69, 71, 82, 96, 63, 166, 61]
EN_APROBACION = [3, 5, 9, 64]
# Cartas del lanzamiento, en orden: barajas iniciales, resto y avanzadas. Lo que no está aquí es de un reino reservado y no se pide.
PRIORIDAD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "prioridad.json")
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
const C=Function('return '+h.slice(j,k+1))();const J=new Set(C.map(c=>c.id));const G=fs.existsSync('av/ilustraciones-registro.json')?JSON.parse(fs.readFileSync('av/ilustraciones-registro.json','utf8')).cartas:{};require('./scripts/ilustraciones/cartas_nuevas.json').forEach(n=>{if(!C.some(c=>c.id===n.id))C.push(n)});const R=require('./av/arte.js').REAL;
console.log(JSON.stringify(C.map(c=>({id:c.id,nombre:c.name,tipo:c.type,clase:c.monType||'',rareza:c.rarity,nivel:c.lv||0,terreno:c.habitat||c.clan||'',efecto:c.effect||'',arte:R[c.id]||(G[c.id]||{}).archivo||'',en_juego:J.has(c.id)}))));break}}"""
    s = subprocess.run(["node", "-e", js], cwd=RAIZ, capture_output=True, check=True).stdout
    return json.loads(s.decode("utf-8"))
def usados(r): return sum(1 for i in r["intentos"] if i["fecha"] == hoy() and i["estado"] != "anulada")
def reservado(r): return r.get("reservas", {}).get(hoy())
def sobres_hoy(r): return sum(1 for i in r["intentos"] if i["fecha"] == hoy() and i["estado"] != "anulada" and str(i["id"]).startswith("sobre-"))
def apartadas(r): return max(0, r.get("apartadas", {}).get(hoy(), 0) - sobres_hoy(r))  # imágenes de hoy que las cartas no pueden usar
CUENTA = os.path.join(tempfile.gettempdir(), "dal-cuenta-verificada.json")
CUENTA_MIN = 60  # minutos que vale una verificación
def cuenta(salida):
    if os.path.exists(CUENTA): os.remove(CUENTA)
    m = re.fullmatch(r"OK\|gemini\|Pro\|(/u/\d+)\|(\d{13})", salida.strip())
    if not m or not -60 < time.time() - int(m[2]) / 1000 < CUENTA_MIN * 60: print("DETENER: cuenta o plan no verificados: " + salida); sys.exit(3)
    json.dump({"ruta": m[1], "ts": int(m[2]) / 1000}, open(CUENTA, "w"))
    print(f"cuenta Maury App Studio con plan Pro verificada en {m[1]}; vale {CUENTA_MIN} minutos")
def exigir_cuenta():
    try: ok = -60 < time.time() - json.load(open(CUENTA))["ts"] < CUENTA_MIN * 60
    except (OSError, ValueError, KeyError): ok = False
    if not ok: print("DETENER: falta verificar la cuenta Maury App Studio Pro (verificar_cuenta.js y rutina.py cuenta)"); sys.exit(3)
def ultimo(r, cid):
    for i in reversed(r["intentos"]):
        if i["id"] == cid and i["estado"] == "pedida": return i
    sys.exit(f"no hay un intento abierto para la carta {cid}")

def siguiente(n=None):
    r = leer(); cupo = max(0, MAX_DIA - usados(r) - apartadas(r))
    if reservado(r): print(json.dumps({"fecha": hoy(), "cupo_restante": 0, "cartas": [], "motivo": "día reservado por Mauricio para: " + reservado(r)}, ensure_ascii=False)); return
    n = min(int(n or cupo), cupo)
    hechas = {int(k) for k in r["cartas"]}
    C = catalogo(); por = {c["id"]: c for c in C}
    orden = json.load(open(PRIORIDAD, encoding="utf-8"))["orden"]
    mejoras = [por[i] for i in MEJORAS if i not in hechas and i in orden]
    nuevas = [por[i] for i in orden if not por[i]["arte"]]
    ya = sum(1 for i in r["intentos"] if i["fecha"] == hoy() and i["id"] in MEJORAS and i["estado"] == "lista")
    m = [] if nuevas else mejoras[:max(0, MEJORAS_DIA - ya)]  # primero las que no tienen ilustración
    lista = (nuevas[:max(0, n - len(m))] + m)[:n]
    if len(lista) < n: lista += [c for c in mejoras if c not in lista][:n - len(lista)]
    for c in lista: c["trabajo"] = "mejora" if c["arte"] else "nueva"
    print(json.dumps({"fecha": hoy(), "cupo_restante": cupo, "cartas": lista}, ensure_ascii=False, indent=1))

def intento(cid, texto):
    exigir_cuenta()
    r = leer(); cid = int(cid)
    if reservado(r): print("SIN CUPO: día reservado para " + reservado(r)); sys.exit(2)
    if usados(r) + apartadas(r) >= MAX_DIA: print(f"SIN CUPO: usadas hoy {usados(r)} y apartadas para los sobres {apartadas(r)}, de {MAX_DIA}"); sys.exit(2)
    if cid in EN_APROBACION: sys.exit("esa carta ya tiene una muestra pendiente de aprobación de Mauricio")
    if str(cid) in r["cartas"]: sys.exit("esa carta ya la hizo la rutina: no duplicar")
    if cid not in json.load(open(PRIORIDAD, encoding="utf-8"))["orden"]: sys.exit("esa carta es de un reino reservado: no toca todavía")
    if any(i["id"] == cid and i["estado"] == "pedida" for i in r["intentos"]): sys.exit("esa carta ya tiene un intento abierto")
    if next(c for c in catalogo() if c["id"] == cid)["arte"] and cid not in MEJORAS: sys.exit("esa carta ya tiene ilustración: no duplicar")
    r["intentos"].append({"fecha": hoy(), "id": cid, "estado": "pedida", "descripcion": texto}); guardar(r)
    print(f"anotada {cid}; usadas hoy {usados(r)}/{MAX_DIA}")
def cerrar(cid, estado, motivo):
    r = leer(); i = ultimo(r, int(cid) if str(cid).isdigit() else cid); i["estado"] = estado; i["motivo"] = motivo; guardar(r); print("ok", usados(r), "usadas hoy")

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
    # Las cartas que aún no están en index.html conservan su WebP, su registro y su línea en sw.js; el próximo «procesar» las activa en arte.js si el catálogo ya las incluye
    arch = {int(k): v["archivo"] for k, v in r["cartas"].items() if C[int(k)]["en_juego"]}
    print("a la espera del catálogo:", [int(k) for k in r["cartas"] if int(k) not in arch])
    bloque(os.path.join(RAIZ, "av", "arte.js"), "  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)", "  // rutina-diaria: fin",
           "  Object.assign(REAL, {\n" + "".join(f"    {k}: '{v}',\n" for k, v in sorted(arch.items())) + "  });\n", "  const REAL_DIR = 'av/img/cartas/';")
    bloque(os.path.join(RAIZ, "sw.js"), "  // rutina-diaria: inicio (lo escribe scripts/ilustraciones/rutina.py)", "  // rutina-diaria: fin",
           "".join(f"  './av/img/cartas/{v}.webp',\n  './av/img/cartas/min/{v}.webp',\n" for v in (c["archivo"] for _, c in sorted(r["cartas"].items(), key=lambda x: int(x[0])))), "  './av/img/terrenos/prairie.webp',")
    subprocess.run(["node", "scripts/inventario_arte.js"], cwd=RAIZ, check=True)
    if hechas:
        hoja = Image.new("RGB", (300 * min(4, len(hechas)), 400 * ((len(hechas) + 3) // 4)))
        for k, (_, b) in enumerate(hechas): hoja.paste(Image.open(os.path.join(CARTAS, b + ".webp")).resize((300, 400)), (k % 4 * 300, k // 4 * 400))
        d = os.path.join(RAIZ, "docs", "ilustraciones"); os.makedirs(d, exist_ok=True); n = 1
        while os.path.exists(p := os.path.join(d, f"{hoy()}-{n}.jpg")): n += 1
        hoja.save(p, quality=85); print("hoja:", p)
    print("integradas:", hechas)

PORTADA = os.path.join(RAIZ, "av", "portada-img")
def encargos(): return json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "portada.json"), encoding="utf-8"))
def portada():
    r = leer(); hechas = r.get("portada", {})
    print(json.dumps({"fecha": hoy(), "cupo_restante": MAX_DIA - usados(r), "faltan": {k: v for k, v in encargos()["piezas"].items() if k not in hechas}, "estilo": encargos()["estilo"]}, ensure_ascii=False, indent=1))
def intento_portada(pieza):
    exigir_cuenta()
    r = leer(); e = encargos()["piezas"]
    if pieza not in e: sys.exit("pieza desconocida")
    if usados(r) >= MAX_DIA: print("SIN CUPO: ya se usaron 12 imágenes hoy"); sys.exit(2)
    if pieza in r.get("portada", {}): sys.exit("esa pieza ya está hecha")
    if any(i["id"] == pieza and i["estado"] == "pedida" for i in r["intentos"]): sys.exit("esa pieza ya tiene un intento abierto")
    r["intentos"].append({"fecha": hoy(), "id": pieza, "estado": "pedida", "descripcion": "portada: " + e[pieza]["texto"]}); guardar(r)
    print(f"anotada {pieza}; usadas hoy {usados(r)}/{MAX_DIA}")
def sin_verde(im, ajustar=True):
    """Quita el fondo verde plano (#00FF00 aproximado) y el reflejo verde de los bordes."""
    from PIL import ImageChops
    R, G, B = im.convert("RGB").split(); mx = ImageChops.lighter(R, B); exceso = ImageChops.subtract(G, mx)
    alfa = exceso.point([max(0, min(255, int(255 - (v - 30) * 255 / 90))) for v in range(256)])
    im = Image.merge("RGBA", (R, ImageChops.darker(G, mx), B, alfa)); caja = alfa.point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop(caja) if caja and ajustar else im
# Hojas con varias figuras: columnas x filas, iguales a PIEZAS en av/portada.js
HOJAS = {"estandartes": (2, 1), "criaturas": (2, 1), "iconos-1": (2, 2), "iconos-2": (2, 2), "iconos-3": (3, 3), "boton-y-barra": (1, 2)}
def aura_naranja(im):
    """Resplandor naranja sobre verde: lo separa del fondo para que no quede amarillo verdoso."""
    from PIL import ImageDraw
    im = im.convert("RGB"); w, h = im.size; px = im.load(); K = px[3, 3]; F = (255, 120, 24)
    marca = Image.new("L", (w + 2, h + 2), 255); m = marca.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if not (g > .62 * r and g > b + 40 and max(r, g) > 70): m[x + 1, y + 1] = 0
    ImageDraw.floodfill(marca, (0, 0), 128)
    d = [f - k for f, k in zip(F, K)]; n = sum(v * v for v in d); sal = sin_verde(im, False); s = sal.load()
    for y in range(h):
        for x in range(w):
            if m[x + 1, y + 1] == 128:
                a = sum((c - k) * v for c, k, v in zip(px[x, y], K, d)) / n
                s[x, y] = F + (max(0, min(255, int((a - .04) * 265))),)
    return sal
def recortar(pieza, im):
    """Quita el fondo; en las hojas centra cada figura en celdas del mismo tamaño."""
    if pieza not in HOJAS: return sin_verde(im)
    c, f = HOJAS[pieza]; w, h = im.size; figs = []
    for k in range(c * f):
        x, y = k % c, k // c; parte = im.crop((x * w // c, y * h // f, (x + 1) * w // c, (y + 1) * h // f))
        fig = aura_naranja(parte) if (pieza, k) == ("criaturas", 1) else sin_verde(parte, False)
        figs.append(fig.crop(fig.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()))
    cw, ch = max(i.width for i in figs) + 8, max(i.height for i in figs) + 8; hoja = Image.new("RGBA", (cw * c, ch * f))
    for k, i in enumerate(figs):  # las criaturas se apoyan en el suelo; lo demás va centrado
        hoja.paste(i, (k % c * cw + (cw - i.width) // 2, k // c * ch + (ch - 4 - i.height if pieza == "criaturas" else (ch - i.height) // 2)))
    return hoja
def procesar_portada(bandeja):
    r = leer(); e = encargos()["piezas"]; os.makedirs(PORTADA, exist_ok=True); listas = []
    for f in sorted(glob.glob(os.path.join(bandeja, "portada_*.png"))):
        pieza = os.path.basename(f)[8:-4]
        if pieza not in e: print("ignorado", f); continue
        i = ultimo(r, pieza); datos = open(f, "rb").read()
        carpeta = os.path.join(ORIGINALES, "gemini-" + i["fecha"].replace("-", "") + "-portada"); os.makedirs(carpeta, exist_ok=True)
        orig = os.path.join(carpeta, f"{pieza}.png"); k = 2
        while os.path.exists(orig) and open(orig, "rb").read() != datos: orig = os.path.join(carpeta, f"{pieza}-{k}.png"); k += 1
        if not os.path.exists(orig): shutil.copy2(f, orig)
        im = Image.open(f).convert("RGB")
        if e[pieza]["recorte"]: im = recortar(pieza, im)
        im.save(os.path.join(PORTADA, pieza + ".webp"), "WEBP", quality=86, method=6)
        i["estado"] = "lista"
        r.setdefault("portada", {})[pieza] = {"archivo": f"av/portada-img/{pieza}.webp", "tamano": im.size, "transparente": e[pieza]["recorte"], "fecha": i["fecha"], "herramienta": "Gemini / Nano Banana",
            "original": os.path.relpath(orig, ORIGINALES).replace("\\", "/"), "sha256": hashlib.sha256(datos).hexdigest()}
        listas.append(pieza); os.remove(f)
    guardar(r); print("integradas:", listas)

SOBRES = os.path.join(RAIZ, "av", "pantallas-img")
def encargos_sobres(): return json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sobres.json"), encoding="utf-8"))
def sobres():
    r = leer(); e = encargos_sobres()
    print(json.dumps({"fecha": hoy(), "cupo_apartado": min(apartadas(r), MAX_DIA - usados(r)), "faltan": {k: v for k, v in e["piezas"].items() if k not in r.get("sobres", {})}, "estilo": e["estilo"]}, ensure_ascii=False, indent=1))
def intento_sobre(reino):
    exigir_cuenta()
    r = leer(); e = encargos_sobres()["piezas"]; cid = "sobre-" + reino
    if reino not in e: sys.exit("sobre desconocido")
    if apartadas(r) < 1 or usados(r) >= MAX_DIA: print("SIN CUPO: no quedan imágenes apartadas hoy para los sobres"); sys.exit(2)
    if reino in r.get("sobres", {}): sys.exit("ese sobre ya está hecho")
    if any(i["id"] == cid and i["estado"] == "pedida" for i in r["intentos"]): sys.exit("ese sobre ya tiene un intento abierto")
    r["intentos"].append({"fecha": hoy(), "id": cid, "estado": "pedida", "descripcion": e[reino]}); guardar(r)
    print(f"anotada {cid}; usadas hoy {usados(r)}/{MAX_DIA}, apartadas que quedan {apartadas(r)}")
def procesar_sobres(bandeja):
    r = leer(); e = encargos_sobres()["piezas"]; listas = []
    for f in sorted(glob.glob(os.path.join(bandeja, "sobre_*.png"))):
        reino = os.path.basename(f)[6:-4]
        if reino not in e: print("ignorado", f); continue
        i = ultimo(r, "sobre-" + reino); datos = open(f, "rb").read(); im = Image.open(f).convert("RGB")
        if im.height <= im.width or im.width < 600: sys.exit(f"{reino}: tamaño inesperado {im.size}")
        carpeta = os.path.join(ORIGINALES, "gemini-" + i["fecha"].replace("-", "") + "-sobres"); os.makedirs(carpeta, exist_ok=True)
        orig = os.path.join(carpeta, f"{reino}.png"); k = 2
        while os.path.exists(orig) and open(orig, "rb").read() != datos: orig = os.path.join(carpeta, f"{reino}-{k}.png"); k += 1
        if not os.path.exists(orig): shutil.copy2(f, orig)
        ImageOps.fit(im, (384, 510), Image.LANCZOS).save(os.path.join(SOBRES, f"sobre-{reino}.webp"), "WEBP", quality=84, method=6)
        i["estado"] = "lista"
        r.setdefault("sobres", {})[reino] = {"archivo": f"av/pantallas-img/sobre-{reino}.webp", "fecha": i["fecha"], "herramienta": "Gemini / Nano Banana",
            "original": os.path.relpath(orig, ORIGINALES).replace("\\", "/"), "sha256": hashlib.sha256(datos).hexdigest()}
        listas.append(reino); os.remove(f)
    guardar(r); print("integrados:", listas)

def estado():
    r = leer(); C = catalogo(); con = [c for c in C if c["arte"]]; de_hoy = [i for i in r["intentos"] if i["fecha"] == hoy()]
    print(json.dumps({"fecha": hoy(), "imagenes_usadas_hoy": usados(r), "apartadas_para_sobres": apartadas(r), "sobres_hechos": list(r.get("sobres", {})), "maximo_diario": MAX_DIA,
        "hoy": [{k: v for k, v in i.items() if k != "descripcion"} for i in de_hoy], "con_ilustracion": len(con), "a_la_espera_del_catalogo": [c["id"] for c in con if not c["en_juego"]], "pendientes": len(C) - len(con),
        "mejoras_hechas": sum(1 for v in r["cartas"].values() if v["trabajo"] == "mejora"),
        "mejoras_pendientes": [i for i in MEJORAS if str(i) not in r["cartas"]], "muestras_en_aprobacion": EN_APROBACION}, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    cmd, *a = sys.argv[1:] or ["estado"]
    {"siguiente": siguiente, "intento": intento, "anular": lambda i, m: cerrar(i, "anulada", m),
     "rechazar": lambda i, m: cerrar(i, "rechazada", m), "procesar": procesar, "portada": portada, "intento-portada": intento_portada, "procesar-portada": procesar_portada, "sobres": sobres, "intento-sobre": intento_sobre, "procesar-sobres": procesar_sobres, "cuenta": cuenta, "estado": estado}[cmd](*a)
