# ¿Está entero el panel? Abre la app y mira que ningún selector ni caja de mandos se haya quedado vacío, y que no haya código detrás de un comentario «//» en una línea larga.
#   python3 enteros.py            todo (abre su propio servidor)      python3 enteros.py --codigo   solo lo segundo, al momento: lo pasa el despliegue y, si falla, no se publica
# 30-dic-2026: un «//» en mitad de una línea de app.js dejó vacíos 45 selectores de toda la app durante una hora, sin un solo error en la consola.
import re, sys, glob, os, threading, http.server, functools
AQUI = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.abspath(AQUI + '/../..')
def comentarios():
    M = []
    for f in sorted(glob.glob(V2 + '/*.js') + glob.glob(V2 + '/../materia/*.js') + glob.glob(V2 + '/../video/*.js')):
        if re.search(r'/p3d\w*\.js$', f): continue
        for n, l in enumerate(open(f, errors='replace'), 1):
            for m in re.finditer(r'(?<![:"\'`\\/])//(?!/)', l):
                c = l[m.start() + 2:]
                if l[:m.start()].strip() == '': break   # una línea entera de comentario
                # código de verdad detrás: dos sentencias acabadas en ; con llamadas, asignaciones o declaraciones
                if len(re.findall(r"(?:\b\w+(?:\.\w+)*\([^()]*(?:\([^()]*\)[^()]*)*\)|\b\w+(?:\.\w+)* ?[-+]?= ?[^;=]+|\b(?:const|let|return) [^;]+);", c)) >= 2 or re.search(r"\)\.catch\(|=> \{ .*;", c): M.append(f"{os.path.relpath(f, V2 + '/..')}:{n}: {c.strip()[:150]}")
                break
    return M
VACIOS = "()=>[...[...document.querySelectorAll('.dd .ddo')].filter(c=>![...c.children].some(x=>!x.id)).map(c=>'selector '+c.id),...[...document.querySelectorAll('[id$=knobs]')].filter(c=>!c.children.length&&!/^phk_/.test(c.id)).map(c=>'mandos '+c.id)]"
if __name__ == '__main__':
    M = comentarios(); print('\n'.join('✗ código detrás de un comentario · ' + m for m in M))
    if '--codigo' in sys.argv: print(f"{len(M)} líneas cortadas"); sys.exit(1 if M else 0)
    from playwright.sync_api import sync_playwright
    H = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=os.path.abspath(V2 + '/..')); S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto(f'http://127.0.0.1:{S.server_port}/v2/index.html'); g.wait_for_function('window.__appOK', timeout=90000); g.wait_for_timeout(3000); V = g.evaluate(VACIOS); b.close()
    print('\n'.join('✗ vacío · ' + v for v in V)); print(f"{len(M)} líneas cortadas · {len(V)} vacíos"); sys.exit(1 if M or V else 0)
