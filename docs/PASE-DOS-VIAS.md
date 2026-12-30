# Pase de Batalla: dos recorridos en una pantalla (30/12/2026)

**Referencia estudiada:** capturas públicas del Pass Royale de Clash Royale. Solo se tomó la distribución (gratis y de pago a los lados, niveles al centro, desplazamiento vertical). Colores, marcos, iconos e imágenes son los de Duel Arena Legends.

- Gratis a la izquierda, Premium a la derecha y los 50 niveles en el centro, sin pestañas. La línea se llena con la XP.
- Estados: **Reclamado**, **Reclamar** (disponible), **Premium** (nivel alcanzado, falta el pase) y **Nivel N** (bloqueado).
- Tocar un premio abre su ficha antes de reclamarlo; los sobres muestran sus probabilidades.
- La barra fija muestra nivel, XP y cuántos premios esperan. Al abrir, la pantalla va al nivel actual.
- Con el Premium activo se reclaman también los niveles ya alcanzados.

## Cambios de funcionamiento
- Los premios gratis ya no se entregan solos al subir de nivel: esperan a que el jugador los reclame. Los premios son los mismos y lo ya reclamado se conserva.
- `claimBPReward()` rechaza niveles no alcanzados.
- Sin compras reales. «Activar para probar, sin cobro» solo existe en las entregas de prueba.

**Stitch:** se le pidió una propuesta y agotó el tiempo sin devolver pantalla. **Código:** `juego/pase-pantalla.js` y `.css`. **Pruebas:** `juego/test/pase-pantalla.test.js`.
