# Informe: orden 20261216-005-claude-code

**Duel Arena Legends: implementación táctica y equilibrio de cartas**

- **Fecha:** 2026-12-17 (America/Santiago).
- **Autor:** Claude Code, en ejecución programada.
- **Rama:** `claude/orden-20261216-005-claude-code`. El PR queda sin fusionar.
- **Alcance:** no se modificó `index.html`, `sw.js`, `manifest.json` ni el workflow de Pages. GitHub Pages solo publica desde `main`, así que esta rama no despliega nada. No hubo gastos ni APIs de pago.

## 1. Resumen ejecutivo

1. **Base táctica funcional y separada del juego** (`tactico/`):
   - Motor de reglas puro y reproducible.
   - IA de dos niveles.
   - Simulador.
   - 16 pruebas automáticas, todas aprobadas.
   - Demo jugable sin servidor, verificada en Chromium en escritorio y móvil, sin errores de consola ni desbordamiento horizontal.
2. **Catálogo original** de 62 monstruos y 13 magias/trampas:
   - Las estadísticas salen de una **fórmula de presupuesto por nivel**, no de valores sueltos.
   - Tiene topes anti-muro y 4 roles: ofensivo, defensivo, apoyo y especialista.
   - Hay 10 palabras clave con coste explícito.
   - 9 terrenos, con **sombra** y **hielo** funcionales: en el juego actual ningún monstruo tiene hábitat de hielo.
3. **Hallazgo principal de equilibrio:** se simularon 2160 partidas por escenario con las **estadísticas actuales** de `index.html`.
   - El mazo de dragones y demonios gana el **97,5 %** y el de marinos y gélidos el **19 %**.
   - Con el catálogo nuevo, todos los mazos quedan entre **39,8 % y 54,5 %**.
   - El primer jugador gana el 53,1 %.
4. **Pendiente de decisión de Mauricio:** integrar el motor en `index.html` (fase 2). No se hizo, para conservar el juego actual tal como está.

## 2. Auditoría del juego actual (evidencia: `index.html` en main, commit `4543ab1`)

| Aspecto | Evidencia | Consecuencia |
|---|---|---|
| Catálogo | 200 cartas: 113 monstruos, 43 magias y 44 trampas (`CARDS`, línea ≈2031) | Base amplia, pero sin una fórmula de equilibrio |
| Efectos | Escritos a mano por `card.id` dentro de `combat()` (≈4906) y repetidos en `aiCombat()` (≈7189) | Cada carta nueva exige tocar dos rutas, con riesgo de que el jugador y la IA se comporten distinto. No se pueden simular sin la interfaz |
| Rebote contra DEF | Si `atkVal < defVal` el atacante **se destruye** y además recibe la diferencia (≈5150) | Atacar a lo desconocido sale muy caro, lo que favorece el estancamiento defensivo |
| Defensas altas | Nivel 7: DEF media 2225, superior al ATK medio de 2200. Máximo de DEF: 3000 (nivel 7) y 3400 (nivel 8) | Hay muros difíciles de superar |
| Terreno de hielo | Existe en `TERRAINS`, pero ningún monstruo tiene `habitat:'ice'` | Es un terreno sin efecto, solo decorativo |
| Bono de arena | `getArenaCombatBonus` usa `PLAYER.currentArena` en lugar del estado de la partida | Es frágil si se juega una arena distinta de la seleccionada |
| Fin por tiempo | No hay límite de turnos; el empate solo ocurre cuando se agota el mazo (≈3917) | Las partidas pueden alargarse sin fin |
| Pase premium | `buyBattlePass()` activa el premium con un `confirm()` simulado, sin pago real. Incluye "cartas épicas y legendarias exclusivas" | No cobra, pero el diseño es **pay-to-win**: se recomienda cambiarlo (sección 7) |
| Compra de gemas | `buyGems()` avisa honestamente que la compra no está disponible | Correcto |

Distribución ATK/DEF del catálogo actual, medida sobre los 113 monstruos de `index.html`:

| Nivel | Cartas | ATK medio | ATK máx | DEF media | DEF máx | DEF > ATK |
|---|---|---|---|---|---|---|
| 1 | 12 | 663 | 800 | 704 | 900 | 5 |
| 2 | 18 | 1064 | 1300 | 908 | 1300 | 5 |
| 3 | 8 | 1100 | 1400 | 1275 | 1800 | 4 |
| 4 | 22 | 1659 | 2000 | 1373 | 2000 | 6 |
| 5 | 14 | 1757 | 2000 | 1536 | 2000 | 4 |
| 6 | 14 | 2171 | 2600 | 1900 | 2400 | 4 |
| 7 | 12 | 2200 | 2600 | 2225 | 3000 | 5 |
| 8 | 7 | 2871 | 3200 | 2771 | 3400 | 2 |
| 9 | 6 | 3217 | 3500 | 2417 | 2600 | 0 |

Tipos: guerrero 23, bestia 22, roca 13, hechicero 13, zombi 12, acuático 11, alado 9, dragón 7 y demonio 3. **No hay ningún monstruo de tipo máquina**, aunque `HABITAT` lo menciona.

## 3. Referencia: The Duelists of the Roses (mecánicas genéricas)

El anexo completo, con enlaces y marcas VERIFICADO / NO VERIFICADO, está en [`INVESTIGACION-REFERENCIA.md`](INVESTIGACION-REFERENCIA.md).

**Cobertura real: limitada.**
- La red de la sesión bloqueó yugipedia.com, gamefaqs.gamespot.com, en.wikipedia.org, fandom y web.archive.org (`ENOTFOUND`).
- Los datos salen de fragmentos de buscador; no se leyó ninguna página completa.
- **No se pudo ver el catálogo de cartas del juego de referencia** (0 cartas con ATK/DEF), así que no se calculan sus distribuciones. No se inventan cifras.

Mecánicas verificadas y cómo se adoptan con identidad propia:

| Referencia (verificado) | Decisión en Duel Arena Legends |
|---|---|
| Tablero de 7×7 | Igual, 7×7 |
| El líder representa los LP, se mueve una vez por turno, **no ataca** e invoca a su alrededor | Igual, como mecánica genérica (`ataqueLider: 0`, configurable) |
| Recurso de invocación: empieza en 4, +3 por turno, máximo 12 | **Esencia**: empieza en 3 (4 para el segundo jugador), +3 por turno, máximo 10. El coste es el nivel |
| Terreno: +500 al tipo favorecido; no afecta al movimiento | +400 al favorecido y −300 al penalizado. El movimiento no cambia |
| Colisión: atacar es moverse a la casilla rival; las cartas boca abajo se revelan al chocar | Igual: atacar adyacente y revelar. El ganador avanza a la casilla |
| Mazo de 40 con coste de mazo | Mazo de 30 con curva obligatoria y tope de coste de 95 (partidas para móvil) |
| Derrota del líder por encierro | **No implementado** en v0.1 (propuesto para v0.2) |
| Fusiones, rangos de líder, terrenos Toon, Crush y Labyrinth | No se copian. Se proponen equivalentes originales en la hoja de ruta |

No se copiaron cartas, nombres, arte ni código. Los 75 nombres del catálogo son originales.

## 4. Simulación

Comando: `node tactico/simular.js --partidas 2160 --semilla 7000`. Tardó 8,3 s para 10 800 partidas. Los resultados completos están en [`simulacion.json`](simulacion.json).

Cada escenario reparte 2160 partidas entre las 36 combinaciones de 6 mazos y las 8 arenas. La IA juega en nivel normal salvo en el escenario B.

| Escenario | Turnos (media) | Destrucciones por partida | Ataques por partida | % rebote | % al límite de 40 turnos | Racha máx. sin cambios | Gana el 1.º | Rango de victoria por mazo |
|---|---|---|---|---|---|---|---|---|
| A · reglas y catálogo nuevos | 25,8 | 8,50 | 10,15 | 1,6 | 12,1 | 5,8 | 53,1 % | **39,8–54,5 %** |
| B · igual que A, IA difícil | 27,4 | 7,50 | 8,95 | 2,9 | 21,2 | 6,9 | 51,0 % | 38,5–56,7 % |
| C · reglas legado + catálogo nuevo | 25,8 | 8,47 | 9,96 | 0 | 12,4 | 5,9 | 52,8 % | 41,0–54,0 % |
| D · reglas nuevas + estadísticas actuales | 27,4 | 6,95 | 7,53 | 1,6 | 15,2 | 7,8 | 51,8 % | **19,2–97,5 %** |
| E · reglas legado + estadísticas actuales | 27,4 | 6,89 | 7,33 | 0 | 15,6 | 7,9 | 51,7 % | **18,8–97,3 %** |

Lectura de los resultados:
- **El catálogo es la causa principal del desequilibrio.** Compárese A con D:
  - Con el catálogo nuevo hay un 22 % más de destrucciones y un 35 % más de ataques por partida.
  - El rango de victoria por mazo pasa de 78 puntos (19–97 %) a 15 puntos (40–54 %).
- **Regla de rebote:** la IA casi nunca ataca a una DEF mayor (1,6 % de los ataques), así que en IA contra IA el cambio de regla (A contra C) apenas se nota.
  - Su efecto esperado es sobre jugadores humanos, que atacan a cartas boca abajo sin saber qué hay.
  - **Esto es una hipótesis, sin medir.** Para medirla hace falta un registro de partidas humanas en la fase 2.
- **Estancamiento:** entre el 12 % (IA normal) y el 21 % (IA difícil) de las partidas llegan al límite de 40 turnos. La IA difícil juega más defensiva.
  - **Es el punto débil que queda.** Hay propuestas en la sección 6.
- **Iniciativa:** el primer jugador gana entre el 51 % y el 53 %. Se corrigió una asimetría del motor: el segundo jugador recibía +3 de Esencia en su primer turno. Ahora hay simetría y +1 de compensación para el segundo.
- **Regresión automática:** `test/motor.test.js` falla si algún mazo sale del 30–70 %, si el primer jugador sale del 40–60 %, si más del 25 % de las partidas llegan al límite o si la duración sale de 12–36 turnos (360 partidas con semilla fija).

## 5. Cambios de equilibrio y su justificación

Cada cambio se midió con 1440 partidas por escenario, con el criterio "ningún mazo fuera de 40–60 %".

| Iteración | Cambio | Motivo medido | Resultado |
|---|---|---|---|
| 1 | Presupuesto de `1100+350·L` a `1000+450·L` | Las estadísticas de nivel alto (2400 ATK en nivel 9) quedaban por debajo del juego actual y de los daños de magia | Escala parecida a la actual (nivel 9: ATK de hasta 3000) |
| 2 | Arenas nuevas *Llanura* y *Cantera*; el bosque deja de penalizar a autómatas | Guerreros y autómatas no tenían ninguna arena dominante: Hierro ganaba el 25 % | Hierro sube al 36–54 % |
| 3 | La sombra deja de penalizar a arcanos; el volcán solo favorece a dragones; la montaña favorece a alados y gélidos | Los tipos de Brasa tenían 3 terrenos favorables y Brasa ganaba el 64–67 % | Brasa baja al 51,7 % |
| 4 | **Curva de mazo obligatoria** (10/8/4) y tope de coste de 95 | El nivel medio de los mazos iba de 2,45 a 4,32. Como solo se invoca una vez por turno, el nivel alto domina | Desaparece la dependencia de la composición |
| 5 | Coste de palabras clave: volador 200→500, guardián 200→100, aura 300→200, sanador 250→150, represalia 200→150, robusto 150→100, asedio 250→200 | Volador (diagonal y sin penalización) estaba barato: Cielos ganaba el 69 %. Las claves defensivas o de apoyo estaban caras | Cielos baja al 53,5 % |
| 6 | Esencia simétrica y +1 para el segundo jugador | El segundo jugador tenía +3 de Esencia en su primer turno | El primer jugador queda entre 51 % y 53 % |

## 6. Hoja de ruta propuesta

**Fase 2: integración en el juego (requiere aprobación):**
- Sustituir `combat()` y `aiCombat()` por llamadas a `motor.js`.
- Migrar los efectos por id a palabras clave declarativas.
- Mantener las 200 cartas actuales como colección y renormalizar sus estadísticas con la fórmula de presupuesto.

**Antiestancamiento v0.2, que hay que medir antes de adoptar:**
- (a) Derrota por encierro del líder, como en la referencia.
- (b) Desde el turno 24, "marea": −200 de DEF por turno a todos los monstruos en defensa.
- (c) Que un líder a mitad de LP gane +1 de Esencia por turno.

**Más mecánicas originales:**
- Terreno especial *Ruinas* (intransitable).
- *Grieta ígnea*: destruye al entrar a los monstruos no ígneos de nivel ≥ 6.
- Fusión original por pares de tipos, por ejemplo guerrero + bestia = "jinete".

**IA:** búsqueda a 1 jugada con evaluación de respuesta rival, y perfil "agresivo" para bajar el porcentaje de partidas que llegan al límite.

## 7. Progresión, temporadas y economía (diseño, sin cobros reales)

Inspirada en la estructura de progresión por arenas de los juegos de cartas competitivos para móvil, sin copiar su contenido.

- **Arenas por trofeos:** las 8 arenas del motor se desbloquean de forma progresiva.
  - Cada arena aporta su terreno dominante y **cartas de su tipo al cofre de recompensa**.
  - La arena define *qué* juegas, no *cuánto poder* tienes.
- **Temporadas de 4 semanas:**
  - Al terminar, los trofeos bajan de forma suave (solo lo que pase de cierto umbral se reduce a la mitad).
  - Cada temporada trae una "arena destacada" con reglas de terreno modificadas. Es variedad sin inflación de poder.
- **Colección sin pagar por poder:**
  - Todas las cartas jugables se consiguen jugando: cofres por victoria y misiones diarias, que ya existen en el juego.
  - El **pase de temporada** gratuito da cartas. El hipotético pase premium daría solo **cosméticos** (marcos, dorsos, efectos de tablero o avatares de líder). Hoy el premium simulado incluye "cartas épicas y legendarias exclusivas": se recomienda quitarlas.
  - Para emparejar se usa el nivel de la carta capado por arena (como el "nivel de torneo"), así el progreso no da ventaja dominante.
- **Moneda:** solo oro ganado jugando, que sirve para mejorar cartas hasta el tope de la arena, y comodines duplicados que se convierten en oro.
  - Sin gemas compradas en esta fase.
  - `buyGems()` ya informa que no hay compras reales y así debe seguir.

## 8. Coordinación con Antigravity (orden 006)

- No existe en `main` del centro de control un archivo `ordenes/*-006-antigravity.json` vinculado a esta orden. Por eso no hubo intercambio directo.
- Para Antigravity queda una interfaz estable:
  - `DAL_MOTOR.visible(estado, jugador, f, c)` da la vista pública de cada casilla.
  - Las clases CSS `t-<terreno>` sirven para los conceptos visuales.
  - `docs/CATALOGO.md` es la fuente de nombres y estadísticas para las ilustraciones.
- Las capturas de la demo están en `docs/capturas/`.

## 9. Herramientas realmente usadas y limitaciones

- **Usadas:** Node 22 (sin dependencias externas), Chromium y Playwright preinstalados (verificación de la demo y capturas), y búsqueda web en modo estándar.
- **Limitaciones de la investigación:** la red bloqueó las fuentes de referencia (sección 3). Para completarla hay que permitir esos hosts en el entorno o hacer una consulta manual.
- **Limitaciones del simulador:**
  - Las estadísticas "actuales" (escenarios D y E) usan solo ATK, DEF, nivel y tipo de las cartas de `index.html`. Sus efectos únicos por id no se modelan.
  - Los resultados son IA contra IA y no sustituyen pruebas con personas.
- **La demo** es funcional pero básica: sin arte ni animaciones. La dirección visual corresponde a Antigravity o a la fase 2.
