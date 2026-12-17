# Investigación: mecánicas de "Yu-Gi-Oh! The Duelists of the Roses" (PS2)

Fecha de consulta de todas las fuentes: **2026-12-17**.
Objetivo: entender las mecánicas genéricas para diseñar un juego táctico ORIGINAL. No se copian textos largos.

## 0. Método y limitaciones (leer primero)

- Usé unas 25 operaciones en total: 19 WebSearch (modo standard) y 7 intentos de WebFetch.
- **Ningún WebFetch funcionó.** Ninguna página se leyó entera. Todo lo marcado como VERIFICADO sale de los **fragmentos que devuelve el buscador** sobre la página citada. Es la fuente la que lo dice, pero lo vi de forma indirecta. Antes de dar un número por definitivo, conviene abrir la página.
- Hosts bloqueados por la red de esta sesión (WebFetch):
  - `yugipedia.com`: `getaddrinfo ENOTFOUND yugipedia.com`
  - `gamefaqs.gamespot.com`: `getaddrinfo ENOTFOUND gamefaqs.gamespot.com`
  - `yugioh.fandom.com`: `getaddrinfo ENOTFOUND yugioh.fandom.com`
  - `en.wikipedia.org`: `getaddrinfo ENOTFOUND en.wikipedia.org`
  - `tvtropes.org`: `getaddrinfo ENOTFOUND tvtropes.org`
  - `kaweah.freedombox.rocks` (espejo Kiwix de Wikipedia): `getaddrinfo ENOTFOUND`
  - `breezewiki.discard.no` (espejo del wiki de Fandom): `getaddrinfo ENOTFOUND`
  - `ignoresolutions.itch.io`: `getaddrinfo ENOTFOUND`
  - `web.archive.org`: "Claude Code is unable to fetch from web.archive.org"
- Por esos bloqueos no encontré ni consulté el manual oficial escaneado, las guías de GameFAQs ni los metadatos de vídeos.

Fuente principal (vista solo en fragmentos): página "Yu-Gi-Oh! The Duelists of the Roses Gameplay" de Yugipedia, https://yugipedia.com/wiki/Yu-Gi-Oh!_The_Duelists_of_the_Roses_Gameplay. Varias redirecciones llevan a la misma página: /wiki/Summoning_Power, /wiki/Deck_Cost_(DOR). Abajo la llamo **[YP-Gameplay]**.

---

## 1. Tablero y líder (Deck Leader)

| Dato | Estado | Fuente |
|---|---|---|
| El tablero es una cuadrícula de **7x7** ("Perfect Rule") | VERIFICADO | [YP-Gameplay]; repetido en Wikipedia vía https://wikipedia.com/wiki/Yu-Gi-Oh!_The_Duelists_of_the_Roses |
| El mazo tiene un Deck Leader, que es el avatar del duelista en el campo | VERIFICADO | [YP-Gameplay]; https://yugipedia.com/wiki/Leader_Ability (página "Deck Leader") |
| El líder **representa los LP del duelista**: atacarlo con un monstruo es un ataque directo a los LP | VERIFICADO | [YP-Gameplay] |
| El líder se mueve **una vez por turno**, **no puede atacar** y en su lugar invoca en las casillas que lo rodean ("Summoning Areas") | VERIFICADO | https://yugipedia.com/wiki/Summoning_Area (página "Deck Leader"); [YP-Gameplay] |
| Si cartas enemigas o terreno LABYRINTH lo rodean y no puede moverse ni invocar, el duelista **pierde tras un turno** (como un jaque mate) | VERIFICADO | [YP-Gameplay] |
| Cualquier monstruo puede ser líder una vez que su rango ha subido al menos una vez (el rango sube participando en duelos) | VERIFICADO | [YP-Gameplay] |
| Hay **12 rangos** de líder. Al subir ganan "Leader Abilities" pasivas | VERIFICADO | [YP-Gameplay] |
| Los rangos tienen nombres militares (de NCO a "Secretary of Defence"), con umbrales de **experiencia** (p. ej. Major 4000–6999, Lt. Colonel 7000–10999, Colonel 11000–15999, Brigadier 16000–21999). Son XP, no LP | VERIFICADO (fragmento) | https://yugipedia.com/wiki/Leader_Ability |
| Tipos de habilidad: subir o bajar puntos de monstruos cercanos, aumentar LP, moverse una casilla extra. Dependen del nivel y del tipo del monstruo. Algunas solo funcionan en una zona 3x3 centrada en el líder ("Support Range") | VERIFICADO | https://yugipedia.com/wiki/Leader_Ability |
| El rango también influye en el sistema "Destiny Draw" (a más rango, más probabilidad) | VERIFICADO | [YP-Gameplay] |
| **LP iniciales**: ninguna fuente oficial que pude ver da la cifra. Un reglamento fan de Tabletop Simulator menciona "4000 u 8000", pero es una adaptación, no el juego | **NO VERIFICADO** | https://steamcommunity.com/workshop/filedetails/discussion/1911790342/2259061617873180804 (fan) |
| Si el líder es atacado: el daño va a los LP (ataque directo). No encontré si el líder tiene ATK/DEF propios en ese combate | Primera parte VERIFICADA, el resto NO ENCONTRADO | [YP-Gameplay] |

## 2. Invocación, mazo y mano

| Dato | Estado | Fuente |
|---|---|---|
| Se invoca en las casillas que rodean al líder | VERIFICADO | https://yugipedia.com/wiki/Summoning_Area |
| "Una carta por turno en una casilla adyacente al líder" | VERIFICADO solo como afirmación de un resultado de búsqueda; no supe atribuirla a una página concreta | Resultado de búsqueda junto a Yugipedia/TV Tropes |
| No hay tributos. Se usa **Summoning Power (SP)**: se empieza con **4 SP**, se ganan **3 SP** al inicio de cada turno y el máximo es **12 SP** | VERIFICADO (fragmento) | [YP-Gameplay] (URL /wiki/Summoning_Power) |
| El coste en SP de una invocación es el nivel del monstruo | **NO VERIFICADO** (solo lo dice el reglamento fan de TTS) | steamcommunity (fan), enlace de arriba |
| Fusión: se pueden marcar varias cartas de la mano para combinarlas al jugar. Si son compatibles, salen una Fusión o un Equipo (Power Up). Si no lo son, las anteriores van al Cementerio. Importa el orden en que se marcan | VERIFICADO | [YP-Gameplay] |
| Mazo de **40 cartas** sin contar al líder | VERIFICADO | [YP-Gameplay]; Wikipedia |
| **Deck Cost (DC)**: cada carta tiene un coste. El DC del mazo es la suma de las 40 cartas, sin el líder. El coste máximo de una carta es 99. Los monstruos Immortal suman +5 a lo que les daría la fórmula estándar | VERIFICADO (fórmula exacta NO vista) | [YP-Gameplay] (/wiki/Deck_Cost_(DOR)) |
| Capacidad máxima de DC del jugador y cómo crece | NO ENCONTRADO | — |
| Límite de 5 monstruos y 5 mágicas/trampas en el campo | VERIFICADO en un resumen de búsqueda atribuido a [YP-Gameplay]; otro fragmento sale cortado justo en la cifra. Tómalo con cautela | [YP-Gameplay] |
| Tamaño de mano | NO ENCONTRADO (no pude confirmar "5") | — |
| Invocación boca abajo | Indirecto: los monstruos se revelan al chocar (ver 3 y 5), así que existen cartas boca abajo. La regla exacta de colocación NO la encontré | Wikipedia vía https://www.wikiwand.com/en/Yu-Gi-Oh!_The_Duelists_of_the_Roses |

## 3. Movimiento, modos y revelado

| Dato | Estado | Fuente |
|---|---|---|
| Las cartas se mueven por la cuadrícula y **atacan moviéndose a la casilla de otra** (colisión) | VERIFICADO | [YP-Gameplay] |
| Una carta en defensa no puede moverse: si se mueve, pasa automáticamente a ataque | VERIFICADO | [YP-Gameplay] |
| Al chocar dos monstruos, ambos se ponen **boca arriba** y se resuelve el combate | VERIFICADO | Wikipedia/Wikiwand (enlace de arriba) |
| Labyrinth: no se puede entrar ni invocar en esas casillas, salvo cartas con un efecto que lo permita. Sí se puede atacar a una carta que esté en Labyrinth. Si la destruyes, tu monstruo vuelve a la casilla anterior | VERIFICADO | https://yugipedia.com/wiki/Labyrinth_(terrain) → [YP-Gameplay] |
| Casillas por turno, movimiento en diagonal, bloqueo por otras cartas | NO ENCONTRADO | — |
| El terreno no afecta al movimiento (solo a ATK/DEF) | VERIFICADO (frase "does not affect their movement") | [YP-Gameplay] |

## 4. Terrenos (10 tipos según [YP-Gameplay])

Regla general (VERIFICADO, [YP-Gameplay]): cada casilla tiene un terreno. Un tipo favorecido recibe **+500 ATK/DEF**, y el terreno no cambia el movimiento.
**Magnitud del perjuicio:** la fuente dice "disadvantage" sin dar cifra en los fragmentos. Que sea −500 es lo lógico, pero es **NO VERIFICADO**.

| Terreno | Favorece | Perjudica | Estado / fuente |
|---|---|---|---|
| Forest | Plant, Beast, Beast-Warrior, Insect, Pyro | Fiend | VERIFICADO [YP-Gameplay] |
| Wasteland | Rock, Dinosaur, Zombie, Machine | Aqua, Plant, Sea Serpent, Fish | VERIFICADO [YP-Gameplay] |
| Mountain | Fairy, Dragon, Thunder, Winged Beast | Zombie | VERIFICADO [YP-Gameplay] |
| Meadow | Warrior, Beast-Warrior | Spellcaster | VERIFICADO [YP-Gameplay]; https://yugipedia.com/wiki/Meadow_(terrain) |
| Sea | Aqua, Thunder, Fish, Sea Serpent | Pyro, Machine | VERIFICADO [YP-Gameplay] |
| Dark | Spellcaster, Fiend, Zombie | Fairy | VERIFICADO [YP-Gameplay] |
| Toon | Monstruos Toon/"Comic" | **Todos los demás** | VERIFICADO; magnitud NO VERIFICADA |
| Crush | Immortal | Al entrar, se destruye cualquier monstruo de otro tipo con **ATK ≥ 1500** | VERIFICADO [YP-Gameplay] |
| Labyrinth | — | Casilla intransitable (ver 3) | VERIFICADO |
| Normal | Sin efecto | Sin efecto | VERIFICADO [YP-Gameplay] |

Notas:
- Reptile es el único tipo sin ventaja ni desventaja en ningún terreno, salvo Toon, que perjudica a todo lo que no sea Toon. VERIFICADO, [YP-Gameplay].
- Un espejo del wiki de Fandom llama "Desert" al equivalente de Wasteland. Solo lo vi en un fragmento; https://breezewiki.discard.no/yugioh/wiki/Terrain (bloqueado al abrirlo).
- No encontré terrenos con coste de movimiento distinto. La fuente dice que el terreno no afecta al movimiento; las únicas casillas especiales son Labyrinth (intransitable) y Crush (destruye al entrar).

## 5. Combate

| Dato | Estado | Fuente |
|---|---|---|
| Se combate por colisión. Las comparaciones de ATK y DEF siguen la lógica del juego de cartas (TCG) | VERIFICADO (genérico) | [YP-Gameplay] |
| Al chocar, ambos monstruos se revelan y se restan los LP "como corresponda" | VERIFICADO (sin detallar) | Wikipedia/Wikiwand |
| Atacar al líder es un ataque directo a los LP | VERIFICADO | [YP-Gameplay] |
| Detalle de ataque contra ataque, ataque contra defensa, empate y daño a LP en defensa | **NO VERIFICADO para este juego.** En el TCG general, el atacante destruye al defensor si su ATK supera la DEF, sin daño a LP salvo efectos de perforación. Ninguna fuente confirma que DotR use exactamente esa regla | https://yugipedia.com/wiki/Life_Points (TCG, no DotR) |

## 6. Guardian Stars / afinidades

NO ENCONTRADO para este juego. Las búsquedas no devolvieron nada sobre Guardian Stars en DotR. En DotR la "afinidad" visible es la de tipo contra terreno (sección 4). No afirmo ni descarto que existan.

## 7. Victoria y límite de turnos

| Dato | Estado | Fuente |
|---|---|---|
| Pierdes si tu líder queda bloqueado sin poder moverse ni invocar (tras un turno) | VERIFICADO | [YP-Gameplay] |
| Pierdes si tus LP (los del líder) llegan a 0 | Se deduce de "el líder representa los LP", pero ningún fragmento lo dice literalmente | [YP-Gameplay] |
| Quedarse sin mazo, límite de turnos | NO ENCONTRADO | — |

## 8. Catálogo de cartas

- Total de cartas del juego: no está verificado en ninguna fuente primaria. La única cifra que vi es **853 cartas**, en la página de un remake fan (itch.io, IgnoreSolutions). Ese remake importó la lista del wiki de Yu-Gi-Oh en CSV. Es NO VERIFICADO para el juego original: https://ignoresolutions.itch.io/yu-gi-oh-duelists-of-the-roses-remake-beta/devlog/136186/lets-talk-data (bloqueado al abrirlo).
- El set "Duelists of the Roses promotional cards" tiene 3 cartas físicas que venían con el juego. No es el catálogo del juego: https://yugipedia.com/wiki/Yu-Gi-Oh!_The_Duelists_of_the_Roses_promotional_cards
- Hay una galería de cartas en https://yugipedia.com/wiki/Category:Yu-Gi-Oh!_The_Duelists_of_the_Roses, pero no pude abrirla.
- **Cobertura real del catálogo: 0 cartas con ATK/DEF vistas. No calculé ninguna distribución** (promedio o máximo por nivel) porque no tengo datos. No invento cifras.

## 9. Problemas de diseño señalados por la comunidad

| Dato | Estado | Fuente |
|---|---|---|
| Recepción crítica mixta. Las críticas se centran en el gameplay, la falta de innovación y la **dificultad alta** | VERIFICADO | Wikipedia vía https://wikipedia.com/wiki/Yu-Gi-Oh!_The_Duelists_of_the_Roses |
| Un usuario se queja de que algunos campos de batalla (mapas de terreno) son "poco razonables" | VERIFICADO (una opinión) | https://www.gamespot.com/yu-gi-oh-the-duelists-of-the-roses/user-reviews/2200-347619/ |
| División entre jugadores: unos prefieren la dificultad de Forbidden Memories y otros DotR por su jugabilidad única y mejor pool de cartas | VERIFICADO (fragmento cortado) | https://www.tvtropes.org/pmwiki/pmwiki.php/YMMV/YuGiOhTheDuelistsOfTheRoses |
| Estancamiento por defensas altas, partidas largas, IA lenta | **NO ENCONTRADO**: ninguna búsqueda lo confirmó | — |

## 10. Datos de publicación

- Japón: 6 de septiembre de 2001. Norteamérica: **16 de febrero de 2003** (no 2002). Europa: 26 de septiembre de 2003. VERIFICADO: https://yugipedia.com/wiki/Yu-Gi-Oh!-related_Video_Games ; Giant Bomb https://giantbomb.com/wiki/Games/Yu_Gi_Oh_The_Duelists_of_the_Roses

## 11. Ideas abstractas útiles para un diseño original (análisis propio, no datos de fuente)

- **Líder vulnerable que no ataca y es el punto de invocación.** Crea tensión entre arriesgar al líder para desplegar más adelante y protegerlo.
- **Derrota por encierro** (estilo jaque mate) además de por LP.
- **Recurso de invocación con tope** (empiezas con 4, ganas 3 por turno, máximo 12) en lugar de tributos.
- **Terreno que modifica estadísticas por tipo con una cifra fija** (+500), más dos casillas especiales: una intransitable y otra que destruye a las unidades fuertes que no son de su tipo.
- **Información oculta**: las unidades boca abajo se revelan al chocar.
- **Coste de mazo** que limita el poder total del mazo y crece con la progresión.

## Pendiente para cerrar huecos (requiere permitir hosts)

Hay que permitir `yugipedia.com`, `gamefaqs.gamespot.com` y `en.wikipedia.org` (y opcionalmente `itch.io` y `tvtropes.org`). Con eso se podría confirmar: LP iniciales, casillas de movimiento y diagonales, la tabla exacta de combate, la cifra del perjuicio de terreno, la fórmula del DC, el tamaño de mano, el límite de turnos y el catálogo con ATK/DEF para calcular distribuciones.
