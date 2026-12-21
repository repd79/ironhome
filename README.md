# IronHome Pro · Entrenamiento Casero

App de entrenamiento casero en español con estética OLED oscura, mapa muscular anatómico SVG interactivo, catálogo de **697 ejercicios con vídeos 3D**, constructor de rutinas, modo entrenamiento guiado y seguimiento de recuperación muscular.

## Descargar APK Android
Descarga la última versión instalable (`IronHome-Pro.apk`) desde la pestaña **[Releases](https://github.com/repd79/ironhome/releases)** o directamente desde `releases/IronHome-Pro.apk`.

## Funciones principales
- **Gimnasio en casa preconfigurado**: barra de dominadas, barras paralelas, mancuernas, barra, banco de pesas, máquina multiusos (estación + poleas), discos y peso corporal.
- **Filtro multi-aparato** con contadores por máquina y combinaciones (ej. *Máquina multiusos + Banco de pesas*).
- **Mapa muscular interactivo** frontal y trasero (principal, secundario y recuperación muscular).
- **Vídeos 3D en bucle** con control de velocidad (`0.5× / 1× / 1.5×`).
- **Modo Entrenamiento Guiado** con registro de series, indicador de esfuerzo y temporizador circular automático con sonido.
- **Calculadora 1RM**, historial semanal y rachas.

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
