"""펫 모델 -> out/pets2.json(미리보기) + src/shared/PetModels/*.luau(게임용 압축 데이터)"""
import json,sys,importlib,os,re
from kit import *
from sc import S
SC={'비글':.8,'여우':.78,'고릴라':.85,'악어':1.25,'티라노':.95}
GROW=[0,1,1,1,1.05,1.08,1.10,1.12,1.15]   # 높은 등급만 조금 크게
AB=''.join(chr(i) for i in range(35,127) if chr(i) not in '\\]'); N=len(AB); assert N==90
def e2(v): v=int(round(v)); assert 0<=v<8100,v; return AB[v//90]+AB[v%90]
def quat(R):
    t=np.trace(R)
    if t>0: q=np.array([1+t,R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])
    elif R[0,0]>=R[1,1] and R[0,0]>=R[2,2]: q=np.array([R[2,1]-R[1,2],1+2*R[0,0]-t,R[0,1]+R[1,0],R[0,2]+R[2,0]])
    elif R[1,1]>=R[2,2]: q=np.array([R[0,2]-R[2,0],R[0,1]+R[1,0],1+2*R[1,1]-t,R[1,2]+R[2,1]])
    else: q=np.array([R[1,0]-R[0,1],R[0,2]+R[2,0],R[1,2]+R[2,1],1+2*R[2,2]-t])
    return q/np.linalg.norm(q)
def polish(parts):
    """색: 아래는 깊고 차갑게, 위는 밝고 따뜻하게. 스터드: 큰 면에만"""
    ys=[q['p'][1] for q in parts]; lo,hi=np.percentile(ys,2),np.percentile(ys,96)
    for q in parts:
        a,b,c=sorted(q['s'],reverse=True)
        if q['st']:
            if q['sh']=='Block': q['st']=b>=.62
            elif min(q['s'][1],q['s'][2])<1.35 : q['st']=False
        col=q['c']
        if col[0]=='*': continue
        r,g,bl=[int(col[i:i+2],16) for i in (0,2,4)]; L=max(r,g,bl)
        if L<48 or min(r,g,bl)>246: continue            # 눈동자, 흰 하이라이트는 그대로
        t=min(1,max(0,(q['p'][1]-lo)/(hi-lo+1e-6))); t=round(t*6)/6
        if t<.5: q['c']=mix(col,'140E2E',(.5-t)*.3)
        elif t>.6: q['c']=mix(col,'FFFFFF',(t-.6)*.2)
def make(p,CL=S):
    n,r,f=p[:3]; k=(p[3] if len(p)>3 else SC.get(n,1))*GROW[r]; s=CL(); f(s)
    for q in s.parts:
        q['s']=[v*k for v in q['s']]; q['p']=q['p']*k; U,_,Vt=np.linalg.svd(q['R']); q['R']=U@Vt
        assert np.linalg.det(q['R'])>0.99,(n,'뒤집힌 파트')
        assert np.isfinite(q['p']).all() and np.isfinite(q['R']).all(),(n,'잘못된 숫자')
    polish(s.parts)
    used={q['g'] for q in s.parts}; names=['Body']; 
    def put(g):
        if g in names: return
        pv,pa=s.pivots[g]; put(pa) if pa!='Body' else None; names.append(g)
    for g in list(s.pivots):
        if g!='Body' and g in used: put(g)
    lo=np.min([q['p'] for q in s.parts],0); hi=np.max([q['p'] for q in s.parts],0)
    body=[q['p'] for q in s.parts if q['g']=='Body']; bc=np.mean(body,0) if body else np.zeros(3)
    gs=[dict(n='Body',p=[0,float(round(bc[1],3)),float(round(bc[2],3))],o=0)]+[dict(n=g,p=[float(round(v*k,3)) for v in s.pivots[g][0]],o=names.index(s.pivots[g][1])) for g in names[1:]]
    s.parts.sort(key=lambda q:-np.prod(sorted(q['s'])[1:])*(1.6 if q['c'][0]=='*' else 1))
    js=to_json(s.parts)
    for a,q in zip(js,s.parts): a['g']=names.index(q['g'])
    c=np.concatenate([[q['p']+q['R']@(np.array(q['s'])/2*np.array(m)) for m in ((1,1,1),(-1,1,1),(1,-1,1),(1,1,-1),(-1,-1,1),(-1,1,-1),(1,-1,-1),(-1,-1,-1))] for q in s.parts])
    return dict(name=n,rarity=r,kind=s.kind,parts=js,groups=gs,lo=[float(round(v,2)) for v in c.min(0)],hi=[float(round(v,2)) for v in c.max(0)],_p=s.parts)
def job(a):
    m=importlib.import_module(a[0]); return make(m.PETS[a[1]],getattr(m,'CLS',S))
def enc(o):
    pal=[]; out=[]
    for q,a in zip(o['_p'],o['parts']):
        c=q['c'].strip('*').upper()
        if c not in pal: pal.append(c)
        fl={'Block':0,'Wedge':1,'CornerWedge':2}[q['sh']]+(3 if a['st'] else 0)+(6 if a['n'] else 0)
        d=q['p']-np.array(o['groups'][a['g']]['p']); w=quat(q['R']); i=int(np.argmax(abs(w))); w=w*np.sign(w[i]); rest=[w[j] for j in range(4) if j!=i]
        out.append(AB[fl]+AB[pal.index(c)]+AB[a['g']]+''.join(e2(v*100) for v in q['s'])+''.join(e2((v+40)*100) for v in d)+AB[i]+''.join(e2((v/.70711+1)*4049) for v in rest))
    assert len(pal)<=90
    g=','.join('{"%s",%g,%g,%g,%d}'%(x['n'],*x['p'],x['o']+1) for x in o['groups'])
    return '{ name = "%s", rarity = %d, kind = "%s", lo = { %g, %g, %g }, hi = { %g, %g, %g }, pal = "%s", groups = { %s }, data = [==[%s]==] }'%(o['name'],o['rarity'],o['kind'],*o['lo'],*o['hi'],''.join(pal),g,''.join(out))
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    J=[(m,i) for m in sys.argv[1].split(',') for i in range(len(importlib.import_module(m).PETS))]
    with ProcessPoolExecutor() as ex: out=list(ex.map(job,J,chunksize=4)); out.sort(key=lambda o:o['rarity'])
    for o in out: print(o['name'],len(o['parts']),end=' / ')
    print(); D=os.environ.get('OUT','../../src/shared/PetModels'); os.makedirs(D,exist_ok=True); [os.remove(D+'/'+f) for f in os.listdir(D)]
    k=0; buf=[]; n=0
    def flush():
        global k,buf,n
        if buf: k+=1; open(f'{D}/M{k:02d}.luau','w').write('-- 자동으로 만든 펫 모델 데이터 (고치지 마세요)\nreturn {\n\t'+',\n\t'.join(buf)+',\n}\n'); buf=[]; n=0
    for o in out:
        t=enc(o)
        if n+len(t)>180000: flush()
        buf.append(t); n+=len(t)
    flush()
    for o in out: del o['_p']
    json.dump(out,open(os.environ.get('JS','../../out/pets2.json'),'w')); print('모델 파일',k,'마리',len(out),'파트',sum(len(o['parts']) for o in out))
