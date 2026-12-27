# Orden 20261227-938: historial de combate y ataque al avatar desde el hábitat

Base: PR 32 (`06cd6c0`, versión 0.9.5).

## 1. Historial
`juego/historial.js`. Registra cada duelo una sola vez, con el mismo código para el jugador y la IA. No cambia reglas y la IA no lo lee.

- **Dónde se ve:** botón 📜 junto a los avisos del duelo y botón «Historial» en el fin de duelo, que además dice cuál fue el golpe final.
- **Qué guarda:** turno, número de suceso, quién, carta, casillas, condición, ATK y DEF por partes, cálculo, daño bruto y aplicado, LP antes y después, tipo de daño, curación, cadena de sucesos y causa final.
- **Vistas:** «Daño y LP» (los cambios de LP y lo que los causó) y «Todo».
- **Cuántos:** los últimos 10 duelos, en el dispositivo. Un duelo abandonado queda como «sin terminar».
- **Exportar:** copiar o guardar texto, o guardar JSON. No incluye el nombre del jugador, su colección ni datos del equipo.
- **Cartas ocultas:** durante el duelo, las del rival salen como «Carta oculta», también al exportar. Se nombran al terminar. Los datos completos están en el almacenamiento del navegador: quien lo abra con herramientas de desarrollo podría verlos.

## 2. Auditoría de daño
**Cómo.** Antes, 16 líneas de cuatro archivos escribían LP directamente. Ahora solo lo hace `ponerLP`, en `juego/trampas.js`, y una prueba impide agregar otra. Si los LP cambiaran por fuera, el historial mostraría «sin fuente».

**Resultado.** No apareció daño duplicado ni sin fuente en 216 duelos simulados: los sucesos suman exactamente los LP finales. En 96 de ellos, con las mismas semillas que la 0.9.5, ganador, turnos, invocaciones y trampas coinciden.

**Dos efectos no cumplían su carta y se corrigieron:**

| Carta | Decía | Hacía |
| --- | --- | --- |
| Titán Solar | 200 de daño a cada monstruo rival | Quitaba 200 LP aunque no hubiera ninguno |
| Espejo de Daño | Devuelve el próximo daño | Ignoraba veneno, Rey Lich, Lich Menor, Titán Solar y Bomba Mágica |

**La derrota de Mauricio no se puede reconstruir:** la 0.9.5 no guardaba registro. Estas fuentes pueden quitar 1.400 LP o más de una vez con las reglas actuales:

- **Golpe directo al avatar.** Aplica todo el ATK, sin defensa que lo reduzca. Un Guerrero Común (1.200) en su hábitat quita 1.440, incluso a dos casillas y doblando una esquina. Hay una prueba con ese caso: rival encerrado por dos monstruos de 3.000.
- **Catapulta de Luz.** La mitad del ATK de un monstruo propio, desde cualquier lugar y sin perderlo. En 80 duelos simulados llegó a 1.475.
- **Lluvia de Flechas.** Resta LP por cada monstruo alcanzado: hasta 1.500 con cinco.

Son candidatas a revisar. **No se cambió ningún valor:** falta saber si aparecen en partidas reales, y para eso sirve el historial.

## 3. Ataque al avatar
**Qué falló en la 0.9.5.** La regla ya permitía los dos pasos. Un caso sí se reprodujo en celular emulado: con el avatar en esquina y una carta oculta junto a una de las rutas, el juego pedía elegir camino con un aviso pequeño, y tocar otra vez al avatar cancelaba el ataque. Es la explicación más probable, no confirmada: no sabemos la posición exacta de esa partida.

**Ahora** el avatar sigue marcado en rojo y tocarlo otra vez ataca por la ruta con menos cartas ocultas. También se puede elegir la casilla.

**Hábitat.** `inHabitat` usa ahora la definición de `juego/reglas.js`. Las dos coincidían en las 224 cartas, así que esa no era la causa.

**Excepciones que se mantienen:** Caballero Oscuro no ataca al avatar, Escudero Fiel lo protege, y Centinela de Hierro y Guardián de la Fosa cortan el paso.

## Pruebas
- `node --test juego/test/*.test.js av/test/*.test.js`: 716 de 716 (43 nuevas en `historial.test.js`).
- `historial-navegador.js`: Chrome a 1366×768, 360×740 y 800×360. `TAM=celular` prueba uno solo.
- `simular.js` comprueba ahora el historial de cada duelo; con `DETALLE=1` resume el daño por origen.
- Sin probar en un teléfono real.
