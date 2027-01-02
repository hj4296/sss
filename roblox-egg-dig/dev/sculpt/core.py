"""블록 조각 도구: 도형으로 모양을 깎은 뒤 작은 블록으로 쌓고, 같은 색끼리 큰 블록으로 합친다.
좌표 단위 = 블록 1칸 (0.5 스터드), x 좌우 / y 위 / z 앞이 -"""
import numpy as np, math
NX,NY,NZ=96,96,112
X,Y,Z=np.meshgrid(np.arange(NX)-NX/2+.5,np.arange(NY)+.5,np.arange(NZ)-NZ/2+.5,indexing='ij')
P=np.stack([X,Y,Z],-1)
def rotm(rx=0,ry=0,rz=0):
    a,b,c=[math.radians(v) for v in (rx,ry,rz)]
    Rx=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
    Ry=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]])
    Rz=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]])
    return Rx@Ry@Rz
def spline(pts,n=6):
    p=[np.array(q,float) for q in pts]
    if len(p)==2: return p
    p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; out=[]
    for i in range(1,len(p)-2):
        for k in range(n):
            t=k/n; a,b,c,d=p[i-1:i+3]
            out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    out.append(p[-2]); return out
def mix(a,b,t):
    a,b=a.strip('*'),b.strip('*')
    return ''.join('%02X'%round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t) for i in (0,2,4))
def dark(c,t=.22): return ('*' if c[0]=='*' else '')+mix(c,'14121E',t)
def light(c,t=.25): return ('*' if c[0]=='*' else '')+mix(c,'FFFFFF',t)
class S:
    def __init__(s):
        s.c=np.zeros((NX,NY,NZ),np.int16); s.g=np.zeros((NX,NY,NZ),np.int8); s.cols=['']; s.groups=['Body']; s.free=[]; s.grp='Body'; s.pivot={}
    def ci(s,c):
        if c not in s.cols: s.cols.append(c)
        return s.cols.index(c)
    def gi(s,g):
        g=g or s.grp
        if g not in s.groups: s.groups.append(g)
        return s.groups.index(g)
    def put(s,mask,color,g=None,over=True):
        if not over: mask=mask&(s.c==0)
        s.c[mask]=s.ci(color); s.g[mask]=s.gi(g)
    def _m(s,f,m,color,g,over):
        for sx in ((1,-1) if m else (1,)):
            gg=g
            if m and g and g[-1]=='#': gg=g[:-1]+('R' if sx>0 else 'L')
            s.put(f(sx),color,gg,over)
    # 타원체 (p 가 클수록 각진 모양)
    def e(s,c,r,color,g=None,m=False,rot=None,p=2.5,over=True):
        r=np.array(r,float)
        def f(sx):
            d=P-np.array([c[0]*sx,c[1],c[2]])
            if rot is not None:
                R=rotm(rot[0],rot[1]*sx,rot[2]*sx); d=d@R
            return (np.abs(d/r)**p).sum(-1)<=1
        s._m(f,m,color,g,over)
    def cap(s,a,b,r1,r2,color,g=None,m=False,over=True):
        def f(sx):
            A=np.array([a[0]*sx,a[1],a[2]],float);B=np.array([b[0]*sx,b[1],b[2]],float);ab=B-A
            t=np.clip(((P-A)@ab)/max(1e-6,ab@ab),0,1); d=np.linalg.norm(P-A-t[...,None]*ab,axis=-1)
            return d<=r1+(r2-r1)*t
        s._m(f,m,color,g,over)
    def path(s,pts,radii,color,g=None,m=False,over=True,n=5):
        q=spline(pts,n); L=len(q)-1
        rr=np.interp(np.linspace(0,1,L+1),np.linspace(0,1,len(radii)),radii)
        for i in range(L): s.cap(q[i],q[i+1],rr[i],rr[i+1],color(i/L) if callable(color) else color,g,m,over)
        return q,rr
    def box(s,a,b,color,g=None,m=False,over=True):
        def f(sx):
            x0,x1=(a[0],b[0]) if sx>0 else (-b[0],-a[0])
            return (X>x0)&(X<x1)&(Y>a[1])&(Y<b[1])&(Z>a[2])&(Z<b[2])
        s._m(f,m,color,g,over)
    # x-y 평면 다각형(날개 등). zf: x,y -> z 중심
    def poly(s,pts,z,th,color,g=None,m=True,over=True,plane='xy'):
        pts=np.array(pts,float)
        def f(sx):
            U=X*sx if plane=='xy' else Z; W=Y; inside=np.zeros(U.shape,bool); j=len(pts)-1
            for i in range(len(pts)):
                xi,yi=pts[i];xj,yj=pts[j]
                cond=((yi>W)!=(yj>W)); xs=(xj-xi)*(W-yi)/((yj-yi) if yj!=yi else 1e-9)+xi
                inside^=cond&(U<xs); j=i
            zc=z(U,W) if callable(z) else z
            D=(Z if plane=='xy' else X*sx)
            return inside&(np.abs(D-zc)<=th/2)
        s._m(f,m,color,g,over)
    def paint(s,mask,color,only=None):
        k=mask&(s.c>0)
        if only: k&=np.isin(s.c,[s.ci(c) for c in only])
        s.c[k]=s.ci(color)
    def paint_e(s,c,r,color,only=None,m=False,p=2.2):
        for sx in ((1,-1) if m else (1,)):
            d=(P-np.array([c[0]*sx,c[1],c[2]]))/np.array(r,float); s.paint((np.abs(d)**p).sum(-1)<=1,color,only)
    def cut_e(s,c,r,m=False,p=2.2):
        for sx in ((1,-1) if m else (1,)):
            d=(P-np.array([c[0]*sx,c[1],c[2]]))/np.array(r,float); s.c[(np.abs(d)**p).sum(-1)<=1]=0
    def fb(s,size,pos,color,rot=(0,0,0),g=None,m=False,stud=False,trans=0,shape='Block'):
        for sx in ((1,-1) if m else (1,)):
            gg=g or s.grp
            if gg[-1]=='#': gg=gg[:-1]+('R' if sx>0 else 'L')
            s.gi(gg); R=rotm(rot[0],rot[1]*sx,rot[2]*sx)
            s.free.append(dict(s=list(size),p=[pos[0]*sx,pos[1],pos[2]],R=R,c=color,g=gg,st=stud,t=trans,sh=shape))
    def front(s,x,y,zmin=-99):  # 해당 위치의 가장 앞쪽 면 z
        ix=int(np.floor(x+NX/2)); iy=int(np.floor(y)); col=np.nonzero(s.c[ix,iy,:])[0]
        return (col[0]-NZ/2) if len(col) else 0
    # ---- 눈
    def eye(s,x,y,w=1.6,h=2.2,kind='cute',color='1B1A24',g='Head',z=None,iris=None):
        z=z if z is not None else min(s.front(x,y),s.front(x+.5,y),s.front(x-.5,y))
        if kind=='cute':
            s.fb((w,h,.3),(x,y,z-.05),color,g=g,m=True)
            if iris: s.fb((w*.72,h*.5,.3),(x,y-h*.18,z-.1),iris,g=g,m=True)
            for sx in (1,-1): s.fb((w*.42,h*.34,.3),(x*sx+w*.16,y+h*.22,z-.16),'FFFFFF',g=g)
        elif kind=='fierce':
            s.fb((w*1.25,h*.55,.3),(x,y,z-.06),color,rot=(0,0,16),g=g,m=True)
            s.fb((w*1.6,h*.34,.7),(x,y+h*.42,z-.05),iris or '14121E',rot=(0,0,16),g=g,m=True)
        elif kind=='side':
            pass
    def merge(s):
        parts=[]; occ=s.c>0
        pad=np.pad(occ,1); inn=occ.copy()
        for ax in range(3):
            inn&=np.roll(pad,1,ax)[1:-1,1:-1,1:-1]&np.roll(pad,-1,ax)[1:-1,1:-1,1:-1]
        # 바닥/안쪽은 아무 색이나 덮어도 됨. 그룹 경계는 보일 수 있으니 안쪽 취급 X
        gp=np.pad(s.g,1)
        for ax in range(3):
            inn&=(np.roll(gp,1,ax)[1:-1,1:-1,1:-1]==s.g)&(np.roll(gp,-1,ax)[1:-1,1:-1,1:-1]==s.g)
        todo=occ&~inn
        idx=np.argwhere(todo)
        perms=[(0,1,2),(0,2,1),(1,0,2),(1,2,0),(2,0,1),(2,1,0)]
        order=sorted(map(tuple,idx),key=lambda v:(v[1],v[2],v[0]))
        for v in order:
            if not todo[v]: continue
            col,gr=s.c[v],s.g[v]
            ok=(s.g==gr)&((s.c==col)|inn)&occ
            best=None;bv=0
            for pm in perms:
                lo=list(v);hi=[q+1 for q in v]
                for ax in pm:
                    for d in (1,-1):
                        while True:
                            sl=[slice(lo[i],hi[i]) for i in range(3)]
                            n=hi[ax] if d>0 else lo[ax]-1
                            if n<0 or n>=ok.shape[ax]: break
                            sl[ax]=slice(n,n+1)
                            if not ok[tuple(sl)].all(): break
                            if d>0: hi[ax]+=1
                            else: lo[ax]-=1
                sl=tuple(slice(lo[i],hi[i]) for i in range(3)); gain=todo[sl].sum()
                if gain>bv: bv=gain;best=sl
            todo[best]=False
            a=[best[0].start-NX/2,best[1].start,best[2].start-NZ/2];b=[best[0].stop-NX/2,best[1].stop,best[2].stop-NZ/2]
            parts.append(dict(s=[b[i]-a[i] for i in range(3)],p=[(a[i]+b[i])/2 for i in range(3)],R=np.eye(3),c=s.cols[col],g=s.groups[gr],st=True,t=0,sh='Block'))
        return parts+s.free
def to_json(parts,u=.5):
    out=[]
    for q in parts:
        R=q['R'];c=q['c'];n=c[0]=='*'
        m=[v*u for v in q['p']]+[float(v) for v in R.reshape(-1)]
        out.append(dict(s=[v*u for v in q['s']],m=m,c=c.strip('*'),t=q['t'],n=n,st=q['st'] and not n,sh=q['sh']))
    return out
