# ¿Va despacio y sin saltos? Mide cuánto cambia la imagen entre fotogramas (320×180, 10 por segundo) en los tres mundos y, si se da un vídeo, lo compara con él. Uso: python3 calma.py [segundos] [vídeo]   (servidor en 8780)
import sys, base64, io, subprocess, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
S = int(sys.argv[1]) if len(sys.argv) > 1 else 60; V = sys.argv[2] if len(sys.argv) > 2 else None
def cuenta(n, F): F = np.stack(F).astype(float) / 255; d = np.abs(np.diff(F, axis=0)).mean((1, 2)) * 100; L = F.mean((1, 2)) * 100; print(f'{n:22s} cambio medio {d.mean():.2f} %  · el mayor {d.max():.2f} %  · luz media {L.mean():.1f} % (de {L.min():.1f} a {L.max():.1f}) · negro {(F < .08).mean() * 100:.0f} %', flush=True)
if V: r = subprocess.run(['ffmpeg', '-v', 'error', '-i', V, '-vf', 'fps=10,scale=320:180', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout; cuenta('vídeo', np.frombuffer(r, np.uint8).reshape(-1, 180, 320))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto('http://127.0.0.1:8780/v2/tools/cabina/banco.html?w=320&h=180'); g.wait_for_function('self.lista')
    for m, n in enumerate(('Horizonte', 'Basalto', 'Faro')):
        P = {'cbModo': m, 'cbSem': 7, 'cbGrano': 0}; g.evaluate('([P,s])=>va(P,s)', [P, 5]); F = []
        for _ in range(S * 10): g.evaluate('([P,s])=>va(P,s)', [P, .1]); F.append(np.asarray(Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL('image/png')").split(',')[1]))).convert('L')))
        cuenta(n, F)
    b.close()
