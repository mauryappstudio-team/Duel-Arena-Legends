# Primera etapa: cuatro reinos, disponibilidad y barajas

Informe del 24/12/2026. Los datos salen del código (`node juego/test/inventario.js`). Actualizado el mismo día con las 23 cartas del primer lote. Tabla completa: `INVENTARIO-MAESTRO.md` y, con todas las columnas, `inventario-cartas.csv`.

## 1. El catálogo

Las cifras de la auditoría eran correctas: 200 cartas, 113 monstruos, 43 magias y 44 trampas. Con el primer lote y la legendaria de Bosque son **224: 129 monstruos, 47 magias y 48 trampas**.

|  | Monstruos | Magias | Trampas | Total |
|---|---|---|---|---|
| Lanzamiento | 79 | 37 | 42 | 158 |
| Progresión | 0 | 10 | 6 | 16 |
| Reservada | 50 | 0 | 0 | 50 |

Las reservadas son los 50 monstruos de Oscuridad (25), Tierra (13) y Pradera (12). Conservan su efecto y su ilustración. Al poner `activo: true` en su hábitat (`juego/reinos.js`) entran solas en sobres y recompensas, y su terreno en los tableros. Quien ya tenga alguna la conserva y puede usarla.

## 2. Cartas de cada reino

**Imperio del Océano**

Monstruos: Tortuga Arcana, Hidra Abismal, Kraken Primordial, Leviatán Eterno, Espíritu del Mar, Sirena Encantadora, Guerrero del Océano, Pez Eléctrico, Tritón Joven, Pez Espada, Dragón Marino, Medusa Glacial, Golem de Sal, Cangrejo Blindado, Recluta de Coral, Raya Centinela, Arponero Abisal, Guardián de la Fosa.

Magias y trampas afines: Teletransporte, Debilitar, Prisión de Hielo, Emboscada, Trampa de Lodo, Cambio de Terreno, Impulso, Parálisis Leve, Red de Caza, Bache del Camino, Suelo Resbaladizo, Torbellino, Pozo Sin Fondo, Interrupción, Marea Alta, Remolino Oculto.

**Imperio del Fuego**

Monstruos: Dragón Ancestral, Demonio Llameante, Dragón Tormenta, Gólem de Fuego, Dragón de Obsidiana, Wyvern de Lava, Quimera Infernal, Dragón Joven, Aprendiz de Fuego, Minero de Obsidiana, Coloso de Magma, Lagarto de Fuego, Chispa Errante, Salamandra de Ceniza, Forjador de Brasas, Jinete de Magma, Sacerdotisa de la Llama.

Magias y trampas afines: Trueno Devastador, Catapulta de Luz, Catapulta Mágica, Bola de Fuego, Doble Fuerza, Lluvia de Flechas, Golpe Directo, Alarma, Bomba Mágica, Caída de Roca, Tormenta de Arena, Rayo Certero, Chispa Mágica, Explosión en Cadena, Alarma Doble, Poción de Fuerza, Grito de Guerra, Furia Volcánica, Géiser de Lava.

**Guardianes del Bosque**

Monstruos: Bestia Salvaje, Elfo Arquero, Serpiente Venenosa, Duende Veloz, Mantis Cazadora, Araña Tejedora, Oso Berserker, Dríada del Bosque, Guerrera Amazona, Eslime Venenoso, Hobgoblin, Sapo Venenoso, Druida del Bosque, Señor de los Lobos, Pixie Traviesa, Ciervo de Musgo, Cazadora de Zarzas, Guardabosques, Ent Centenario, Dragón Esmeralda.

Magias y trampas afines: Curación, Poción Menor, Agujas Venenosas, Trampa Básica, Invocación Masiva, Curación Mayor, Elixir Menor, Campo Minado, Cactus Trampa, Viento Favorable, Trampa Multiplicada, Barrera de Luz, Trampa Espejo, Nube Tóxica, Savia Vital, Raíces Vivas.

**Guardianes de la Montaña**

Monstruos: Fénix Eterno, Hechicero Arcano, Guerrero de Hielo, Mago del Hielo, Grifo Dorado, Mago Aprendiz, Arcángel Caído, Elemental de Viento, Dragón de Hielo, Oráculo Ancestral, Troll de Montaña, Mago de Trueno, Cóndor de Tormenta, Monje Errante, Perro de las Nieves, Bárbaro del Norte, Fenrir Lobo Blanco, Pegaso Negro, Titán de Hielo, Soldado de Hielo, Cantor del Viento, Oso Polar, Cabra de Risco, Vigía de la Cumbre.

Magias y trampas afines: Escudo Arcano, Fosa sin Fondo, Terremoto, Señuelo, Barrera de Energía, Escudo de Fuerza, Inversión de Fuerza, Espejo de Daño, Cristalización, Cadenas del Abismo, Escudo de Espinas, Tormenta de Hielo, Bastión de Roca, Alud.

## 3. Magias y trampas

Se clasificaron por lo que hace su código. **Ninguna de las 87 originales mira el hábitat, así que no había cartas especializadas:** las ocho que existen llegaron con el primer lote. En las demás, la afinidad de la sección anterior solo indica a qué reino le resultan más útiles.

- **Universales (72):** Tormenta Absoluta, Trueno Devastador, Escudo Arcano, Catapulta de Luz, Catapulta Mágica, Bola de Fuego, Curación, Oscuridad Total, Lluvia de Flechas, Golpe Directo, Poción Menor, Trampa Revelada, Robacarta, Debilitar, Trampa Divina, Contragolpe, Fosa sin Fondo, Espejo Mágico, Prisión de Hielo, Alarma, Agujas Venenosas, Barrera Arcana, Terremoto, Bomba Mágica, Trampa Básica, Emboscada, Caída de Roca, Señuelo, Trampa de Lodo, Apocalipsis, Intercambio Divino, Portal Dimensional, Tormenta de Arena, Barrera de Energía, Rayo Certero, Curación Mayor, Escudo de Fuerza, Multiplicar, Drenaje de Mana, Chispa Mágica, Elixir Menor, Golpe de Suerte, Señal de Alerta, Parálisis Leve, Juicio Final, Bucle Temporal, Inversión de Fuerza, Vórtice de Sombras, Red de Caza, Explosión en Cadena, Espejo de Daño, Trampa Gravitacional, Alarma Doble, Cactus Trampa, Bache del Camino, Niebla Espesa, Trampa Falsa, Suelo Resbaladizo, Torbellino, Pacto de Sangre, Cristalización, Trampa Maestra, Cadenas del Abismo, Escudo de Espinas, Barrera de Luz, Tormenta de Hielo, Grito de Guerra, Trampa Espejo, Pozo Sin Fondo, Nube Tóxica, Interrupción, Pacto con el Diablo.
- **De combinación (15):** Resurrección Mayor, Teletransporte, Doble Fuerza, Libro de la Vida, Robo de Poder, Invocación Masiva, Cambio de Terreno, Impulso, Campo Minado, Viento Favorable, Poción de Fuerza, Espejo del Alma, Colapso del Campo, Trampa Multiplicada, Eco Mágico.
- **Especializadas (8):** Marea Alta, Remolino Oculto, Furia Volcánica, Géiser de Lava, Savia Vital, Raíces Vivas, Bastión de Roca, Alud.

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

Se subió el ATK de seis cartas básicas, con permiso de Mauricio: Perro de las Nieves 1100 → 1250, Soldado de Hielo 1050 → 1200, Recluta de Coral 1250 → 1350, Forjador de Brasas 1350 → 1450, Jinete de Magma 1850 → 1950 y Cabra de Risco 750 → 850.

| Carta | Disponibilidad | Qué pasa |
|---|---|---|
| Guerrero Común | Reservada | Básica sin ventaja: Hobgoblin tiene igual o más ATK y además efecto. |
| Arcángel Caído | Lanzamiento | +300 a todos los aliados, sin límite de copias en campo. |
| Dragón de Obsidiana | Lanzamiento | Hace daño directo ignorando la DEF, con 3500 de ATK. |
| Caballero del Alba | Reservada | Ataca con 3800 en el primer turno. Revisar antes de abrir Pradera. |
| Arquero de Pradera | Reservada | Básica sin ventaja: Lobo de la Estepa y Hobgoblin tienen igual o más ATK y además efecto. |
| Esqueleto Arquero | Reservada | Básica sin ventaja: Lobo de la Estepa y Duende Veloz tienen igual o más ATK y además efecto. |
| Multiplicar | Lanzamiento | Dos cartas por una, sin coste: siempre conviene. |
| Señor de los Lobos | Lanzamiento | Invoca un Lobo de la Estepa, de un hábitat reservado: vale como ficha. |
| Murciélago de Cueva | Reservada | Básica sin ventaja: Gnomo Explorador y Pez Eléctrico tienen igual o más ATK y además efecto. |

También con su permiso, Bárbaro del Norte bajó de 2000 a 1850 de ATK, y Fenrir gana +150 por cada casilla de montaña contigua, en vez de hielo: sobre montaña queda en 2050 o 2200, más el 20 % del hábitat. Las básicas reservadas se revisarán al abrir su reino.

## 6. Cartas faltantes

Con 25 monstruos distintos por reino y esta curva de referencia: niveles 1 a 9 = 2, 4, 4, 5, 3, 3, 2, 1, 1.

| Reino | N1 | N2 | N3 | N4 | N5 | N6 | N7 | N8 | N9 | Faltan | Sobran | Diferencia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Imperio del Océano | 1 (**faltan 1**) | 3 (**faltan 1**) | 3 (**faltan 1**) | 4 (**faltan 1**) | 2 (**faltan 1**) | 1 (**faltan 2**) | 1 (**faltan 1**) | 0 (**faltan 1**) | 3 | 9 | 2 | 7 |
| Imperio del Fuego | 1 (**faltan 1**) | 2 (**faltan 2**) | 3 (**faltan 1**) | 3 (**faltan 2**) | 1 (**faltan 2**) | 2 (**faltan 1**) | 3 | 1 | 1 | 9 | 1 | 8 |
| Guardianes del Bosque | 3 | 2 (**faltan 2**) | 3 (**faltan 1**) | 4 (**faltan 1**) | 3 | 2 (**faltan 1**) | 2 | 1 | 0 (**faltan 1**) | 6 | 1 | 5 |
| Guardianes de la Montaña | 1 (**faltan 1**) | 4 | 3 (**faltan 1**) | 6 | 1 (**faltan 2**) | 4 | 3 | 2 | 0 (**faltan 1**) | 5 | 4 | 1 |

En total faltan 29 y sobran 8 en niveles ya cubiertos: la diferencia es 21. Antes del primer lote eran 45, 8 y 37, tu estimación. **No hacen falta todos para lanzar:** las cuatro barajas ya funcionan; lo que falta es variedad.

## 7. Primer lote: 23 cartas, creadas

Están en `juego/cartas.js`, con sus números 201 a 223, y funcionan igual para el jugador y la IA. Respetan los valores propuestos, salvo el ATK de cuatro básicas, corregido después (sección 5). Tres precisiones: Bastión de Roca dura hasta el fin del próximo turno del rival, porque una DEF que acaba en tu propio turno no serviría de nada; Guardián de la Fosa actúa solo boca arriba, para no delatarse; y el paso que limita cuenta donde empieza el movimiento.

| Reino | Carta | Nivel | ATK/DEF | Efecto |
|---|---|---|---|---|
| Océano | Recluta de Coral | 2 | 1350/900 | Básica |
| Océano | Raya Centinela | 2 | 950/1150 | En océano, +200 DEF cuando la atacan |
| Océano | Arponero Abisal | 4 | 1750/1200 | El monstruo que ataca no puede moverse el turno siguiente |
| Océano | Guardián de la Fosa | 7 | 2300/2200 | Los rivales contiguos se mueven un paso como máximo |
| Fuego | Chispa Errante | 1 | 850/500 | Básica |
| Fuego | Salamandra de Ceniza | 3 | 1400/900 | Al destruir un monstruo, el rival pierde 150 LP |
| Fuego | Forjador de Brasas | 3 | 1450/1200 | Básica |
| Fuego | Jinete de Magma | 4 | 1950/1000 | Básica |
| Fuego | Sacerdotisa de la Llama | 4 | 1400/1400 | Tus magias de daño te devuelven 100 LP |
| Bosque | Ciervo de Musgo | 3 | 1200/1300 | En bosque, tus monstruos contiguos ganan 100 DEF |
| Bosque | Cazadora de Zarzas | 3 | 1450/1000 | Básica |
| Bosque | Guardabosques | 3 | 1250/1200 | +150 ATK con otro monstruo de Bosque contiguo |
| Bosque | Ent Centenario | 6 | 1800/2400 | Al resistir un ataque, recuperas 100 LP |
| Montaña | Cabra de Risco | 1 | 850/800 | Básica |
| Montaña | Vigía de la Cumbre | 3 | 1200/1400 | En montaña no puede ser desplazado |
| Océano | Marea Alta (magia) |  |  | Tus monstruos de Océano ganan un paso este turno |
| Océano | Remolino Oculto (trampa) |  |  | Congela un turno; dos si está sobre océano |
| Fuego | Furia Volcánica (magia) |  |  | Tus monstruos de Volcán ganan 300 ATK este turno |
| Fuego | Géiser de Lava (trampa) |  |  | 200 de daño; 400 si está sobre volcán |
| Bosque | Savia Vital (magia) |  |  | Recuperas 150 LP por cada monstruo de Bosque aliado, hasta 600 |
| Bosque | Raíces Vivas (trampa) |  |  | Inmoviliza un turno; dos si está sobre bosque |
| Montaña | Bastión de Roca (magia) |  |  | Tus monstruos de Montaña boca arriba ganan 200 ATK y 200 DEF hasta el fin del próximo turno rival |
| Montaña | Alud (trampa) |  |  | El monstruo pierde 300 ATK; si está sobre montaña, también retrocede |

## 8. Las cuatro barajas iniciales

Cada una da 50 cartas: un mazo de 40 (17 monstruos sin sacrificio, 6 de uno y 3 de dos; 8 magias y 6 trampas) y 10 para personalizar. No llevan legendarias ni cartas avanzadas: en lugar del monstruo de nivel 9 o 10 hay uno más de nivel bajo, para poder invocar desde el principio. La mano inicial trae siempre dos monstruos sin sacrificio, para los dos jugadores.

**Imperio del Océano** · Control y movilidad · 19 de 26 monstruos son de su hábitat

Mazo: Tritón Joven, Recluta de Coral, Raya Centinela, Tortuga Arcana, Pez Espada ×2, Elfo Arquero, Grifo Dorado, Sirena Encantadora ×2, Guerrero del Océano ×2, Cóndor de Tormenta, Bárbaro del Norte, Golem de Sal, Arponero Abisal ×2, Dragón Marino ×2, Medusa Glacial ×2, Guerrero de Hielo, Espíritu del Mar, Bestia Salvaje, Dragón de Hielo, Guardián de la Fosa, Bola de Fuego, Curación, Lluvia de Flechas, Robacarta, Debilitar, Rayo Certero ×2, Marea Alta, Prisión de Hielo, Emboscada, Red de Caza, Bache del Camino, Barrera de Luz, Remolino Oculto.

Para personalizar: Pez Eléctrico, Tritón Joven, Raya Centinela, Cangrejo Blindado, Elemental de Viento, Espíritu del Mar, Teletransporte, Torbellino, Trampa de Lodo, Parálisis Leve.

**Imperio del Fuego** · Ofensiva y daño adicional · 22 de 26 monstruos son de su hábitat

Mazo: Chispa Errante, Duende Veloz, Aprendiz de Fuego ×2, Perro de las Nieves, Soldado de Hielo, Lagarto de Fuego ×2, Minero de Obsidiana ×2, Salamandra de Ceniza, Forjador de Brasas, Dragón Joven ×3, Jinete de Magma, Sacerdotisa de la Llama, Gólem de Fuego ×2, Oso Berserker, Demonio Llameante, Wyvern de Lava ×2, Dragón Tormenta, Quimera Infernal, Coloso de Magma, Golpe Directo, Lluvia de Flechas, Poción Menor, Robacarta, Debilitar, Chispa Mágica, Poción de Fuerza, Furia Volcánica, Bomba Mágica, Explosión en Cadena, Alarma Doble, Grito de Guerra, Nube Tóxica, Géiser de Lava.

Para personalizar: Mago Aprendiz, Elfo Arquero, Serpiente Venenosa, Jinete de Magma, Gólem de Fuego, Demonio Llameante, Catapulta de Luz, Rayo Certero, Alarma, Bola de Fuego.

**Guardianes del Bosque** · Recuperación y cooperación · 25 de 26 monstruos son de su hábitat

Mazo: Sapo Venenoso, Pixie Traviesa, Duende Veloz, Ciervo de Musgo ×2, Cazadora de Zarzas ×2, Guardabosques ×2, Elfo Arquero ×2, Serpiente Venenosa ×2, Araña Tejedora ×2, Dríada del Bosque ×2, Oso Berserker, Guerrera Amazona ×2, Druida del Bosque, Señor de los Lobos, Ent Centenario, Bestia Salvaje, Mantis Cazadora, Troll de Montaña, Catapulta de Luz, Curación, Rayo Certero, Robacarta, Curación Mayor, Escudo de Fuerza, Poción de Fuerza, Savia Vital, Agujas Venenosas, Trampa Básica, Cactus Trampa, Barrera de Luz, Nube Tóxica, Raíces Vivas.

Para personalizar: Eslime Venenoso, Pixie Traviesa, Oso Polar, Guardabosques, Grifo Dorado, Druida del Bosque, Elixir Menor, Viento Favorable, Caída de Roca, Trampa Espejo.

**Guardianes de la Montaña** · Resistencia y control · 25 de 26 monstruos son de su hábitat

Mazo: Cabra de Risco, Perro de las Nieves, Soldado de Hielo, Cantor del Viento ×2, Tortuga Arcana, Monje Errante ×2, Oso Polar ×2, Vigía de la Cumbre, Grifo Dorado ×2, Mago de Trueno, Cóndor de Tormenta, Bárbaro del Norte, Fenrir Lobo Blanco, Mago del Hielo, Hechicero Arcano, Guerrero de Hielo, Elemental de Viento ×2, Oráculo Ancestral, Dragón de Hielo, Troll de Montaña, Titán de Hielo, Escudo Arcano, Catapulta de Luz, Curación, Robacarta, Debilitar, Escudo de Fuerza, Parálisis Leve, Bastión de Roca, Terremoto, Señuelo, Trampa de Lodo, Inversión de Fuerza, Tormenta de Hielo, Alud.

Para personalizar: Cabra de Risco, Mago Aprendiz, Vigía de la Cumbre, Araña Tejedora, Mago de Trueno, Pegaso Negro, Barrera de Energía, Cristalización, Trampa Básica, Caída de Roca.

### Equilibrio

Con las cartas nuevas y los ajustes de la sección 5, y con Fenrir y un segundo Grifo Dorado en el mazo de Montaña en lugar de un Bárbaro y un Vigía: 320 duelos completos entre reinos, en Normal, con la IA en un lado y un jugador automático en el otro. «Fuerza» es la media de victorias de esa baraja en los dos lados; 50 es el equilibrio.

| Reino | Fuerza |
|---|---|
| Imperio del Océano | 47 |
| Imperio del Fuego | 51 |
| Guardianes del Bosque | 53 |
| Guardianes de la Montaña | 49 |

**Actualización del 27/12/2026:** con el ataque a dos casillas se midió de nuevo con más duelos y se ajustó el mazo de Océano; ver `docs/ORDEN-933.md`.

El margen de error es de unos 5 puntos por reino. Miden barajas contra un rival automático, no contra personas.

### Dificultad

| Dificultad | Victorias de la IA | Duelos |
|---|---|---|
| Fácil | 41 % | 256 |
| Normal | 50 % | 320 |
| Difícil | 61 % | 256 |

Antes, Normal y Difícil daban casi lo mismo. Ahora, además de las diferencias que ya había, la IA toma su segunda mejor opción en 7 de cada 10 movimientos en Fácil, en 4 o 5 de cada 10 en Normal y nunca en Difícil; y usa 8 clases de magia especial en Fácil, algunas más en Normal y todas en Difícil. No usa información oculta en ninguna.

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

42 de 224 cartas tienen ilustración realista; 9 de ellas son de reinos reservados y se conservan. De las 121 cartas que usan las barajas iniciales faltan 106. La cola nueva (`cola-ilustraciones.json`) sigue este orden: monstruos de las barajas (55), sus magias y trampas (51), resto del lanzamiento (30) y avanzadas (5). Las reservadas no entran. A 12 por día, las barajas estarían completas en unos 9 días.

## 11. Rarezas y sobres

Cinco rarezas, aplicadas en `juego/rarezas.js` por lo que hace cada carta y no por su nivel. La propuesta automática del inventario se descartó: desempataba por número de carta y no dejaba ningún monstruo legendario.

| Rareza | Cartas | % del catálogo | Referencia |
|---|---|---|---|
| Común | 109 | 49 % | 50 % |
| Poco común | 58 | 26 % | 26 % |
| Rara | 33 | 15 % | 14 % |
| Épica | 18 | 8 % | 8 % |
| Legendaria | 6 | 3 % | 2 % |

**Legendarias:** Dragón Ancestral, Fénix Eterno, Rey Lich, Tormenta Absoluta, Kraken Primordial, Dragón Esmeralda. Ninguna está en las barajas iniciales. Dragón Esmeralda (224) se creó para que Bosque tuviera la suya: con tres copias en el mazo, Bosque sube a 62 puntos; con tres Dragones Ancestrales, Fuego sube a 69 (160 duelos cada prueba).

**Épicas:** Señor del Vacío, Resurrección Mayor, Trampa Divina, Contragolpe, Hidra Abismal, Arcángel Caído, Espectro del Caos, Leviatán Eterno, Titán Solar, Dragón de Obsidiana, Apocalipsis, Libro de la Vida, Intercambio Divino, Portal Dimensional, Juicio Final, Trampa Maestra, Pacto con el Diablo, Guardián de la Fosa.

### Probabilidades

| Sobre | Primera carta | Cada una de las demás |
|---|---|---|
| Sobre Común | Rara 10 % · Poco común 90 % | Rara 2 % · Poco común 20 % · Común 78 % |
| Sobre Élite | Épica 10 % · Rara 90 % | Rara 10 % · Poco común 45 % · Común 45 % |
| Sobre de reino | Rara 30 % · Poco común 70 % | Rara 4 % · Poco común 26 % · Común 70 % |
| Sobre Premium | Legendaria 20 % · Épica 80 % | Épica 7 % · Rara 38 % · Poco común 55 % |
| Sobre Legendario | Legendaria 100 % | Épica 40 % · Rara 60 % |

Son las que usa el juego y las que muestra la tienda. El Sobre Premium ya no garantiza una legendaria: ahora solo hay seis en todo el catálogo. El Sobre Legendario solo sale en el Pase de Batalla. Hay un **Sobre de reino** por cada uno de los cuatro (300 gemas o 750 monedas del juego): cada carta tiene un 80 % de probabilidad de ser de ese reino y el resto son de fuera de él. Dragón Marino y Medusa Glacial pasaron a raras para que el sobre de Océano no repitiera siempre la misma rara. Ganar un duelo da tres cartas (75 % común, 25 % poco común cada una) y, un 15 % de las veces, una rara más.

## 12. Pendiente de esta etapa

- Revisar las demás cartas de la sección 5.
- Mapa del mundo, fragmentos, ligas Maestro y Legendario, historia, tráiler y sonidos nuevos.
- Los mundos 8 y 10 de la campaña usan Oscuridad, un reino reservado: se dejaron como estaban.

