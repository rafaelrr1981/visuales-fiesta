# De una imagen de líneas a curvas (v2/cordillera.bin)
En una carpeta con `r1.png` … `r6.png` (1440×1920) y estos archivos: `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC aj.c -o aj.so -lm`, y en orden:
1. `calca2.py` sigue cada línea por la orientación de la imagen y siembra más donde el relieve se abre (`c2_N.npz`).
2. `afina.py` mueve líneas y colores hasta que la suma de todas da la imagen (`c3_N.npz`). Deja que se crucen: es lo que hace los pliegues transparentes.
3. `hornea.py` quita repetidas, quita el temblor que es de una sola línea y marca las bandas de color (`hornea.npz`, `calco4.png` = comparación).
4. `empaca.py ../../cordillera.bin` pasa cada línea a altura media + inclinación + 48 olas.
Las imágenes son del usuario y no van en el repositorio. Para ver el motor sin abrir la app: `tools/miniaturas/prueba-motor.html?w=720&h=960&m=cordillera.js,Cordillera` y `va({ coPais: 2 }, segundos)`.
