# Ironheim

App de entrenamiento en español, sin conexión, con motor 3D propio (por fuera, músculos, esqueleto y carga en las articulaciones). Incluye rutina, entreno guiado, recuperación de lesiones y plan de comidas.

En Android, la etiqueta de un producto se lee dentro del móvil con ML Kit, de Google. La foto y el texto no salen del teléfono, pero ML Kit envía a Google datos técnicos de uso. Los datos de alimentos son de USDA FoodData Central y Open Food Facts (ODbL); ver `public/licencias/Alimentos.txt`.

- `npm run dev`: abrir en el navegador. `npm test`: pruebas. `npm run build && npx cap sync android`: preparar Android (compilar la APK necesita JDK 21).
- `public/visor`: motor 3D. `src/lib`: reglas y cálculos. `src/screens`: pantallas.
- `src/lib/load.mjs` calcula la carga articular (estática, movimiento lento). `tests/posturas.json` la compara con `public/articulaciones.html`.
- `src/lib/sources.mjs`: guías seguidas y qué se leyó de cada una.

Datos de ejercicios adaptados de [MoveKit](https://movekit.com) (CC BY 4.0). Base del cuerpo MakeHuman (CC0). Tipografía Mona Sans (OFL). No es consejo médico.
