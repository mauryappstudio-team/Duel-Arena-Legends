# Duel Arena Legends: versión de prueba 0.9.2

Rama `claude/orden-20261227-933-claude-code-local`, sobre la de la orden 932 (PR 26). Cambios: `docs/ORDEN-933.md` y `docs/ORDEN-932.md`. La versión y el commit exactos se ven en el juego: **Más → Ajustes**.

## Cómo se prepara
1. `node scripts/construir_pruebas.js <carpeta>/sitio 0.9.2-prueba` copia lo guardado en git y activa el perfil de prueba.
2. `scripts/pruebas-firebase.json` se copia como `<carpeta>/firebase.json`.
3. Desde esa carpeta: `firebase hosting:channel:deploy prueba --project duel-arena-pruebas --account <cuenta del estudio> --expires 30d`.

El proyecto `duel-arena-pruebas` está en el plan gratuito, sin facturación. El canal tiene una dirección difícil de adivinar y no se indexa, pero no pide contraseña: quien tenga el enlace puede entrar. El sitio principal del proyecto no se publica.

## Perfiles
- **Todo desbloqueado:** 5 copias de cada carta jugable, 50.000 monedas y gemas, los cuatro mazos, campaña, zonas, pase completo y misiones listas para reclamar. En el duelo, el botón «Prueba» permite ganar o perder al instante.
- **Jugador nuevo:** progreso normal desde cero.

Cada perfil guarda en su propia clave. En el código fuente el perfil de prueba está apagado.

## Terminado
Portada, cuatro reinos con baraja inicial, tableros 7×7, duelos contra la IA en tres dificultades, 224 cartas con ficha, cinco rarezas, álbum, varios mazos por jugador, tienda con sobres simulados y probabilidades, campaña de 10 mundos con historia, misiones diarias, pase de 50 niveles, ligas, zonas, tutorial, música y efectos.

## Parcial o pendiente
- 64 de 224 cartas tienen ilustración definitiva; el resto usa un dibujo provisional.
- Clan es solo informativo y el ranking es local: no hay partidas ni clasificación en línea.
- El progreso se guarda en cada dispositivo; no hay cuentas ni sincronización.
- Los sobres de reino usan una imagen provisional.
- 50 cartas y tres hábitats están reservados para próximas temporadas.
- Los fragmentos del Sello y los mazos propios de la campaña (orden 935) son posteriores a la 0.9.2 y no están en ella.
- Sin hacer: mapa del mundo, ligas nuevas, música por territorio y tráiler.
- Las compras reales no existen en esta versión.
