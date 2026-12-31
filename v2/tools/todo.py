# todo.py: la lista de «Guardar todo» (☰ → Sin internet, v2/sincon.js). La crea el despliegue en _site/todo.json y _site/v2/todo.json: cada archivo que puede
# pedir la app, con su tamaño y su huella, para guardarlo todo en el teléfono y, con cada versión nueva, bajar solo lo que cambió.
import os, sys, json, hashlib
S = sys.argv[1]
def lista(base, extra):
    out = []
    def mete(raiz, pref, fuera=()):
        for d, ds, fs in os.walk(raiz):
            rel = os.path.relpath(d, raiz)
            if rel != '.' and rel.split(os.sep)[0] in fuera: ds[:] = []; continue
            for f in fs:
                if f in ('todo.json', '.nojekyll', 'sw.js') or f.endswith(('.md', '.map')): continue
                p = os.path.join(d, f); r = os.path.normpath(os.path.join(pref, os.path.relpath(p, raiz))).replace(os.sep, '/')
                h = hashlib.sha1(open(p, 'rb').read()).hexdigest()[:12]; out.append([r, os.path.getsize(p), h])
    mete(base, '', ('v1', 'v2', 'video', 'materia', '.git'))
    for raiz, pref in extra: os.path.isdir(raiz) and mete(raiz, pref, ('tools',))
    return out
for base, pref in ((S, ''), (S + '/v2', '../')):
    # las redes del foco y del mapping solo están en v2/lib (una copia para toda la web): la app de la raíz las pide ahí
    L = lista(base, [(S + '/video/lib', pref + 'video/lib'), (S + '/materia', pref + 'materia')] + ([(S + '/v2/lib/foco', 'v2/lib/foco'), (S + '/v2/lib/mapa', 'v2/lib/mapa')] if not pref else []))
    json.dump({'f': L}, open(base + '/todo.json', 'w'), separators=(',', ':'))
    print(base, len(L), 'archivos,', sum(x[1] for x in L) // 1048576, 'MB')
