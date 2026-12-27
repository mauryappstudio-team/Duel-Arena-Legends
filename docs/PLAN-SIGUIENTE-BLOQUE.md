# Siguiente bloque: historia, mundo, progresión y presentación

Plan de la orden 20261227-933, punto 7. Cada entrega va en su propia rama y PR, sin gastos. Google, solo con la cuenta Maury App Studio.

| # | Entrega | Herramienta | Está lista cuando | Estado |
|---|---|---|---|---|
| 1 | Historia de la campaña: 10 capítulos con comienzo, jefe y desenlace | Código | Cada escena sale una vez, se relee y se guarda | **Hecha en este PR**; Mauricio debe revisar los textos |
| 2 | Mapa del mundo: los cuatro reinos y la ruta entre territorios | Stitch (diseño), Gemini (fondo) | Se lee en 360 px y muestra dónde sigue la aventura | **Hecha**: `docs/MAPA-MUNDO.md` |
| 3 | Progresión: fragmentos del Sello como avance visible | Código | Un fragmento por jefe, sin dar ventaja en el duelo | **Hecha** en la orden 935 (`docs/ORDEN-935.md`); vista en pantalla en la 936 |
| 4 | Campañas: que cada rival use un mazo acorde a su nombre | Código y simulador | Dificultad creciente medida con `simular.js` | **Hecha** en la orden 935: 50 mazos en `juego/campana.js` |
| 5 | Pantallas pendientes: sobres de reino, clasificación, clan y fin de duelo | Stitch y Antigravity | Revisadas en computador y celular | Fin de duelo y clasificación **hechos** (`docs/FIN-DE-DUELO.md`, `docs/CLASIFICACION.md`); faltan sobres de reino y clan |
| 6 | Música: un tema por reino y uno para el jefe final | Flow Music, créditos incluidos | Bucle sin corte, −16 LUFS, menos de 1 MB por tema | Reinos **hechos** (`docs/MUSICA-REINOS.md`), falta escucharlos; pendiente el jefe final |
| 7 | Efectos de sonido por reino y por trampa | Código (`av/sfx.js`) | Se distinguen sin mirar | **Hecha** en la orden 936 (`docs/ORDEN-936.md`): 12 sonidos de reino y 48 de trampa; falta escucharlos |
| 8 | Tráiler | Guion y montaje con imágenes del juego y FFmpeg | 30–45 s, vertical y horizontal, sin publicar | Pendiente. Usar video de Flow/Veo requiere que Mauricio lo autorice en una sesión |

Queda 5 (diseño), 6 (jefe final) y 8 al final, cuando las pantallas ya no cambien.

Las ilustraciones de cartas siguen en su rutina diaria (64 de 200) y no comparten cupo con este bloque.
