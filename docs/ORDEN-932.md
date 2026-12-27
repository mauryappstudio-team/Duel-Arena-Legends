# Orden 20261227-932: ataque en hábitat, trampas y portada estable

## Reglas
**Alcance.** Un monstruo que empieza en su hábitat ataca a un enemigo en la 1.ª o la 2.ª casilla. Fuera de él, solo en la 1.ª. Los pasos son ortogonales, pueden doblar y no atraviesan piezas. Vale para monstruos, cartas boca abajo y el avatar.

**Recorrido.** Para atacar a dos casillas, el monstruo avanza a la intermedia y golpea desde ahí.
- Si gana, ocupa la casilla del rival, como en un ataque contiguo.
- Si el rival resiste, queda en la intermedia.
- Conserva el +20 % del hábitat del que salió.

**Trampas.** Se comprueban en cruz junto a la casilla intermedia y junto a la del objetivo, antes del combate y sin que el atacante la ocupe. En diagonal no actúan.

| Efecto de la trampa | Ataque |
| --- | --- |
| Destruye, paraliza, niega, empuja o devuelve a la mano | Anulado; el monstruo pierde su ataque de ese turno |
| Baja el ATK o sube la DEF del defensor | Sigue, con los valores nuevos |
| Quita LP | Sigue, salvo que termine el duelo |

Cada trampa actúa una vez por acción. Una copia creada por Trampa Multiplicada espera a la acción siguiente.

## Decisiones que conviene confirmar
La orden no las detalla:
- Viento Favorable, Impulso, Marea y Grifo Dorado dan pasos de movimiento, no más alcance de ataque.
- Un monstruo que ya se movió, que está frenado o que tiene al lado un Guardián de la Fosa ataca solo a la 1.ª casilla.
- El Escudo de Fuerza se aplica antes que las trampas del objetivo, que no se gastan. Las de la casilla intermedia sí.
- Ninguna carta actual sube la DEF del defensor al activarse. La regla está programada y probada con una trampa de prueba.

## Dónde está
- `juego/reglas.js`, `ataques()`: alcance y rutas.
- `juego/trampas.js`, `rozar()`, `alObjetivo()` y `enAccion()`: trampas del objetivo y una activación por acción.
- `index.html`, `avanzarParaAtacar()` y `anularAtaque()`: comunes al jugador y a la IA.
- `juego/ia.js`: la IA usa el mismo alcance y lo cuenta como amenaza.

## Portada
El temblor venía de las partículas de la portada antigua: seguían creándose debajo de la nueva y hacían aparecer y desaparecer la barra de desplazamiento, lo que cambiaba el ancho. Además, la portada se reconstruía entera al volver al inicio y mostraba los dibujos de respaldo mientras cargaban las imágenes.

Ahora las partículas no se crean bajo la portada nueva, el marco no se desplaza, cada pieza reserva su tamaño desde el principio y solo se redibuja si cambia un dato.

## Pruebas
- `node --test av/test/*.test.js juego/test/*.test.js`: 563 de 563 (73 nuevas en `ataque-habitat.test.js`, con los dos dueños).
- `portada-estable.js`: 30 comprobaciones en cinco tamaños. Con el código anterior fallan 26: el marco cambiaba de tamaño entre 4 y 45 veces en 6 segundos, según la pantalla.
- `ataque-navegador.js`: ataques y trampas tocando el tablero, y un duelo completo, en computador y celular emulado.
- `navegador.js` y `portada-navegador.js`: correctas. En la segunda se corrigió el guardado de ejemplo, que tenía un mazo incompleto y ya fallaba antes.
- Sin probar en un teléfono real.

## Equilibrio
320 duelos simulados en Normal: la IA gana el 48 %. Por reino: Fuego 60, Océano 49, Bosque 46 y Montaña 45 (50 es el equilibrio). Antes estaban entre 47 y 53, así que **Fuego queda por encima con el nuevo alcance**. No se cambiaron cartas: la orden no lo pide.
