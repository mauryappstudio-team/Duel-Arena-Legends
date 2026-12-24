# Auditoría de cartas

Generado con `node juego/test/auditoria.js` a partir del catálogo del juego. Los sacrificios salen de `juego/reglas.js`.

224 cartas: 129 monstruos, 47 magias y 48 trampas. No hay monstruos de nivel 10.

## Resumen por nivel

| Nivel | Cartas | ATK medio | ATK mín-máx | DEF media | Sacrificios antes | Sacrificios ahora |
|---|---|---|---|---|---|---|
| 1 | 14 | 689 | 500-850 | 696 | 0 | 0 |
| 2 | 20 | 1088 | 900-1350 | 920 | 0 | 0 |
| 3 | 14 | 1196 | 600-1450 | 1229 | 0 | 0 |
| 4 | 25 | 1658 | 1300-1950 | 1352 | 1 | **0** |
| 5 | 14 | 1757 | 1500-2000 | 1536 | 1 | 1 |
| 6 | 15 | 2147 | 1800-2600 | 1933 | 2 | **1** |
| 7 | 13 | 2208 | 1700-2600 | 2223 | 2 | 2 |
| 8 | 8 | 2863 | 2600-3200 | 2775 | 3 | **2** |
| 9 | 6 | 3217 | 3000-3500 | 2417 | 3 | 3 |

La regla nueva cambia los niveles 4, 6 y 8: 48 monstruos piden un sacrificio menos. Ninguno pide más.

## Monstruos cuyo efecto no tiene código propio

Ninguno. Los 52 que faltaban tienen código en `juego/efectos.js` y una prueba por carta en `juego/test/efectos.test.js`.

## Monstruos

| Id | Carta | Nivel | ATK | DEF | Hábitat | Sacr. antes | Sacr. ahora | Efecto |
|---|---|---|---|---|---|---|---|---|
| 205 | Chispa Errante | 1 | 850 | 500 | Volcán | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 214 | Cabra de Risco | 1 | 850 | 800 | Montaña | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 25 | Gnomo Explorador | 1 | 800 | 900 | Pradera | 0 | 0 | Al moverse junto a una carta boca abajo rival, la revela automáticamente. |
| 105 | Pez Eléctrico | 1 | 800 | 700 | Océano | 0 | 0 | Al ser destruido inflige 200 de daño al monstruo que lo destruyó. |
| 176 | Murciélago de Cueva | 1 | 750 | 550 | Oscuridad | 0 | 0 | Sin efecto especial. Criatura nocturna básica. |
| 28 | Fantasma Menor | 1 | 700 | 700 | Oscuridad | 0 | 0 | Puede moverse a través de monstruos rivales sin activar trampas al paso. |
| 111 | Goblin Ladrón | 1 | 700 | 600 | Oscuridad | 0 | 0 | Al moverse a casilla adyacente a carta boca abajo rival: puede moverla 1 casilla. |
| 174 | Pixie Traviesa | 1 | 700 | 600 | Bosque | 0 | 0 | Al moverse: puede intercambiarse de posición con 1 monstruo aliado adyacente. |
| 118 | Ánima Flotante | 1 | 650 | 750 | Oscuridad | 0 | 0 | No puede ser objetivo de magias de daño directo menores a 400. |
| 171 | Kobold Explorador | 1 | 650 | 650 | Tierra | 0 | 0 | Al moverse: revela el terreno de las 2 casillas más cercanas al avatar rival. |
| 101 | Rata de Mazmorra | 1 | 600 | 500 | Oscuridad | 0 | 0 | Al ser destruida: coloca 1 carta de tu mano boca abajo en cualquier casilla. |
| 179 | Poltergeist | 1 | 600 | 800 | Oscuridad | 0 | 0 | Al ser destruido: mueve 1 carta boca abajo rival 1 casilla en dirección aleatoria. |
| 106 | Eslime Venenoso | 1 | 500 | 800 | Bosque | 0 | 0 | El monstruo que lo destruya no puede atacar el turno siguiente. |
| 114 | Sapo Venenoso | 1 | 500 | 900 | Bosque | 0 | 0 | Al ser destruido: el rival pierde 150 LP por veneno. |
| 201 | Recluta de Coral | 2 | 1350 | 900 | Océano | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 24 | Lobo de la Estepa | 2 | 1300 | 700 | Pradera | 0 | 0 | Gana +100 ATK por cada otro Lobo de la Estepa aliado presente en el campo. |
| 117 | Perro de las Nieves | 2 | 1250 | 1000 | Montaña | 0 | 0 | Sin efecto especial. Bestia resistente del norte. |
| 21 | Guerrero Común | 2 | 1200 | 1000 | Pradera | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 108 | Hobgoblin | 2 | 1200 | 800 | Bosque | 0 | 0 | Gana +150 ATK si hay otro Hobgoblin aliado en campo. |
| 172 | Soldado de Hielo | 2 | 1200 | 1050 | Montaña | 0 | 0 | Sin efecto especial. Unidad de combate resistente al frío. |
| 178 | Lagarto de Fuego | 2 | 1150 | 750 | Volcán | 0 | 0 | Al estar en volcán gana +200 ATK. |
| 26 | Duende Veloz | 2 | 1100 | 600 | Bosque | 0 | 0 | Puede moverse y luego atacar en el mismo turno sin restricción de orden. |
| 102 | Arquero de Pradera | 2 | 1100 | 900 | Pradera | 0 | 0 | Sin efecto especial. Unidad de ataque a distancia básica. |
| 109 | Esqueleto Arquero | 2 | 1100 | 700 | Oscuridad | 0 | 0 | Sin efecto especial. Unidad básica no-muerta. |
| 112 | Aprendiz de Fuego | 2 | 1100 | 700 | Volcán | 0 | 0 | Las magias de daño que actives hacen +100 de daño adicional. |
| 177 | Cantor del Viento | 2 | 1050 | 850 | Montaña | 0 | 0 | Al inicio de tu turno: si está en montaña robas 1 carta adicional. |
| 22 | Mago Aprendiz | 2 | 1000 | 800 | Montaña | 0 | 0 | Al ser destruido en combate: el rival pierde 100 LP instantáneamente. |
| 104 | Enano Minero | 2 | 1000 | 1200 | Tierra | 0 | 0 | Al estar adyacente a una casilla de tierra gana +200 DEF. |
| 110 | Tritón Joven | 2 | 1000 | 1100 | Océano | 0 | 0 | En casilla de océano no puede ser objetivo de trampas de daño menor a 300. |
| 116 | Cuervos Oscuros | 2 | 1000 | 800 | Oscuridad | 0 | 0 | Al moverse: puede pasar por casillas ocupadas por trampas propias sin activarlas. |
| 202 | Raya Centinela | 2 | 950 | 1150 | Océano | 0 | 0 | Mientras está en océano gana +200 DEF. |
| 103 | Escarabajo Arcano | 2 | 900 | 1100 | Tierra | 0 | 0 | Al moverse a una casilla de tierra: roba 1 carta del mazo. |
| 107 | Sacerdote Novato | 2 | 900 | 1000 | Pradera | 0 | 0 | Al ser invocado: recuperas 200 LP. |
| 175 | Escudero Fiel | 2 | 900 | 1300 | Pradera | 0 | 0 | El avatar aliado adyacente no puede ser atacado directamente. |
| 207 | Forjador de Brasas | 3 | 1450 | 1200 | Volcán | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 211 | Cazadora de Zarzas | 3 | 1450 | 1000 | Bosque | 0 | 0 | Unidad de combate básica. Sin efecto especial. |
| 115 | Monje Errante | 3 | 1400 | 900 | Montaña | 0 | 0 | Puede moverse 2 casillas en diagonal en su hábitat sin revelarse. |
| 206 | Salamandra de Ceniza | 3 | 1400 | 900 | Volcán | 0 | 0 | Al destruir un monstruo rival en combate, el rival pierde 150 LP. |
| 119 | Pez Espada | 3 | 1350 | 1050 | Océano | 0 | 0 | Puede atacar a monstruos a 2 casillas de distancia en línea recta. |
| 113 | Centinela de Pradera | 3 | 1300 | 1100 | Pradera | 0 | 0 | Los avatares aliados adyacentes no reciben daño de trampas. |
| 180 | Oso Polar | 3 | 1250 | 1150 | Montaña | 0 | 0 | En montaña no puede ser objetivo de magias de daño directo. |
| 212 | Guardabosques | 3 | 1250 | 1200 | Bosque | 0 | 0 | Gana +150 ATK mientras tenga contiguo otro monstruo tuyo de Bosque. |
| 120 | Minero de Obsidiana | 3 | 1200 | 1300 | Volcán | 0 | 0 | Al destruir una carta boca abajo rival: el rival pierde 200 LP. |
| 210 | Ciervo de Musgo | 3 | 1200 | 1300 | Bosque | 0 | 0 | Mientras está en bosque, tus monstruos contiguos ganan +100 DEF. |
| 215 | Vigía de la Cumbre | 3 | 1200 | 1400 | Montaña | 0 | 0 | Mientras está en montaña, los efectos de las cartas rivales no pueden moverlo. |
| 23 | Golem Pequeño | 3 | 900 | 1400 | Tierra | 0 | 0 | No es destruido si el ATK del monstruo atacante es menor que su DEF. |
| 173 | Cangrejo Blindado | 3 | 800 | 1500 | Océano | 0 | 0 | No puede ser movido por efectos de cartas del rival. |
| 27 | Tortuga Arcana | 3 | 600 | 1800 | Océano | 0 | 0 | Ninguna pieza rival puede pasar a través de su casilla. Actúa como muro. |
| 208 | Jinete de Magma | 4 | 1950 | 1000 | Volcán | 1 | 0 | Unidad de combate básica. Sin efecto especial. |
| 84 | Caballero del Alba | 4 | 1900 | 1100 | Pradera | 1 | 0 | En el turno 1 de la partida tiene ATK doble. |
| 94 | Cóndor de Tormenta | 4 | 1900 | 1000 | Montaña | 1 | 0 | Puede atacar al avatar rival desde cualquier casilla si no hay monstruos en medio. |
| 159 | Fenrir Lobo Blanco | 4 | 1900 | 1200 | Montaña | 1 | 0 | Gana +150 ATK por cada casilla de montaña adyacente a su posición. |
| 157 | Bárbaro del Norte | 4 | 1850 | 900 | Montaña | 1 | 0 | Siempre ataca primero. Si el rival tiene más LP, gana +200 ATK adicional. |
| 13 | Elfo Arquero | 4 | 1800 | 1200 | Bosque | 1 | 0 | Puede atacar directamente al avatar rival si no hay monstruos rivales entre ambos. |
| 18 | Grifo Dorado | 4 | 1800 | 1600 | Montaña | 1 | 0 | Puede moverse hasta 2 casillas en cualquier dirección incluso estando en modo Ataque. |
| 90 | Guerrero del Océano | 4 | 1800 | 1400 | Océano | 1 | 0 | En casillas de océano puede atacar sin que el rival active trampas adyacentes. |
| 96 | Dragón Joven | 4 | 1800 | 1300 | Volcán | 1 | 0 | Gana +200 ATK por cada dragón aliado en campo. |
| 164 | Pegaso Negro | 4 | 1800 | 1400 | Montaña | 1 | 0 | Puede saltar sobre 1 pieza aliada al moverse (no a rivales). |
| 203 | Arponero Abisal | 4 | 1750 | 1200 | Océano | 1 | 0 | El monstruo que ataca y sobrevive al combate no puede moverse en su próximo turno. |
| 14 | Zombie Guerrero | 4 | 1700 | 900 | Oscuridad | 1 | 0 | Al ser destruido en combate: coloca un Fantasma Menor boca abajo en su casilla. |
| 16 | Caballero Lunar | 4 | 1700 | 1900 | Oscuridad | 1 | 0 | Durante el turno del rival su DEF aumenta en 300 puntos automáticamente. |
| 89 | Mago de Trueno | 4 | 1700 | 1300 | Montaña | 1 | 0 | Al activar una magia de daño: ese daño se incrementa en 200. |
| 93 | Jinete Espectral | 4 | 1700 | 1200 | Oscuridad | 1 | 0 | Puede ocupar la casilla de un monstruo aliado destruido en el mismo turno. |
| 87 | Espectro Nocturno | 4 | 1600 | 1000 | Oscuridad | 1 | 0 | Puede moverse en diagonal hasta 2 casillas sin revelar su carta. |
| 99 | Murciélago Vampiro | 4 | 1600 | 1100 | Oscuridad | 1 | 0 | Al atacar y hacer daño al rival: recuperas LP igual a la mitad del daño causado. |
| 19 | Serpiente Venenosa | 4 | 1500 | 1300 | Bosque | 1 | 0 | El monstruo rival que destruya queda envenenado: pierde 200 LP al inicio de cada turno. |
| 160 | Alquimista | 4 | 1500 | 1400 | Tierra | 1 | 0 | Al invocar: puedes transformar 1 magia de tu mano en una copia aleatoria de otra magia. |
| 83 | Araña Tejedora | 4 | 1400 | 1600 | Bosque | 1 | 0 | Al colocar una trampa en campo: el rival pierde 200 LP inmediatamente. |
| 91 | Dríada del Bosque | 4 | 1400 | 1800 | Bosque | 1 | 0 | Al inicio de tu turno recuperas 50 LP si está en su hábitat. Máximo 6 turnos (300 LP total). |
| 98 | Elemental de Tierra | 4 | 1400 | 2000 | Tierra | 1 | 0 | Los monstruos aliados en casillas de Tierra adyacentes ganan +200 DEF. |
| 209 | Sacerdotisa de la Llama | 4 | 1400 | 1400 | Volcán | 1 | 0 | Cada vez que usas una magia de daño, recuperas 100 LP. |
| 85 | Sirena Encantadora | 4 | 1300 | 1700 | Océano | 1 | 0 | El monstruo rival que la ataque queda aturdido: no puede atacar el siguiente turno. |
| 163 | Golem de Sal | 4 | 1300 | 1900 | Océano | 1 | 0 | No puede ser destruido por magias. Solo por combate directo. |
| 88 | Oso Berserker | 5 | 2000 | 1200 | Bosque | 1 | 1 | Si recibe un ataque y sobrevive (el atacante es destruido): gana +400 ATK hasta el fin del turno siguiente. |
| 100 | Guerrera Amazona | 5 | 2000 | 1500 | Bosque | 1 | 1 | Si no fue atacada el turno anterior, su ATK aumenta en 300 el turno siguiente. |
| 15 | Gólem de Fuego | 5 | 1900 | 1500 | Volcán | 1 | 1 | Inflige 200 puntos de daño extra al rival cada vez que ataca exitosamente. |
| 97 | Espadachín Lunar | 5 | 1900 | 1400 | Oscuridad | 1 | 1 | En el turno del rival su ATK y DEF aumentan en 200. |
| 161 | Guerrero Solar | 5 | 1900 | 1600 | Pradera | 1 | 1 | En casillas de pradera recuperas 100 LP al inicio de cada turno. |
| 92 | Autómata de Guerra | 5 | 1800 | 1600 | Tierra | 1 | 1 | No puede ser afectado por efectos de trampas de daño menores a 400. |
| 156 | Dragón Marino | 5 | 1800 | 1500 | Océano | 1 | 1 | En océano gana +300 ATK y puede moverse 2 casillas en cualquier dirección. |
| 158 | Medusa Glacial | 5 | 1700 | 1600 | Océano | 1 | 1 | El monstruo rival que la ataque directamente queda congelado 1 turno. |
| 162 | Basilisco | 5 | 1700 | 1800 | Tierra | 1 | 1 | El monstruo rival que lo destruya en combate no puede moverse el siguiente turno. |
| 17 | Mago del Hielo | 5 | 1600 | 1400 | Montaña | 1 | 1 | Al atacar a un monstruo rival: reduce su ATK en 400 hasta el fin del turno. |
| 20 | Esqueleto Capitán | 5 | 1600 | 1100 | Oscuridad | 1 | 1 | Gana +200 ATK por cada otro monstruo no-muerto aliado presente en el campo. |
| 86 | Golem de Barro | 5 | 1600 | 2000 | Tierra | 1 | 1 | Al ser destruido: su casilla queda bloqueada por 1 turno (nadie puede pasar). |
| 165 | Druida del Bosque | 5 | 1600 | 1700 | Bosque | 1 | 1 | Al inicio de tu turno: si está en bosque, coloca 1 trampa Básica boca abajo adyacente. |
| 95 | Sacerdotisa Lunar | 5 | 1500 | 1600 | Oscuridad | 1 | 1 | Al inicio de tu turno: puedes devolver 1 trampa tuya del campo a tu mano. |
| 9 | Demonio Llameante | 6 | 2600 | 1600 | Volcán | 2 | 1 | Al ser invocado: destruye 1 carta boca abajo del rival más cercana. |
| 6 | Caballero Oscuro | 6 | 2400 | 1800 | Oscuridad | 2 | 1 | Puede atacar dos veces por turno, pero solo a monstruos rivales, no al avatar. |
| 169 | Cazador de Dragones | 6 | 2400 | 1700 | Pradera | 2 | 1 | Contra dragones: ATK y DEF se duplican. Siempre gana el combate contra dragones nivel 6 o menos. |
| 69 | Wyvern de Lava | 6 | 2300 | 1600 | Volcán | 2 | 1 | Al atacar en su hábitat inflige 400 de daño adicional al rival. |
| 79 | Valkiria Dorada | 6 | 2300 | 2000 | Pradera | 2 | 1 | Al destruir un monstruo rival: puede atacar nuevamente ese mismo turno. |
| 7 | Hechicero Arcano | 6 | 2200 | 1700 | Montaña | 2 | 1 | Cuando destruye un monstruo rival en combate, robas 1 carta adicional. |
| 71 | Ninja Sombrío | 6 | 2200 | 1500 | Oscuridad | 2 | 1 | Puede atacar sin revelar su carta. El rival no sabe su ATK hasta el impacto. |
| 10 | Guerrero de Hielo | 6 | 2100 | 2300 | Montaña | 2 | 1 | El monstruo que destruya queda congelado: no puede moverse ni atacar el turno siguiente. |
| 72 | Elemental de Viento | 6 | 2100 | 1800 | Montaña | 2 | 1 | Puede moverse 3 casillas en línea recta si no hay piezas en el camino. |
| 167 | Señor de los Lobos | 6 | 2100 | 1800 | Bosque | 2 | 1 | Invoca 1 Lobo de la Estepa boca abajo al campo al inicio de cada 3er turno. |
| 73 | Lich Menor | 6 | 2000 | 2200 | Oscuridad | 2 | 1 | Al inicio de tu turno: el rival pierde 150 LP por cada monstruo no-muerto aliado. |
| 77 | Brujo del Pantano | 6 | 2000 | 1900 | Oscuridad | 2 | 1 | Al activar una trampa tuya: el monstruo que la activó pierde 600 ATK permanente. |
| 75 | Espíritu del Mar | 6 | 1900 | 2400 | Océano | 2 | 1 | Al inicio de tu turno recuperas 50 LP si está en casilla de océano. Máximo 6 turnos (300 LP total). |
| 81 | Oráculo Ancestral | 6 | 1800 | 2300 | Montaña | 2 | 1 | Al ser invocado: revela todas las cartas boca abajo del rival durante 1 turno. |
| 213 | Ent Centenario | 6 | 1800 | 2400 | Bosque | 2 | 1 | Cada vez que recibe un ataque y no es destruido, recuperas 100 LP. |
| 74 | Mantis Cazadora | 7 | 2600 | 1300 | Bosque | 2 | 2 | Si ataca primero antes de que el rival se mueva, gana +800 ATK ese turno. |
| 8 | Bestia Salvaje | 7 | 2500 | 1400 | Bosque | 2 | 2 | En su hábitat puede moverse y atacar en el mismo turno sin restricción. |
| 82 | Troll de Montaña | 7 | 2500 | 2200 | Montaña | 2 | 2 | Gana +150 ATK y DEF por cada turno que permanezca en campo. Máximo 3 turnos (+450). |
| 12 | Dragón Tormenta | 7 | 2400 | 2000 | Volcán | 2 | 2 | Gana +500 ATK durante el turno en que es invocado. |
| 80 | Quimera Infernal | 7 | 2400 | 1700 | Volcán | 2 | 2 | Puede atacar a dos monstruos rivales adyacentes entre sí en un solo ataque. |
| 166 | Coloso de Magma | 7 | 2300 | 2400 | Volcán | 2 | 2 | Al atacar: el monstruo defensor pierde 300 DEF permanentemente aunque sobreviva. |
| 204 | Guardián de la Fosa | 7 | 2300 | 2200 | Océano | 2 | 2 | Mientras está boca arriba, los monstruos rivales que empiezan contiguos a él se mueven un paso como máximo. |
| 78 | Dragón de Hielo | 7 | 2200 | 2100 | Montaña | 2 | 2 | Congela a todos los monstruos rivales adyacentes al ser invocado por 1 turno. |
| 170 | Nigromante Supremo | 7 | 2100 | 2000 | Oscuridad | 2 | 2 | Al inicio de tu turno puede invocar 1 monstruo zombie común del cementerio boca abajo. |
| 168 | Titán de Hielo | 7 | 2000 | 2900 | Montaña | 2 | 2 | Todos los monstruos rivales adyacentes pierden 200 ATK mientras este esté en campo. |
| 11 | Gigante de Piedra | 7 | 1900 | 2800 | Tierra | 2 | 2 | En modo Defensa, los efectos de magia rivales no lo afectan. |
| 70 | Golem de Cristal | 7 | 1800 | 3000 | Tierra | 2 | 2 | Cuando absorbe un ataque en modo Defensa, el atacante recibe 300 de daño de rebote. |
| 76 | Centinela de Hierro | 7 | 1700 | 2900 | Tierra | 2 | 2 | Los monstruos rivales no pueden pasar por casillas adyacentes a este monstruo. |
| 1 | Dragón Ancestral | 8 | 3200 | 2800 | Volcán | 3 | 2 | Al atacar inflige 300 de daño extra al rival además del daño de combate. |
| 66 | Titán Solar | 8 | 3100 | 2900 | Pradera | 3 | 2 | Al inicio de tu turno inflige 200 daño a cada monstruo rival en campo. |
| 62 | Arcángel Caído | 8 | 2900 | 2700 | Montaña | 3 | 2 | Todos los monstruos aliados ganan +300 ATK mientras este esté en campo. |
| 2 | Fénix Eterno | 8 | 2800 | 2200 | Montaña | 3 | 2 | La primera vez que sea destruido, revive al final del turno con 1500 ATK. |
| 64 | Espectro del Caos | 8 | 2800 | 2600 | Oscuridad | 3 | 2 | Copia el efecto del último monstruo rival destruido en combate. |
| 224 | Dragón Esmeralda | 8 | 2800 | 2800 | Bosque | 3 | 2 | Boca arriba y en bosque: tus otros monstruos de Bosque contiguos ganan +200 ATK y DEF y, al inicio de tu turno, recuperas 100 LP por cada monstruo tuyo de Bosque boca arriba, hasta 300. |
| 68 | Reina de las Sombras | 8 | 2700 | 2800 | Oscuridad | 3 | 2 | Al activar una magia tuya: roba 1 carta adicional de tu mazo. |
| 4 | Golem Titán | 8 | 2600 | 3400 | Tierra | 3 | 2 | Recibe solo la mitad del daño de monstruos con menos de 2000 ATK. |
| 67 | Dragón de Obsidiana | 9 | 3500 | 2300 | Volcán | 3 | 3 | Sus ataques ignoran la DEF del monstruo defensor y hacen daño directo al rival. |
| 63 | Kraken Primordial | 9 | 3400 | 2200 | Océano | 3 | 3 | Al ser invocado: desplaza todos los monstruos rivales 1 casilla hacia atrás. |
| 65 | Leviatán Eterno | 9 | 3300 | 2500 | Océano | 3 | 3 | No puede ser destruido por trampas. Solo puede ser destruido en combate directo. |
| 5 | Señor del Vacío | 9 | 3100 | 2500 | Oscuridad | 3 | 3 | Las trampas rivales no tienen efecto sobre este monstruo. |
| 3 | Rey Lich | 9 | 3000 | 2600 | Oscuridad | 3 | 3 | Al inicio de cada uno de tus turnos: el rival pierde 300 LP. |
| 61 | Hidra Abismal | 9 | 3000 | 2400 | Océano | 3 | 3 | Al destruir un monstruo rival, revive con 500 ATK adicional permanente. |

## Magias

| Id | Carta | Efecto | Se activa | Duración |
|---|---|---|---|---|
| 29 | Tormenta Absoluta | Destruye todos los monstruos en el campo. El rival recibe 500 de daño por cada monstruo destruido. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 30 | Resurrección Mayor | Revive el monstruo con mayor ATK de tu cementerio y lo coloca en modo Ataque. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 31 | Trueno Devastador | Inflige 1000 puntos de daño directo a los LP del rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 32 | Escudo Arcano | Tu avatar no puede recibir daño durante este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno y el turno siguiente del rival. |
| 33 | Catapulta de Luz | Inflige daño al rival igual a la mitad del ATK de 1 monstruo tuyo elegido. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 34 | Catapulta Mágica | Destruye 1 monstruo rival a elección. El rival recibe daño igual a la mitad de su ATK. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 35 | Bola de Fuego | Inflige 600 puntos de daño directo a los LP del rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 36 | Curación | Recuperas 800 LP. No puede superar los 4000 LP máximos. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 37 | Teletransporte | Mueve 1 monstruo tuyo a cualquier casilla vacía del tablero. Puede actuar ese turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 38 | Doble Fuerza | El ATK de 1 monstruo tuyo se duplica hasta el fin de este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta el final de tu turno. |
| 39 | Oscuridad Total | El rival no puede invocar monstruos durante su próximo turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | El próximo turno del rival. |
| 40 | Lluvia de Flechas | Inflige 300 puntos de daño a todos los monstruos rivales en el campo. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 41 | Golpe Directo | Inflige 300 puntos de daño directo a los LP del rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 42 | Poción Menor | Recuperas 400 LP. No puede superar los 4000 LP máximos. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 43 | Trampa Revelada | Revela todas las cartas boca abajo del rival durante este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 44 | Robacarta | Robas 1 carta adicional de tu mazo inmediatamente. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 45 | Debilitar | Reduce el ATK de 1 monstruo rival a elección en 500 hasta el fin del turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 121 | Apocalipsis | El rival pierde 2000 LP directamente. No puede usarse si el rival tiene menos de 1000 LP. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. No sirve si el rival tiene menos de 1000 LP. | Inmediato: se resuelve al activarse. |
| 122 | Libro de la Vida | Revive hasta 3 monstruos de tu cementerio con la mitad de su ATK y DEF originales. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 123 | Intercambio Divino | Intercambia los LP actuales de ambos jugadores. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 124 | Portal Dimensional | Todos los monstruos en campo regresan a sus respectivas manos. No destruye, devuelve. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 125 | Tormenta de Arena | Inflige 500 daño a todos los monstruos rivales. Los que sobrevivan no pueden atacar este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 126 | Robo de Poder | El monstruo rival con mayor ATK pierde 800 ATK y tus monstruos ganan esos 800 ATK hasta fin de turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta el final de tu turno. |
| 127 | Invocación Masiva | Puedes invocar hasta 2 monstruos de nivel 3 o menor de tu mano sin sacrificio este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 128 | Barrera de Energía | Durante 2 turnos, todos tus monstruos en modo Defensa son inmunes a efectos de trampas. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | 2 turnos. |
| 129 | Rayo Certero | Inflige 800 puntos de daño directo al rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 130 | Curación Mayor | Recuperas 1200 LP. No puede superar los 4000 LP máximos. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 131 | Cambio de Terreno | Cambia el terreno de hasta 3 casillas a elección por el tipo que prefieras este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 132 | Escudo de Fuerza | El siguiente ataque que recibas es bloqueado completamente. El atacante recibe 200 daño. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta que recibas el próximo ataque. |
| 133 | Multiplicar | Roba 2 cartas adicionales de tu mazo inmediatamente. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 134 | Drenaje de Mana | El rival descarta 1 carta aleatoria de su mano al cementerio. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 135 | Chispa Mágica | Inflige 200 puntos de daño directo al rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 136 | Elixir Menor | Recuperas 300 LP. No puede superar los 4000 LP máximos. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 137 | Golpe de Suerte | Roba 1 carta. Si es un monstruo de nivel 3 o menor, puedes invocarlo gratis este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 138 | Señal de Alerta | Revela todas las cartas boca abajo del rival y el rival no puede activar trampas este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 139 | Impulso | Un monstruo tuyo puede moverse 1 casilla adicional este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 140 | Parálisis Leve | 1 monstruo rival a elección no puede moverse el próximo turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | El próximo turno del monstruo. |
| 181 | Torbellino | Desplaza todos los monstruos rivales 1 casilla en sentido horario alrededor del tablero. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 182 | Pacto de Sangre | Sacrifica 1000 LP propios para destruir el monstruo rival con mayor ATK en campo. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 183 | Cristalización | Convierte 1 monstruo rival a modo Defensa boca abajo. No puede cambiar de modo por 2 turnos. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Los 2 próximos turnos del monstruo. |
| 184 | Viento Favorable | Todos tus monstruos pueden moverse 1 casilla adicional este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 185 | Poción de Fuerza | 1 monstruo tuyo gana +600 ATK hasta el fin del turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta el final de tu turno. |
| 186 | Espejo del Alma | Copia el efecto de la última magia usada por el rival y lo aplica a tu favor. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 216 | Marea Alta | Tus monstruos de Océano pueden moverse 1 casilla más este turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Este turno. |
| 218 | Furia Volcánica | Tus monstruos de Volcán ganan +300 ATK hasta el fin del turno. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta el final de tu turno. |
| 220 | Savia Vital | Recuperas 150 LP por cada monstruo tuyo de Bosque en el tablero, hasta 600 LP. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Inmediato: se resuelve al activarse. |
| 222 | Bastión de Roca | Tus monstruos de Montaña boca arriba ganan +200 ATK y +200 DEF hasta el fin del próximo turno del rival. | La activas tú en tu turno, desde la mano o después de dejarla boca abajo en el tablero. | Hasta el final del próximo turno del rival. |

## Trampas

| Id | Carta | Efecto | Se activa | Duración |
|---|---|---|---|---|
| 46 | Trampa Divina | Al ser activada: niega el efecto de cualquier carta rival y destruye el monstruo que la activó. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 47 | Contragolpe | Cuando tu avatar recibe daño en combate: el rival recibe la misma cantidad de daño. | Tu avatar recibe daño en combate. | Inmediato: se resuelve al activarse. |
| 48 | Fosa sin Fondo | Se activa cuando un monstruo rival con 1500 ATK o más ataca: ese monstruo es destruido. | Un monstruo rival ataca, desde cualquier casilla del tablero. Solo si el atacante tiene 1500 ATK o más. | Inmediato: se resuelve al activarse. |
| 49 | Espejo Mágico | Cuando el rival activa una magia: devuelve esa carta a su mano sin efecto. | El rival activa una magia. | Inmediato: se resuelve al activarse. |
| 50 | Prisión de Hielo | El monstruo rival que active esta trampa queda congelado: no puede moverse ni atacar por 2 turnos. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y los 2 turnos siguientes del monstruo. |
| 51 | Alarma | Al ser activada por un monstruo rival: el rival pierde 500 LP inmediatamente. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 52 | Agujas Venenosas | El monstruo rival que active esta trampa pierde 800 ATK de forma permanente. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Permanente. |
| 53 | Barrera Arcana | Niega el efecto de 1 magia o trampa rival y la destruye. | El rival activa una magia. También cuando activa una trampa. | Inmediato: se resuelve al activarse. |
| 54 | Terremoto | La DEF de todos los monstruos rivales en campo se reduce a 0 durante 1 turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Hasta el final de tu próximo turno. |
| 55 | Bomba Mágica | Si esta carta boca abajo es destruida por el rival: le inflige 200 puntos de daño. | El rival la destruye mientras está boca abajo. | Inmediato: se resuelve al activarse. |
| 56 | Trampa Básica | El monstruo rival que active esta trampa no puede atacar durante este turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Ese turno. |
| 57 | Emboscada | Niega 1 ataque directo al avatar. El monstruo atacante regresa a su posición. | Un monstruo rival ataca directamente a tu avatar, desde cualquier casilla. | Inmediato: se resuelve al activarse. |
| 58 | Caída de Roca | El monstruo rival que active esta trampa recibe 300 puntos de daño. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 59 | Señuelo | Redirige el ataque de un monstruo rival hacia el monstruo tuyo con mayor DEF. | Un monstruo rival ataca, desde cualquier casilla del tablero. Solo si tienes otro monstruo con más DEF que el atacado. | Inmediato: se resuelve al activarse. |
| 60 | Trampa de Lodo | El monstruo rival que active esta trampa no puede moverse durante su próximo turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | El próximo turno del monstruo. |
| 141 | Juicio Final | Si el rival tiene 3 o más monstruos en campo: destruye todos sus monstruos y recibe 400 daño por cada uno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. Solo si el rival tiene 3 monstruos o más. | Inmediato: se resuelve al activarse. |
| 142 | Bucle Temporal | Cuando el rival active una magia o trampa: esa carta regresa a su mazo y el rival pierde 500 LP. | El rival activa una magia. También cuando activa una trampa. | Inmediato: se resuelve al activarse. |
| 143 | Campo Minado | Al activarse: coloca automáticamente 2 copias de Bomba Mágica en casillas adyacentes vacías. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 144 | Inversión de Fuerza | El monstruo atacante intercambia su ATK y DEF por 1 turno antes del combate. | Un monstruo rival ataca, desde cualquier casilla del tablero. Solo si el atacante tiene más ATK que DEF. | Ese turno. |
| 145 | Vórtice de Sombras | Al activarse: todos los monstruos rivales quedan boca abajo y no pueden revelarse por 1 turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Ese turno. |
| 146 | Red de Caza | El monstruo que active esta trampa no puede moverse ni atacar por 2 turnos. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y los 2 turnos siguientes del monstruo. |
| 147 | Explosión en Cadena | Al activarse: inflige 400 daño al rival y 200 daño a cada monstruo rival adyacente. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 148 | Espejo de Daño | El próximo daño que recibas es devuelto al rival. Solo funciona una vez. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Hasta que recibas el próximo daño. |
| 149 | Trampa Gravitacional | El monstruo que active esta trampa pierde 500 ATK y 500 DEF permanentemente. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Permanente. |
| 150 | Alarma Doble | Al activarse inflige 300 LP de daño al rival. Si el rival tiene 2 o más monstruos en campo: 600 LP. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 151 | Cactus Trampa | El monstruo que active esta trampa recibe 200 daño y no puede atacar este turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | El daño es inmediato; la inmovilidad dura ese turno. |
| 152 | Bache del Camino | El monstruo que active esta trampa retrocede 1 casilla y no puede moverse este turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Ese turno. |
| 153 | Niebla Espesa | Durante 1 turno el rival no puede ver los íconos de tus cartas boca abajo (aparecen como incógnitas). | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Hasta el final del próximo turno del rival. |
| 154 | Trampa Falsa | Al ser activada: no hace nada, pero el rival pierde su turno de movimiento creyendo que fue trampa real. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Ese turno. |
| 155 | Suelo Resbaladizo | El monstruo que active esta trampa se desplaza 1 casilla aleatoria y no puede atacar este turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Ese turno. |
| 187 | Trampa Maestra | Al activarse: niega todos los efectos de magia y trampa del rival durante su próximo turno completo. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Hasta el final del próximo turno del rival. |
| 188 | Cadenas del Abismo | El monstruo que active esta trampa no puede atacar, moverse ni ser invocado del cementerio por 3 turnos. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y los 3 turnos siguientes del monstruo. |
| 189 | Escudo de Espinas | Si un monstruo rival destruye uno tuyo: ese atacante recibe daño igual a la DEF del monstruo destruido. Solo se activa si tu monstruo es destruido. | Un ataque rival destruye uno de tus monstruos. | Inmediato: se resuelve al activarse. |
| 190 | Colapso del Campo | Al activarse: todas las casillas adyacentes a esta trampa quedan vacías (destruye cartas boca abajo propias y rivales). | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 191 | Trampa Multiplicada | Al activarse: coloca una copia de esta trampa en otra casilla vacía adyacente. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 192 | Barrera de Luz | Niega el primer ataque que recibas este turno. El atacante regresa a su posición original. | Un monstruo rival ataca, desde cualquier casilla del tablero. Contra un monstruo o contra tu avatar. | Inmediato: se resuelve al activarse. |
| 193 | Tormenta de Hielo | Al activarse: congela todos los monstruos rivales adyacentes por 1 turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y el turno siguiente del monstruo. |
| 194 | Grito de Guerra | Al activarse: todos tus monstruos en campo ganan +200 ATK hasta el fin del turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. Solo si tienes monstruos en el tablero. | Ese turno. |
| 195 | Trampa Espejo | El daño que iba a recibir tu avatar es infligido al monstruo atacante en su lugar. | Un monstruo rival ataca directamente a tu avatar, desde cualquier casilla. | Inmediato: se resuelve al activarse. |
| 196 | Pozo Sin Fondo | El monstruo que active esta trampa cae al pozo: vuelve a la mano de su dueño. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 197 | Nube Tóxica | Al activarse: todos los monstruos en las 4 casillas adyacentes reciben 150 de daño. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 198 | Interrupción | Al activarse: cancela la fase de movimiento del rival en su próximo turno. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | El próximo turno del rival. |
| 199 | Eco Mágico | Al activarse: vuelve a aplicar el efecto de la última trampa tuya que se activó. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. Solo si ya se activó otra trampa tuya de zona. | Inmediato: se resuelve al activarse. |
| 200 | Pacto con el Diablo | El rival gana 1500 LP pero pierde todos sus monstruos en campo. Se activa cuando el rival tiene menos de 500 LP. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. Solo si el rival tiene menos de 500 LP. Se comprueba también al terminar cada turno. | Inmediato: se resuelve al activarse. |
| 217 | Remolino Oculto | El monstruo que active esta trampa queda congelado 1 turno. Si la trampa está sobre océano: 2 turnos. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y 1 o 2 turnos siguientes del monstruo. |
| 219 | Géiser de Lava | El monstruo que active esta trampa recibe 200 de daño. Si la trampa está sobre volcán: 400. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Inmediato: se resuelve al activarse. |
| 221 | Raíces Vivas | El monstruo que active esta trampa no puede moverse ni atacar por 1 turno. Si la trampa está sobre bosque: 2 turnos. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | Lo que queda del turno y 1 o 2 turnos siguientes del monstruo. |
| 223 | Alud | El monstruo que active esta trampa pierde 300 ATK. Si la trampa está sobre montaña, además retrocede 1 casilla y se detiene. | Un monstruo rival entra o pasa por una de las 4 casillas contiguas: arriba, abajo, izquierda o derecha. También si ataca la trampa. | La pérdida de ATK es permanente. |
