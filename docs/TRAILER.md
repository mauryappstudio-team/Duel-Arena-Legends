# Tráiler: borrador del 30/12/2026

43 segundos, 30 cuadros por segundo, en vertical (1080×1920) y horizontal (1920×1080). **Sin publicar.** Los videos no están en el repositorio: se guardan en el PC, en `entregas/trailer/`.

| Segundos | Qué se ve | Texto |
|---|---|---|
| 0–4 | Mapa del mundo, casi a oscuras | Durante siglos, un Sello mantuvo en paz a los reinos / Hoy amaneció roto |
| 4–12 | Kraken, Dragón Ancestral, Ent Centenario y Fenrir | El nombre de cada reino |
| 12–29 | Tablero real del juego | Tu tablero / Invoca a tus criaturas / Domina el terreno / Tiende trampas / Despierta al dragón / Golpe final |
| 29–36 | Cartas ilustradas y mapa | Más de 150 cartas / 10 territorios, 50 duelos |
| 36–43 | Duelistas y logotipo | El mundo es tu tablero / Juego en desarrollo |

## Qué es real y qué está preparado
- El tablero, las piezas, los efectos y los sonidos salen del juego. Las jugadas las resuelve su motor.
- La partida está preparada para mostrar una jugada tras otra: no es un duelo seguido. Va algo más lenta que en el juego y con acercamientos.
- «Más de 150 cartas» son las 158 que se pueden conseguir hoy. No se cuentan las reservadas.
- Las imágenes grandes junto al tablero son las ilustraciones de las cartas; el juego no las muestra así durante el duelo.

## Recursos
Ilustraciones de Gemini / Nano Banana, mapa de Stitch, tema del jefe final de Flow Music y efectos de `av/sfx.js`. No se usó ningún crédito de video.

## Rehacerlo
En una carpeta de trabajo con `web/` (copia del juego, más `trailer.html` y las imágenes en `web/t/`) y los guiones de `scripts/trailer/`: `graba.js` graba el tablero, `audio.js` calcula los efectos y `render.js v|h 0 43 salida.mp4` monta cada formato con el Chrome instalado. `graba.js` usa el puerto 8795 y los demás el 8796.
