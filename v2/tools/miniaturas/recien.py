# recien.py · crea v2/recien.js: los presets de fábrica, del más nuevo al más viejo (la carpeta «Recién creados» del índice, que pidió el usuario). Mira en git en qué cambio apareció cada nombre.
# Pásalo antes de publicar presets nuevos: python3 v2/tools/miniaturas/recien.py [días hacia atrás]
import subprocess, json, os, sys, tempfile, shutil
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); DIAS = int(sys.argv[1]) if len(sys.argv) > 1 else 6; TOPE = 40
def nombres(c):
    d = tempfile.mkdtemp()
    if c: t = subprocess.Popen(['git', '-C', R, 'archive', c, '--', ':(glob)v2/*.js'], stdout=subprocess.PIPE); subprocess.run(['tar', '-x', '-C', d], stdin=t.stdout)
    else: os.makedirs(d + '/v2'); [shutil.copy(os.path.join(R, 'v2', f), d + '/v2') for f in os.listdir(os.path.join(R, 'v2')) if f.endswith('.js') and os.path.isfile(os.path.join(R, 'v2', f))]
    open(d + '/package.json', 'w').write('{"type":"module"}'); r = subprocess.run(['node', '-e', f"import('{d}/v2/presets.js').then(m=>console.log(JSON.stringify(m.FACTORY.filter(p=>!p.oculto).map(p=>p.name))))"], capture_output=True, text=True); shutil.rmtree(d, ignore_errors=True)
    if r.returncode: raise SystemExit(r.stderr[:600])
    return json.loads(r.stdout)
C = subprocess.check_output(['git', '-C', R, 'log', '--first-parent', '--format=%h', f'--since={DIAS}.days', '--', 'v2/presets.js'], text=True).split(); ahora = nombres(None); vis = [(None, set(ahora))] + [(c, set(nombres(c))) for c in C]
edad = {n: next((i for i in range(len(vis) - 1, -1, -1) if n in vis[i][1]), 0) for n in ahora}; viejos = vis[-1][1]; L = sorted((n for n in ahora if n not in viejos), key=lambda n: edad[n])[:TOPE]
open(os.path.join(R, 'v2', 'recien.js'), 'w').write('// generado por tools/miniaturas/recien.py: los últimos presets creados, el más nuevo primero (carpeta «Recién creados»)\nexport const RECIEN = ' + json.dumps(L, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(len(L), L)
