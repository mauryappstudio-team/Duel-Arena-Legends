# Mapa del mundo

Entrega 2 del plan (`PLAN-SIGUIENTE-BLOQUE.md`). La pantalla de campaña usa ahora un mapa ilustrado de los cuatro reinos.

- **Origen:** proyecto de Google Stitch «Mapa Duel Arena Legends», creado el 27/12/2026 en la cuenta Maury App Studio y descargado por MCP. Se tomó la ilustración (768×1376), recortada a 728×1100 en `av/pantallas-img/mapa-mundo.webp`.
- **No se usó** el resto del diseño de Stitch: sus niveles, estrellas y recompensas son de ejemplo y no coinciden con el juego.
- **Pantalla:** vertical en celular; en pantallas de 760 px o más, el mapa va a la izquierda y los niveles a la derecha.
- **Territorios:** los 10 se recolocaron sobre su terreno. No cambian niveles, rivales, requisitos ni recompensas.
- **Revisado:** 360×740, 800×360 y 1366×768, sin errores ni desborde. No se probó en un teléfono físico.

El mapa anterior (`mapa-campana.webp`) se conserva: la portada lo sigue usando.

**Revisión independiente (Antigravity, 27/12):** detectó que los territorios 3 y 7 se tapaban en teléfono acostado. Corregido, con una prueba que mide la separación. Sus otros avisos no se confirmaron: `mapa-campana.webp` sigue en uso en la portada y ningún territorio se sale del mapa.

**Equilibrio:** 600 duelos simulados en Google Colab sobre `810ad0c`: la IA gana el 30 % en Fácil, el 48 % en Normal y el 60 % en Difícil; ninguno quedó sin terminar.
