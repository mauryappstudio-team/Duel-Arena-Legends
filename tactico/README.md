# Módulo táctico (base v0.1)

Base de reglas **independiente** de `index.html`: no cambia el juego publicado, solo agrega esta carpeta. Se integrará en el juego cuando Mauricio lo apruebe.

| Archivo | Qué es |
|---|---|
| `catalogo.js` | Catálogo original: 62 monstruos y 13 magias/trampas, terrenos, palabras clave y mazos. Las estadísticas se calculan con una fórmula de presupuesto |
| `motor.js` | Motor de reglas puro, sin DOM y con azar por semilla (partidas reproducibles) |
| `ia.js` | IA heurística, con niveles normal y difícil. No ve las cartas boca abajo del rival |
| `simular.js` | Simulador IA contra IA con 5 escenarios. Compara las reglas y el catálogo nuevos con los actuales |
| `demo.html` | Demo jugable contra la IA. Funciona sin servidor ni internet: basta abrir el archivo |
| `test/motor.test.js` | 16 pruebas: reglas, catálogo, reproducibilidad y regresión de equilibrio |
| `generar-catalogo-md.js` | Genera `docs/CATALOGO.md` desde `catalogo.js` |
| `docs/INFORME.md` | Informe de la orden: auditoría, referencias, métricas, cambios y progresión |

## Uso (Node 18 o superior, sin dependencias)

```bash
node --test tactico/test/*.test.js                 # pruebas
node tactico/simular.js --partidas 2160 --semilla 7000 --json tactico/docs/simulacion.json
node tactico/generar-catalogo-md.js                # regenera el catálogo en Markdown
# demo: abrir tactico/demo.html en el navegador
```

## Reglas v0.1, en resumen

- **Tablero:** 7×7, con terreno por casilla y una disposición en simetría puntual para que ningún lado tenga ventaja.
- **Arenas:** 8, cada una con un terreno dominante (≈40 %): Plaza, Bosque, Volcán, Abismo de Sombras, Glaciar, Cumbres, Llanura y Cantera.
- **Líderes:** empiezan en el centro de su fila de fondo con 4000 LP. Se mueven 1 casilla por turno, también en diagonal, y **no atacan**.
- **Esencia:**
  - Empiezas con 3; el segundo jugador recibe +1 de compensación.
  - Desde tu segundo turno ganas +3 por turno, con un máximo de 10.
  - Invocar un monstruo cuesta su nivel. Las magias tienen su propio coste.
- **Invocación:** 1 por turno, en una casilla libre junto al líder (también en diagonal). Puede ser boca abajo, en defensa. Máximo 6 monstruos en el campo.
- **Acción de cada monstruo:** una por turno. Puede moverse 1 casilla ortogonal, atacar a un enemigo adyacente o cambiar de modo. Un monstruo recién invocado no actúa ese turno, salvo que tenga *carga*.
- **Terreno:** el tipo favorecido recibe +400 ATK/DEF y el penalizado −300. *Volador* ignora la penalización.
- **Combate:**
  - **ATK contra ATK:** se destruye el más débil y su líder recibe la diferencia. Si empatan, se destruyen ambos.
  - **ATK contra DEF, cuando el ATK es mayor:** el defensor se destruye. Su líder solo recibe daño si el atacante es *perforante*.
  - **ATK contra DEF, cuando el ATK es menor (rebote):** el atacante **sobrevive**, su líder recibe la diferencia y el defensor pierde **300 de DEF** de forma permanente por desgaste (*robusto* lo evita).
  - **Ataque al líder:** se resta el ATK completo a sus LP.
- **Fin de la partida:**
  - Gana quien deje al líder rival en 0 LP.
  - Si te toca robar y no tienes cartas en el mazo, pierdes.
  - Al llegar al turno 40, gana quien tenga más LP.

Detalle y justificación de cada regla en `docs/INFORME.md`.
