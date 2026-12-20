# Demo integrada de revisión — 2026-12-20

Orden `20261220-demo-integrada-claude-code`. Rama `claude/orden-20261220-demo-integrada-claude-code`,
base `claude/audiovisual-realista-local`. **Solo para revisión local: no se fusiona a `main` ni se publica.**

## Qué incluye

| Origen | Estado en esta demo |
|---|---|
| PR #7 (`claude/audiovisual-realista-local`) | Es la base: menú con diseño Stitch, 8 terrenos, 28 ilustraciones realistas (28/200), álbum, constructor, selección de mazos, música Lyria (5 pistas) |
| PR #8 (`antigravity/sfx-v0.2`) | Ya estaba en la base: `av/sfx.js` y su prueba son idénticos byte a byte. Nada que agregar |
| PR #9 (`antigravity/rendimiento-a11y-v0.3`) | Ya fusionado en la base |
| PR #10 (`antigravity/renovacion-pantallas-20261219`) | **Integrado aquí**: campaña, misiones, pase de 50 niveles, ranking y tienda (`av/pantallas.*`) |
| PR #5 (motor experimental) | **No integrado** (requiere aprobación específica) |
| PR #6 (capa v0.1) | Fuera del alcance de la orden (#7–#10); no se integró por separado |

Motor, reglas, estadísticas y catálogo: sin cambios.

## Corrección hecha en la integración

- **Caché sin conexión:** `sw.js` no incluía `av/pantallas.css`, `av/pantallas.js` ni las 4 imágenes de
  `av/pantallas-img/` que llegaron con el PR #10. Sin conexión, esas pantallas quedaban sin estilo ni lógica.
  Se agregaron a `APP_SHELL` y la caché pasó a `dal-shell-v7`. Prueba nueva en
  `av/test/rendimiento-a11y.test.js` que exige que todo script/CSS de `av/` cargado por `index.html` esté en
  `APP_SHELL` (falla con el `sw.js` anterior, pasa con el nuevo).

## Verificación (2026-12-20)

- `node --test av/test/*.test.js`: **29/29**.
- Navegador, escritorio 1024×768 y móvil 375×812: menú, campaña, misiones, pase, ranking, tienda, álbum y
  duelo cargan sin errores de consola de la app; sin desborde horizontal en móvil (`scrollWidth` = 375).
- Partidas completas contra la IA (jugador pasa turnos, la IA juega): PC terminó en 36 turnos, móvil en 24;
  ambas con pantalla de fin, sin excepciones JS.
- Cartas ocultas: hasta 3 piezas boca abajo del rival en tablero; ninguna expone ATK/DEF ni cifras en su texto.
- Tienda: muestra «Pagos desactivados en esta demo»; la vitrina de gemas dice «sin pagos activos».
- Limitaciones de la revisión: el panel de navegador usado no registra service workers («unknown error
  fetching the script»), así que la caché sin conexión se verificó por prueba estática, no en vivo. El audio
  (Lyria/SFX) se verificó por carga de archivos y pruebas; no se escuchó.

Capturas: `pc-*.jpg` y `movil-*.jpg` en esta carpeta.

## Cómo abrirla

**PC** (desde la carpeta del repositorio, en esta rama):

```powershell
python -m http.server 8790 --bind 127.0.0.1
```

y abrir `http://127.0.0.1:8790/`.

**Teléfono en la misma red Wi-Fi de la casa** (no es publicación: solo la ve quien esté en esa red mientras
el comando corre; cerrar con Ctrl+C al terminar):

```powershell
python -m http.server 8790 --bind 0.0.0.0
```

En el teléfono abrir `http://<IP-del-PC>:8790/` (la IP sale con `ipconfig`, «Dirección IPv4»). Windows puede
pedir permiso de firewall para Python: aceptar solo para redes privadas. Por HTTP sin `localhost` el teléfono
no instala la PWA ni usa la caché sin conexión; el juego funciona igual mientras haya conexión al PC.

## Pendiente

- Ilustraciones nuevas (meta 12/día con la cuota incluida de Gemini/Nano Banana): no se generaron en esta
  ejecución. Inventario actual: 28/200.
- Rutina diaria local: no se creó (las tareas programadas solo las configura Mauricio en una sesión).
