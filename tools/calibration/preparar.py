import json,glob,os,subprocess,random
from concurrent.futures import ThreadPoolExecutor as T
import soundfile as sf
from piper import PiperVoice
v=PiperVoice.load('models/de_DE-thorsten-medium.onnx')
os.makedirs('cal/w',exist_ok=True)
have={os.path.basename(p):p for p in glob.glob('cal/fl/**/*.wav',recursive=True)}
rows=[];seen=set()
for l in open('cal/dev.tsv',encoding='utf8'):
    p=l.split('\t')
    if p[1] in have and not any(ch.isdigit() for ch in p[2]):
        try: sf.info(have[p[1]])
        except Exception: continue
        rows.append(dict(f='cal/w/'+p[1],src=have[p[1]],t=p[2],ipa=' '.join(''.join(x) for x in v.phonemize(p[2])),ok=True))
rows=rows[:88]
syn=[]
for f in glob.glob('cal/syn_*.json'):
    for r in json.load(open(f)):
        r['src']=r['f'];r['f']='cal/w/'+os.path.basename(r['f']);syn.append(r)
def c(r): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',r['src'],'-ac','1','-ar','16000','-map_metadata','-1','-fflags','+bitexact','-c:a','pcm_s16le',r['f']],check=True)
with T(4) as e: list(e.map(c,rows+syn))
for i in range(2): json.dump(rows[i::2],open(f'cal/m{i}.json','w'))
for i in range(2): json.dump(syn[i::2],open(f'cal/m{i+2}.json','w'))
print(len(rows),len(syn))
