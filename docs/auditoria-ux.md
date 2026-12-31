# Auditoría de usabilidad y UX · Ironheim 1.1

Fecha: 31/12/2026 · Build web extraída de la APK, en `http://127.0.0.1:5180`, emulando móvil de 375×812, con datos ficticios. No hay código fuente: lo deducido sale del JavaScript minificado. No se modificó nada de la app.

**Evidencias**
- **[APP]** comprobado en la app en marcha.
- **[CÓDIGO]** deducido del JavaScript minificado, sin reproducir.

---

## 1. Resumen

**No se puede descartar un entreno empezado.** Se confirma la queja. Además, el entreno "A medias" se queda ocupando la pantalla Hoy sin caducar.

El resto de la app está bien resuelto y conviene conservarlo:
- Primer arranque que pregunta el material con dibujos, y asistente de rutina en 4 pasos con vista previa.
- Pantalla Hoy con una sola acción principal, y cuatro pestañas claras.
- Entreno guiado con figura 3D propia por capas, "Última vez", un botón grande por serie, descanso con −15/+15/Saltar y "Deshacer" al cambiar ejercicios.
- Resumen al terminar, historial que se puede corregir y eliminar (con confirmación).
- Controles casi siempre de 44 px o más y sin texto por debajo de 12 px en las pantallas medidas.
- El botón atrás tiene gestión propia (`window.atras`, que la parte nativa invoca).

Por tanto, **no hace falta rediseñar la navegación**. Hacen falta un estado claro para el entreno en curso y una serie de arreglos concretos.

**Cómo salir del paso hoy [APP]:** abrir el entreno, desmarcar todas las series hechas (tocar otra vez cada ✓) y cerrar con ✕. Hoy vuelve a su estado normal. Nada en la pantalla lo explica.

---

## 2. Problemas por gravedad

### Críticos

#### C1. No existe "Descartar entreno" [APP]
**Pasos:** Hoy → Empezar (o "Entrenar hoy de todas formas") → "Serie 1 hecha" → ✕.
**Resultado:** se cierra sin preguntar. Hoy muestra "A medias" con dos opciones: *Continuar* y *Ver los ejercicios*.
"Terminar" ofrece solo *Guardar sesión* y *Seguir entrenando*. El menú ⋯ del ejercicio permite dejarlo sin las series que faltan, pero no descartar el entreno.
La otra salida es guardar un entreno que no se quiere y eliminarlo después en Progreso → Historial.
**Solución:** ver 4.1. Descartar debe borrar las series marcadas y el tiempo, deshacer los cambios "solo de hoy" y no mover el calendario.

#### C2. Un entreno abandonado se queda "A medias" para siempre [CÓDIGO]
Hoy considera "a medias" cualquier rutina con alguna serie marcada, sin mirar la fecha, y le da prioridad sobre "Hoy toca" y "Hecho". Un entreno olvidado el lunes seguiría ahí semanas después, y al guardarlo llevaría la fecha del día en que se guarda.
**Cómo verificarlo:** marcar una serie, cerrar y cambiar la fecha del móvil.
**Solución:** guardar la fecha de inicio. Pasadas unas horas, preguntar "Tienes un entreno del lunes": *Seguir*, *Guardar con esa fecha* o *Descartar*.

#### C3. Al abandonar, los cambios "solo de hoy" se quedan en la rutina [CÓDIGO]
Al cambiar, añadir o quitar ejercicios durante el entreno, la app guarda la versión original aparte y solo la resuelve al terminar. Si no se termina, la rutina sigue cambiada.
**Solución:** restaurar el original al descartar y al caducar.

### Altos

#### A1. ✕ no dice qué pasa con el entreno [APP]
Cerrar con series hechas no avisa de que queda guardado a medias. Con 0 series, "Terminar" aparece apagado sin explicación.
**Solución:** hoja de salida (4.1), también para el botón atrás, que hoy pulsa ese mismo "Cerrar" [CÓDIGO].

#### A2. Quitar un ejercicio en el editor no tiene deshacer [APP]
**Pasos:** Mi rutina → un día → tocar un ejercicio → papelera. Desaparece al instante, sin confirmación ni "Deshacer". Dentro del entreno sí hay "Deshacer", así que el comportamiento es inconsistente.
**Solución:** el mismo aviso con "Deshacer".

#### A3. La búsqueda exige escribir casi exacto [APP]
Con el material "Solo mi cuerpo": "flexiones de rodillas" encuentra 1 ejercicio; "flexiones rodillas" o "rodillas flexiones", ninguno. "flexion rodilas" y "pres banca", ninguno ("press banca" sí ofrece "Ver 10 más").
**Solución:** buscar por palabras en cualquier orden, ignorar "de/con" y tolerar una errata. Cuando no haya resultados, sugerir el más parecido.

#### A4. El calendario se reordena sin avisar [APP]
Al entrenar en día libre el "Cuerpo entero A", que tocaba mañana, ese día pasó a ser "Cuerpo entero B" y A se fue al miércoles. No apareció ningún mensaje.
**Solución:** "He adelantado A; mañana toca B" con *Deshacer*. No está comprobado si eliminar el entreno revierte el cambio.

### Medios

| # | Problema | Pantalla y pasos | Evidencia | Solución |
|---|---|---|---|---|
| M1 | "En su punto" cuenta series planificadas, no solo hechas: tras 2 series, Glúteos marca "En su punto · 8" | Progreso → Esta semana | APP (la nota que lo explica está al final) | "2 hechas · 6 previstas" y barra con dos tonos |
| M2 | El botón de capas muestra la capa **siguiente**: viendo músculos pone "Esqueleto" | Entreno y ficha de ejercicio | APP | Selector de tres opciones con la activa marcada: Piel · Músculos · Huesos |
| M3 | No se ve cómo renombrar ni duplicar un día. El menú solo tiene cronómetro, copiar y "Borrar este día" | Mi rutina → día → ⋯ | APP (menú) | Añadir Renombrar y Duplicar |
| M4 | El nombre mezcla "rutina" y "día": la pestaña es "Mi rutina", pero se borra "este día" | Mi rutina | APP | Rutina = plan; Día = A, B, C |
| M5 | La serie se guarda con el mínimo del rango (12 de "12-20") al pulsar "Serie hecha" | Entreno | APP | Dejar claro el número antes de marcar, con −/+ |
| M6 | El resumen dice 1 min y la cabecera semanal, 0 minutos | Terminar → Progreso | APP | Mismo redondeo |
| M7 | Orden del catálogo poco útil: la primera tarjeta es "Caída de dos pies con recepción a una pierna" | Ejercicios | APP | Primero usados, favoritos y básicos |
| M8 | No hay código ni plugin para mantener la pantalla encendida durante el entreno | Entreno | CÓDIGO (la parte nativa no se revisó) | Probar en el móvil; si se apaga, añadirlo |
| M9 | Splash con duración mínima de 1,5 s en cada arranque | Al abrir | CÓDIGO | Acortar cuando los datos ya estén |

### Accesibilidad

Buen nivel general. En lo medido [APP]:
- Menores de 44 px: menú de cada serie (36×44), campos de repeticiones y peso del editor (134×40) y las casillas de salud (24×24; no se comprobó si toda la fila es pulsable).
- Sin botones sin nombre en las pantallas medidas.
- Un barrido de contraste sobre fondos lisos no encontró texto claramente bajo en las cuatro pestañas. No cubre texto sobre fotos, degradados ni transparencias.
- Android recomienda 48 dp: conviene subir a 48 lo que se usa sudando.

---

## 3. Comparativa de patrones

**Alcance.** Las fichas de tienda son material promocional. No se crearon cuentas, no se descargaron apps ni se consultaron galerías tipo Mobbin. Los centros de ayuda de Hevy y Fitbod devolvieron 403; lo marcado con (ext.) procede de extractos del buscador.

### 3.1 Descartar un entreno

| App | Patrón | Fuente | Ironheim |
|---|---|---|---|
| Hevy | Botón "Discard Workout" al final de la pantalla del entreno (ext.); "Finish" arriba | https://www.hevyapp.com/features/start-empty-workout/ · https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350 | No hay |
| Strong | "Finish" en cualquier momento; "Cancel Workout" en el menú (ext., notas de versión) | https://help.strongapp.io/article/229-my-first-workout · https://apps.apple.com/us/app/id464254577 | Solo terminar |
| Fitbod | Descartar con ✕ arriba a la izquierda (ext.) | https://fitbod.me/blog/a-better-workout-tab/ | ✕ solo cierra |
| Trainwell | Pausa → End Workout → Discard → confirmar; avisa de que no se guarda nada | https://help.trainwell.net/en/articles/745536 | No hay |
| Moves | Pausa → "Discard Workout"; la rutina vuelve a su programación | https://intercom.help/moves-app/en/articles/9713396-how-to-discard-a-workout | No hay |

**Patrón común:** descartar es explícito, está separado de terminar, se confirma y la plantilla no se toca.

### 3.2 Otros patrones

| Patrón | Quién | Fuente | Ironheim |
|---|---|---|---|
| Tabla por serie con "Anterior" y ✓ | Hevy, Strong | fichas App Store de arriba | Ya lo tiene ("Última vez") |
| Deslizar para borrar serie | Strong | https://help.strongapp.io/article/229-my-first-workout | Menú por serie → Quitar |
| Descanso como capa con −30/+30/Saltar | Strong | https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577 | Ya lo tiene, muy bien |
| Material en lista agrupada con casillas | Fitbod | https://apps.apple.com/us/app/fitbod-gym-fitness-planner/id1041517543 | Mejor resuelto, con dibujos y preajustes |
| Series semanales por grupo y récords | Fitbod | misma URL | Tiene ambos; aclarar hecho/previsto |
| Ficha con pestañas Resumen/Historial/Cómo se hace | Hevy, Strong | fichas App Store | Ficha sin historial del ejercicio a la vista |
| Figura grande, reps grandes y nombre | Freeletics | https://apps.apple.com/us/app/freeletics-workouts-fitness/id654810212 | Ya lo tiene, con 3D por capas |
| "Adaptar sesión" antes de empezar (ext.) | Freeletics | https://forum.freeletics.com/t/started-a-trainning-day-and-want-to-cancel/22175 | Cambios dentro del entreno |
| Biblioteca filtrable por material | Nike Training Club | https://apps.apple.com/us/app/nike-training-club/id301521403 | Ya lo tiene |
| Registro con descanso integrado | JEFIT | https://play.google.com/store/apps/details?id=je.fit | Ya lo tiene |
| Planes de entrenador | Caliber | https://apps.apple.com/us/app/caliber-strength-training/id1482405410 | Asistente propio (capturas de Caliber poco legibles) |

---

## 4. Propuesta

Se mantienen las pestañas Hoy · Mi rutina · Ejercicios · Progreso.

### 4.1 Salir y descartar

```
✕ o atrás, sin series ni cambios → cierra sin preguntar

✕ o atrás, con algo hecho:
┌─────────────────────────────┐
│ ¿Lo dejas por ahora?        │
│ 3 de 11 series · 12 min     │
│ [ Seguir entrenando       ] │
│ [ Salir y continuar luego ] │
│ [ Terminar y guardar      ] │
│   Descartar entreno         │  rojo
└─────────────────────────────┘

┌─────────────────────────────┐
│ ¿Descartar este entreno?    │
│ Se pierden 3 series. Tu     │
│ rutina queda como estaba.   │
│ [ Descartar ]  [ Cancelar ] │
└─────────────────────────────┘
```

Añadir "Descartar entreno" también en la hoja "Terminar", y habilitar "Terminar" con 0 series para llegar a ella.

### 4.2 Hoy con entreno a medias

```
┌─────────────────────────────┐      Si es de otro día:
│        ( A medias )         │      ┌─────────────────────────────┐
│     CUERPO ENTERO A         │      │ Entreno del lunes sin cerrar│
│   3 de 11 series · lunes    │      │ [ Guardar como lunes      ] │
│ [ ▶      Continuar        ] │      │ [ Seguir hoy              ] │
│  Terminar      Descartar    │      │   Descartar                 │
└─────────────────────────────┘      └─────────────────────────────┘
```

**Qué debe hacer "Descartar":** borrar series marcadas y valores de la sesión, poner el tiempo a 0, restaurar la rutina original, cancelar el aviso de descanso y dejar el calendario igual. Conviene separar la sesión en curso de la rutina como objeto propio, sin romper las copias de seguridad existentes.

### 4.3 Retoques

```
Capas:   [ Piel | ●Músculos | Huesos ]

Progreso: Glúteos  ████░░░░  2 hechas · 6 previstas

Aviso:   "Mañana toca Cuerpo entero B"      DESHACER
```

---

## 5. Plan por fases

Sin estimaciones de tiempo.

| Fase | Contenido | Resuelve | Hecho cuando |
|---|---|---|---|
| **1. Descartar** | Hoja de salida, Descartar en Hoy y en Terminar, restaurar rutina | C1, C3, A1 | Se descarta en 2-3 toques y no queda rastro |
| **2. Entreno olvidado** | Fecha de inicio, caducidad, guardar con su fecha | C2 | Un entreno de ayer no bloquea Hoy |
| **3. Confianza** | Deshacer al quitar, aviso al mover calendario, hecho/previsto, minutos | A2, A4, M1, M6 | Ningún cambio ocurre sin avisar |
| **4. Encontrar y organizar** | Búsqueda tolerante, orden útil, renombrar y duplicar, términos | A3, M3, M4, M7 | "flexiones rodillas" devuelve resultados |
| **5. Acabado** | Selector de capas, 48 px, pantalla encendida, splash | M2, M5, M8, M9 | Prueba completa en Android real |

Antes de publicar la fase 1, conviene que la persona que se quejó intente: empezar, descartar y comprobar que su rutina sigue igual.

---

## 6. Lo que no se pudo probar

- Android real: APK instalada, botón y gesto atrás físicos (se invocó `window.atras()` desde el navegador), notificaciones de descanso, pantalla apagada, rendimiento del 3D, teclado y áreas seguras.
- Caducidad con cambio de fecha (C2) y rutina alterada tras abandonar (C3): solo código.
- TalkBack, letra grande del sistema, movimiento reducido, horizontal.
- Cardio, circuitos, series por tiempo, superseries y sonido.
- Guardar y restaurar copia; medidas y fotos.
- Borrar un día, un entreno o el historial: los dos primeros solo hasta la confirmación (cancelada); el tercero solo por código.
- "Elegir una hecha", "Hacerla yo" y varios lugares de entrenamiento.
- No se hizo una auditoría técnica de que todos los ejercicios tengan animación 3D correcta.
- Solo se conoce la queja transmitida por el dueño; no hubo pruebas con usuarios.
