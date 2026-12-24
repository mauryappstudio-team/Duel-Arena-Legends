# Correcciones de la prueba de Mauricio (24/12/2026)

Base: versión integrada 915 (PR 23). Rama: `claude/correcciones-prueba-mauricio-20261224`. Sin fusionar ni publicar.

## Qué encontramos

| Observación | Causa |
|---|---|
| Ataque en diagonal | Error confirmado. En su hábitat, un monstruo podía atacar a dos casillas y en diagonal, tanto el del jugador como el de la IA |
| Movimiento en diagonal | El hábitat permitía saltar a la diagonal sin comprobar las casillas intermedias |
| Trampas que no saltaban | Solo se comprobaban al terminar el movimiento |
| Barra inferior sobre los botones | La portada se desplazaba por debajo de la barra |
| Portada pequeña en computador | Todo quedaba en una columna de 520 px |

## Qué cambió

1. **Reglas únicas** en `juego/reglas.js`, usadas por el jugador y la IA. Un paso; hasta dos si el monstruo empieza en su hábitat. Pasos ortogonales, con cada casilla comprobada. Ataque solo a las cuatro contiguas.
2. **Excepciones:** solo las que escribe la carta. Diagonal: Espectro Nocturno (87) y Monje Errante (115, en su hábitat). A distancia: Elfo Arquero (13) y Cóndor de Tormenta (94) al avatar, y Pez Espada (119) a dos casillas. Los disparos de 13 y 94 van en línea recta despejada, para respetar la prohibición de diagonales. Además: 8, 18, 26, 28, 72, 76, 116, 164 y 175.
3. **Trampas paso a paso.** Se comprueban en cada casilla. Si la trampa detiene al monstruo, pierde los pasos restantes. Las propias nunca se activan. Si hay cartas ocultas junto a una ruta doble, el jugador elige por dónde pasar.
4. **Efectos visibles:** insignias con turnos restantes y ATK/DEF perdidos sobre la pieza, y en su ficha.
5. **Ficha completa** al tocar cualquier carta, en cualquier fase. Si no se puede jugar, dice por qué. También sirve en el álbum y para las piezas del tablero.
6. **IA:** mismas reglas y mismos sacrificios. Evita pasar junto a cartas ocultas, avanza cuando va perdiendo y deja guardias si hay una amenaza cerca. No conoce las cartas ocultas.
7. **Portada:** duelistas, tablero, logotipo y eslogan más grandes, y versión de ancho completo en computador.
8. **Efectos corregidos:** Debilitar vence al terminar el turno, Parálisis Leve solo impide moverse, Espíritu del Mar cura, Caballero Lunar suma 300 DEF una sola vez, e Impulso, Viento Favorable e Invocación Masiva funcionan.

## Sacrificios: comprobación de equilibrio

**Decisión de Mauricio (24/12/2026):** la propuesta es la regla predeterminada, para el jugador y la IA. Niveles 1-4: ninguno; 5-6: uno; 7-8: dos; 9-10: tres. La anterior queda como opción en Ajustes → Sacrificios para invocar. En la tabla, «Actual» es la regla anterior.

Simulación de 100 duelos por fila (20 por mazo) contra un jugador automático sencillo:

| Regla | Dificultad | Gana la IA | Turnos | Duelos sin terminar | Turnos en que la IA no podía invocar |
|---|---|---|---|---|---|
| Actual | Fácil | 53 % | 38,6 | 15 | 69 % |
| Actual | Media | 71 % | 18,4 | 1 | 41 % |
| Actual | Difícil | 74 % | 17,4 | 0 | 36 % |
| Propuesta | Fácil | 73 % | 16,2 | 0 | 35 % |
| Propuesta | Media | 81 % | 14,1 | 0 | 20 % |
| Propuesta | Difícil | 82 % | 12,7 | 0 | 18 % |

La propuesta da duelos más cortos y con menos turnos bloqueados, pero la IA gana más. El jugador simulado no juega como una persona, así que estas cifras sirven para comparar reglas, no para predecir partidas reales. Tabla de las 200 cartas: `docs/AUDITORIA-CARTAS.md`.

## Pruebas

- `node --test av/test/*.test.js juego/test/*.test.js`: 189 de 189. Las 32 nuevas están en `juego/test/correcciones.test.js`.
- Se retiró una prueba anterior que fijaba el salto en diagonal; la sustituyen las nuevas.
- Portada medida en 360×640, 390×844, 412×915, 1024×768, 1366×650 y 1920×950: nada queda bajo la barra ni cortado.
- No se ejecutaron `navegador.js` ni `portada-navegador.js`: necesitan Playwright, que no está instalado en este PC. La revisión se hizo en el navegador integrado.

## Pendiente

- 52 monstruos tienen un texto de efecto sin código propio (lista en la auditoría).
- Zombie Guerrero (14): el Fantasma Menor que deja al morir desaparece enseguida. Golem de Barro (86): su casilla no queda bloqueada.
- Varios efectos de monstruo funcionan cuando ataca el jugador, pero no cuando ataca la IA.
- En un teléfono acostado hay que desplazarse para llegar al botón de duelo.
