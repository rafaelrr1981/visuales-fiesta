import json,os,re,unicodedata,glob
from PIL import Image
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
D=json.load(open('/tmp/nv/dd.json')); O='/home/claude/visuales-fiesta/v2/opts/'; os.makedirs(O,exist_ok=True); n=0
for f in glob.glob('/tmp/nv/cap/op/*.png'):
    k,i=os.path.basename(f)[:-4].rsplit('_',1); Image.open(f).convert('RGB').save(O+k+'-'+slug(D[k]['ops'][int(i)])+'.webp',quality=76,method=6); n+=1
print(n)
