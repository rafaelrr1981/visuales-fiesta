import sys,time,base64,subprocess
from playwright.sync_api import sync_playwright
sal,w,h,n,P=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; V=float(sys.argv[6]) if len(sys.argv)>6 else 3.6; ci=sys.argv[7] if len(sys.argv)>7 else ''; N=int(sys.argv[8]) if len(sys.argv)>8 else 36
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',sal],stdin=subprocess.PIPE)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); g=b.new_page(viewport={'width':w,'height':h}); g.goto(f'http://localhost:8765/test_palpito.html?w={w}&h={h}'+('&cinta='+ci if ci else '')); g.wait_for_function('window.lista'); t0=time.time()
    for i in range(n):
        pos=(i*.2)%N; T=i/30/V
        for _ in range(80):
            if g.evaluate(f"pinta({P},{T},{pos})&&X.en&&[X.en[0],X.en[1]].includes({int(pos)})&&[X.en[0],X.en[1]].includes({(int(pos)+1)%N})"): break
            time.sleep(.03)
        ff.stdin.write(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL('image/jpeg',.95).split(',')[1]")))
    print(round(time.time()-t0),'s'); b.close()
ff.stdin.close(); ff.wait()
