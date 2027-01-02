"""동물 조각 라이브러리: 종마다 몸통 비율·머리·귀·뿔·꼬리를 따로 조각한다. (앞 = -z, y 위)"""
import random
from contextlib import contextmanager
from types import SimpleNamespace as NS
from h2 import mem,fwing,ring
from sc import *
LR=((1,'R'),(-1,'L'))
I3=np.eye(3)
class L(S):
    k=1
    def add(s,sh,size,pos,R,col,stud=True,t=0): super().add(sh,[v*s.k for v in size],V(*pos)*s.k,R,col,stud,t)
    def grp(s,g,pivot=None,parent='Body'):
        if pivot is not None: R0,p0=s.M; pivot=tuple(R0@(V(*pivot)*s.k)+p0)
        return super().grp(g,pivot,parent)
    @contextmanager
    def at(s,o=(0,0,0),k=1,R=I3):
        old=(s.M,s.k); R0,p0=s.M; s.M=(R0@R,R0@(V(*o)*s.k)+p0); s.k=s.k*k; yield s; s.M,s.k=old
# ---------------------------------------------------------------- 겉면: 겹겹이 쌓인 비늘/털/바위, 빛나는 균열
def surf(rings,t,a,hint=(0,1,0),ch=.25):
    """단면 목록 위의 점: t=길이 방향 0~1, a=둘레 각도(0=위). 위치, 바깥 방향, 진행 방향"""
    n=len(rings)-1; u=min(max(t,0),.9999)*n; i=int(u); u-=i; A,B=rings[i],rings[i+1]; C=V(*A[0])*(1-u)+V(*B[0])*u; w=(A[1]*(1-u)+B[1]*u)/2; h=(A[2]*(1-u)+B[2]*u)/2; d=unit(V(*B[0])-V(*A[0]))
    up=V(*hint); up=unit(up-d*(up@d)); x=np.cross(up,-d); sa,ca=math.sin(a),math.cos(a); k=1/max(abs(sa)/w,abs(ca)/h,(abs(sa)/w+abs(ca)/h)/(2-2*ch),1e-6); q=C+x*sa*k+up*ca*k; return q,unit(x*sa/w+up*ca/h),d
def skin(s,P,rings,arc=115,rows=5,cols=6,size=1.5,hint=(0,1,0),kind=None,flip=False,t0=.04,t1=.9,cc=None,lift=.5):
    kind=kind or P.skin; rng=random.Random(P.seed+len(s.parts)); c=P.c; cc=cc or P.skinc or (c,lt(c,.13),dk(c,.2))
    if not kind: return
    for r in range(rows):
        t=t0+(t1-t0)*(r/(rows-1) if rows>1 else .5)
        if flip: t=1-t
        for j in range(cols):
            a=math.radians(-arc+2*arc*(j+(.5 if r%2 else 0)+.01)/(cols-.5)); q,n,d=surf(rings,t,a,hint); d=-d if flip else d; col=cc[rng.randrange(len(cc))]; k=size*rng.uniform(.85,1.15)
            if kind=='rock': 
                R=frame(d,n)@rot(rng.uniform(-9,9),rng.uniform(-9,9),rng.uniform(-14,14)); R=R@rot(rng.uniform(-8,8),0,45 if rng.random()<.25 else 0); s.b((k*rng.uniform(.85,1.2),k*rng.uniform(.85,1.15),k*.75),q+n*.05*k,col,R=R)
            elif kind=='fur': s.blade(q-d*k*.25+n*.04,q+d*k*1.05+n*(lift*k*.75),k*.92,k*.28,col,n=n,mid=.34,stud=True)
            else: s.blade(q-d*k*.3+n*.05,q+d*k*.85+n*(lift*k*.5),k*1.08,k*.26,col,n=n,mid=.45,stud=True)
def crack(s,P,rings,a,t0=.1,t1=.9,w=.24,hint=(0,1,0),n=5,amp=.28,out=.16):
    g=P.glow
    if not g: return
    rng=random.Random(P.seed+int(a*100)); L_=[]
    for i in range(n+1): q,nn,d=surf(rings,t0+(t1-t0)*i/n,a+(amp if i%2 else -amp)*rng.uniform(.5,1),hint); L_.append((q+nn*out,nn))
    for (p,m),(q,_) in zip(L_,L_[1:]): s.b((w,np.linalg.norm(q-p)*1.08,w*.8),(p+q)/2,g,R=frame(q-p,m),stud=False)
# ---------------------------------------------------------------- 눈
def eyes(s,P,x,y,z,w=1.15,h=1.35,yaw=0):
    for sx in (1,-1):
        R=rot(0,-yaw*sx,0); e=P.eye
        if e=='cute':
            w2,h2=w*.78,h*.68; s.bigeye((x*sx,y-.08*h,z),w2,h2,R=R,iris=P.iris,sx=sx,white=P.white); s.b((w2*1.32,h2*.3,.42),V(x*sx,y+h2*.4,z)+R@V(0,0,-.06),P.brow or (dk(P.c,.3) if P.c[0]!='*' else P.c),R=R@rot(0,0,13*sx),stud=False)
        elif e=='mad': s.bigeye((x*sx,y,z),w,h*.9,R=R,iris=P.iris,sx=sx,white=True); s.b((w*1.35,h*.34,.5),V(x*sx,y+h*.48,z)+R@V(0,0,-.08),P.brow or dk(P.c,.35),R=R@rot(0,0,20*sx),stud=False)
        else: s.evil((x*sx,y,z),w*1.75,h*1.15,P.glow,sx,R=R,rim=P.rim or '0E0C16',slit=P.slit)
# ---------------------------------------------------------------- 귀 (머리 좌표)
def ears(s,P,kind,x=1.35,y=3.1,z=-.3,k=1):
    c,c2,c3=P.c,P.c2,P.c3; ic=P.inner or 'F8B4B4'
    for sx,n in LR:
        s.grp('E'+n,(x*sx,y,z),'Head')
        if kind=='point': s.spike((x*sx,y-.25,z),((x+.5*k)*sx,y+2.3*k,z+.25),1.75*k,c,d=1,stud=True); s.blade((x*sx,y+.1,z-.5),((x+.42*k)*sx,y+1.65*k,z-.12),1*k,.14,ic,stud=False)
        elif kind=='tuft': s.spike((x*sx,y-.25,z),((x+.6*k)*sx,y+2.5*k,z+.3),1.6*k,c,d=1,stud=True); s.spike(((x+.4*k)*sx,y+1.7*k,z+.2),((x+.95*k)*sx,y+3.3*k,z+.5),.6*k,c3)
        elif kind=='round': s.cb((1.7*k,1.7*k,.8*k),((x+.45)*sx,y+.35*k,z),c,(.45*k,.45*k,0)); s.cb((1.05*k,1.05*k,.2),((x+.45)*sx,y+.3*k,z-.42*k),ic,(.28*k,.28*k,0),stud=False)
        elif kind=='big': s.cb((3*k,3*k,.7),((x+1.35*k)*sx,y+.8*k,z),c,(.85*k,.85*k,0),r=(0,0,-12*sx)); s.cb((2.1*k,2.1*k,.2),((x+1.35*k)*sx,y+.8*k,z-.38),ic,(.6*k,.6*k,0),r=(0,0,-12*sx),stud=False)
        elif kind=='drop': s.limb([(x*sx,y-.1,z),((x+.75*k)*sx,y-.7*k,z-.1),((x+1*k)*sx,y-2.2*k,z-.25),((x+.85*k)*sx,y-3.5*k,z-.3)],[(.75*k,1.5*k),(.8*k,1.9*k),(.7*k,2.2*k),(.55*k,1.4*k)],c3)
        elif kind=='long':
            q=[(x*.75*sx,y-.2,z),((x*.75+.35*k)*sx,y+2*k,z+.3*k),((x*.75+.5*k)*sx,y+4*k,z+.9*k),((x*.75+.45*k)*sx,y+4.8*k,z+1.1*k)]; s.limb(q,[(1*k,.65*k),(1.35*k,.7*k),(1.1*k,.6*k),(.4*k,.4*k)],c); s.limb([V(*p)+V(0,0,-.34*k) for p in q[:3]],[(.5*k,.16),(.8*k,.16),(.5*k,.16)],ic,stud=False)
        elif kind=='side': s.loft([((x*sx,y-.2,z),.8*k,.7*k),(((x+1.1*k)*sx,y-.15,z+.1),1.2*k,.8*k),(((x+2.3*k)*sx,y-.6*k,z+.2),.35*k,.4*k)],c,ch=.25,hint=(0,0,-1)); s.plate([((x+.3*k)*sx,y-.25,z-.52*k),((x+1.1*k)*sx,y+.1,z-.5*k),((x+1.95*k)*sx,y-.5*k,z-.2*k),((x+1*k)*sx,y-.6*k,z-.5*k)],.14,ic)
        elif kind=='fin':
            for i,(a,b,l) in enumerate(((1.9,1.1,.6),(2.3,0,.9),(1.8,-1.1,.7))): s.blade((x*sx,y-.4,z),((x+a*k)*sx,y-.4+b*k,z+l*k),1.1*k,.28,c2 if i%2==0 else c3,n=(.3*sx,0,-1),mid=.4,stud=False)
        elif kind=='ele':
            s.plate([((x+.1)*sx,y+.5,z),((x+1.8*k)*sx,y+1.1*k,z+.5*k),((x+3.5*k)*sx,y+.1*k,z+1*k),((x+3.6*k)*sx,y-1.9*k,z+1*k),((x+2.2*k)*sx,y-3.6*k,z+.6*k),((x+.3*k)*sx,y-2.1*k,z)],.5*k,c,n=(0,0,-1),stud=True); s.plate([((x+.6*k)*sx,y+.1,z-.2*k),((x+1.8*k)*sx,y+.5*k,z+.1*k),((x+2.9*k)*sx,y-.2*k,z+.45*k),((x+2.9*k)*sx,y-1.7*k,z+.45*k),((x+2*k)*sx,y-2.7*k,z+.2*k),((x+.6*k)*sx,y-1.6*k,z-.2*k)],.2,ic)
# ---------------------------------------------------------------- 뿔
def horns(s,P,kind,x=1.2,y=3.1,z=-.6,k=1):
    h=P.horn or BONE; h2=dk(h,.18) if h[0]!='*' else h; g=P.glow
    def seg(q,w,tip=True,rings=True):
        n=len(q); m_=n-3 if P.tipglow and n>3 else n-2; s.loft([(p,v,v) for p,v in zip(q[:m_+1],w[:m_+1])],h,ch=.25,hint=(0,0,-1),stud=k>1.1,t=.35); m_<n-2 and s.loft([(p,v,v) for p,v in zip(q[m_:-1],w[m_:-1])],P.tipc or mix(h,P.glow,.6),ch=.25,hint=(0,0,-1),stud=False,t=.35); s.spike(q[-2],q[-1],w[-2]*.98,P.glow if P.tipglow else h2)
        if rings:
            for a,b,v in list(zip(q,q[1:],w))[:m_]: m=(V(*a)+V(*b))/2; s.b((v*1.06,.22*k,v*1.06),m,h2,R=frame(V(*b)-V(*a)),stud=False)
    for sx in (1,-1):
        if kind=='bull': seg([(x*sx,y-.1,z),((x+1.6*k)*sx,y+.3*k,z-.1*k),((x+2.7*k)*sx,y+1.5*k,z-.5*k),((x+2.6*k)*sx,y+3.2*k,z-1*k)],[1.15*k,1*k,.75*k,0])
        elif kind=='small': s.spike((x*sx,y-.15,z),((x+.35*k)*sx,y+1.3*k,z+.1),.7*k,h)
        elif kind=='goat': seg([(x*.7*sx,y-.1,z),((x*.7+.35*k)*sx,y+1.8*k,z+.5*k),((x*.7+.7*k)*sx,y+3.1*k,z+1.8*k),((x*.7+.8*k)*sx,y+3.5*k,z+3.6*k)],[.9*k,.75*k,.55*k,0])
        elif kind=='ram': seg([(x*.8*sx,y,z),((x+1)*sx,y+.7*k,z+1*k),((x+1.9*k)*sx,y-.6*k,z+1.9*k),((x+2.3*k)*sx,y-2.3*k,z+.9*k),((x+2.3*k)*sx,y-2.5*k,z-1*k),((x+2.6*k)*sx,y-1.3*k,z-2.2*k)],[1.25*k,1.3*k,1.1*k,.9*k,.7*k,0])
        elif kind=='antler':
            A=[(x*.6*sx,y-.1,z),((x*.6+.9*k)*sx,y+1.9*k,z+.3*k),((x*.6+2.1*k)*sx,y+3.6*k,z+.1*k),((x*.6+2.2*k)*sx,y+5.8*k,z-.7*k)]; s.limb(A[:3],[(.62*k,.62*k),(.52*k,.52*k),(.42*k,.42*k)],h,stud=False); s.spike(A[2],A[3],.42*k,g if P.tipglow else h2)
            for (a,b,c_),t in (((-.5,1.6,-1.0),A[1]),((1.6,1.2,.5),A[1]),((1.7,1.1,-.3),A[2]),((-.7,1.5,.4),A[2])): s.spike(t,V(*t)+V(a*sx,b,c_)*k,.42*k,g if P.tipglow else h)
        elif kind=='dragon': seg([(x*.95*sx,y-.2,z),((x+.9*k)*sx,y+1.4*k,z+1.5*k),((x+1.2*k)*sx,y+3.4*k,z+2.4*k),((x+.8*k)*sx,y+5.4*k,z+2.1*k)],[1.1*k,.95*k,.65*k,0],rings=False)
        elif kind=='demon': seg([(x*sx,y-.2,z),((x+1.1*k)*sx,y+1*k,z-.3*k),((x+1.5*k)*sx,y+2.9*k,z-.6*k),((x+.5*k)*sx,y+4.8*k,z-.8*k)],[1.15*k,1*k,.7*k,0])
        elif kind=='ant': s.limb([(.6*sx,y-.2,z-.6),(1*sx,y+1.5*k,z-1.2*k),(1.9*sx,y+2.2*k,z-2*k)],[(.28,.28),(.24,.24),(.2,.2)],P.c3,stud=False); s.cb((.6,.6,.6),(1.9*sx,y+2.3*k,z-2.1*k),P.c3 if not P.tipglow else g,(.18,.18,.18),stud=False)
        elif kind=='crystal':
            for i,(a,b,c_,w) in enumerate(((.5,3.4,.9,1),(1.4,2.3,.7,.8),(-.3,2.1,.6,.7))): s.spike((x*.8*sx,y-.3,z),((x*.8+a*k)*sx,y+b*k,z+c_*k),w*k,g if i==0 else lt(P.c3,.2))
    if kind=='uni': s.fr((0,y-.2,z-.5),(1*k,1*k),(0,0),4.2*k,h,r=(-22,0,0),stud=False); [s.b((w*k,.2*k,w*k),V(0,y-.2,z-.5)+rot(-22)@V(0,a*k,0),g if g else h2,r=(-22,0,0),stud=False) for w,a in ((.86,.9),(.64,1.8),(.42,2.7))]
# ---------------------------------------------------------------- 머리: 원점 = 목 끝, 두개골 폭 약 4
def skull(s,c,w=4,h=3.6,y=1.5,d=3.2,top=None): s.loft([((0,y-.15,.9),w*.66,h*.72),((0,y+.05,.1),w*.98,h),((0,y,-d+1.5),w,h),((0,y-.1,-d+.8),w*.9,h*.9)],c,ch=.22,top=top)
def nose(s,p,w=1.05,h=.75,c=BK): s.cb((w,h,.6),p,c,(w*.22,h*.3,.12),stud=False); s.b((w*.36,h*.22,.1),(p[0]-w*.13,p[1]+h*.24,p[2]-.32),'7C7C92',stud=False)
def H_dog(s,P):
    c,c2=P.c,P.c2; l=P.sl; skull(s,c)
    m=P.muz or c2; s.loft([((0,.6,-2.1),2.6,1.8),((0,.5,-2.5-l*.5),2.35,1.55),((0,.45,-2.6-l),1.9,1.2)],m,ch=.24); nose(s,(0,1.0,-2.65-l),1.15,.8,P.nose or BK)
    if P.blaze: s.b((.9,1.9,.2),(0,2.25,-2.36),c2); s.b((.9,.2,1.9),(0,3.32,-1),c2,stud=False)
    if P.mask: [s.plate([(.25*sx,1.3,-2.45),(1.9*sx,1,-2.3),(2.05*sx,2.2,-2.25),(1.3*sx,2.9,-2.4),(.35*sx,2.5,-2.48)],.16,P.c3) for sx in (1,-1)]
    eyes(s,P,1.15,1.95,-2.46); [s.b((.62,.3,.14),(1.15*sx,3,-2.36),lt(c,.4) if not P.mask else c2,stud=False) for sx in (1,-1)] if P.eye=='cute' else None
    s.grp('Jaw',(0,0,-1.5),'Head'); s.loft([((0,-.4,-1.7),2.2,.6),((0,-.45,-2.2-l),1.6,.5)],m,ch=.2); P.tongue and s.b((1,.28,1.3),(0,-.18,-2.1-l),'FF7F96',stud=False)
    if P.fang:
        s.grp('Head'); [s.tooth((.72*sx,-.05,-2.35-l),(.72*sx,-1,-2.4-l),.45) for sx in (1,-1)]
def H_wolf(s,P):
    c,c2,c3=P.c,P.c2,P.c3; l=P.sl+.7; skull(s,c,3.9,3.3,1.5)
    s.loft([((0,1,-2),2.3,1.7),((0,.8,-2.3-l*.5),1.7,1.25),((0,.75,-2.5-l),1.15,.9)],c,ch=.22,top=dk(c,.15)); nose(s,(0,1.05,-2.55-l),.85,.6,P.nose or BK)
    s.loft([((0,.45,-2),2.5,1),((0,.3,-2.5-l*.5),1.7,.6),((0,.3,-2.4-l),1,.4)],c2,ch=.22)
    for sx in (1,-1):
        for y,ln,cc,z in ((1.5,1.5,c,-.9),(.8,2,c2,-1.2),(.1,1.6,c2,-1.4)): s.tuft((1.5*sx,y,z),(1*sx,-.45,.4),ln,1.2,cc,n=(.25*sx,0,-1),t=.6)
        [s.tooth((.62*sx,.15,-2.9-i*l*.33),(.62*sx,-.55-.3*(i==2),-2.9-i*l*.33),.4,n=(1,0,0)) for i in range(3)]
    eyes(s,P,1.15,1.85,-2.5,1,1.1,yaw=8); [s.b((1.15,.3,.24),(1.15*sx,2.62,-2.5),c3,r=(0,0,12*sx),stud=False) for sx in (1,-1)]
    s.grp('Jaw',(0,-.1,-1.6),'Head'); s.loft([((0,-.35,-1.8),1.9,.6),((0,-.45,-2.2-l),.95,.42)],c2,ch=.2); s.b((.8,.2,l),(0,-.12,-2.3-l*.5),'E8607C',stud=False)
def H_cat(s,P):
    c,c2=P.c,P.c2; skull(s,c,4.3,3.6,1.55,3.0)
    for sx in (1,-1): s.cb((1.35,1.15,1),(.62*sx,.55,-2.5),c2,(.35,.35,.25),stud=False); [s.b((2,.1,.1),(2.3*sx,.75-i*.42,-2.5),'FFFFFF',r=(0,-16*sx,(6-i*12)*sx),stud=False) for i in range(2)]; s.tuft((1.7*sx,.6,-1),(1*sx,-.55,.3),1.5,1.3,c2,n=(.2*sx,0,-1),t=.6)
    s.cb((.7,.5,.4),(0,1.15,-3),P.nose or 'F2848F',(.2,.2,.1),stud=False); eyes(s,P,1.15,2.05,-2.28,1.2,1.4)
    if P.brand: s.plate([(-.3,3.35,-2.3),(.3,3.35,-2.3),(0,2.5,-2.4)],.16,P.c3); [s.plate([(.65*sx,3.3,-2.25),(1.1*sx,3.2,-2.25),(.75*sx,2.85,-2.35)],.16,P.c3) for sx in (1,-1)]
    s.grp('Jaw',(0,0,-1.6),'Head'); s.loft([((0,-.3,-1.6),2,.55),((0,-.25,-2.8),1.4,.45)],c2,ch=.22)
    if P.fang: s.grp('Head'); [s.spike((.62*sx,.2,-2.75),(.66*sx,-.25-P.fang,-2.7),.5,W_) for sx in (1,-1)]
def H_bear(s,P):
    c,c2=P.c,P.c2; skull(s,c,4.5,3.9,1.6,3.2); s.loft([((0,.75,-2.1),2.9,2.1),((0,.6,-3.4),2.4,1.6),((0,.6,-3.8),1.7,1.1)],P.muz or c2,ch=.25); nose(s,(0,1.15,-3.8),1.2,.8,P.nose or BK)
    if P.mask: [s.plate([(.5*sx,1.5,-2.47),(1.5*sx,1.1,-2.4),(2*sx,1.9,-2.35),(1.6*sx,2.9,-2.4),(.7*sx,2.7,-2.47)],.18,P.c3) for sx in (1,-1)]
    eyes(s,P,1.2,2.05,-2.5,1.0,1.15); [s.tuft((1.9*sx,.7,-.9),(1*sx,-.7,.2),1.5,1.5,c,n=(.2*sx,0,-1),t=.6) for sx in (1,-1)]
    s.grp('Jaw',(0,0,-1.8),'Head'); s.loft([((0,-.35,-1.8),2.5,.7),((0,-.35,-3.3),1.8,.5)],dk(P.muz or c2,.1),ch=.22)
    if P.fang: s.grp('Head'); [s.spike((.75*sx,.1,-3.4),(.78*sx,-.5-P.fang,-3.4),.5,W_) for sx in (1,-1)]
def H_bull(s,P):
    c,c2=P.c,P.c2; s.loft([((0,1.5,.9),2.9,2.7),((0,1.7,0),4,3.4),((0,1.4,-1.7),3.5,3.2),((0,.7,-3),2.8,2.4),((0,.3,-4),3.1,2.2),((0,.25,-4.4),2.5,1.7)],c,ch=.24); m=P.muz or c2
    s.loft([((0,.15,-3.5),3.25,1.9),((0,.15,-4.45),3,1.75),((0,.15,-4.75),2.3,1.2)],m,ch=.28,stud=False); [s.b((.5,.4,.2),(.68*sx,.5,-4.72),dk(m,.55),stud=False) for sx in (1,-1)]
    if P.blaze: s.face((-.5,3.12,-1.6),(.5,3.12,-1.6),(.45,1.55,-3.8),(-.45,1.55,-3.8),P.blaze if isinstance(P.blaze,str) else c2,(0,0,-2),.2,False)
    if P.ring: [s.b(z,p,GOLD,stud=False) for z,p in (((.22,.9,.22),(.5,-.5,-4.95)),((.22,.9,.22),(-.5,-.5,-4.95)),((1.2,.22,.22),(0,-.95,-4.95)))]
    eyes(s,P,1.83,1.95,-1.35,1.05,1.2,yaw=62) if P.eye!='evil' else eyes(s,P,1.42,1.95,-2.15,1.05,1.05,yaw=30); s.tuft((0,3.3,-.6),(0,-.8,-1),1.9,1.6,P.c3,n=(0,1,-1)); [s.tuft((.7*sx,3.3,-.4),(.4*sx,-.7,-1),1.5,1.2,P.c3,n=(0,1,-1)) for sx in (1,-1)]
    s.grp('Jaw',(0,-.3,-1.8),'Head'); s.loft([((0,-.5,-1.8),2.3,.8),((0,-.85,-4.2),2.3,.6)],dk(m,.1),ch=.22,stud=False)
def H_horse(s,P):
    c,c2=P.c,P.c2; s.loft([((0,1.5,.9),2.2,2.4),((0,1.6,0),3,3.1),((0,1,-1.6),2.7,2.8),((0,.1,-3.2),2.1,2),((0,-.5,-4.5),2,1.7),((0,-.6,-4.9),1.6,1.2)],c,ch=.25); m=P.muz or c2
    s.loft([((0,-.5,-4),2.15,1.8),((0,-.6,-5),1.75,1.35)],m,ch=.28,stud=False); [s.b((.3,.36,.16),(.5*sx,-.35,-5),dk(m,.5),stud=False) for sx in (1,-1)]
    if P.blaze: s.face((-.4,2.55,-1.5),(.4,2.55,-1.5),(.35,.6,-4.1),(-.35,.6,-4.1),c2,(0,0,-1.5),.2,False)
    eyes(s,P,1.5,1.6,-1.0,1,1.3,yaw=68)
    s.grp('Jaw',(0,-.4,-1.6),'Head'); s.loft([((0,-.5,-1.8),1.8,.8),((0,-1.4,-4.4),1.5,.5)],dk(c,.1),ch=.22)
def H_pig(s,P):
    c,c2=P.c,P.c2; skull(s,c,4.2,3.7,1.5,3.1); s.loft([((0,.85,-2.1),2.2,1.9),((0,.8,-3.3),2,1.65)],c2,ch=.28); [s.b((.42,.62,.2),(.45*sx,.85,-3.35),dk(c2,.5),stud=False) for sx in (1,-1)]
    eyes(s,P,1.25,1.95,-2.42,1,1.2); s.grp('Jaw',(0,-.1,-1.7),'Head'); s.loft([((0,-.35,-1.7),2.3,.6),((0,-.35,-2.8),1.7,.45)],c,ch=.2)
    if P.fang: s.grp('Head'); [(s.limb([(1.05*sx,-.1,-2.6),(1.5*sx,.1,-3.2)],[(.5,.5),(.45,.45)],W_,stud=False),s.spike((1.5*sx,0,-3.2),(1.6*sx,1.3,-3.5),.48,W_)) for sx in (1,-1)]
def H_rod(s,P):
    c,c2=P.c,P.c2; skull(s,c,4,3.6,1.5,3); [s.cb((1.7,1.5,1.4),(1.15*sx,.6,-1.9),c2,(.5,.45,.35),stud=True) for sx in (1,-1)]
    s.loft([((0,.95,-2),1.9,1.5),((0,.8,-3.1),1.1,.9)],c2 if not P.muz else P.muz,ch=.25); s.cb((.65,.5,.4),(0,1.15,-3.2),P.nose or 'F2848F',(.16,.16,.1),stud=False); eyes(s,P,1.2,2,-2.3,1.1,1.35)
    [s.b((.42,.75,.2),(.23*sx,.1,-3),'FFFDF2',stud=False) for sx in (1,-1)]; [s.b((1.7,.1,.1),(1.7*sx,.95-i*.35,-2.9),'FFFFFF',r=(0,-14*sx,(5-i*10)*sx),stud=False) for i in range(2) for sx in (1,-1)]
    if P.mask: [s.plate([(.3*sx,1.5,-2.35),(1.9*sx,1.3,-2.2),(2*sx,2.5,-2.2),(.6*sx,2.9,-2.35)],.14,P.c3) for sx in (1,-1)]
    s.grp('Jaw',(0,-.1,-1.6),'Head'); s.loft([((0,-.3,-1.5),1.9,.5),((0,-.25,-2.7),1,.4)],c2,ch=.2)
def H_ele(s,P):
    c,c2=P.c,P.c2; s.loft([((0,1.5,1),3,3),((0,1.9,0),4.2,4.2),((0,1.7,-1.6),4,4),((0,1.3,-2.4),2.9,3)],c,ch=.25); eyes(s,P,1.85,1.9,-1.75,1,1.2,yaw=48)
    for sx in (1,-1): s.loft([((1.15*sx,.2,-2),.9,.9),((1.45*sx,-1,-3.2),.75,.75),((1.5*sx,-1.1,-4.5),.55,.55)],BONE,ch=.25,stud=False); s.spike((1.5*sx,-1.1,-4.4),(1.4*sx,-.2,-5.7),.55,BONE)
    s.grp('Jaw',(0,.9,-2.2),'Head'); q=curve([(0,.9,-2),(0,0,-3.6),(0,-2,-4),(0,-3.9,-4.2),(0,-4.4,-5.3)],7)
    for i in range(7): s.b((1.75-.13*i,np.linalg.norm(q[i+1]-q[i])*1.2,1.75-.13*i),(q[i]+q[i+1])/2,c if i%2 else lt(c,.1),R=frame(q[i+1]-q[i]),stud=i<5)
    s.b((.85,.3,.85),q[-1]+V(0,0,-.1),P.inner or 'F8B4B4',R=frame(q[-1]-q[-2]),stud=False)
def H_rhino(s,P):
    c,c2=P.c,P.c2; s.loft([((0,1.5,1),2.9,2.9),((0,1.5,0),3.8,3.5),((0,1,-1.8),3.4,3),((0,.4,-3.4),2.9,2.4),((0,.3,-4.3),2.3,1.7)],c,ch=.25); eyes(s,P,1.84,1.75,-1.15,1,1.1,yaw=66)
    h=P.horn or BONE; s.fr((0,1.2,-3.6),(1.5,1.6),(0,0),3.6*(P.hk or 1),h,r=(-18,0,0),off=(0,.9),stud=False); s.fr((0,2,-2.1),(1.1,1.2),(0,0),1.9,h,r=(-10,0,0),off=(0,.4),stud=False); [s.b((.35,.35,.16),(.6*sx,.5,-4.3),BK,stud=False) for sx in (1,-1)]
    s.grp('Jaw',(0,-.3,-1.6),'Head'); s.loft([((0,-.5,-1.6),2.5,.8),((0,-.7,-3.9),2,.6)],dk(c,.12),ch=.22)
def H_rep(s,P):
    """도마뱀/공룡: 납작하고 긴 주둥이 + 이빨"""
    c,c2,c3=P.c,P.c2,P.c3; l=P.sl; s.loft([((0,.9,1),2.6,2.4),((0,1.35,0),3.7,3),((0,1.3,-1.6),3.7,2.7),((0,1,-2.8),2.9,2),((0,.85,-3-l),2.4,1.6),((0,.75,-3.5-l),1.7,1.1)],c,ch=.24); s.b((1.9,.25,1.6+l),(0,.05,-2.2-l/2),'8E2238',stud=False)
    eyes(s,P,1.5,1.9,-2.1,1.1,1.1,yaw=34); [s.cb((.5,.35,.6),(.6*sx,1.6,-3-l),c3,(.12,.12,.12),stud=False) for sx in (1,-1)]
    for sx in (1,-1):
        if P.eye!='cute': s.loft([((.75*sx,2.2,-2.9),.7,.4),((1.5*sx,2.65,-1.9),.9,.55),((1.65*sx,2.6,-.6),.5,.35)],c3,ch=.2,t=.35)
        if P.eye!='cute':
          for i in range(4): z=-2.5-i*(l+.9)/3.6; s.tooth((1.15*sx-i*.06*sx,.2,z),(1.15*sx-i*.06*sx,-.5-.25*(i%2),z),.45,BONE,n=(1,0,0))
    s.grp('Jaw',(0,0,-1),'Head'); s.loft([((0,-.35,-1),2.7,1),((0,-.7,-2.6),2.4,.85),((0,-1,-3.1-l),1.6,.6)],c2,ch=.22); s.b((1.3,.25,1+l),(0,-.35,-2.5-l/2),'F06078',r=(-9,0,0),stud=False)
def H_drg(s,P):
    c,c2,c3,g=P.c,P.c2,P.c3,P.glow or '*FFC31F'
    with s.at((0,1,-.3)):
        s.loft([((0,0,1.3),2.5,2.6),((0,.3,.2),3.7,3.1),((0,.2,-1.3),3.5,2.7),((0,-.05,-2.4),2.5,2),((0,-.1,-4.2),2.1,1.6),((0,-.2,-5),1.5,1.1)],c,ch=.24); s.b((1.8,.25,3.4),(0,-1,-3),'7A2040',stud=False)
        for sx in (1,-1):
            for i in range(4): z=-2-i*.8; x=(1.12-.08*i)*sx; s.tooth((x,-.85,z),(x,-.85-(1.3,.8,1.2,.9)[i],z+.05),.6,W_,n=(1,0,0))
            s.loft([((.8*sx,1.3,-2.9),.7,.45),((1.45*sx,1.75,-1.7),.95,.6),((1.75*sx,1.9,0),.7,.5)],c3,ch=.2,t=.35); s.cb((.6,.45,.8),(.6*sx,.72,-4.3),c3,(.15,.15,.15),stud=False)
            for (a,b,z),ln in (((1.7,.2,.7),2.4),((1.6,-.8,.6),2),((1.5,1,.9),2.1)): s.spike((a*sx,b,z),((a+1.4)*sx,b+.5*(b+.5),z+ln),.85,g if b==.2 else c2)
            s.evil((1.42*sx,.72,-2.0),1.5,1.05,g,sx,R=rot(0,-40*sx,0),rim=P.rim or '14121E')
        s.grp('Jaw',(0,-.8,-.6),'Head'); s.loft([((0,-1.9,.3),2.6,1.1),((0,-2.3,-1.6),2.3,1),((0,-2.8,-3.7),1.7,.8),((0,-2.95,-4.4),1.2,.6)],dk(c,.12) if c[0]!='*' else c,ch=.22,belly=c2); s.b((1.5,.25,3.3),(0,-1.95,-2.5),'F0506E',r=(-13,0,0),stud=False)
        for sx in (1,-1): [s.tooth((x*sx,-1.95-i*.18,-2-i*.75),(x*sx,-1.2-i*.18,-2-i*.75),.48,W_,n=(1,0,0)) for i,x in enumerate((1,.93,.86))]
def H_frog(s,P):
    c,c2=P.c,P.c2; s.loft([((0,1,1),3.8,2.6),((0,1.2,-.5),4.9,2.8),((0,1,-2.2),4.2,2.2),((0,.9,-2.9),3,1.5)],c,ch=.25)
    for sx in (1,-1): s.cb((1.7,1.7,1.7),(1.45*sx,2.7,-1.1),c,(.42,.42,.4)); s.bigeye((1.45*sx,2.85,-2.02),1.2,1.2,iris=P.iris or 'E8A820',sx=sx); s.b((.25,.18,.1),(.4*sx,1.45,-2.95),BK,stud=False)
    s.grp('Jaw',(0,0,-.6),'Head'); s.loft([((0,-.3,-.3),4.1,1),((0,-.15,-2.1),3.9,.9),((0,0,-2.85),2.8,.6)],c2,ch=.25)
def H_bird(s,P):
    c,c2,c3=P.c,P.c2,P.c3; b=P.beak; bt=P.bt
    s.loft([((0,1.2,1),2.4,2.4),((0,1.5,.1),3.6,3.4),((0,1.4,-1.4),3.5,3.3),((0,1.3,-2),2.8,2.7)],P.hc or c,ch=.25)
    if P.face: s.loft([((0,1.25,-1.7),3.1,2.9),((0,1.25,-2.15),2.5,2.3)],P.face,ch=.28,stud=False)
    if bt=='short': s.fr((0,.75,-1.9),(1.5,1),(.35,.25),1.5,b,r=(-90,0,0),stud=False)
    elif bt=='hook': s.loft([((0,1.05,-1.7),1.6,1.5),((0,.95,-2.8),1.2,1.15),((0,.5,-3.6),.75,.9),((0,-.35,-3.8),.2,.3)],b,ch=.22,stud=False)
    elif bt=='bill': s.loft([((0,.95,-1.8),1.5,1),((0,.7,-2.8),1.9,.55),((0,.65,-3.9),2.1,.4),((0,.65,-4.3),1.4,.3)],b,ch=.25,stud=False)
    elif bt=='long': s.loft([((0,1,-1.8),1.1,1),((0,.8,-3.6),.7,.6),((0,.6,-5.4),.15,.2)],b,ch=.22,stud=False)
    elif bt=='toucan': s.loft([((0,1.1,-1.6),1.5,1.9),((0,1.2,-3.2),1.3,1.8),((0,.8,-4.8),1,1.3),((0,.1,-5.5),.3,.4)],b,ch=.25,stud=False,top=P.c3); s.b((1.1,1.25,.6),(0,.62,-5),BK,r=(-25,0,0),stud=False)
    elif bt=='bent': s.loft([((0,1,-1.7),1.3,1.2),((0,.7,-2.9),1.2,1.1),((0,-.3,-3.5),.9,.8),((0,-1,-3.5),.2,.3)],b,ch=.22,stud=False); s.b((1,.9,.9),(0,-.45,-3.5),BK,stud=False)
    w=1.45 if P.owl else 1.0; yaw=12 if P.owl else 32
    if P.owl: [s.cb((1.95,1.95,.3),(.95*sx,1.9,-2.08),P.c2,(.55,.55,0),stud=False) for sx in (1,-1)]; eyes(s,P,.95,1.9,-2.28,w,w)
    else: eyes(s,P,1.25,1.85,-1.72,w,w*1.2,yaw=yaw)
    if P.crest=='tuft': [s.feather((x*.4,2.9,-.6),(x*1.3,4.6-abs(x)*.5,.4),.8,.3,c3,(0,.2,-1),stud=False) for x in (-.8,0,.8)]
    elif P.crest=='comb': [s.cb((.55,1.3,1),(0,3.5-abs(i)*.2,-.6+i*.85),'E8343F',(.1,.35,.3),stud=False) for i in (-1,0,1)]; [s.cb((.5,.9,.4),(.35*sx,-.25,-2.1),'E8343F',(.12,.25,.1),stud=False) for sx in (1,-1)]
    elif P.crest=='fan': [s.feather((0,2.8,-.2),(math.sin(a)*2.9,2.8+math.cos(a)*3.2,1),1,.35,P.glow or c3 if i%2==0 else c2,(0,.2,-1),stud=False) for i,a in enumerate(np.radians([-50,-25,0,25,50]))]
    elif P.crest=='swept': [s.feather((x*.5,2.6,-.6),(x*1.1,3.9-.5*abs(x),3.2-.5*abs(x)),1.1,.4,c3,(1,0,0) if x==0 else (x,.5,-.5),stud=False) for x in (-1,0,1)]
    elif P.crest=='horns': [s.feather((1.1*sx,2.8,-.7),(2.1*sx,4.8,.3),1,.4,c3,(0,.2,-1),stud=False) for sx in (1,-1)]
    s.grp('Jaw',(0,.5,-1.5),'Head'); bt in('hook','long','bent','toucan') and s.loft([((0,.15,-1.5),1,.5),((0,.1,-2.6 if bt!='long' else -4),.4,.25)],dk(b,.15),ch=.2,stud=False)
HEADS=dict(dog=H_dog,wolf=H_wolf,cat=H_cat,bear=H_bear,bull=H_bull,horse=H_horse,pig=H_pig,rod=H_rod,ele=H_ele,rhino=H_rhino,rep=H_rep,drg=H_drg,frog=H_frog,bird=H_bird)
# ---------------------------------------------------------------- 꼬리
def tail(s,P,kind,o,k=1,body=2.5):
    c,c2,c3=P.c,P.c2,P.c3; g=P.glow; o=V(*o)
    def chain_(q,W,hw=1,cols=None,cap=True):
        for j in range(len(q)-1):
            s.grp('T'+str(j+1),q[j],'T'+str(j) if j else 'Body'); a=V(*q[j])-unit(V(*q[j+1])-V(*q[j]))*.25*k; s.loft([(tuple(a),W[j],W[j]*hw),(q[j+1],W[j+1],W[j+1]*hw)],cols[j%len(cols)] if cols else c,ch=.25,belly=P.belly and c2)
    Q=lambda *l:[o+V(*p)*k for p in l]
    if kind=='up': q=Q((0,0,-.2),(0,1,1),(0,2.4,1.5)); s.grp('T1',q[0]); s.limb(q[:2],[(.85*k,)*2,(.75*k,)*2],c); s.grp('T2',q[1],'T1'); s.limb([q[1]-V(0,.15,.1),q[2]],[(.72*k,)*2,(.6*k,)*2],c); s.fr(q[2]-V(0,.1,0),(.64*k,.64*k),(.25*k,.25*k),1*k,c2,r=(14,0,0))
    elif kind=='puff': s.grp('T1',o); s.cb((1.7*k,1.7*k,1.5*k),o+V(0,.2,.5)*k,c2,(.5*k,.5*k,.4*k))
    elif kind in('thin','tuft','ring'):
        q=Q((0,0,-.2),(0,-.4,1.8),(0,.4,3.6),(0,2.2,4.6)) if kind!='tuft' else Q((0,.2,-.2),(0,-.6,1.2),(0,-2.4,1.9),(0,-4,1.9)); w=[.85*k,.75*k,.65*k,.5*k] if kind!='ring' else [1.1*k,1.5*k,1.5*k,1*k]
        chain_(q,w,cols=[c3,c,c3] if kind=='ring' else None)
        if kind=='tuft': d=unit(q[3]-q[2]); s.cb((1.15*k,1.9*k,1.15*k),q[3]+d*.5*k,c3,(.3*k,.55*k,.3*k))
        elif kind=='thin': s.cb((.66*k,.9*k,.66*k),q[3]+V(0,.3,.1)*k,c3,(.16*k,.25*k,.16*k))
    elif kind=='curl': s.grp('T1',o); q=curve([o+V(*p)*k for p in ((0,0,0),(.5,.5,.6),(0,1.1,.9),(-.5,.6,1.1),(0,.2,1.5))],6); [s.b((.45*k,np.linalg.norm(b-a)*1.3,.45*k),(a+b)/2,c2,R=frame(b-a),stud=False) for a,b in zip(q,q[1:])]
    elif kind=='fluffy':
        cc=P.tailc or c2; q=Q((0,0,-.2),(0,0,2.1),(0,1.4,3.6),(0,3.9,4)); s.grp('T1',q[0]); s.loft([(q[0],.95*k,.95*k),(q[0]*.4+q[1]*.6,1.7*k,1.7*k),(q[1],2.2*k,2.2*k)],c,ch=.28); s.grp('T2',q[1],'T1'); s.loft([(q[1]-V(0,0,.2)*k,2.15*k,2.15*k),(q[2],2.6*k,2.55*k)],c,ch=.28); [s.tuft(q[1]+V(1*sx,.3,.5)*k,(.45*sx,.7,1),2*k,1.3*k,dk(c,.12),n=(sx,0,0)) for sx in (1,-1)]
        s.grp('T3',q[2],'T2'); s.loft([(q[2]-V(0,.1,0)*k,2.6*k,2.5*k),(q[2]*.45+q[3]*.55,1.9*k,1.8*k),(q[3],.3*k,.3*k)],cc,ch=.28,hint=(0,0,1)); [s.tuft(q[2]+V(1*sx,.1,0)*k,(.45*sx,1,.3),2*k,1.3*k,cc,n=(sx,0,0)) for sx in (1,-1)]
    elif kind=='stream':  # 말 꼬리
        m=P.mane or c3
        for i,(x,L_) in enumerate(((-.5,3.8),(.5,3.8),(0,4.8))): s.grp('T1',o); q=Q((x*.3,.1,0),(x*.7,-.3,1.4),(x,-1.8,2.2)); s.limb(q,[(.9*k,.7*k),(1.1*k,.8*k),(1*k,.7*k)],m if i<2 else lt(m,.12)); s.grp('T2',Q((0,-1.6,2.1))[0],'T1'); s.blade(q[2]+V(0,.2,0)*k,q[2]+V(x*.3,-L_*.6,.9)*k,1.3*k,.7*k,m if i<2 else lt(m,.12),n=(0,.2,1),mid=.3)
    elif kind in('liz','club','dino','flame','blade','sting'):
        b=body; q=Q((0,0,-.3),(0,-.5,2.6),(0,-1.1,5.2),(0,-1.3,7.6)) if kind!='sting' else Q((0,0,-.3),(0,1.2,2.4),(0,4.2,3.2),(0,6.4,1.6)); w=[b*.95,b*.68,b*.45,b*(.16 if kind=='liz' else .32)]; chain_(q,w,.95)
        if P.spine:
            for j in range(3):
                for t in (.2,.7): s.grp('T'+str(j+1)); m=q[j]+(q[j+1]-q[j])*t; h=(w[j]+(w[j+1]-w[j])*t)*.47; s.spike(m+V(0,h-.15,0),m+V(0,h+(1.3-.3*j)*k,.7*k),(1.1-.22*j)*k,P.spine if P.spine[0]!='*' or t>.5 else c2,d=(1.3-.25*j)*k)
        s.grp('T3'); e=q[3]
        if kind=='club': s.cb((2*k,1.7*k,2.2*k),e+V(0,.1,.6)*k,c3,(.5*k,.45*k,.45*k)); [s.spike(e+V(a*.8,b_*.6,.7)*k,e+V(a*2,b_*1.9,1)*k,.8*k,P.horn or BONE) for a,b_ in ((1,0),(-1,0),(0,1))]
        if kind=='blade': [s.blade(e-V(0,0,.4)*k,e+V(a,.5,z)*k,w_*k,.45*k,cc,n=(0,1,-.3),mid=.35,stud=False) for a,z,w_,cc in ((0,3.6,1.7,g or c3),(2,1.9,1.2,c2),(-2,1.9,1.2,c2))]
        if kind=='flame': flame(s,e+V(0,.2,.2)*k,k*1.1,P.fl)
        if kind=='sting': s.cb((1.3*k,1.4*k,1.5*k),e,c3,(.35*k,.35*k,.35*k)); s.spike(e+V(0,0,-.3)*k,e+V(0,-1.4,-2.4)*k,.8*k,g or BONE)
def flame(s,p,k=1,cols=None):
    cols=cols or ('E8401C','FF9A22','*FFE36A'); p=V(*p)
    for i,(x,h,w,z) in enumerate(((0,3.4,1.7,0),(.75,2.3,1.2,.1),(-.75,2.2,1.2,-.1),(0,2.2,1,-.35),(0,2.2,1,.35))): s.blade(p+V(x*.5,0,z)*k,p+V(x*1.5,h,z*1.4)*k,w*k,.5*k,cols[2] if i>2 else cols[i%2],n=(0,0,-1),mid=.32,stud=False)
def crystal(s,p,d,L_,w,c,n=3,sp=.5):
    p=V(*p); d=unit(V(*d)); F=frame(d,(0,0,-1))
    for i in range(n):
        a=i*2.4; r=0 if i==0 else sp*w; q=p+F@V(math.cos(a)*r,0,math.sin(a)*r); dd=unit(d+F@V(math.cos(a),0,math.sin(a))*(0 if i==0 else .45)); l=L_*(1 if i==0 else .62); ww=w*(1 if i==0 else .7); R=frame(dd); s.b((ww,l*.55,ww),q+dd*l*.27,c,R=R@rot(0,45*(i%2),0),stud=False); s.fr(q+dd*l*.54,(ww,ww),(0,0),l*.46,lt(c,.25) if c[0]!='*' else c,R=R@rot(0,45*(i%2),0),stud=False)
# ---------------------------------------------------------------- 네발 동물
PROF=dict( # (위치 0~1, 폭, 높이, 위아래)
 dog=((0,.7,.78,-.02),(.16,1,1,0),(.52,.92,.88,.03),(.84,.92,.92,.06),(1,.55,.56,.1)),
 cat=((0,.72,.84,0),(.16,.98,1,0),(.5,.88,.84,.06),(.84,1,.96,.05),(1,.6,.62,.08)),
 bear=((0,.72,.76,-.04),(.16,1,1,.03),(.42,1.04,1.08,.06),(.8,1.02,.98,-.01),(1,.6,.62,-.04)),
 bull=((0,.74,.8,-.02),(.15,1.05,1.12,.05),(.4,1,1,.05),(.8,.88,.86,.0),(1,.6,.6,.04)),
 horse=((0,.7,.82,.05),(.15,.96,1,.02),(.5,.9,.84,.06),(.82,.98,.94,.06),(1,.6,.64,.08)),
 pig=((0,.74,.76,0),(.18,1,1,0),(.5,1.06,1.06,-.02),(.82,1,1,0),(1,.64,.66,.02)),
 rod=((0,.66,.7,-.08),(.2,.86,.84,-.05),(.55,1.02,1.02,.02),(.85,1,1,.02),(1,.55,.6,-.04)),
 brute=((0,.82,.84,-.06),(.14,1.2,1.22,.04),(.4,1.1,1.1,.06),(.78,.84,.8,-.06),(1,.56,.56,-.06)),
 low=((0,.72,.84,0),(.18,.98,1,0),(.5,1.04,1.04,0),(.82,.9,.92,0),(1,.68,.78,0)))
def grown(P,**m):
    """다 자란 비율로: 머리는 작게, 다리와 몸은 길게"""
    return NS(**{**P.__dict__,**{k:P.__dict__[k]*v for k,v in m.items()}})
def beast(s,P):
    lo=P.prof=='low'; P=grown(P,hs=.74 if not lo else .84,H=1.26 if not lo else 1.1,L=1.2,nw=.9,neck=1.12); P.sl+=.45
    c,c2,c3=P.c,P.c2,P.c3; H,Ln,W,B=P.H,P.L,P.W,P.B; y=H+B*.5; pr=PROF[P.prof]; z0=-Ln/2; rng=random.Random(P.seed)
    rings=[((0,y+d*B,z0+t*Ln),w*W,h*B) for t,w,h,d in pr]
    def at(z):
        t=min(1,max(0,(z-z0)/Ln))
        for a,b in zip(pr,pr[1:]):
            if t<=b[0]: u=(t-a[0])/(b[0]-a[0]); return [(a[i]+(b[i]-a[i])*u)*m for i,m in ((1,W),(2,B))]+[y+(a[3]+(b[3]-a[3])*u)*B]
        return [pr[-1][1]*W,pr[-1][2]*B,y+pr[-1][3]*B]
    s.grp('Body'); s.wide=P.widebelly; s.loft(rings,c,ch=.25,belly=c2 if P.belly else None); s.wide=False
    def per(z,o=.07): # 등에서 옆구리로 내려오는 선
        w,h,cy=at(z); w=w/2+o; h=h/2+o; return lambda sx:[(0,cy+h),((w-w*.5)*sx,cy+h),(w*sx,cy+h-h*.5),(w*sx,cy-h*.25)]
    def band(z,d0,d1,col,low=1.,neon=False):
        for sx in (1,-1):
            A,B_=per(z-d0)(sx),per(z+d0)(sx); m=len(A)-1
            for i in range(m):
                if i==2 and low<=0: continue
                f=lambda Q_,j:V(*Q_[j]); 
                a0,a1,b0,b1=f(A,i),f(A,i+1),f(B_,i),f(B_,i+1)
                if i==2: a1=a0+(a1-a0)*low; b1=b0+(b1-b0)*low
                za=V(0,0,z-d0); zb=V(0,0,z+d0); P0=lambda v,zz:V(v[0],v[1],0)+zz
                u=(i+1)/m; zm=V(0,0,z+d1)
                p=[P0(a0,za+(zm-za)*(i/m)*.7),P0(a1,za+(zm-za)*u*.7),P0(b1,zb+(zm-zb)*u*.7),P0(b0,zb+(zm-zb)*(i/m)*.7)]; s.face(*p,col,(0,y,z),.16,False)
    pt=P.pat
    if pt=='stripe':
        for i in range(P.npat): z=z0+Ln*(.14+.76*i/(P.npat-1)); band(z,Ln*.035,Ln*.02*(1 if i%2 else -1),P.pc or c3,low=(1,.7)[i%2])
    elif pt=='rune': [band(z0+Ln*(.2+.28*i),Ln*.022,0,P.glow,low=1) for i in range(3)]
    elif pt in('spot','patch'):
        n=P.npat; 
        for i in range(n):
            for sx in (1,-1):
                t=.14+.74*(i+.5)/n+rng.uniform(-.03,.03); z=z0+Ln*t; w,h,cy=at(z); r=(rng.uniform(.09,.13) if pt=='spot' else rng.uniform(.2,.3))*B; top=(i+(sx>0))%3==0
                if top: q=[V(w*.24*sx+math.cos(a)*r*rng.uniform(.8,1.15),cy+h/2+.06,z+math.sin(a)*r*rng.uniform(.8,1.2)) for a in np.arange(0,6.2,1.05)]; s.plate(q,.16,P.pc or c3,n=(0,1,0))
                else: v=rng.uniform(-.05,.2); q=[V((w/2+.05)*sx,cy+h*v*1+math.cos(a)*r*rng.uniform(.8,1.1)*.8,z+math.sin(a)*r*rng.uniform(.9,1.3)) for a in np.arange(0,6.2,1.05)]; s.plate(q,.16,P.pc or c3,n=(sx,0,0))
    elif pt=='saddle': s.loft([((0,at(z0+Ln*t)[2]+at(z0+Ln*t)[1]*.36,z0+Ln*t),at(z0+Ln*t)[0]*q,B*.34) for t,q in ((.24,.72),(.5,1.03),(.84,.86))],P.pc or c3,ch=.3)
    if P.chest: w,h,cy=at(z0+.1); s.loft([((0,cy+h*.5,z0-.15),w*.75,h*.5),((0,cy,z0-.3),w*.95,h*.5),((0,cy-h*.42,z0+.35),w*.8,h*.36)],P.chestc or c2,ch=.26,hint=(0,0,-1)); [s.tuft((k*w*.3,cy+h*(.42-.3*j),z0-.45+abs(k)*.2),(k*.25,-1,-.1),h*.42,w*.42,P.chestc or c2,n=(k*.4,0,-1),t=.4) for j in range(2) for k in (-1,0,1)]
    # 다리
    lw=P.lw; ft=P.feet; sock=P.sock
    for sx,n in LR:
        xf=W*.5*P.st; zf=z0+Ln*.17; zb=z0+Ln*.83; fh=.3*H if H>2 else .26*H
        def foot(x,z):
            if ft=='hoof' and P.big: s.fr((x,0,z-.05),(lw*1.4,lw*1.55),(lw*1.12,lw*1.2),lw*.85,P.hoof)
            elif ft=='hoof': s.cb((lw*1.18,lw*.62,lw*1.28),(x,lw*.31,z-.05),P.hoof,(.15*lw,.16*lw,.15*lw),bot=False,stud=False)
            elif ft=='pad': s.cb((lw*1.25,lw*.55,lw*1.3),(x,lw*.27,z),sock or c,(.15*lw,.15*lw,.15*lw),bot=False); [s.b((lw*.3,lw*.3,.2),(x+k*lw*.38,lw*.17,z-lw*.66),P.nail or BONE,stud=False) for k in (-1,0,1)]
            else: s.foot((x,0,z-.15*lw),lw*1.28,lw*.62,lw*1.65,sock or c,toe=3,claw=P.claw,cl=lw*.55*P.ck)
        an=.58*lw if ft!='hoof' else .55*lw
        hz=zf-.06*Ln if P.prof!='low' else zf
        if P.prof=='low' and P.sprawl:
            for f,z,o in (('F',zf,-.25),('B',zb,.25)): X=W*.72; s.leg(f+n,(W*.38*sx,H+B*.35,z),(X*sx,H*.95+B*.15,z+o),((X+.1)*sx,an,z-.15)); s.grp('L'+f+n); s.limb([(W*.32*sx,H+B*.42,z),(X*sx,H*.9+B*.18,z+o)],[(lw*1.3,lw*1.5),(lw*1.1,lw*1.25)],c,hint=(0,0,-1)); s.cb((lw*1.25,lw*1.15,lw*1.35),(X*sx,H*.9+B*.15,z+o),c,(.25*lw,.25*lw,.25*lw)); s.grp('S'+f+n); s.limb([(X*sx,H*.9+B*.1,z+o*.8),((X+.1)*sx,an*.8,z-.15)],[(lw*1.05,lw*1.1),(lw*.88,lw*.95)],c,hint=(0,0,-1)); s.grp('F'+f+n); foot((X+.12)*sx,z-.3)
            continue
        kn=H*.55; s.leg('F'+n,(xf*sx,H+B*.3,zf),(xf*1.05*sx,kn,zf+.1),(xf*sx,an,zf-.05)); s.grp('LF'+n); lw0=lw; lw=lw*P.fw; s.limb([(xf*.92*sx,H+B*.5,zf),(xf*1.03*sx,H+B*.02,zf),(xf*1.05*sx,kn*.94,zf+.08)],[(lw*1.1,lw*1.75),(lw*1.2,lw*1.45),(lw*1.02,lw*1.1)],c,ch=.2 if P.big else 0); P.skin and P.skin!='rune' and skin(s,P,[((xf*.95*sx,H+B*.55,zf),lw*1.25,lw*1.8),((xf*1.05*sx,kn,zf),lw*1.15,lw*1.3)],arc=100,rows=3,cols=4,size=lw*.95,hint=(sx,0,0)); P.glowleg and crack(s,P,[((xf*.95*sx,H+B*.4,zf),lw*1.2,lw*1.6),((xf*1.02*sx,an+.3,zf),lw*.95,lw)],0,hint=(sx,0,-.6),w=.2)
        s.grp('SF'+n); s.limb([(xf*1.05*sx,kn*1.12,zf+.06),(xf*sx,an*.8,zf-.05)],[(lw,lw*1.05),(lw*.9,lw*.95)],P.shin or c); P.cuff and s.cb((lw*1.14,lw*.75,lw*1.16),(xf*1.01*sx,an+lw*.55,zf),P.cuff,(.1,.1,.1),stud=False); s.grp('FF'+n); foot(xf*sx,zf-.15); lw=lw0
        s.leg('B'+n,(xf*sx,H+B*.38,zb),(xf*1.1*sx,H*.66,zb-.35),(xf*1.05*sx,an,zb+.3)); s.grp('LB'+n); s.limb([(xf*.9*sx,H+B*.62,zb),(xf*1.08*sx,H+B*.12,zb-.05),(xf*1.1*sx,H*.58,zb-.25)],[(lw*1.15,lw*2.3),(lw*1.35,lw*2.1),(lw*1.05,lw*1.25)],c)
        s.grp('SB'+n); s.limb([(xf*1.1*sx,H*.74,zb-.25),(xf*1.07*sx,H*.42,zb+.45),(xf*1.05*sx,an*.8,zb+.3)],[(lw*1.02,lw*1.25),(lw*.9,lw*.98),(lw*.9,lw*.94)],P.shin or c); P.cuff and s.cb((lw*1.14,lw*.75,lw*1.16),(xf*1.05*sx,an+lw*.55,zb+.3),P.cuff,(.1,.1,.1),stud=False); s.grp('FB'+n); foot(xf*1.05*sx,zb+.15)
    s.grp('Body')
    if not lo and P.prof not in('pig','rod'):
        for sx in (1,-1): w,h,cy=at(z0+Ln*.17); s.loft([((w*.36*sx,cy+h*.34,z0+Ln*.1),w*.3,Ln*.13),((w*.47*sx,cy+h*.06,z0+Ln*.16),w*.34,Ln*.25),((w*.44*sx,cy-h*.34,z0+Ln*.17),w*.26,Ln*.17)],c,ch=.25,hint=(0,0,-1)); w,h,cy=at(z0+Ln*.82); s.loft([((w*.36*sx,cy+h*.34,z0+Ln*.84),w*.3,Ln*.14),((w*.46*sx,cy+h*.02,z0+Ln*.82),w*.36,Ln*.27),((w*.44*sx,cy-h*.36,z0+Ln*.8),w*.26,Ln*.18)],c,ch=.25,hint=(0,0,-1))
    P.skin and skin(s,P,rings,rows=P.srow,cols=P.scol,size=max(W,B)*P.ssz); [crack(s,P,rings,a,w=.07*B) for a in ((.75,-.75,1.5,-1.5) if P.crk else ())]
    # 꼬리
    w,h,cy=at(z0+Ln); P.tail and tail(s,P,P.tail,(0,cy+h*(.3 if P.tail not in('liz','club','dino','flame','blade') else 0),z0+Ln-.1),P.tk,body=min(w,h)*1.05)
    # 등
    s.grp('Body'); bk=P.back; top=lambda z:at(z)[2]+at(z)[1]/2; Z=lambda t:z0+Ln*t; g=P.glow
    if bk=='spikes': [s.spike((0,top(Z(t))-.25,Z(t)-.1),(0,top(Z(t))+B*.42*(1-abs(t-.45)),Z(t)+B*.28),B*.3,P.spine or c3,d=B*.38) for t in (.12,.3,.48,.66,.84)]
    elif bk=='plates': [(s.blade((.32*sx*B,top(Z(t))-.3,Z(t)),(.5*sx*B,top(Z(t))+B*.75*(1.1-abs(t-.5)*1.3),Z(t)+.3),B*.55,.35,P.spine or c3,n=(1,0,0),mid=.45,stud=True)) for t,sx in ((.06,1),(.2,-1),(.34,1),(.48,-1),(.62,1),(.76,-1),(.9,1))]
    elif bk=='quills':
        for i in range(5):
            for j in range(-2,3): t=.1+i*.19; w,h,cy=at(Z(t)); a=j*.48+(.24 if i%2 else 0); p=V(math.sin(a)*w*.46,cy+math.cos(a)*h*.46,Z(t)); d=V(math.sin(a)*.8,math.cos(a),.75); s.spike(p,p+unit(d)*B*.52,B*.2,c3 if (i+j)%2 else P.spine or c2)
    elif bk=='wool':
        for i in range(5):
            for j in range(-2,3): t=.06+i*.22; w,h,cy=at(Z(t)); a=j*.72; r=B*.42; s.cb((r,r,Ln*.24),V(math.sin(a)*w*.48,cy+math.cos(a)*h*.46,Z(t)),c2 if (i+j)%2 else lt(c2,.3),(r*.27,r*.27,r*.25),r=(0,0,-math.degrees(a)),stud=True)
    elif bk=='hump': [s.loft([((0,top(Z(t))-.4,Z(t)),W*.62,Ln*.28),((0,top(Z(t))+B*.28,Z(t)),W*.46,Ln*.19),((0,top(Z(t))+B*.48,Z(t)),W*.2,Ln*.08)],c,ch=.25,hint=(0,0,-1)) for t in (.3,.68)]
    elif bk=='crystal': [crystal(s,(x*W,top(Z(t))-.2,Z(t)),(x*1.2,1,.35),B*l,B*.26,g if i%2==0 else P.spine or c3,n=3) for i,(x,t,l) in enumerate(((0,.18,.75),(.22,.42,.6),(-.22,.5,.62),(0,.72,.7)))]
    elif bk=='flame': [flame(s,(0,top(Z(t))-.2,Z(t)),B*.24*(1.1-abs(t-.4)*.6),P.fl) for t in (.1,.32,.54,.76)]
    elif bk=='fin': s.plate([(0,top(Z(.1)),Z(.1)),(0,top(Z(.3))+B*.55,Z(.34)),(0,top(Z(.5))+B*.75,Z(.56)),(0,top(Z(.7))+B*.5,Z(.78)),(0,top(Z(.92)),Z(.92))],.3,P.spine or c3,n=(1,0,0),stud=True)
    elif bk=='armor':
        for i,t in enumerate((.12,.32,.52,.72,.9)):
            w,h,cy=at(Z(t)); s.loft([((0,cy+h*.33,Z(t)-Ln*.11),w*1.06,h*.52),((0,cy+h*.36,Z(t)+Ln*.1),w*1.16,h*.56)],P.spine or c3,ch=.28,stud=i%2==0); s.b((.3,.2,Ln*.14),(0,cy+h*.66,Z(t)),g or GOLD,stud=False)
    elif bk=='shell':
        w,h=W*1.28,B*.95; cy=H+B*.62; cz=0; l=Ln*1.02; s.loft([((0,cy-.35,cz),w*1.06,l*1.06),((0,cy+.35,cz),w*1.06,l*1.06)],P.rimc or c2,ch=.28,hint=(0,0,-1)); s.loft([((0,cy+.2,cz),w,l),((0,cy+h*.45,cz),w*.84,l*.86),((0,cy+h*.8,cz),w*.52,l*.55),((0,cy+h*.95,cz),w*.2,l*.22)],c3,ch=.28,hint=(0,0,-1))
        for (a,b,r_) in ((0,0,1),(0,-.3,.8),(0,.3,.8),(.3,-.15,.7),(-.3,-.15,.7),(.3,.18,.7),(-.3,.18,.7)):
            d=math.hypot(a,b); hh=h*(.97-d*1.15); nn=V(a*1.3,1,b*1.3*w/l); q=[V(a*w+math.cos(t)*w*.13*r_,cy+hh-(math.cos(t)*a+math.sin(t)*b)*w*.13,cz+b*l+math.sin(t)*w*.13*r_) for t in np.arange(0,6.2,1.05)]; s.plate(q,.4,P.sc or lt(c3,.2),n=tuple(nn))
        P.spikes and [s.spike((a*w,cy+h*(.9-.9*math.hypot(a,b)),cz+b*l),(a*w*1.5,cy+h*(1.5-.9*math.hypot(a,b)),cz+b*l*1.4),B*.26,g or P.horn or BONE) for a,b in ((0,0),(.28,-.2),(-.28,-.2),(.28,.22),(-.28,.22))]
    # 목·머리
    w,h,cy=at(z0+.2); nl=P.neck; a=math.radians(P.na); N0=V(0,cy+h*.22,z0+.55); N1=N0+V(0,math.sin(a),-math.cos(a))*nl; nw=P.nw
    s.grp('Neck',tuple(N0)); par='Neck'
    if nl>3.5: m=(N0+N1)/2; s.loft([(N0-V(0,.3,-.2),nw*1.15,nw*1.2),(m,nw,nw)],c,ch=.25,hint=(0,0,1)); s.grp('Neck2',tuple(m),'Neck'); s.loft([(m-unit(N1-N0)*.2,nw,nw),(N1+unit(N1-N0)*.5,nw*.9,nw*.9)],c,ch=.25,hint=(0,0,1)); par='Neck2'
    else: s.loft([(N0-unit(N1-N0)*.5,nw*1.12,nw*1.15),(N1+unit(N1-N0)*.4,nw,nw)],c,ch=.24,hint=(0,0,1))
    if P.collar: p=(N0*.45+N1*.55); F=frame(N1-N0); s.b((nw*1.16,.5,nw*1.18),p,P.collar,R=F,stud=False); s.cb((.8,.85,.3),p+F@V(0,-.45,-nw*.62),GOLD,(.2,.22,0),stud=False)
    if P.mane:
        m_=P.mane
        if P.manek=='lion':
            s.grp('Head',tuple(N1),par)
            with s.at(N1,P.hs):
                for j,(r,z,L_) in enumerate(((2.1,-.7,2.1),(2,.3,2.6),(1.8,1.3,2.6))):
                    for i in range(11): t=i*2*math.pi/11+j*.28; d=V(math.sin(t),math.cos(t),.35+.2*j); s.tuft(V(math.sin(t)*r*.85,1.45+math.cos(t)*r*.8,z),d,L_,1.55,(m_,dk(m_,.14) if m_[0]!='*' else m_)[(i+j)%2],n=(0,0,-1),t=.55)
        else:
            n=6
            for i in range(n): p=N0+(N1-N0)*(i/(n-1)*1.15); F=unit(N1-N0); b=unit(V(0,-F[2],F[1]) if F[1]>0 else V(0,1,.6)); b=b if b[2]>0 or b[1]>0 else -b; p=p+b*nw*.42; s.grp('Neck2' if nl>3.5 and i>=n/2 else 'Neck'); s.tuft(p,b*.8+V((.25 if i%2 else -.25),-.1,.35),nw*(1.05-.06*i)*P.mk,nw*.62,m_ if i%2 else (lt(m_,.14) if m_[0]!='*' else m_),n=(1,0,.2),t=.7)
    s.grp('Head',tuple(N1),par)
    with s.at(N1,P.hs,rot(P.ht,0,0)):
        HEADS[P.head](s,P); s.grp('Head')
        if P.ears: ears(s,P,P.ears,P.ex,P.ey,P.ez,P.ek)
        s.grp('Head')
        for hh in (P.horns or '').split('+'): hh and horns(s,P,hh,P.hx,P.hy,P.hz,P.hks)
        s.grp('Head'); P.hat and P.hat(s,P)
    s.topz=top; P.extra and P.extra(s,P,at,z0)
    deco(s,P,(W*.5,top(Z(.22))-B*.18,Z(.2)),max(B,W))
# ---------------------------------------------------------------- 높은 등급 장식: 날개, 후광, 떠다니는 보석, 갑옷
def deco(s,P,sh,sz):
    X,Y,Z=sh; g=P.glow or GOLD
    if P.wing:
        for sx,n in LR:
            s.grp('W'+n,(X*.8*sx,Y,Z+.4)); k=sz/5*P.wk
            if P.wing=='f': fwing(s,sx,(X*.8,Y,Z+.5),P.w1 or P.c2,P.w2 or P.c3,g,k=k,trim=P.trim,rows=(8,6,5),glow=P.wglow)
            else: mem(s,sx,(X*.8,Y,Z+.4),[(0,0,0),(3.6*k,4.2*k,1.6*k),(6.8*k,7.4*k,1.2*k)],[(16*k,11.5*k,3.2*k),(16.5*k,4.6*k,3.7*k),(13*k,-1.4*k,3.5*k),(8*k,-3.2*k,2.9*k)],(.8*k,-1.2*k,2.7*k),P.w1 or P.c3,P.w2 or P.c2,th=.85*k,claw=P.horn or BONE,edge=P.glow,t=.3)
    if P.pauld:
        for sx in (1,-1): s.grp('Body'); [s.plate([(X*(1+.12*i)*sx,Y+sz*(.28-.14*i),Z-sz*.3),(X*(1.12+.12*i)*sx,Y+sz*(.1-.14*i),Z-sz*.05),(X*(1.1+.12*i)*sx,Y+sz*(.0-.14*i),Z+sz*.22),(X*(1+.1*i)*sx,Y+sz*(.26-.14*i),Z+sz*.28)],.35,P.pauld if i!=1 else P.trim or GOLD,n=(sx,.5,0),stud=i!=1) for i in range(3)]; s.spike((X*sx,Y+sz*.25,Z),(X*1.6*sx,Y+sz*.62,Z+.3),sz*.18,P.trim or GOLD)
    if P.orbs:
        for i in range(P.orbs):
            a=math.radians(-70+140*i/max(1,P.orbs-1)); p=V(math.sin(a)*sz*1.05,Y+sz*.55+math.cos(a)*sz*.75,Z+sz*.35); s.grp('Orb'+str(i+1),tuple(p)); w=sz*.13
            s.fr(p,(w*1.5,w*1.5),(0,0),w*2.3,g,stud=False); s.fr(p,(w*1.5,w*1.5),(0,0),w*1.8,g,R=rot(180,0,0),stud=False)
    if P.halo:
        R0,p0=s.M; h=R0.T@(V(*s.pivots['Head'][0])-p0)/s.k; r=P.hs*3.1; C=h+V(0,P.hs*1.9,P.hs*2.1); s.grp('Halo',tuple(C)); ring(s,C,r,P.trim or GOLD,n=18,w=.42*P.hs,t=.42); ring(s,C,r*.84,g,n=18,w=.16*P.hs,t=.5)
        [s.blade(C+V(math.sin(a)*r*1.05,math.cos(a)*r*1.05,0),C+V(math.sin(a)*r*(1.5 if i%2==0 else 1.28),math.cos(a)*r*(1.5 if i%2==0 else 1.28),0),.9*P.hs,.3,P.trim or GOLD,stud=False) for i,a in enumerate(np.arange(0,6.2,math.pi/6))]
def crown(s,P):
    c=P.trim or GOLD; g=P.glow or 'E8343F'
    for i in range(8): a=i*math.pi/4; R=rot(0,math.degrees(a),0); p=V(0,3.5,-.5)+R@V(0,0,-1.35); s.b((1.15,.6,.3),p,c,R=R,stud=False); s.spike(p+V(0,.2,0),p+V(0,1.7 if i%2==0 else 1.1,0)+R@V(0,0,-.25),.75,c,d=.3); i%2==0 and s.b((.32,.4,.2),p+R@V(0,0,-.16),g,R=R,stud=False)
# ---------------------------------------------------------------- 기본값
DEF=dict(skin=None,skinc=None,srow=5,scol=7,ssz=.3,crk=False,glowleg=False,fw=1,ck=1,big=False,slit=True,tipc=None,c='C07A40',c2='FFF9F0',c3='5E3220',H=2.6,L=6,W=2.9,B=2.9,prof='dog',belly=True,widebelly=False,pat=None,pc=None,npat=5,chest=False,chestc=None,lw=1.05,feet='paw',hoof='3A2C2C',nail=None,claw=None,sock=None,shin=None,cuff=None,st=.66,sprawl=True,
 tail='up',tk=1,tailc=None,back=None,spine=None,rimc=None,sc=None,spikes=False,neck=1.7,na=55,nw=2,collar=None,mane=None,manek='',mk=1,head='dog',hs=.9,ht=0,sl=1.2,muz=None,nose=None,blaze=False,mask=False,tongue=True,fang=0,ring=False,brand=False,hk=1,
 eye='cute',iris='6A3E22',white=False,brow=None,rim=None,glow=None,ears='drop',ex=1.35,ey=3.1,ez=-.3,ek=1,inner=None,horns=None,horn=None,hx=1.2,hy=3.1,hz=-.6,hks=1,tipglow=False,hat=None,extra=None,fl=None,
 wing=None,wk=1,w1=None,w2=None,trim=None,wglow=True,pauld=None,orbs=0,halo=False,seed=1,
 beak='FFB02E',bt='short',hc=None,face=None,owl=False,crest=None)
PETS=[]
CLS=L
def pet(name,rar,fam,k=1,**kw):
    P=NS(**{**DEF,**kw}); P.seed=sum(map(ord,name)); PETS.append((name,rar,lambda s:fam(s,P),k))
