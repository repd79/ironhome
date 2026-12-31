# IronHome Pro · Entrenamiento Casero

App de entrenamiento casero en español con estética OLED oscura, mapa muscular anatómico SVG interactivo, catálogo de **697 ejercicios con vídeos 3D**, constructor de rutinas, modo entrenamiento guiado y seguimiento de recuperación muscular.

## Descargar APK Android
Descarga la última versión instalable (`IronHome-Pro.apk`) desde la pestaña **[Releases](https://github.com/repd79/ironhome/releases)** o directamente desde `releases/IronHome-Pro.apk`.

## Funciones principales
- **Gimnasio en casa preconfigurado**: barra de dominadas, barras paralelas, mancuernas, barra, banco de pesas, máquina multiusos (estación + poleas), discos, peso corporal, gomas largas y cortas, TRX, kettlebell, máquina de remo, cinta de correr y Air Bike.
- **Filtro multi-aparato** con contadores por máquina y combinaciones (ej. *Máquina multiusos + Banco de pesas*).
- **Mapa muscular interactivo** frontal y trasero (principal, secundario y recuperación muscular).
- **Vídeos 3D en bucle** con control de velocidad (`0.5× / 1× / 1.5×`).
- **Modo Entrenamiento Guiado** con registro de series, indicador de esfuerzo y temporizador circular automático con sonido.
- **Calculadora 1RM**, historial semanal y rachas.

## Catálogo y registro local

Los favoritos, las rutinas y el historial se guardan en este dispositivo. Cada serie admite su propio peso y repeticiones. «Usar» recupera la serie correspondiente del último entrenamiento que incluyó ese ejercicio.

Si falla el catálogo remoto, la app carga `public/catalog.es.json`. Esta copia contiene una selección de campos y las traducciones de 697 ejercicios de [MoveKit](https://movekit.com), bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). En la web, el servidor de la app debe seguir accesible. En Android, el archivo se incluye al compilar y sincronizar los recursos.

Las imágenes y vídeos requieren conexión. MoveKit reserva las vistas previas para desarrollo y evaluación. Antes de distribuir la app, verifica los permisos de uso de esos recursos.

## Planificación y progreso

- En **Plan** selecciona un día de la semana y asigna una rutina o crea otra. Se guarda una rutina por día. La generación usa reglas locales, con prioridad para músculos que no figuran en las últimas 48 horas del historial. Cada propuesta se puede revisar antes de guardarla.
- En **Rutina** puedes cambiar ejercicios por alternativas compatibles. En el entrenamiento guiado, **Simple** oculta el vídeo y las indicaciones. Para los circuitos alterna estaciones. Los tiempos en segundos o minutos habilitan la cuenta atrás.
- En **Cuerpo → Progreso** consulta carga máxima, volumen, fuerza estimada y evolución de medidas y fotos. El primer registro de carga sirve como referencia. Las marcas posteriores se comparan con el máximo anterior. Para el volumen se usan solo repeticiones numéricas y cargas en kg.
- Exporta una copia privada antes de borrar datos o cambiar de dispositivo. El JSON incluye las fotos reducidas y no se cifra. Al restaurar se validan los datos y se solicita confirmación para sustituir los registros locales.
- La APK de depuración usa el identificador `com.ironhome.workout.preview`. Puede coexistir con la original y guarda sus datos por separado.

## Desarrollo local
```bash
npm install
npm run dev
```

## Compilar APK Android
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
