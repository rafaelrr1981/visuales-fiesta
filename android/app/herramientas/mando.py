# Copia en el APK (assets/mando) las páginas del mando a distancia, para servirlas sin internet desde el propio teléfono (Lan.java).
# Lo ejecuta el despliegue antes de compilar: mando.html, los módulos que importa (sin los que se cargan solo al usarse), sus letras y su icono.
import os, re, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../v2/'); D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/main/assets/mando/')
shutil.rmtree(D, ignore_errors=True); vis = set(); pila = ['mando.html', 'mudo.js', 'mando-ui.js', 'sw.js', 'mando.webmanifest', 'icon-mando-192.png']
while pila:
    f = os.path.normpath(pila.pop())
    if f in vis or not os.path.isfile(R + f): continue
    vis.add(f)
    if f.endswith(('.js', '.mjs', '.html')):
        s = open(R + f, encoding='utf-8').read(); base = os.path.dirname(f)
        for m in re.findall(r"(?:from|import)\s*['\"]\./([^'\"]+)['\"]", s): pila.append(os.path.join(base, m))
        for m in re.findall(r"url\(([^)'\"]+\.woff2)\)", s): pila.append(os.path.join(base, m))
for f in sorted(vis): os.makedirs(os.path.dirname(D + f), exist_ok=True); shutil.copy(R + f, D + f)
print('mando sin internet:', len(vis), 'archivos,', sum(os.path.getsize(R + f) for f in vis) // 1024, 'KB')
