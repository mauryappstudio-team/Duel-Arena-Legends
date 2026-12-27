# Pantalla de clasificación

`juego/clasificacion.js` presenta la liga actual, lo que falta para la siguiente (en puntos y en victorias con tu dificultad), lo que abre cada liga y los puntos por duelo. No cambia puntos, ligas ni requisitos.

- Zonas, territorios y cartas avanzadas se leen del motor; una prueba comprueba que coinciden, igual que la tabla de puntos.
- Explica lo que antes no se decía: el empate suma 10, cuenta la dificultad más baja usada en el duelo y al bajar de liga se cierran sus zonas y territorios.
- Avisa que es personal: se guarda en el dispositivo y no compara con otros jugadores.

Pruebas: `juego/test/clasificacion.test.js` (5). Revisada a 360×740, 800×360 y 1366×768 en navegador; no en un teléfono físico.
