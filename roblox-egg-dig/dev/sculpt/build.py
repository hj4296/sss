import json,sys,importlib
from kit import *
from sc import S
SC={'비글':.8,'붉은여우':.78,'은빛등 고릴라':.85,'늪지 악어':1.25,'티라노사우루스':.95}
def make(p):
    n,r,f=p; s=S(); f(s); k=SC.get(n,1)
    for q in s.parts: q['s']=[v*k for v in q['s']]; q['p']=q['p']*k
    return dict(name=n,rarity=r,parts=to_json(s.parts))
if __name__=='__main__':
    out=[make(p) for m in sys.argv[1].split(',') for p in importlib.import_module(m).PETS]; out.sort(key=lambda o:o['rarity'])
    for o in out: print(o['name'],len(o['parts']))
    json.dump(out,open('../../out/pets2.json','w'))
