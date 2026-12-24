# Orden 20261224-915-claude-code — versión integrada para probar

Reúne los PR #20, #21 y #22 y, por herencia, los #6, #7, #9, #10, #11 y #12 (los sonidos del #8 ya venían incluidos). Sin fusionar, sin publicar y sin gastos.
Las 200 cartas, sus textos y sus valores no cambian.

## Cómo probarlo

**En el computador, sin instalar nada**
1. En GitHub, abrir la rama `claude/orden-20261224-915-claude-code` → **Code** → **Download ZIP**.
2. Descomprimir y abrir `index.html` con Chrome o Edge.

**En el teléfono, por el wifi de la casa** (requiere Python en el computador)
1. En la carpeta descomprimida: `python -m http.server 8790`
2. En el teléfono: `http://<IP del computador>:8790`. La IP aparece con `ipconfig` en Windows.
3. Si Windows pregunta por el firewall, permitir solo **redes privadas**. Al terminar, cerrar con Ctrl+C.

**Qué mirar:** la portada; «Duelo rápido vs IA»; colocar una trampa junto a tu avatar y esperar a que el rival se acerque.
La partida se guarda en cada navegador por separado.

## Qué cambió

**Portada.** Están activas las 11 piezas oficiales; los duelistas llevan cartas. El marco de la barra inferior conserva
sus esquinas (`barra-marco.webp` es un recorte de `boton-y-barra`). Los textos caben en sus marcos y todo se ve sin
desplazar desde 360×640. Los botones pequeños de la cabecera tienen más área táctil.

**Trampas.** Las 44 están en `juego/trampas.js` y funcionan igual para el jugador y para la IA. Antes varias no hacían
nada, afectaban al bando equivocado o se gastaban sin cumplir su condición.
- Fosa sin Fondo destruye al atacante con 1500 ATK o más.
- Las trampas de ataque y de magia responden desde cualquier casilla; las demás, cuando el rival queda junto a ellas.
- «N turnos» son N turnos propios completos del afectado. Antes, una congelación no detenía a los monstruos del jugador.
- El daño a un monstruo sigue la regla de Lluvia de Flechas: su dueño pierde esos LP y el monstruo cae si no lo resiste.
- Se respetan las cartas que hablan de trampas: Señor del Vacío, Leviatán, Autómata, Tritón, Fantasma Menor, Guerrero del
  Océano, Centinela, Brujo, Araña, Barrera de Energía y Señal de Alerta.

**Otras reglas corregidas**
- El avatar del jugador podía atacar varias veces por turno. Ahora actúa una vez, como el de la IA.
- El avatar y los monstruos del jugador también activan trampas al avanzar, como los de la IA.
- Trampa Revelada no mostraba nada y desactivaba las trampas para siempre. Ahora las muestra durante el turno.

## Equilibrio de la IA

Duelos completos simulados (`juego/test/simular.js`). El jugador simulado usa la misma lógica en nivel Medio, así que
sirve para comparar versiones, no para predecir resultados con personas.

| Dificultad | IA gana antes | IA gana ahora | IA gana con mazo rival al azar (ensayo) |
|---|---|---|---|
| Fácil | 52 % | 50 % | 33 % |
| Media | 70 % | 72 % | 40 % |
| Difícil | 73 % | 74 % | 42 % |

Antes y ahora: 600 duelos por fila; el ensayo, 500. Los duelos sin terminar tras 120 turnos cuentan como no ganados: entre
1 % y 13 % hoy, y entre 26 % y 31 % en el ensayo.

- Las trampas nuevas casi no mueven la dificultad.
- **Media y Difícil son casi iguales.**
- **El desequilibrio viene del mazo:** la IA siempre usa Imperio Dragón, o Legión No-Muerta si el jugador lleva Dragón.
  No se cambió: es una decisión de diseño de Mauricio.

## Pendiente

- **No fusionar a `main` todavía.** Eso publica en GitHub Pages, y `pages.yml` no copia `av/` ni `juego/`: el sitio
  quedaría sin ilustraciones, sin IA y sin trampas. Cambiar ese archivo requiere autorización.
- El PR #5 (módulo táctico) es otro motor de juego y no se integró.
- Sacerdotisa Lunar y Druida del Bosque aún no aplican sus efectos con trampas propias. La magia Debilitar resta 1000 ATK
  en vez de 500, y no los devuelve al terminar el turno. Son defectos anteriores.
- 158 de 200 cartas siguen con boceto; las produce la rutina diaria.
- Falta probar en un teléfono físico.

## Pruebas

```
node --test av/test/*.test.js juego/test/*.test.js        # 158 pruebas
python3 -m http.server 8790 --bind 127.0.0.1
node juego/test/portada-navegador.js docs/capturas/915    # requiere Playwright
node juego/test/navegador.js /tmp/capturas
node juego/test/simular.js 120 medium medium
```
Capturas en `docs/capturas/915/`, tomadas en Chromium con tamaño de teléfono.
