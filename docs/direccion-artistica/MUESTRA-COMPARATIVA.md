# Muestra comparativa para aprobación — dirección artística familiar

Fecha: 2026-12-20. Orden: `20261220-direccion-artistica-familiar-claude-code`.

![Antes y propuesta](comparativa-antes-despues.jpg)

| # | Carta (id) | Antes | Propuesta | Archivo de la muestra |
|---|---|---|---|---|
| 1 | Demonio Llameante (9) | demonio con cuernos, alas de murciélago y cadenas | guardián elemental de fuego con alas de llamas, cielo de atardecer | `muestra/c9.webp` |
| 2 | Rey Lich (3) | rey esqueleto con calaveras en un cementerio | rey hechicero de barba plateada, corona de cristal, ruinas de mármol y luna | `muestra/lich.webp` |
| 3 | Espectro del Caos (64) | demonio sonriente en catedral con altar y gárgolas | espíritu de tormenta violeta sobre cristales lavanda | `muestra/c64.webp` |
| 4 | Señor del Vacío (5) | caballero con yelmo de cuernos y garras | caballero cósmico plateado con capa de nebulosa y esfera de galaxia | `muestra/c5.webp` |

Se eligieron las 4 cartas que más chocan con la guía para medir el cambio donde más se nota. Las 11 cartas marcadas «Conservar» (por ejemplo Fénix Eterno y Valkiria Dorada) ya muestran el tono buscado y sirven de referencia.

## Cómo verlas dentro del juego

El juego no cambia por defecto. Para ver la muestra en el álbum, los mazos y el tablero, abrir la demo con el parámetro `?arte=familiar`:

```
python -m http.server 8790 --bind 127.0.0.1
```

y abrir `http://127.0.0.1:8790/?arte=familiar`. Sin el parámetro se ve el arte actual. La muestra no está en la caché sin conexión (a propósito: no es definitiva).

## Procedencia

- Generadas con Gemini (Nano Banana) en el Chrome de Mauricio, plan Google AI Pro incluido, sin gasto adicional. 4 imágenes de las 12 diarias permitidas.
- Originales PNG 864×1152 fuera de git en `recursos-originales/gemini-20261220-familiar/` de la copia local `Duel-Arena-Legends-Local`. En el repositorio, WebP 600×800 y miniaturas 192×256.
- Llevan la marca SynthID de Google. Origen IA declarado; no se presentan como hechas a mano.
- Los archivos actuales (`av/img/cartas/c9.webp`, `lich.webp`, `c64.webp`, `c5.webp`) **no se tocaron**.

## Qué tiene que decidir Mauricio

1. ¿Aprueba el tono de la guía (`GUIA-FANTASIA-EPICA-FAMILIAR.md`)?
2. ¿Aprueba estas 4 propuestas como reemplazo? (Observación: el Demonio Llameante propuesto aún tiene una cresta de llamas en la cabeza que puede leerse como cuernos; si molesta, se corrige en el reemplazo definitivo.)
3. ¿Aprueba la clasificación de `CLASIFICACION-28.md` (11 conservar, 11 retocar, 6 reemplazar) para seguir con la producción, a 12 imágenes por día?
4. ¿Quiere renombrar alguna carta de la lista de la §3 de la clasificación? (No se cambió ninguna.)
