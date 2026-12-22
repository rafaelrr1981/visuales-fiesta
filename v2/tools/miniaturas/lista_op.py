import json,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':400,'height':700}); g.add_init_script("try{localStorage.setItem('vf2.quality','0.1')}catch{}"); g.goto('http://localhost:8765/v2/index.html?test=test_nada.png'); g.wait_for_function('window.__appOK',timeout=60000); time.sleep(2); g.evaluate("document.getElementById('start')?.remove()")
    r=g.evaluate("""async()=>{const S=__g.specs(),N=__g.names(),D={};document.getElementById('sheet').classList.remove('closed');document.querySelector('.secs button[data-sec=pre]').click();
      for(let i=0;i<N.length;i++){__g.sel(i);await new Promise(r=>setTimeout(r,35));for(const d of document.querySelectorAll('.pane.on .dd')){if(!d.offsetParent)continue;let h=d;let oc=false;while(h&&h.id!=='sheet'){if(h.classList.contains('lr')&&!h.classList.contains('open')){}h=h.parentElement}
        const c=d.querySelector('.ddo'),o=[...c.children].filter(x=>!x.id);const k=c.id;(D[k]||={fam:S[i][1],lab:d.querySelector('.ddl').textContent,seg:d.classList.contains('seg'),pal:d.classList.contains('pal'),pane:d.closest('.pane').id,box:(()=>{const q=[];let e=d.parentElement;while(e&&!e.classList.contains('pane')){q.push((e.id?'#'+e.id:'')+'.'+[...e.classList].join('.'));e=e.parentElement}return q.join(' < ')})(),ops:o.filter(x=>!x.hidden).map(x=>x.dataset.p||x.textContent.trim()),pre:[]}).pre.push(N[i])}}
      return D}""")
    json.dump(r,open('/tmp/nv/dd.json','w'),ensure_ascii=False); t=0
    for k,v in r.items(): t+=len(v['ops']); print(k,'|',v['fam'],'|',v['lab'],'| seg' if v['seg'] else '','| pal' if v['pal'] else '',len(v['ops']),'|',len(v['pre']),v['pre'][0],'|',v['box'][:80],'|',', '.join(v['ops'])[:150])
    print(len(r),t); b.close()
