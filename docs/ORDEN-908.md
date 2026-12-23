# Orden 20261223-908-claude-code — estructura de la portada oficial

Base: PR #20. Sin fusionar, sin publicar, sin gastos, sin ilustraciones nuevas.
Referencia: `portada-oficial-aprobada.png` (SHA-256 `758693c9…ce9ae2`, comprobado).

## Qué cambió

- Banner de temporada encima del botón principal. Ya no muestra la ilustración del dragón.
- Botón «DUELO RÁPIDO VS IA»: empieza un duelo con el mazo y la dificultad guardados. Sin mazo, lleva a elegir uno. La pantalla Batalla sigue en la barra inferior.
- Ocho accesos, en el orden de la referencia. El aviso «!» de Misiones aparece solo si hay algo pendiente.
- Barra inferior con casillas y el acceso activo en azul.
- Todo cabe sin desplazar en 360×640, 390×844, 412×915 y 1024×768.
- Las reglas del duelo no cambian. El tablero sigue en 7×7.

## Lugares para las 11 piezas

Cada pieza de `scripts/ilustraciones/portada.json` (rama `claude/ilustraciones-diarias`) tiene su lugar. Para activar una:

1. Dejar el archivo en `av/portada-img/<pieza>.webp`, como lo guarda la rutina.
2. Agregar su id a `PIEZAS_LISTAS` en `av/portada.js`.
3. Agregar `'./av/portada-img/<pieza>.webp'` a `sw.js` y subir el número de `CACHE_NAME`.

Si el archivo no carga, se conserva lo que había. Las hojas se dividen en celdas iguales: si la rutina recorta los
bordes de una hoja, puede hacer falta ajustar la posición de algún icono.

**Atención:** los encargos de `caballero` y `hechicera` describen personajes con cartas en la mano. Activarlos equivale
a elegir cartas en vez de celulares, y esa decisión es de Mauricio. Ninguna pieza se activa sola.

## Diferencias que siguen respecto de la referencia

| Elemento | Referencia oficial | Portada actual | Qué falta |
|---|---|---|---|
| Duelistas | Caballero de capa roja y hechicera de capucha violeta, ilustrados | Los SVG provisionales de la orden 904, con celulares | Piezas `caballero` y `hechicera`, y la decisión de Mauricio: cartas o celulares |
| Fondo | Castillo y cascadas a la izquierda, volcán a la derecha, rayo central | Degradado azul | Pieza `fondo` |
| Logotipo | Metálico, con gema y alas | Texto dorado | Pieza `logotipo` |
| Criaturas | Lobo de hielo y gólem de lava sobre el tablero | Cuatro cartas de pie | Pieza `criaturas` |
| Tablero | Menos de 7 columnas, sobre un muro de piedra | 7×7 con ocho territorios | Nada en columnas: se mantiene 7×7 por orden. El muro no tiene pieza encargada |
| Marco de temporada | Marco dorado con dos dragones | Panel rojo con borde dorado | Pieza `marco-temporada` |
| Puntos bajo el banner | Cinco puntos de carrusel | No están | Hay una sola temporada; no se muestran puntos sin función |
| Estandartes | León azul y dragón rojo | No se ven | Pieza `estandartes` |
| Botón principal | Hexágono de oro, texto claro | Rectángulo dorado, texto oscuro | Pieza `boton-y-barra` |
| Iconos de los accesos | Ocho iconos con volumen | Iconos de línea que ya existían; «Crear mazo» y «Mi álbum» comparten uno | Piezas `iconos-1` e `iconos-2` |
| Barra inferior | Marco dorado ornamentado e iconos con volumen | Borde dorado liso, iconos de línea | Piezas `boton-y-barra` e `iconos-3` |
| Perfil | Retrato ilustrado, «Nivel 18» y barra de progreso | Avatar SVG y rango de liga | El juego no tiene nivel de jugador, y no hay retrato entre las 11 piezas |
| Botones «+» | Junto a monedas y diamantes | Iguales, salvo en pantallas de 380 px o menos, donde se ocultan para que se lea el nombre | — |

## Pruebas

```
node --test av/test/*.test.js juego/test/*.test.js      # 58 pruebas
python3 -m http.server 8790 --bind 127.0.0.1
node juego/test/portada-navegador.js docs/capturas/908  # requiere Playwright; recrea las capturas
```

Capturas en `docs/capturas/908/`, tomadas en Chromium, no en un teléfono físico. En `05-lugares-de-las-piezas.jpg`
los rectángulos de color solo miden los lugares: no forman parte del juego.
