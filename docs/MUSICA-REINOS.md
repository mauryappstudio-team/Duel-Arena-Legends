# Música por reino y jefe final

Cinco temas instrumentales originales, creados el 27/12/2026 en Google Flow Music con la cuenta Maury App Studio y los créditos incluidos en el plan.

| Tema | Archivo | Bucle | Tamaño |
|---|---|---|---|
| Océano | `av/musica/reino_oceano.m4a` | 48,0 s | 587 KB |
| Fuego | `av/musica/reino_fuego.m4a` | 73,8 s | 902 KB |
| Bosque | `av/musica/reino_bosque.m4a` | 61,1 s | 747 KB |
| Montaña | `av/musica/reino_montana.m4a` | 53,3 s | 652 KB |
| Jefe final | `av/musica/jefe_final.m4a` | 44,0 s | 538 KB |

Todos a −16 LUFS y con pico por debajo de −1 dB.

## Cuándo suena cada uno

1. **Campaña:** el tema del territorio. Bosque de las Sombras (Bosque), Cráter de Fuego (Fuego), Tundra Helada y Montañas del Caos (Montaña), Abismo Marino (Océano).
2. **Duelo rápido en una zona temática:** el tema de esa zona.
3. **Duelo rápido en Plaza de Armas:** el tema del reino del jugador.
4. **Jefe final:** «El Rey de las Sombras», último nivel de la campaña. Su tema suena todo el duelo, sin pasar a la pista de tensión.
5. **Lo demás** (otros territorios, Reino de la Oscuridad): la música de combate anterior.

El tema nunca depende del mazo del rival, para no revelarlo. Salvo en el jefe final, con 1200 LP o menos sigue entrando la pista de tensión anterior. Si un archivo falla, suena la música sintetizada de reserva.

## Cómo se hicieron los bucles

`scripts/musica/bucle.py <entrada.wav> <salida.wav> <segundos mínimos> [último inicio]` busca el punto del final que más se parece a uno del principio y los une con un fundido de 0,35 s. Después se ajustó el volumen y se comprimió a AAC de 96 kbps con FFmpeg. Los WAV originales se conservan fuera del repositorio.

## Pendiente

- Escucharlos: las medidas indican que el empalme no hace chasquido, pero nadie ha valorado todavía cómo suenan.
