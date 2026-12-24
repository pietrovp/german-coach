import sys,wave,json,re,numpy as np,subprocess,unicodedata
from piper import PiperVoice,SynthesisConfig
name=sys.argv[1]; it=name.startswith('it'); v=PiperVoice.load(f'models/{name}.onnx')
clips=[r for r in json.load(open('cal/syn_thorsten-medium.json')) if r['ok']]
M=[('ˈ','ˈ'),('ts','ts' if it else 's'),('ɔø','eu'),('ʃt','st' if it else 'est'),('ʃp','sp' if it else 'esp'),('tʃ','tʃ'),('ʃ','ʃ' if it else 'tʃ'),('ç','k' if it else 'x'),('x','k' if it else 'x'),('h','' if it else 'x'),
('yː','u'),('ʏ','u'),('y','i'),('øː','o'),('ø','o'),('œ','e'),('ɜ','er' if it else 'eɾ'),('ə','e'),('ɪ','i'),('ʊ','u'),('ɔ','ɔ' if it else 'o'),('ɛ','ɛ' if it else 'e'),('v','v' if it else 'b'),('z','z' if it else 's'),('ŋ','n'),('ɡ','ɡ'),('ɑ','a'),('aɪ','ai'),('aʊ','au'),('ː','')]
keep=set(v.config.phoneme_id_map)
out=[]
for i,r in enumerate(clips):
    s=unicodedata.normalize('NFC',r['ipa']);q='';k=0
    while k<len(s):
        for a,b in M:
            if s.startswith(a,k): q+=b;k+=len(a);break
        else: q+=s[k];k+=1
    ph=[c for c in q if c in keep]
    ids=v.phonemes_to_ids(ph);a=np.asarray(v.phoneme_ids_to_audio(ids,SynthesisConfig(speaker_id=i%2,length_scale=1.15) if v.config.num_speakers>1 else SynthesisConfig(length_scale=1.15)));a=a.squeeze() if a.dtype!=object else a[0]
    a=a/max(abs(a).max(),1e-6)*.8
    f=f'cal/syn/{name}_{i}.wav'
    with wave.open(f,'wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(v.config.sample_rate);w.writeframes((a*32767).astype('int16').tobytes())
    g=f.replace('/syn/','/w/')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-ac','1','-ar','16000','-map_metadata','-1','-fflags','+bitexact','-c:a','pcm_s16le',g],check=True)
    out.append(dict(f=g,t=r['t'],ipa=r['ipa'],s=None,ok=False,err=name,said=q))
json.dump(out,open(f'cal/acc_{name}.json','w'),ensure_ascii=False);print(name,len(out))
