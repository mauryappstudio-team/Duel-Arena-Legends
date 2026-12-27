# Orden 20261227-933: fin del duelo, alcance de cartas, equilibrio e historia

## 1. Una trampa que deja LP en 0 termina el duelo
Las pruebas nuevas, corridas contra el código anterior, mostraron que el combate ya se cancelaba, pero había cuatro fallos alrededor. Todos corregidos, igual para jugador e IA:

- **Curarse desde 0 LP.** Con Contragolpe, el Murciélago Vampiro podía revivir a su dueño, y el Ent Centenario al suyo. También pasaba con veneno mortal y la Dríada o el Espíritu del Mar. Ahora 0 LP es definitivo.
- **Contragolpe después del final.** Un golpe que ya había ganado el duelo activaba la trampa y podía cambiar al ganador.
- **Combates tras el final.** Una llamada de ataque posterior al fin del duelo ya no hace nada.
- **Fin de mazo.** Su aviso, con 1,5 s de retraso, podía cerrar el duelo siguiente.

## 2. Alcance de las cartas especiales
La lista está en `juego/reglas.js`, `CLASES`.

| Clase | Cartas | Ataque |
|---|---|---|
| Amplían el ataque | Pez Espada; Elfo Arquero y Cóndor de Tormenta | Pez Espada: monstruo visible a dos casillas en línea. Los otros: el avatar, en línea despejada |
| Solo movimiento | Grifo Dorado, Elemental de Viento, Espectro Nocturno, Monje Errante, Fantasma Menor, Cuervos Oscuros, Pegaso Negro, Jinete Espectral, Pixie Traviesa; Viento Favorable, Impulso y Marea Alta | El normal |
| Actúan más de una vez | Bestia Salvaje, Duende Veloz, Caballero Oscuro | El normal; tras moverse, una casilla |
| Limitan al rival | Centinela de Hierro, Tortuga Arcana, Guardián de la Fosa, Escudero Fiel | — |

El Dragón Marino no es una excepción: sus dos casillas en océano son las de cualquier monstruo en su hábitat, así que ahí también ataca a dos.

## 3. Equilibrio entre reinos
**Causa.** Con más duelos, el problema principal no era Fuego sino Océano, que perdía contra los tres. La medición de la orden 932 tenía 320 duelos, con unos 5 puntos de error por reino.

**Cambio.** Solo mazos iniciales; ninguna carta cambió de estadísticas ni de efecto.

| Reino | Sale | Entra |
|---|---|---|
| Océano | Trampa de Lodo, Parálisis Leve (pasan a las 10 de reserva) | Red de Caza, segundo Rayo Certero |
| Fuego | Alarma, Bola de Fuego (pasan a la reserva) | Bomba Mágica, Golpe Directo |
| Bosque | Golpe Directo | Rayo Certero |

En la reserva dejan su lugar Red de Caza y Suelo Resbaladizo (Océano), y Bomba Mágica y Emboscada (Fuego).

**Resultado, en % de victorias.** 3.600 duelos antes y 3.600 después: tres combinaciones de dificultad, dos semillas y ambos lados. Son semillas distintas de las usadas para elegir los cambios. El error es de unos 1,2 puntos por reino y 2 por enfrentamiento.

| Reino | Antes | Después |
|---|---|---|
| Océano | 41,8 | 52,2 |
| Fuego | 54,2 | 50,1 |
| Bosque | 50,6 | 48,7 |
| Montaña | 53,5 | 49,1 |

| Enfrentamiento (gana el primero) | Antes | Después |
|---|---|---|
| Océano–Fuego | 41,7 | 50,3 |
| Océano–Bosque | 39,8 | 51,5 |
| Océano–Montaña | 43,8 | 54,7 |
| Fuego–Bosque | 53,0 | 49,0 |
| Fuego–Montaña | 51,2 | 51,7 |
| Bosque–Montaña | 44,5 | 46,5 |

Por dificultad, los reinos quedan entre 47,7 y 54,2. Los dos lados los juega la misma lógica automática: mide mazos, no personas. Las partidas guardadas conservan su mazo; el cambio llega a quien elige reino de nuevo y a los rivales.

Repetir: `node juego/test/equilibrio.js 150 medium hard 300000,400000` (y `medium medium`, `hard hard`).

## 4. Portada
`portada-estable.js`: 30 de 30 en cinco tamaños de computador y celular emulado, 0 saltos. Sin probar en un teléfono real.

El servidor de Python rechazó conexiones con las cinco páginas a la vez y provocó fallas falsas; se repitió con uno de Node.

## 5. Historia de la campaña
Primera entrega de `docs/PLAN-SIGUIENTE-BLOQUE.md`: diez capítulos con comienzo, escena antes del jefe y desenlace (`juego/historia.js`). Cada escena sale una vez, se puede releer y se guarda. No cambia reglas ni recompensas.

## Ilustraciones
No había nuevas: las 64 de `claude/ilustraciones-diarias` (PR 21) ya estaban integradas. La rutina diaria sigue activa.

## Pruebas
631 de 631 automáticas (68 nuevas). En Chrome, computador y celular emulado: ataques y trampas, un duelo completo en cada tamaño, portada e historia.
