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

## Etapa siguiente

Los reinos, las barajas, el álbum y las magias están en `docs/ESTUDIO-REINOS.md`. Las cifras de equilibrio de este documento son anteriores a esa etapa.

## Pruebas

- `node --test av/test/*.test.js juego/test/*.test.js`: 310 de 310. Las de esta entrega están en `juego/test/correcciones.test.js` y `juego/test/efectos.test.js`.
- Se retiró una prueba anterior que fijaba el salto en diagonal; la sustituyen las nuevas.
- Portada medida en 360×640, 390×844, 412×915, 1024×768, 1366×650 y 1920×950: nada queda bajo la barra ni cortado.
- No se ejecutaron `navegador.js` ni `portada-navegador.js`: necesitan Playwright, que no está instalado en este PC. La revisión se hizo en el navegador integrado.

## Pendiente

- En un teléfono acostado hay que desplazarse para llegar al botón de duelo.

## Efectos de los monstruos

Los 52 monstruos cuyo texto no tenía código ya funcionan, para el jugador y para la IA. El combate de ambos lados es ahora uno solo (`juego/efectos.js`); antes había dos y varios efectos solo servían al jugador. Hay una prueba por carta y por lado.

Lo opcional («puedes…») abre una ventana para elegir; si no se responde en 20 segundos, no se usa. Los valores que se ven en el tablero ya incluyen estos efectos.

### Cómo se interpretaron los textos que dejaban dudas

| Carta | Interpretación |
|---|---|
| Guerrero de Hielo (10) | Un monstruo destruido no puede quedar congelado: se congela quien lo destruye a él, un turno |
| Espectro del Caos (64) | Copia el efecto del último rival destruido en combate; si es de invocación, se aplica al copiarlo |
| Quimera Infernal (80) | El segundo golpe va a un rival contiguo al atacado |
| Mago de Trueno (89) y Aprendiz de Fuego (112) | El daño extra se suma una vez por magia, no por monstruo |
| Jinete Espectral (93) | «El mismo turno» es el turno propio en que cayó el aliado |
| Rata de Mazmorra (101) | Eliges una magia o trampa; queda en la casilla libre más cercana a donde cayó |
| Bárbaro del Norte (157) | «Ataca primero» significa que gana los empates |
| Druida del Bosque (165) | «Trampa Básica» es una trampa común de las que se activan por cercanía |
| Kobold Explorador (171) | El terreno siempre está a la vista: revela hasta 2 cartas boca abajo a 2 casillas o menos del avatar rival |
| «Adyacente» | Siempre las cuatro casillas ortogonales |

### Errores corregidos de paso

- Tormenta Absoluta lanzada por el jugador solo hacía 500 de daño y no destruía monstruos.
- Zombie Guerrero perdía enseguida el Fantasma Menor que deja al morir, y la casilla de Golem de Barro no quedaba bloqueada.
- Oso Berserker podía sumar dos veces su refuerzo y conservarlo sin límite.
- Golem de Cristal devolvía daño al ser destruido, no al resistir como dice su texto.

### Equilibrio con los efectos activos

100 duelos por dificultad, con la regla de sacrificios nueva y contra el mismo jugador automático: la IA gana el 75 % en Fácil, el 81 % en Normal y el 82 % en Difícil (antes 73, 81 y 82). Turnos: 15,4, 13,1 y 12,3. Sin errores ni duelos trabados.
