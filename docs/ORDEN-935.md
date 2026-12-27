# Orden 20261227-935: fragmentos del Sello y mazos de la campaña

## 1. Fragmentos del Sello
- Cada jefe vencido da un fragmento: diez en total. La campaña muestra el Sello, cuántos hay reunidos y quién guarda el siguiente. Al ganar uno nuevo, la pantalla de victoria lo avisa.
- Se deducen del avance guardado. Una partida anterior recibe los de los jefes que ya venció, y repetir un jefe no da otro.
- **Sin ventaja:** no dan recompensas y el duelo no los consulta. Una prueba compara el inicio de un duelo con 0 y con 10 fragmentos: es idéntico.
- En el capítulo 10, el Rey de las Sombras decía que el jugador ya traía los diez fragmentos. Ahora dice nueve, porque el último lo guarda él.

## 2. Un mazo por rival
`juego/campana.js` tiene 50 mazos distintos de 40 cartas (24 monstruos y 16 magias o trampas), cada uno con su carta emblema. Ejemplos: El Cazador Furtivo lleva Elfo Arquero; La Araña Gigante, Araña Tejedora; El Leviatán, Leviatán Eterno.

- No cambian dificultad, LP, recompensas ni cartas.
- Los monstruos de reinos reservados siguen saliendo solo en los territorios 8 y 10. Por eso la Ciudadela usa los gólems disponibles, no los de Tierra.
- Las cartas avanzadas aparecen solo en los territorios 9 y 10.

## 3. Dificultad medida
Porcentaje de duelos que gana el rival contra las cuatro barajas iniciales, manejadas siempre por la misma lógica automática.

| Territorio | Antes | Después | Por nivel, después |
|---|---|---|---|
| 1. Amanecer | 33,5 | 16,5 | 0 · 6 · 14 · 26 · 36 |
| 2. Bosque | 63,0 | 44,5 | 35 · 24 · 35 · 63 · 66 |
| 3. Fuego | 65,5 | 55,0 | 47 · 54 · 45 · 58 · 72 |
| 4. Tundra | 60,0 | 56,5 | 46 · 53 · 53 · 60 · 70 |
| 5. Abismo | 70,0 | 62,5 | 59 · 63 · 63 · 55 · 74 |
| 6. Ciudadela | 64,0 | 69,0 | 68 · 65 · 65 · 69 · 79 |
| 7. Desierto | 57,5 | 73,5 | 74 · 71 · 70 · 66 · 86 |
| 8. Cementerio | 74,5 | 79,7 | 68 · 80 · 73 · 88 · 90 |
| 9. Caos | 63,0 | 84,8 | 78 · 85 · 84 · 90 · 88 |
| 10. Oscuridad | 86,5 | 87,8 | 85 · 79 · 90 · 94 · 91 |

- **Muestra:** antes, 200 duelos por territorio. Después, 400, y 600 en el 3, 4 y 8, que se volvieron a medir tras el último ajuste. Semillas no usadas para ajustar.
- **Error:** unos 3,5 puntos por territorio antes y 2,5 después; por nivel, 4 a 6. Los territorios 3 y 4 quedan empatados dentro de ese margen, y dentro de un territorio los niveles no siempre suben uno a uno.
- **Límite:** mide mazos, no personas, y siempre con barajas iniciales. Un jugador que llega al territorio 8 tendrá mejores cartas. El primer territorio es fácil a propósito: ahí el rival tiene menos LP y juega peor.
- Uno de los 4.000 duelos de la medición general no terminó en 120 turnos. No hubo errores.

Repetir: `node juego/test/campana-dificultad.js 80 hard 2000000` (`MUNDOS=3,8` limita los territorios). Usa `simular.js` con `NIVELES`.

## 4. Error corregido
Si el rival lanzaba dos Drenajes de Maná seguidos contra la última carta de la mano, el segundo detenía el duelo. Ahora esa magia se vuelve a comprobar antes de actuar y el rival la conserva.

## 5. Se conserva de la orden 933
0 LP definitivo, alcance de cartas especiales, mazos de los reinos e historia de diez capítulos: sus pruebas siguen pasando. En la historia solo cambió la frase citada arriba.

## Pruebas
641 de 641 automáticas, 10 nuevas. **Sin revisar en pantalla:** la tarea corrió sin nadie presente y abrir el servidor local de vista previa necesita aprobación. El contenido de las dos pantallas de campaña se comprobó solo por código.

## Sin avanzar en esta orden
Mapa del mundo, pantallas pendientes, música, efectos y tráiler siguen como en `PLAN-SIGUIENTE-BLOQUE.md`. La 0.9.2 no se desplegó y no incluye estos cambios.

## Para decidir
El Almirante Oscuro se describe como «No-muertos submarinos», pero los no-muertos están reservados fuera de Oscuridad y su mazo es una flota de Océano. Convendría cambiar esa descripción; no se tocó porque una prueba protege los textos de la campaña.
