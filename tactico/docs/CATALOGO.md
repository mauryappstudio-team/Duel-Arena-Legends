# Catálogo táctico original v0.1 (generado)

Generado por `node tactico/generar-catalogo-md.js`. Todas las cartas y nombres son originales.

## Reglas de diseño del catálogo

- Presupuesto por nivel: `1000 + 450·nivel` puntos (ATK + DEF + coste de palabras clave). Coste de invocación = nivel en Esencia.
- Cuota de ATK por rol: ofensivo 62 %, especialista 55 %, apoyo 50 %, defensivo 42 %.
- Anti-muro: DEF ≤ 62 % del presupuesto y DEF ≤ ATK + 1200. Ninguna carta de nivel bajo puede bloquear indefinidamente a una de nivel alto.
- Curva de mazo obligatoria: 10 monstruos nivel 1–3, 8 de nivel 4–6, 4 de nivel 7–9, más 8 magias/trampas; coste total de monstruos ≤ 95.

## Terrenos (bono +400 / penalización −300)

| Terreno | Favorece | Penaliza |
|---|---|---|
| Llano | — | — |
| Pradera | guerrero, bestia | espectro |
| Bosque | bestia, arcano | dragon |
| Montaña | alado, gelido | marino |
| Mar | marino | bestia, automata |
| Sombra | espectro, demonio | alado, guerrero |
| Volcán | dragon | gelido, marino |
| Roca | automata, guerrero | alado |
| Hielo | gelido, marino | dragon, demonio |

## Palabras clave

| Clave | Coste en presupuesto | Efecto |
|---|---|---|
| veloz | 200 | Puede moverse hasta 2 casillas en línea recta (sin saltar piezas). |
| volador | 500 | Se mueve también en diagonal e ignora las penalizaciones de terreno. |
| perforante | 300 | Si destruye a un monstruo en Defensa, la diferencia daña al líder rival. |
| guardian | 100 | Mientras esté junto a su líder, los enemigos no pueden atacar a ese líder. |
| carga | 250 | Puede actuar el mismo turno en que es invocado. |
| aura | 200 | Los aliados adyacentes ganan +200 ATK. |
| sanador | 150 | Al inicio de tu turno, tu líder recupera 200 LP. |
| asedio | 200 | Inflige +300 de daño al atacar directamente al líder. |
| robusto | 100 | No sufre desgaste al bloquear ataques. |
| represalia | 150 | Al ser destruido en combate, inflige 300 de daño al líder rival. |

## Monstruos

| Id | Nombre | Tipo | Nv | Rol | ATK | DEF | Claves |
|---|---|---|---|---|---|---|---|
| m01 | Recluta de la Frontera | guerrero | 1 | ofensivo | 900 | 550 | — |
| m02 | Lancera del Valle | guerrero | 2 | ofensivo | 1050 | 650 | veloz |
| m03 | Escudero Tenaz | guerrero | 3 | defensivo | 950 | 1300 | guardian |
| m04 | Capitana de Estandarte | guerrero | 4 | apoyo | 1300 | 1300 | aura |
| m05 | Espadachín Errante | guerrero | 5 | ofensivo | 1850 | 1150 | carga |
| m06 | Paladín de Bronce | guerrero | 6 | defensivo | 1450 | 2050 | guardian, robusto |
| m07 | Comandante del Alba | guerrero | 8 | ofensivo | 2600 | 1600 | aura, asedio |
| m08 | Zorro Ceniciento | bestia | 1 | ofensivo | 800 | 450 | veloz |
| m09 | Jabalí de Matorral | bestia | 2 | ofensivo | 1000 | 650 | carga |
| m10 | Manada Aullante | bestia | 3 | apoyo | 1100 | 1050 | aura |
| m11 | Oso Musgoso | bestia | 4 | defensivo | 1200 | 1600 | — |
| m12 | Pantera Nocturna | bestia | 5 | especialista | 1500 | 1250 | veloz, perforante |
| m13 | Mamut de Estepa | bestia | 7 | defensivo | 1700 | 2350 | robusto |
| m14 | Quimera Salvaje | bestia | 9 | ofensivo | 2900 | 1800 | veloz, represalia |
| m15 | Dragoncillo de Brasa | dragon | 2 | ofensivo | 1200 | 700 | — |
| m16 | Draco de Cumbre | dragon | 4 | ofensivo | 1450 | 850 | volador |
| m17 | Sierpe de Ceniza | dragon | 5 | especialista | 1600 | 1350 | perforante |
| m18 | Dragón Centinela | dragon | 6 | defensivo | 1500 | 2100 | guardian |
| m19 | Wyrm del Ocaso | dragon | 8 | ofensivo | 2350 | 1450 | volador, perforante |
| m20 | Dragón Primigenio | dragon | 9 | ofensivo | 3000 | 1850 | asedio |
| m21 | Ánima Errante | espectro | 1 | especialista | 500 | 450 | volador |
| m22 | Sombra Hambrienta | espectro | 2 | ofensivo | 1200 | 700 | — |
| m23 | Centinela Hueco | espectro | 3 | defensivo | 1000 | 1350 | — |
| m24 | Lamento de Cripta | espectro | 4 | especialista | 1450 | 1200 | represalia |
| m25 | Caballero Sin Rostro | espectro | 6 | ofensivo | 2100 | 1300 | perforante |
| m26 | Señora de las Tumbas | espectro | 8 | apoyo | 2150 | 2100 | aura, represalia |
| m27 | Engranaje Vigía | automata | 1 | defensivo | 600 | 850 | — |
| m28 | Araña Mecánica | automata | 2 | ofensivo | 1050 | 650 | veloz |
| m29 | Torreta de Latón | automata | 3 | especialista | 1150 | 900 | perforante |
| m30 | Gólem de Remaches | automata | 4 | defensivo | 1150 | 1550 | robusto |
| m31 | Ingenio de Asedio | automata | 6 | ofensivo | 2150 | 1350 | asedio |
| m32 | Coloso de Vapor | automata | 7 | defensivo | 1650 | 2300 | guardian, robusto |
| m33 | Cangrejo Coraza | marino | 1 | defensivo | 600 | 850 | — |
| m34 | Tritón Explorador | marino | 2 | ofensivo | 1050 | 650 | veloz |
| m35 | Sirena del Arrecife | marino | 4 | apoyo | 1350 | 1300 | sanador |
| m36 | Tiburón Martillo | marino | 5 | ofensivo | 1850 | 1150 | carga |
| m37 | Tortuga Abisal | marino | 6 | defensivo | 1500 | 2100 | guardian |
| m38 | Leviatán de las Mareas | marino | 9 | ofensivo | 3000 | 1800 | represalia, robusto |
| m39 | Aprendiz Rúnico | arcano | 1 | apoyo | 650 | 650 | sanador |
| m40 | Oráculo del Bosque | arcano | 3 | apoyo | 1100 | 1050 | aura |
| m41 | Hechicera de Ámbar | arcano | 4 | especialista | 1400 | 1100 | perforante |
| m42 | Druida de Raíces | arcano | 5 | defensivo | 1300 | 1800 | sanador |
| m43 | Guardiana de Runas | arcano | 6 | defensivo | 1500 | 2100 | guardian |
| m44 | Archimago Estelar | arcano | 7 | ofensivo | 2400 | 1450 | perforante |
| m45 | Diablillo Burlón | demonio | 1 | ofensivo | 800 | 450 | veloz |
| m46 | Íncubo Ladino | demonio | 3 | especialista | 1200 | 1000 | represalia |
| m47 | Bestia Infernal | demonio | 4 | ofensivo | 1750 | 1050 | — |
| m48 | Demonio de Forja | demonio | 5 | ofensivo | 1850 | 1150 | carga |
| m49 | Marqués Carmesí | demonio | 7 | ofensivo | 2450 | 1500 | asedio |
| m50 | Señor del Abismo | demonio | 9 | ofensivo | 2800 | 1750 | perforante, aura |
| m51 | Gorrión de Tormenta | alado | 1 | ofensivo | 600 | 350 | volador |
| m52 | Halcón Peregrino | alado | 2 | ofensivo | 750 | 450 | volador, veloz |
| m53 | Harpía Chillona | alado | 3 | especialista | 950 | 750 | volador, represalia |
| m54 | Grifo Vigía | alado | 4 | defensivo | 900 | 1300 | volador, guardian |
| m55 | Roc de las Cumbres | alado | 6 | ofensivo | 2000 | 1200 | volador |
| m56 | Ave del Trueno | alado | 8 | ofensivo | 2250 | 1350 | volador, veloz, perforante |
| m57 | Duende de Escarcha | gelido | 1 | ofensivo | 900 | 550 | — |
| m58 | Sílfide Polar | gelido | 2 | apoyo | 900 | 850 | sanador |
| m59 | Lobo Glaciar | gelido | 3 | ofensivo | 1350 | 800 | veloz |
| m60 | Yeti de Ventisca | gelido | 5 | defensivo | 1300 | 1850 | robusto |
| m61 | Caballero de Hielo Eterno | gelido | 6 | especialista | 1800 | 1500 | perforante, guardian |
| m62 | Reina del Invierno | gelido | 8 | apoyo | 2150 | 2100 | aura, sanador |

## Distribución ATK/DEF por nivel

| Nivel | Cartas | ATK medio | ATK máx | DEF media | DEF máx | DEF > ATK |
|---|---|---|---|---|---|---|
| 1 | 9 | 706 | 900 | 572 | 850 | 2 |
| 2 | 8 | 1025 | 1200 | 663 | 850 | 0 |
| 3 | 8 | 1100 | 1350 | 1025 | 1350 | 2 |
| 4 | 9 | 1328 | 1750 | 1250 | 1600 | 3 |
| 5 | 7 | 1607 | 1850 | 1386 | 1850 | 2 |
| 6 | 8 | 1750 | 2150 | 1713 | 2100 | 4 |
| 7 | 4 | 2050 | 2450 | 1900 | 2350 | 2 |
| 8 | 5 | 2300 | 2600 | 1720 | 2100 | 0 |
| 9 | 4 | 2925 | 3000 | 1800 | 1850 | 0 |

## Magias y trampas

| Id | Nombre | Clase | Coste | Efecto |
|---|---|---|---|---|
| s01 | Chispa | magia | 1 | Inflige 500 de daño al líder rival. |
| s02 | Rayo Ígneo | magia | 3 | Inflige 900 de daño al líder rival. |
| s03 | Bálsamo | magia | 2 | Tu líder recupera 800 LP (máximo 4000). |
| s04 | Destierro | magia | 4 | Destruye un monstruo rival de nivel 5 o menor. |
| s05 | Furia | magia | 1 | Un monstruo aliado gana +600 ATK hasta el fin del turno. |
| s06 | Grieta | magia | 2 | Un monstruo rival pierde 800 DEF de forma permanente. |
| s07 | Terraformar | magia | 1 | Cambia el terreno de una casilla vacía o propia al terreno elegido. |
| s08 | Visión | magia | 2 | Roba 2 cartas. |
| s09 | Revelación | magia | 1 | Revela todos los monstruos rivales boca abajo y destruye sus trampas de casilla. |
| s10 | Cepo | trampa casilla | 1 | Oculta en una casilla junto a tu líder. El primer monstruo rival que entre: si es de nivel 4 o menor, se destruye; si no, pierde 500 ATK. |
| s11 | Fango | trampa casilla | 1 | Oculta en una casilla junto a tu líder. El monstruo rival que entre queda inmovilizado 1 turno. |
| s12 | Muro Súbito | trampa reactiva | 2 | Se prepara oculta. Cancela el primer ataque contra uno de tus monstruos. |
| s13 | Espejo Roto | trampa reactiva | 3 | Se prepara oculta. Cuando un monstruo ataque a tu líder, ese monstruo es destruido y el ataque se cancela. |

## Mazos de prueba

- **Vanguardia** (guerrero + bestia): Recluta de la Frontera, Zorro Ceniciento, Lancera del Valle, Jabalí de Matorral, Escudero Tenaz, Manada Aullante, Recluta de la Frontera, Zorro Ceniciento, Lancera del Valle, Jabalí de Matorral, Capitana de Estandarte, Oso Musgoso, Espadachín Errante, Pantera Nocturna, Paladín de Bronce, Oso Musgoso, Capitana de Estandarte, Pantera Nocturna, Comandante del Alba, Mamut de Estepa, Comandante del Alba, Quimera Salvaje, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
- **Brasa** (dragon + demonio): Dragoncillo de Brasa, Diablillo Burlón, Dragoncillo de Brasa, Íncubo Ladino, Dragoncillo de Brasa, Diablillo Burlón, Dragoncillo de Brasa, Íncubo Ladino, Dragoncillo de Brasa, Diablillo Burlón, Draco de Cumbre, Bestia Infernal, Sierpe de Ceniza, Demonio de Forja, Dragón Centinela, Bestia Infernal, Draco de Cumbre, Demonio de Forja, Wyrm del Ocaso, Marqués Carmesí, Dragón Primigenio, Señor del Abismo, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
- **Cripta** (espectro + arcano): Ánima Errante, Aprendiz Rúnico, Sombra Hambrienta, Oráculo del Bosque, Centinela Hueco, Aprendiz Rúnico, Ánima Errante, Oráculo del Bosque, Sombra Hambrienta, Aprendiz Rúnico, Lamento de Cripta, Hechicera de Ámbar, Caballero Sin Rostro, Druida de Raíces, Lamento de Cripta, Guardiana de Runas, Caballero Sin Rostro, Hechicera de Ámbar, Señora de las Tumbas, Archimago Estelar, Señora de las Tumbas, Archimago Estelar, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
- **Hierro** (automata + guerrero): Engranaje Vigía, Recluta de la Frontera, Araña Mecánica, Lancera del Valle, Torreta de Latón, Escudero Tenaz, Engranaje Vigía, Recluta de la Frontera, Araña Mecánica, Lancera del Valle, Gólem de Remaches, Capitana de Estandarte, Ingenio de Asedio, Espadachín Errante, Gólem de Remaches, Paladín de Bronce, Ingenio de Asedio, Capitana de Estandarte, Coloso de Vapor, Comandante del Alba, Coloso de Vapor, Comandante del Alba, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
- **Mareas** (marino + gelido): Cangrejo Coraza, Duende de Escarcha, Tritón Explorador, Sílfide Polar, Cangrejo Coraza, Lobo Glaciar, Tritón Explorador, Duende de Escarcha, Cangrejo Coraza, Sílfide Polar, Sirena del Arrecife, Yeti de Ventisca, Tiburón Martillo, Caballero de Hielo Eterno, Tortuga Abisal, Yeti de Ventisca, Sirena del Arrecife, Caballero de Hielo Eterno, Leviatán de las Mareas, Reina del Invierno, Leviatán de las Mareas, Reina del Invierno, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
- **Cielos** (alado + arcano): Gorrión de Tormenta, Aprendiz Rúnico, Halcón Peregrino, Oráculo del Bosque, Harpía Chillona, Aprendiz Rúnico, Gorrión de Tormenta, Oráculo del Bosque, Halcón Peregrino, Aprendiz Rúnico, Grifo Vigía, Hechicera de Ámbar, Roc de las Cumbres, Druida de Raíces, Grifo Vigía, Guardiana de Runas, Roc de las Cumbres, Hechicera de Ámbar, Ave del Trueno, Archimago Estelar, Ave del Trueno, Archimago Estelar, Chispa, Rayo Ígneo, Bálsamo, Destierro, Grieta, Furia, Cepo, Muro Súbito
