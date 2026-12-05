# Visuales de fiesta

Nube de puntos de profundidad en tiempo real con la cámara del móvil, sincronizada con la música por bandas de frecuencia.

- Profundidad rápida: FastDepth (MIT) ejecutada en la GPU con WebGL2.
- Profundidad de detalle: Depth Anything V2 Small (Apache-2.0) con ONNX Runtime Web (MIT).
- Se publica sola con GitHub Actions en GitHub Pages.

## App Android (proyector por cable)

En Android un navegador solo puede duplicar la pantalla por HDMI. La app `android/` envuelve esta web y usa el
proyector conectado por USB-C → HDMI como segunda pantalla: el botón ⛶ manda allí los visuales (WebRTC dentro del
teléfono, con fotogramas JPEG como plan B) y el teléfono se queda con los controles. Se compila sola con GitHub
Actions y se descarga de
[Releases › android](https://github.com/rafaelrr1981/visuales-fiesta/releases/download/android/LeaFar-Visuals.apk).
