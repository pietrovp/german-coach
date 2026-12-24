import json,collections
A=json.load(open('cal/q0.json'))+json.load(open('cal/q1.json'))
O=json.load(open('cal/q2.json'))+json.load(open('cal/q3.json'))
use=dict(ue='esit',oe='esit',ich='it',ach='it',h='esit',z='es',sch='esit',w='es',er='esit',eu='esit')
for s,l in use.items():
    N=[x for r in O for x in r['scores'] if x['sound']==s]
    E=[x for r in A if r['err'][:2] in (l[:2],l[2:]) for x in r['scores'] if x['sound']==s]
    if not E: continue
    print(s,'fp %.3f (%d) det %.2f (%d)'%(sum(x['score']>-50 for x in N)/len(N),len(N),sum(x['score']>-50 for x in E)/len(E),len(E)))
    print('   errores no vistos',collections.Counter(x['said'] for x in E if x['score']<=-50).most_common(9))
    print('   nativos', collections.Counter(x['said'] for x in N).most_common(12))
print('--- mitad reservada')
A1=json.load(open('cal/q1.json'))
for s,l in use.items():
    E=[x for r in A1 if r['err'][:2] in (l[:2],l[2:]) for x in r['scores'] if x['sound']==s]
    N=[x for r in O for x in r['scores'] if x['sound']==s]
    print(s,[(t,'fp %.3f det %.2f'%(sum(x['score']>t for x in N)/len(N),sum(x['score']>t for x in E)/len(E))) for t in(-50,0,1)],len(E))
