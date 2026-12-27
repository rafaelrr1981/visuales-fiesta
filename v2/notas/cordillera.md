# Cordillera (27-dic-2026)
Seis imágenes del usuario (1000537226 a 231): cientos de líneas transparentes que se aprietan (luz) y se abren (negro). Pidió el mismo número de líneas, relieve, colores y microseparaciones, **todo vectorial, sin usar las imágenes**, y que se
ondule «como las olas del mar con un motor de simulación de fluidos realmente realista».

**Medido.** La luz de cada columna es constante (±1-4 %): las líneas se **suman**, no se tapan, y lo que cambia es cuánto se juntan. Líneas por imagen: 658, 552, 918, 726, 633, 893. Se distinguen unas 255 por columna, separadas 4-12 px (mediana 7) sobre
1920 de alto, y cada una mide unos 3 px. Gris azulado (0,69 : 0,82 : 1) con salida `1 − exp(−suma)`. En las bandas, rojo, verde y azul van por libre. Parecido del calco, columna a columna: 0,96, 0,94, 0,91, 0,97, 0,96, 0,95.

**Cómo se mueve.**
- *Oleaje* (`CAMPO`): cada línea es una suma de 48 olas; cada ola corre con ω = √(g·k) y desplaza también a lo largo (Gerstner). Todas las líneas comparten la fase de cada ola: por eso las distancias entre vecinas se conservan para siempre y cualquier instante parece hermano del
  original. En fase cero sale la imagen. `cita()` hace que todas lleguen en fase a la vez («Recomponer»). Semilla = fases iniciales al azar: otras montañas con el mismo carácter.
- *Viento*: 16 olas con espectro JONSWAP. *Fluido* (`fluido.js`): Navier-Stokes con los pasos de WebGL-Fluid-Simulation (Pavel Dobryakov, MIT); lleva un desplazamiento en vez de tinta y vuelve a cero. Ocupa 1,3 veces la pantalla para que las paredes no aprieten los bordes.
  Con más fuerza de la que tiene se rompe en añicos: el tope del desplazamiento (`tope`) es lo que lo mantiene mar.
- *Música*: la banda más ancha oye graves; la siguiente, medios; la otra, agudos (y vuelta a empezar). 24 filas de frecuencia × 256 instantes: el sonido nace en un punto de la banda y viaja por ella. Los graves se leen promediados (`es`) para la forma y sin promediar para la luz; si no, salen escalones.
- *Drop*: sin graves unos segundos se recoge (`ten`); al volver, `estalla()`: empujones en el fluido y un frente que tiñe la roca. Con Dope! manda su oído (`P.dirEst`, `P.dirU`).
- Cortes (falla, escalones): el signo de `A.z` marca que el tramo que llega a ese punto no se dibuja (`flat`, vértice que manda = el último).

**Coste** (aquí, sin gráfica): como Filamentos y algo menos que Anémonas. Memoria: 19 MB a 1280×720.
