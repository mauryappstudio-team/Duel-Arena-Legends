# Pantalla de fin de duelo

`juego/fin.js` compara el estado de antes y después de `endGame()` y muestra solo lo que cambió. No reparte premios ni cambia reglas, puntos o recompensas.

- **Resumen:** resultado, motivo, rival, turnos y LP de los dos.
- **Ganado:** cartas (con su ficha al tocarlas), monedas, gemas, XP del pase, fragmento del Sello y misiones cumplidas.
- **Liga:** puntos ganados o perdidos de verdad, avance y lo que falta para la siguiente.
- **Botones:** duelo rápido → Revancha, Cambiar mazo, Inicio. Campaña → Siguiente nivel al ganar, Intentar de nuevo al perder, Ver el desenlace tras un jefe.

**Error corregido:** en campaña, «Revancha» abría un duelo rápido en vez de repetir el nivel.

Pruebas: `juego/test/fin.test.js` (10). Revisada a 360×660, 390×760, 800×360 y 1366×700 en navegador; no en un teléfono físico.
