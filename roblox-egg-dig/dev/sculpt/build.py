import json,sys,importlib
from kit import *
def make(p):
    n,r,f=p; s=K(); f(s); q=s.bake(); return dict(name=n,rarity=r,parts=to_json(q))
if __name__=='__main__':
    mods=sys.argv[1].split(','); out=[]
    for m in mods: out+=[make(p) for p in importlib.import_module(m).PETS]
    for o in out: print(o['name'],len(o['parts']))
    json.dump(out,open('../../out/pets2.json','w'))
