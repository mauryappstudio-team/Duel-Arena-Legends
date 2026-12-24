# Primera etapa: cuatro reinos, disponibilidad y barajas

Informe del 24/12/2026. Los datos salen del código (`node juego/test/inventario.js`). Tabla completa de las 200 cartas: `INVENTARIO-MAESTRO.md` y, con todas las columnas, `inventario-cartas.csv`.

## 1. El catálogo

Las cifras de la auditoría eran correctas: 200 cartas, 113 monstruos, 43 magias y 44 trampas.

|  | Monstruos | Magias | Trampas | Total |
|---|---|---|---|---|
| Lanzamiento | 63 | 33 | 38 | 134 |
| Progresión | 0 | 10 | 6 | 16 |
| Reservada | 50 | 0 | 0 | 50 |

Las reservadas son los 50 monstruos de Oscuridad (25), Tierra (13) y Pradera (12). Conservan su efecto y su ilustración. Al poner `activo: true` en su hábitat (`juego/reinos.js`) entran solas en sobres y recompensas, y su terreno en los tableros. Quien ya tenga alguna la conserva y puede usarla.

## 2. Cartas de cada reino

**Imperio del Océano**

Monstruos: Tortuga Arcana, Hidra Abismal, Kraken Primordial, Leviatán Eterno, Espíritu del Mar, Sirena Encantadora, Guerrero del Océano, Pez Eléctrico, Tritón Joven, Pez Espada, Dragón Marino, Medusa Glacial, Golem de Sal, Cangrejo Blindado.

Magias y trampas afines: Teletransporte, Debilitar, Prisión de Hielo, Emboscada, Trampa de Lodo, Cambio de Terreno, Impulso, Parálisis Leve, Red de Caza, Bache del Camino, Suelo Resbaladizo, Torbellino, Pozo Sin Fondo, Interrupción.

**Imperio del Fuego**

Monstruos: Dragón Ancestral, Demonio Llameante, Dragón Tormenta, Gólem de Fuego, Dragón de Obsidiana, Wyvern de Lava, Quimera Infernal, Dragón Joven, Aprendiz de Fuego, Minero de Obsidiana, Coloso de Magma, Lagarto de Fuego.

Magias y trampas afines: Trueno Devastador, Catapulta de Luz, Catapulta Mágica, Bola de Fuego, Doble Fuerza, Lluvia de Flechas, Golpe Directo, Alarma, Bomba Mágica, Caída de Roca, Tormenta de Arena, Rayo Certero, Chispa Mágica, Explosión en Cadena, Alarma Doble, Poción de Fuerza, Grito de Guerra.

**Guardianes del Bosque**

Monstruos: Bestia Salvaje, Elfo Arquero, Serpiente Venenosa, Duende Veloz, Mantis Cazadora, Araña Tejedora, Oso Berserker, Dríada del Bosque, Guerrera Amazona, Eslime Venenoso, Hobgoblin, Sapo Venenoso, Druida del Bosque, Señor de los Lobos, Pixie Traviesa.

Magias y trampas afines: Curación, Poción Menor, Agujas Venenosas, Trampa Básica, Invocación Masiva, Curación Mayor, Elixir Menor, Campo Minado, Cactus Trampa, Viento Favorable, Trampa Multiplicada, Barrera de Luz, Trampa Espejo, Nube Tóxica.

**Guardianes de la Montaña**

Monstruos: Fénix Eterno, Hechicero Arcano, Guerrero de Hielo, Mago del Hielo, Grifo Dorado, Mago Aprendiz, Arcángel Caído, Elemental de Viento, Dragón de Hielo, Oráculo Ancestral, Troll de Montaña, Mago de Trueno, Cóndor de Tormenta, Monje Errante, Perro de las Nieves, Bárbaro del Norte, Fenrir Lobo Blanco, Pegaso Negro, Titán de Hielo, Soldado de Hielo, Cantor del Viento, Oso Polar.

Magias y trampas afines: Escudo Arcano, Fosa sin Fondo, Terremoto, Señuelo, Barrera de Energía, Escudo de Fuerza, Inversión de Fuerza, Espejo de Daño, Cristalización, Cadenas del Abismo, Escudo de Espinas, Tormenta de Hielo.

## 3. Magias y trampas

Se clasificaron por lo que hace su código. **Ninguna de las 87 mira el hábitat ni la clase de un monstruo, así que hoy no hay cartas especializadas.** La afinidad de la sección anterior solo indica a qué reino le resultan más útiles.

- **Universales (72):** Tormenta Absoluta, Trueno Devastador, Escudo Arcano, Catapulta de Luz, Catapulta Mágica, Bola de Fuego, Curación, Oscuridad Total, Lluvia de Flechas, Golpe Directo, Poción Menor, Trampa Revelada, Robacarta, Debilitar, Trampa Divina, Contragolpe, Fosa sin Fondo, Espejo Mágico, Prisión de Hielo, Alarma, Agujas Venenosas, Barrera Arcana, Terremoto, Bomba Mágica, Trampa Básica, Emboscada, Caída de Roca, Señuelo, Trampa de Lodo, Apocalipsis, Intercambio Divino, Portal Dimensional, Tormenta de Arena, Barrera de Energía, Rayo Certero, Curación Mayor, Escudo de Fuerza, Multiplicar, Drenaje de Mana, Chispa Mágica, Elixir Menor, Golpe de Suerte, Señal de Alerta, Parálisis Leve, Juicio Final, Bucle Temporal, Inversión de Fuerza, Vórtice de Sombras, Red de Caza, Explosión en Cadena, Espejo de Daño, Trampa Gravitacional, Alarma Doble, Cactus Trampa, Bache del Camino, Niebla Espesa, Trampa Falsa, Suelo Resbaladizo, Torbellino, Pacto de Sangre, Cristalización, Trampa Maestra, Cadenas del Abismo, Escudo de Espinas, Barrera de Luz, Tormenta de Hielo, Grito de Guerra, Trampa Espejo, Pozo Sin Fondo, Nube Tóxica, Interrupción, Pacto con el Diablo.
- **De combinación (15):** Resurrección Mayor, Teletransporte, Doble Fuerza, Libro de la Vida, Robo de Poder, Invocación Masiva, Cambio de Terreno, Impulso, Campo Minado, Viento Favorable, Poción de Fuerza, Espejo del Alma, Colapso del Campo, Trampa Multiplicada, Eco Mágico.
- **Especializadas (0):** hay que crearlas. Propuesta en la sección 7.

## 4. Cartas demasiado poderosas

Quedan fuera de las barajas iniciales y de los sobres corrientes. Se abren gratis al llegar a Oro I; antes solo salen en sobres premium.

| Carta | Motivo |
|---|---|
| Tormenta Absoluta | Limpia el campo rival y suma 500 de daño por monstruo; sin coste. |
| Resurrección Mayor | Devuelve el mejor monstruo sin sacrificios. |
| Trueno Devastador | Un cuarto de los puntos de vida por una carta, sin respuesta. |
| Catapulta Mágica | Destruye al mejor rival y además daña; sin coste. |
| Oscuridad Total | El rival pierde un turno de invocación; dos seguidas bloquean el duelo. |
| Trampa Divina | Niega y destruye a cualquiera. |
| Contragolpe | Devuelve todo el daño del combate. |
| Apocalipsis | La mitad de los puntos de vida en una carta. |
| Libro de la Vida | Hasta tres monstruos sin sacrificio. |
| Intercambio Divino | Da la vuelta a un duelo casi perdido. |
| Portal Dimensional | Anula todos los sacrificios hechos. |
| Juicio Final | Limpia el campo desde tres monstruos. |
| Bucle Temporal | Anula y quita 500 puntos. |
| Pacto de Sangre | Destruye al mejor rival por 1000 puntos propios. |
| Trampa Maestra | Un turno entero sin magias ni trampas rivales. |
| Pacto con el Diablo | Limpia el campo; condición muy difícil (rival con menos de 500). |

## 5. Cartas que requieren ajustes

No se cambió ninguna estadística.

| Carta | Disponibilidad | Qué pasa |
|---|---|---|
| Guerrero Común | Reservada | Básica sin ventaja: Hobgoblin tiene igual o más ATK y además efecto. |
| Arcángel Caído | Lanzamiento | +300 a todos los aliados, sin límite de copias en campo. |
| Dragón de Obsidiana | Lanzamiento | Hace daño directo ignorando la DEF, con 3500 de ATK. |
| Caballero del Alba | Reservada | Ataca con 3800 en el primer turno. Revisar antes de abrir Pradera. |
| Arquero de Pradera | Reservada | Básica sin ventaja: Lobo de la Estepa y Hobgoblin tienen igual o más ATK y además efecto. |
| Esqueleto Arquero | Reservada | Básica sin ventaja: Lobo de la Estepa y Duende Veloz tienen igual o más ATK y además efecto. |
| Perro de las Nieves | Lanzamiento | Básica sin ventaja: Hobgoblin tiene igual o más ATK y además efecto. |
| Multiplicar | Lanzamiento | Dos cartas por una, sin coste: siempre conviene. |
| Bárbaro del Norte | Lanzamiento | El mayor ATK sin sacrificio y gana los empates. |
| Fenrir Lobo Blanco | Lanzamiento | Su efecto pide casillas de hielo y los tableros actuales no tienen: no llega a usarse. |
| Señor de los Lobos | Lanzamiento | Invoca un Lobo de la Estepa, de un hábitat reservado: vale como ficha. |
| Soldado de Hielo | Lanzamiento | Básica sin ventaja: Cantor del Viento tiene igual o más ATK y además efecto. |
| Murciélago de Cueva | Reservada | Básica sin ventaja: Gnomo Explorador y Pez Eléctrico tienen igual o más ATK y además efecto. |

Para las básicas propongo subir su ATK entre 100 y 200, de modo que la fuerza compense no tener efecto. Para Fenrir, que cuente casillas de montaña en lugar de hielo.

## 6. Cartas faltantes

Con 25 monstruos distintos por reino y esta curva de referencia: niveles 1 a 9 = 2, 4, 4, 5, 3, 3, 2, 1, 1.

| Reino | N1 | N2 | N3 | N4 | N5 | N6 | N7 | N8 | N9 | Faltan | Sobran | Diferencia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Imperio del Océano | 1 (**faltan 1**) | 1 (**faltan 3**) | 3 (**faltan 1**) | 3 (**faltan 2**) | 2 (**faltan 1**) | 1 (**faltan 2**) | 0 (**faltan 2**) | 0 (**faltan 1**) | 3 | 13 | 2 | 11 |
| Imperio del Fuego | 0 (**faltan 2**) | 2 (**faltan 2**) | 1 (**faltan 3**) | 1 (**faltan 4**) | 1 (**faltan 2**) | 2 (**faltan 1**) | 3 | 1 | 1 | 14 | 1 | 13 |
| Guardianes del Bosque | 3 | 2 (**faltan 2**) | 0 (**faltan 4**) | 4 (**faltan 1**) | 3 | 1 (**faltan 2**) | 2 | 0 (**faltan 1**) | 0 (**faltan 1**) | 11 | 1 | 10 |
| Guardianes de la Montaña | 0 (**faltan 2**) | 4 | 2 (**faltan 2**) | 6 | 1 (**faltan 2**) | 4 | 3 | 2 | 0 (**faltan 1**) | 7 | 4 | 3 |

En total faltan 45 y sobran 8 en niveles ya cubiertos: la diferencia es 37, tu estimación. **No hacen falta los 37 para lanzar.** Las cuatro barajas ya funcionan con cartas existentes; lo que falta es variedad, sobre todo en los niveles bajos de Fuego y Bosque.

## 7. Primer lote propuesto: 23 cartas

Es una propuesta: ninguna está creada. Cubre primero los huecos que hoy obligan a repetir copias.

| Reino | Carta | Nivel | ATK/DEF | Efecto |
|---|---|---|---|---|
| Océano | Recluta de Coral | 2 | 1250/900 | Básica |
| Océano | Raya Centinela | 2 | 950/1150 | En océano, +200 DEF cuando la atacan |
| Océano | Arponero Abisal | 4 | 1750/1200 | El monstruo que ataca no puede moverse el turno siguiente |
| Océano | Guardián de la Fosa | 7 | 2300/2200 | Los rivales contiguos se mueven un paso como máximo |
| Fuego | Chispa Errante | 1 | 850/500 | Básica |
| Fuego | Salamandra de Ceniza | 3 | 1400/900 | Al destruir un monstruo, el rival pierde 150 LP |
| Fuego | Forjador de Brasas | 3 | 1350/1200 | Básica |
| Fuego | Jinete de Magma | 4 | 1850/1000 | Básica |
| Fuego | Sacerdotisa de la Llama | 4 | 1400/1400 | Tus magias de daño te devuelven 100 LP |
| Bosque | Ciervo de Musgo | 3 | 1200/1300 | En bosque, tus monstruos contiguos ganan 100 DEF |
| Bosque | Cazadora de Zarzas | 3 | 1450/1000 | Básica |
| Bosque | Guardabosques | 3 | 1250/1200 | +150 ATK con otro monstruo de Bosque contiguo |
| Bosque | Ent Centenario | 6 | 1800/2400 | Al resistir un ataque, recuperas 100 LP |
| Montaña | Cabra de Risco | 1 | 750/800 | Básica |
| Montaña | Vigía de la Cumbre | 3 | 1200/1400 | En montaña no puede ser desplazado |
| Océano | Marea Alta (magia) |  |  | Tus monstruos de Océano ganan un paso este turno |
| Océano | Remolino Oculto (trampa) |  |  | Congela un turno; dos si está sobre océano |
| Fuego | Furia Volcánica (magia) |  |  | Tus monstruos de Volcán ganan 300 ATK este turno |
| Fuego | Géiser de Lava (trampa) |  |  | 200 de daño; 400 si está sobre volcán |
| Bosque | Savia Vital (magia) |  |  | Recuperas 150 LP por cada monstruo de Bosque aliado, hasta 600 |
| Bosque | Raíces Vivas (trampa) |  |  | Inmoviliza un turno; dos si está sobre bosque |
| Montaña | Bastión de Roca (magia) |  |  | Tus monstruos de Montaña boca arriba ganan 200 ATK y 200 DEF este turno |
| Montaña | Alud (trampa) |  |  | El monstruo pierde 300 ATK; si está sobre montaña, también retrocede |

## 8. Las cuatro barajas iniciales

Cada una da 50 cartas: un mazo de 40 (17 monstruos sin sacrificio, 6 de uno y 3 de dos; 8 magias y 6 trampas) y 10 para personalizar. No llevan legendarias ni cartas avanzadas: en lugar del monstruo de nivel 9 o 10 hay uno más de nivel bajo, para poder invocar desde el principio. La mano inicial trae siempre dos monstruos sin sacrificio, para los dos jugadores.

**Imperio del Océano** · Control y movilidad · 18 de 26 monstruos son de su hábitat

Mazo: Tritón Joven ×2, Tortuga Arcana, Pez Espada ×3, Elfo Arquero, Grifo Dorado, Sirena Encantadora ×2, Guerrero del Océano ×3, Cóndor de Tormenta, Bárbaro del Norte, Golem de Sal ×2, Dragón Marino ×2, Medusa Glacial ×2, Guerrero de Hielo, Espíritu del Mar, Bestia Salvaje, Dragón de Hielo, Troll de Montaña, Bola de Fuego, Curación, Lluvia de Flechas, Robacarta, Debilitar, Rayo Certero, Cambio de Terreno, Parálisis Leve, Prisión de Hielo, Emboscada, Caída de Roca, Trampa de Lodo, Bache del Camino, Barrera de Luz.

Para personalizar: Pez Eléctrico ×2, Tritón Joven, Cangrejo Blindado, Elemental de Viento, Espíritu del Mar, Teletransporte, Torbellino, Red de Caza, Suelo Resbaladizo.

**Imperio del Fuego** · Ofensiva y daño adicional · 20 de 26 monstruos son de su hábitat

Mazo: Duende Veloz, Hobgoblin, Aprendiz de Fuego ×3, Perro de las Nieves, Soldado de Hielo, Lagarto de Fuego ×3, Monje Errante, Minero de Obsidiana ×3, Dragón Joven ×3, Gólem de Fuego ×2, Oso Berserker, Demonio Llameante, Wyvern de Lava ×2, Dragón Tormenta, Quimera Infernal, Coloso de Magma, Bola de Fuego, Doble Fuerza, Lluvia de Flechas, Poción Menor, Robacarta, Debilitar, Chispa Mágica, Poción de Fuerza, Alarma, Caída de Roca, Explosión en Cadena, Alarma Doble, Grito de Guerra, Nube Tóxica.

Para personalizar: Mago Aprendiz, Elfo Arquero, Serpiente Venenosa, Cóndor de Tormenta, Gólem de Fuego, Demonio Llameante, Catapulta de Luz, Rayo Certero, Bomba Mágica, Emboscada.

**Guardianes del Bosque** · Recuperación y cooperación · 24 de 26 monstruos son de su hábitat

Mazo: Eslime Venenoso, Sapo Venenoso ×2, Pixie Traviesa, Duende Veloz ×2, Hobgoblin ×2, Monje Errante, Elfo Arquero ×2, Serpiente Venenosa ×2, Araña Tejedora ×2, Dríada del Bosque ×2, Oso Berserker ×2, Guerrera Amazona ×2, Druida del Bosque, Señor de los Lobos, Bestia Salvaje, Mantis Cazadora, Troll de Montaña, Catapulta de Luz, Curación, Golpe Directo, Poción Menor, Robacarta, Curación Mayor, Escudo de Fuerza, Poción de Fuerza, Agujas Venenosas, Trampa Básica, Emboscada, Cactus Trampa, Barrera de Luz, Nube Tóxica.

Para personalizar: Eslime Venenoso, Pixie Traviesa, Oso Polar, Grifo Dorado, Guerrero del Océano, Druida del Bosque, Elixir Menor, Viento Favorable, Caída de Roca, Trampa Espejo.

**Guardianes de la Montaña** · Resistencia y control · 24 de 26 monstruos son de su hábitat

Mazo: Tritón Joven, Perro de las Nieves ×2, Soldado de Hielo ×2, Cantor del Viento ×2, Tortuga Arcana, Monje Errante ×2, Oso Polar ×2, Grifo Dorado, Mago de Trueno, Cóndor de Tormenta, Bárbaro del Norte ×2, Mago del Hielo, Hechicero Arcano, Guerrero de Hielo, Elemental de Viento ×2, Oráculo Ancestral, Dragón de Hielo, Troll de Montaña, Titán de Hielo, Escudo Arcano, Catapulta de Luz, Curación, Golpe Directo, Robacarta, Debilitar, Escudo de Fuerza, Parálisis Leve, Terremoto, Señuelo, Trampa de Lodo, Inversión de Fuerza, Barrera de Luz, Tormenta de Hielo.

Para personalizar: Mago Aprendiz, Grifo Dorado, Araña Tejedora, Sirena Encantadora, Mago de Trueno, Pegaso Negro, Barrera de Energía, Cristalización, Trampa Básica, Caída de Roca.

### Equilibrio

384 duelos completos entre reinos, en Normal, con la IA en un lado y un jugador automático en el otro. «Fuerza» es la media de victorias de esa baraja en los dos lados; 50 es el equilibrio.

| Reino | Fuerza |
|---|---|
| Imperio del Océano | 46 |
| Imperio del Fuego | 54 |
| Guardianes del Bosque | 45 |
| Guardianes de la Montaña | 54 |

El margen de error es de unos 5 puntos por reino. Miden barajas contra un rival automático, no contra personas.

### Dificultad

| Dificultad | Victorias de la IA | Duelos |
|---|---|---|
| Fácil | 38 % | 192 |
| Normal | 51 % | 384 |
| Difícil | 60 % | 192 |

Antes, Normal y Difícil daban casi lo mismo. Ahora, además de las diferencias que ya había, la IA toma su segunda mejor opción en 5 de cada 10 movimientos en Fácil, en 4 o 5 de cada 10 en Normal y nunca en Difícil; y usa 8 clases de magia especial en Fácil, algunas más en Normal y todas en Difícil. No usa información oculta en ninguna.

### Los 52 efectos en partidas completas

160 duelos con mazos hechos solo de esos monstruos: los 52 se jugaron (al menos 17 veces por lado) y combatieron en los dos lados, sin errores. Que cada efecto haga lo que dice lo comprueban las pruebas por carta. Alguna vez un duelo pasa de 120 turnos sin ganador (menos de 1 de cada 300): falta decidir un límite.

### Magias: el fallo que apareció al auditar

Al lanzar las 43 magias una por una desde cada lado, 27 no hacían nada en manos de la IA, que las guardaba como señuelo. En las tuyas, Cambio de Terreno y Escudo de Fuerza no tenían efecto. Ahora hay un solo código para los dos lados (`juego/magias.js`) y una prueba por magia y por lado.

- Si la carta dice «a elección», eliges tú; antes el juego tomaba siempre el más fuerte, y al nombrarlo podía delatar una carta oculta.
- Una magia sin objetivo ya no se gasta: la ficha explica por qué no puedes usarla.
- Apocalipsis respeta su límite de 1000 LP y Espejo del Alma copia cualquier magia, no solo las de daño.
- Interpretaciones: Cambio de Terreno dura el turno; los monstruos que sobreviven a Tormenta de Arena no atacan en su próximo turno; Escudo de Fuerza bloquea un ataque contra tu avatar o contra un monstruo tuyo; Robo de Poder da 800 ATK a cada monstruo propio, como hasta ahora.

## 9. Qué cambió en el juego

- Elección entre cuatro reinos, con ilustración, estilo, fortalezas y criaturas.
- Varios mazos con nombre, de 40 cartas exactas y hasta tres copias, con estadísticas y consejos que no obligan.
- Álbum con cuatro estados (la tienes, por conseguir, se abre en Oro I, próxima temporada) y filtros.
- Tableros con los cuatro hábitats, tres formas de reparto y siempre iguales para los dos lados.
- La campaña usa el mazo que cada nivel tenía escrito; antes el motor lo ignoraba.
- Marcos azules para tus cartas y rojos para las del rival, con forma de escudo en defensa.
- Las partidas guardadas conservan cartas, monedas y mazo, y pueden sumar un reino.

## 10. Ilustraciones

42 de 200 cartas tienen ilustración realista; 9 de ellas son de reinos reservados y se conservan. De las 100 cartas que usan las barajas iniciales faltan 85. La cola nueva (`cola-ilustraciones.json`) sigue este orden: monstruos de las barajas (40), sus magias y trampas (45), resto del lanzamiento (27) y avanzadas (5). Las reservadas no entran. A 12 por día, las barajas estarían completas en unos 8 días.

## 11. Pendiente de esta etapa

- **Rareza en cinco categorías:** el inventario trae una propuesta (100 comunes, 52 poco comunes, 28 raras, 16 épicas y 4 legendarias), calculada por el efecto y no por el nivel. El juego usa todavía las cuatro de siempre, porque cambiarla modifica los sobres.
- Crear el primer lote de cartas y ajustar las básicas.
- Mapa del mundo, sobres por reino, fragmentos, ligas Maestro y Legendario, historia, tráiler y sonidos nuevos.
- Los mundos 8 y 10 de la campaña usan Oscuridad, un reino reservado: se dejaron como estaban.

