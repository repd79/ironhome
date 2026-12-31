# Modelos 3D

## Envases de producto
`envases.py` crea con Blender los envases que salen cuando un producto no tiene foto: `bolsa`, `caja`, `tarro`, `botella` y `plato`. Formas, colores, luces y cámara están en ese archivo.

Volver a generar uno (nombre, salida, tamaño y calidad):

```bash
blender -b --factory-startup -P modelos/envases.py -- tarro public/producto/tarro.webp 480 160
```

Para abrirlo y tocarlo a mano, guarda un `.blend` añadiendo `--blend`:

```bash
blender -b --factory-startup -P modelos/envases.py -- tarro tarro.webp 480 160 --blend
```

Qué envase le toca a cada nombre se decide en `src/lib/pack.mjs`. Para uno nuevo: añade su forma en `envases.py`, genera la imagen y ponlo en `pack.mjs`.

## Cuerpo, músculos y esqueleto
Las mallas y el motor están dentro de `public/visor/index.html`.

## Material de entrenamiento
Los 37 aparatos están modelados en `aparatos.py`, una función por aparato y en metros. `taller.py` tiene lo común: materiales (`FICHA`), piezas (tubos, vigas, discos, cuerdas, puños, pantallas…), luces y cámara. Las imágenes van a `public/equipo`.

Volver a generar uno (sin nombre, salen todos):

```bash
blender -b --factory-startup --python-exit-code 2 -P modelos/aparatos.py -- public/equipo Kettlebell
```

| Opción | Para qué |
|---|---|
| `--tono=#3b82f6` | Cambiar el color de acento |
| `--lado=300 --muestras=24` | Borrador rápido |
| `--hilos=3` | Cuánto procesador usa |
| `--arcilla` | Cuatro vistas en gris, para buscar piezas sueltas |
| `--blend` | Guardar el archivo de Blender en vez de la imagen |

Los demás colores (metal, goma, madera…) se cambian en `FICHA`, y el fondo y las luces, en `estudio()`.
