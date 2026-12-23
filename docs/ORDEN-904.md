# Orden 20261222-904 — rediseño y correcciones funcionales

Base: PR #12. Sin fusionar, sin publicar, sin gastos.

## Reglas corregidas

| Regla | Antes | Ahora |
|---|---|---|
| Invocación en ataque | Se colocaba boca abajo | Visible para ambos, y no vuelve a ocultarse al cambiar de modo |
| Defensa inicial | Seguía oculta si sobrevivía a un ataque; cambiar de modo la ocultaba otra vez | Oculta hasta ser atacada o revelada; después queda visible |
| Magias boca abajo (Curación Mayor) | No se podían colocar en la fase de movimiento; se disparaban al pasar junto a ellas | Se colocan en las dos fases y se activan desde la mano o el campo, solo en turno propio |
| Magia atacada en turno rival | Una magia de daño se activaba al ser atacada | Se destruye sin efecto y el atacante ocupa la casilla |
| IA | Comparaba contra la DEF de cartas ocultas y saltaba piezas | Decide con `DAL_IA.vista()`, que no contiene cartas ocultas ni la mano; defiende, se retira, usa trampas y señuelos |
| Turno | Sin límite | 60 s por turno con cambio automático (se pausa en el tutorial y en segundo plano) |
| Copias | Solo «×N» | Total, usadas y libres; aviso de agotada; máximo 3 en el mazo; colección sin límite |
| Liga | La dificultad volvía a Fácil en cada duelo | La dificultad se conserva; los puntos usan la menor dificultad del duelo |
| Campaña | Ganar no completaba el nivel ni aplicaba su dificultad | Completa el nivel, entrega la recompensa y desbloquea el siguiente |

Si una carta dice que deja a otro monstruo «boca abajo» (Cristalización, Vórtice de Sombras), lo pasa a Defensa,
pero solo queda oculto si nunca se había visto: se aplicó la regla «sin volver a ocultarse».

## Pantallas

Portada, barra inferior, Batalla, Clan, Más, Ajustes y Zonas están en `av/portada.js` y `av/portada.css`.
Los dos duelistas son SVG originales **provisionales**: la imagen oficial aprobada no está en el repositorio.
La temporada se cambia en `TEMPORADAS` (`av/portada.js`) y `BP_SEASON` (`index.html`).

## Cómo comprobarlo

```
node --test av/test/*.test.js juego/test/*.test.js     # 56 pruebas, sin dependencias
python3 -m http.server 8790 --bind 127.0.0.1
node juego/test/navegador.js docs/capturas/904         # requiere Playwright; recrea las capturas
```

Las 26 capturas de `docs/capturas/904/` salen de Chromium emulando un teléfono, no de un teléfono físico.
