# lista.py · crea v2/optfiles.js con las capturas de v2/opts/ (el service worker las guarda para usarlas sin conexión)
import os,json
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); F=sorted(f for f in os.listdir(os.path.join(R,'opts')) if f.endswith('.webp'))
open(os.path.join(R,'optfiles.js'),'w').write('// generado por tools/miniaturas/lista.py: capturas de las opciones de cada preset\nself.OPT_FILES = '+json.dumps(F,separators=(',',':'))+';\n'); print(len(F))
