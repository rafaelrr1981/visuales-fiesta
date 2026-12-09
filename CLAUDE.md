# Visuales de fiesta · dos versiones

- **Visuales 1** = la app de la raíz del repositorio (https://rafaelrr1981.github.io/visuales-fiesta/). Está **congelada**
  desde el 9 de diciembre de 2026 (commit `b03c37e`): no cambies los archivos de la raíz salvo que el usuario lo pida
  expresamente para Visuales 1. La app Android también abre Visuales 1.
- **Visuales 2** = carpeta `v2/` (https://rafaelrr1981.github.io/visuales-fiesta/v2/). **Todos los cambios nuevos van aquí.**
  Tiene su propio nombre, icono, service worker (`visuales2-app-vN`) y almacenamiento (`vf2.*`, `visuales2-kv`,
  `leafar2-proyectos`, `leafar2-mundos`); la primera vez copia los datos de Visuales 1 (ver `v2/v2data.js`).
- `third_party/`, `model.json` y `weights.js` se comparten: el despliegue los copia también a `/v2/`. En local, `v2/`
  usa enlaces simbólicos a ellos (ignorados por git).
- Archivos nuevos de Visuales 2: añádelos a `v2/sw.js` (FILES); el despliegue copia la carpeta `v2/` entera.
- Antes de trabajar y antes de subir: `git fetch` y avanzar en rápido (hay más de una sesión subiendo a este repositorio).
- Partículas 3D (`v2/p3d.js`) es un paquete generado: el código está en `v2/src/p3d.src.js` y se empaqueta con three.js
  (0.187, WebGPU) con `cd v2 && sh tools/build-p3d.sh`. No edites `p3d.js` a mano.
