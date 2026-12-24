import sys,wave,json,os,re
from piper import PiperVoice
name=sys.argv[1]; v=PiperVoice.load(f'models/de_DE-{name}.onnx')
W=dict(
 ue=(["Grüß Gott, Frau Huber.","Ist das ein Rüde?","Eine Hündin.","Die Tür ist offen.","Fünf Minuten.","Ich bin müde.","Das ist hübsch.","Viel Glück!","Über die Straße.","Natürlich, gern."],[('y','u'),('ʏ','ʊ'),('y','i')]),
 oe=(["Ich möchte einen Kaffee.","Schönes Wetter heute.","Ich höre Musik.","Können Sie helfen?","Das ist möglich.","Zwölf Uhr.","Ein schöner Tag.","Er ist böse.","Zwei Brötchen, bitte.","Ich hätte gern Öl."],[('ø','o'),('œ','ɔ'),('ø','e')]),
 ich=(["Ich habe Zeit.","Der tut nichts.","Das ist nicht schlimm.","Vielleicht morgen.","Ich möchte zahlen.","Das ist wichtig.","Er spricht Deutsch.","Gleich um die Ecke.","Ich brauche Milch.","Recht herzlichen Dank."],[('ç','ʃ'),('ç','k')]),
 ach=(["Gute Nacht.","Ich auch.","Er macht das.","Noch einen Kaffee.","Das Buch ist gut.","Acht Uhr.","Nach Hause.","Ich brauche Hilfe.","Die Woche war lang.","Doch, natürlich."],[('x','k')]),
 h=(["Wie heißt Ihr Hund?","Ich habe Hunger.","Guten Tag, Herr Brandl.","Das Haus ist groß.","Heute ist Montag.","Hallo zusammen.","Er hört nicht.","Bis heute Abend.","Hast du Hilfe?","Hinter dem Haus."],[('h','')]),
 z=(["Zwei Kaffee, bitte.","Das ist zu laut.","Ich habe keine Zeit.","Um zehn Uhr.","Zum Glück.","Zusammen, bitte.","Ziemlich gut.","Zahlen, bitte.","Er zieht um.","Zucker und Milch."],[('ts','s')]),
 sch=(["Die Stadt ist schön.","Er spielt gern.","Das Spiel beginnt.","Ich verstehe nicht.","Einen Stuhl, bitte.","Später vielleicht.","Es ist still.","Die Straße ist lang.","Ich spreche Spanisch.","Stimmt so."],[('ʃt','st'),('ʃp','sp')]),
 w=(["Wie geht es Ihnen?","Das Wetter ist gut.","Was machst du?","Wo wohnst du?","Das Wasser ist warm.","Wann kommst du?","Ein schönes Wochenende.","Wirklich?","Wer war das?","Wir warten."],[('v','b')]),
 er=(["Das Wetter ist gut.","Mein Bruder kommt.","Das Wasser ist kalt.","Der Nachbar ist lauter.","Das ist besser.","Immer wieder.","Im Sommer.","Ein Zimmer.","Aber leider nicht.","Mein Vater."],[('ɜ','ɛɾ'),('ɜ','eɾ')]),
 ei=(["Mein Name ist Paul.","Ich habe keine Zeit.","Das ist klein.","Eins, zwei, drei.","Vielleicht.","Er arbeitet heute.","Ich weiß nicht.","Meine Arbeit.","Ein bisschen leiser.","Es ist heiß."],[('aɪ','eɪ'),('aɪ','iː')]),
 eu=(["Schönes Wetter heute.","Neue Leute.","Das ist teuer.","Ich spreche Deutsch.","Meine Freundin.","Um neun Uhr.","Das freut mich.","Euer Hund.","Viele Häuser.","Ein guter Freund."],[('ɔø','eʊ'),('ɔø','eu')]),
)
out=[]
def save(ph,f):
    ids=v.phonemes_to_ids(ph); a=v.phoneme_ids_to_audio(ids); a=a[0] if isinstance(a,tuple) else a
    import numpy as np
    a=np.asarray(a).squeeze(); a=a/max(abs(a).max(),1e-6)*0.8
    with wave.open(f,'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(v.config.sample_rate);w.writeframes((a*32767).astype('int16').tobytes())
def rep(s,a,b):
    i=0
    if a=='ts': return re.sub(r'(^|(?<= )|(?<=[ˈˌ]))ts',lambda m:m.group(1)+b,s)
    if a=='h': return re.sub(r'(^|(?<= )|(?<=[ˈˌ]))h',lambda m:m.group(1),s)
    if a=='ɜ': return re.sub(r'ɜ(?=[ .!?,]|$)',b,s)
    return s.replace(a,b)
for snd,(ts,errs) in W.items():
    for i,t in enumerate(ts):
        ph=''.join(sum(v.phonemize(t),[]))
        base=f'cal/syn/{name}_{snd}_{i}'
        save(list(ph),base+'_ok.wav'); out.append(dict(f=base+'_ok.wav',t=t,ipa=ph,s=snd,ok=True))
        for k,(a,b) in enumerate(errs):
            q=rep(ph,a,b)
            if q!=ph: save(list(q),f'{base}_e{k}.wav'); out.append(dict(f=f'{base}_e{k}.wav',t=t,ipa=ph,s=snd,ok=False,err=f'{a}>{b}'))
json.dump(out,open(f'cal/syn_{name}.json','w'),ensure_ascii=False); print(name,len(out))
