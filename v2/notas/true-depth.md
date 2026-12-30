# True Depth: archivado (30-dic-2026)

El usuario mandó un vídeo (1000538525) de una app que enseña a la vez cámara, profundidad delantera, normales y nube de puntos, y pidió buscar al autor y hacer algo igual de optimizado. Decidido con él: **archivado**. Si algún día compra un iPhone, avisará. Quizá compre un escáner 3D de unos 200 €.

- **TrueDepth es el sensor de Face ID, no un programa:** proyecta miles de puntos infrarrojos y mide. No hay red que copiar. El S23 Ultra no lo tiene.
- **La app casi seguro es Witness** (witness.vogel.dev; Ryan Vogel; código MIT en github.com/anomalyco/witness): Swift y Metal, guarda la distancia cruda en metros (16 bits) y al ampliarla ignora los huecos para no manchar los bordes. Solo iPhone Pro. Que el autor sea el del vídeo no está confirmado.
- **Si se retoma en el S23:** la cara, con la cabeza de Doble (ya va pegada); pelo, cuerpo y manos, con una red solo de personas: ARPortraitDepth de Google (TensorFlow.js; 22 imágenes por segundo en un iPhone 13 Pro según su blog; en el S23, sin medir). DAViD de Microsoft es más fina y para ordenador.
- **Con un iPhone:** Record3D manda color y distancia por wifi (WebRTC, un receptor); pide http y nuestra web es https: habría que resolverlo.
- **Con un escáner 3D:** da un objeto quieto. Que exporte en **PLY** (o GLB, splat o spz) y entra en Ídolo y en Materia. OBJ y STL no se abren hoy.
