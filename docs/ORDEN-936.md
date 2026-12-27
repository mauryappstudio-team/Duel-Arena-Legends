# Orden 20261227-936: efectos de sonido por reino y por trampa

Todo está sintetizado en `av/sfx.js`, sin archivos de audio ni costos.

## Qué suena
- **Reinos:** Océano (burbujas y ola), Volcán (rugido y chisporroteo), Bosque (madera y hojas) y Montaña (roca y cuerno). Cada uno tiene tres sonidos: invocar, atacar y magia del reino.
- **Trampas:** las 48 tienen sonido propio. Todas empiezan con el mismo clic seco, que avisa que es una trampa, y siguen con algo ligado a su nombre: campanas en Alarma, cadenas en Cadenas del Abismo, cristales en Prisión de Hielo.
- **Sin sonido propio:** los monstruos de Oscuridad, Tierra y Pradera, que son reinos reservados, usan el genérico. Oscuridad aparece en los territorios 8 y 10 de la campaña.

## Cambios para que se reconozcan
- Al activarse una trampa del rival, el arpegio de magia sonaba encima. Ya no.
- La explosión, el golpe o la trampa siguiente de la misma jugada esperan 0,45 s, hasta 1,35 s en total. Solo cambia el sonido: el duelo no se retrasa.
- Al atacar una trampa oculta suena la trampa que era, sin el sonido genérico antes.
- **Sin pistas indebidas:** una carta invocada boca abajo por el rival, o el ataque oculto del Ninja Sombrío, suenan genéricos y no delatan su reino.

## Medición
`node av/test/medir-sonidos.js` genera el audio real en Chrome y compara los 71 sonidos (60 nuevos y 11 genéricos).

- **Distinción:** ninguno de los 2.430 pares con algún sonido nuevo es dudoso. Dudoso significa que dos sonidos se parecen tanto como cada uno a sí mismo un semitono más agudo o más grave.
- **Más parecidos:** los ataques de Océano y Montaña. Entre trampas, Vórtice de Sombras y Pacto con el Diablo.
- **Volumen:** los nuevos quedan entre 30 y 34 dB en la escala de la herramienta; los genéricos, entre 26 y 39.
- **Límite:** es una medida de audio, no una prueba con personas. Que se distingan no asegura que alguien recuerde 48 sonidos. **Nadie los ha escuchado todavía.**

**Para escucharlos:** abrir `av/test/muestrario.html` con doble clic. El botón «Adivina una trampa» sirve para probar sin mirar.

## Pruebas
657 de 657 automáticas, 16 nuevas.

Revisado en Chrome sin ventana, con capturas:
- La campaña con 3 fragmentos, a 390 y 1280 px de ancho, se ve completa y sin desborde.
- La victoria contra El Rey del Ártico muestra «Nuevo fragmento del Sello: 4 de 10».
- En ese duelo sonaron el ataque de Volcán y Prisión de Hielo, sin errores.

Falta la revisión en un teléfono real.

## Se conserva
Fragmentos del Sello, 50 mazos de campaña y correcciones de las órdenes 933 y 935: sus pruebas siguen pasando.

## Sin avanzar
Mapa, pantallas pendientes, música y tráiler siguen como en `PLAN-SIGUIENTE-BLOQUE.md`. La 0.9.2 no se desplegó y no incluye estos cambios.
