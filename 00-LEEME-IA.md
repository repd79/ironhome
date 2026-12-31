# IronHome Pro 2.0.1 · Guía para continuar el desarrollo

Esta copia privada corresponde al código local de la versión Android 2.0.1-preview (versionCode 3). Incluye cambios aún sin publicar sobre https://github.com/repd79/ironhome, commit f0f25ad26588f81191b7d29503d9a6728d862df2. El número 1.0.0 de package.json es anterior. El enlace a la APK del README corresponde al proyecto de origen.

## Cómo empezar

Usa Node 24 y npm. Desde la carpeta donde está package.json ejecuta en orden:

    npm ci
    node --test
    npm run build
    npm run dev -- --host 127.0.0.1

Para Android usa JDK 21 y SDK 37. Después de compilar la web ejecuta npx cap sync android. En android ejecuta gradlew.bat assembleDebug en Windows o sh gradlew assembleDebug en Linux. El paquete de prueba es com.ironhome.workout.preview. La clave de firma está excluida. Para actualizar una instalación existente necesitarás firmar localmente con la misma clave.

## Mapa del proyecto

- src/App.jsx integra el catálogo, las rutinas, el calendario y la navegación.
- src/data/muscles.js clasifica el material, incluidas las dos clases de gomas, TRX, kettlebell, remo, cinta y Air Bike.
- src/components/Planner.jsx y src/utils/training.mjs controlan el plan semanal, los siete objetivos, alternativas y marcas.
- GuidedWorkout.jsx, VideoPlayer.jsx, workout.mjs y useCountdown.js gestionan el entrenamiento. El último cambio amplía el vídeo en la ficha y en el modo guiado manteniendo la imagen completa.
- HistoryView.jsx y Progress.jsx muestran la recuperación, el historial y las medidas.
- Backup.jsx, backup.mjs y BackupFilePlugin.java gestionan la exportación e importación. Conserva la compatibilidad con las claves locales y el formato ironhome-1. Prueba con datos ficticios.
- tests contiene las pruebas de Node. Comprueba también el diseño móvil y la actualización en un Android de prueba.

## Privacidad y licencias

El paquete no contiene APK, vídeos, historial Git, claves, copias personales ni dependencias instaladas. No publiques ni redistribuyas el código o las imágenes sin aclarar los derechos del proyecto original. El catálogo adaptado de MoveKit (https://movekit.com) tiene licencia CC BY 4.0 para los datos. Las vistas previas remotas son para evaluación y desarrollo. La app contacta con jsDelivr, MoveKit y Google Fonts.

El historial y las fotos se guardan en localStorage. La exportación JSON contiene datos sin cifrar. Revisa la configuración de copias de Android y las dependencias antes de distribuir. La auditoría previa señaló avisos de desarrollo relacionados con plist (GHSA-rwwr-mcmf-whxp). Repite npm audit para conocer el estado actual.
