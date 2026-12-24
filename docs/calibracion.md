# Calibración de la pronunciación

Medida el 24-12-2026 con el modelo `zipa-small-crctc-500k` (int8) ejecutado con el mismo código que usa la app.

## Con qué se midió

- **Nativos:** 83 grabaciones de personas reales (FLEURS, CC BY 4.0) y 432 frases de cuatro voces sintéticas alemanas.
- **Errores:** 324 frases alemanas leídas por voces sintéticas españolas e italianas, con los sonidos que un principiante suele poner: *u* por *ü*, *b* por *w*, *k* por *ch*...

## Resultado

| Sonido | Avisos falsos en nativos | Errores detectados | ¿Se corrige? |
|---|---|---|---|
| ü | 4 % | 97 % | Sí |
| ö | 2 % | 95 % | Sí |
| ch de *ich* | 8 % | 82 % | Sí |
| ch de *ach* | 6 % | 93 % (solo 14 casos) | Sí |
| h | 2 % | 78 % | Sí |
| z | 3 % | 81 % | Sí |
| w | <1 % | 73 % | Sí |
| -er final | 5 % | 63 % | No, solo se enseña |
| eu | 0 % | 50 % | No, solo se enseña |
| sch / st / sp | 0 % | 41 % | No, solo se enseña |
| s sonora, r | no se mide | no se mide | No: en Múnich valen las dos formas |

- **Palabras:** en las grabaciones de personas reales, el 92 % salieron *claras*, el 7 % *casi* y el 0,7 % *repite*.
- **Entender la frase:** se acepta el 98 % de las frases nativas y el 94 % de las dichas con acento fuerte. Una frase ajena se cuela entre el 1 % y el 3 % de las veces.
- **Velocidad:** unos 0,1 s por segundo de audio en un ordenador, con un solo hilo. En el iPhone falta medirlo (`#/prueba`).

## Límites

- Los errores vienen de voces sintéticas, no de personas. La lista de errores se afinó viendo estos mismos clips, así que los porcentajes de detección serán algo peores en la práctica.
- Ningún hablante real de español o italiano ha validado todavía las correcciones.

Los programas están en `tools/calibration/`.

## Confusiones en la conversación

Medidas con los audios del curso (voz `tu`) y con voces sintéticas de acento español e italiano.

| Qué | Resultado |
|---|---|
| Respuesta modelo dicha en su turno (15 conversaciones, 422 casos) | 0 mal entendidas |
| Frase ajena aceptada como respuesta del turno (15 307 cruces) | 0,37 % |
| Frase de rescate con acento, umbral 0,34 (90 grabaciones) | 97 % entendidas |
| Frase ajena tomada por rescate, umbral 0,34 (400 grabaciones) | 0,5 % (con 0,44 era 2,8 %) |
