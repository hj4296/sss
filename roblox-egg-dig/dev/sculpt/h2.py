from sc import *
PETS=[]
def pet(name,rar):
    def d(f): PETS.append((name,rar,f)); return f
    return d
def mem(s,sx,o,arm,tips,root,c,skin,t=.35,th=1,claw=BONE,edge=None,holes=0):
    """드래곤 날개: 굵어졌다 가늘어지는 팔 + 손가락 뼈 + 안쪽으로 파인 막"""
    f=lambda p:V(p[0]*sx,p[1],p[2])+V(*o)*V(sx,1,1); A=[f(p) for p in arm]; T=[f(p) for p in tips]; W=A[-1]; rt=f(root)
    s.loft([(A[0],2.2*th,2.2*th),(A[1],1.5*th,1.5*th),(W,1.2*th,1.2*th)],c,ch=.25,hint=(0,0,-1))
    for p in T:
        d=unit(p-W); m=W+(p-W)*.55+V(0,.35*th,0); s.loft([(W,1.15*th,1.15*th),(m,.95*th,1*th),(p,.6*th,.8*th)],c,ch=0,hint=(0,0,-1),cap=(False,True)); s.spike(p-d*.2,p+d*1.6*th,.5*th,claw)
    s.spike(W,W+V(.9*sx,2.6,-.6)*th,1*th,claw); s.spike(W,W+V(-.5*sx,2,-.4)*th,.7*th,claw)
    P=T+[rt]
    for a,b in zip(P,P[1:]):
        n=unit(np.cross(a-W,b-W)); m=(a+b)/2; m=m+(W-m)*.24; 
        for u,v in ((a,m),(m,b)): s.ptri(W,u,v,skin,n,t); 
        if edge: 
            for u,v in ((a,m),(m,b)): w_=V(*((W-(u+v)/2)*.13)); k_=n*(t+.14); s.face(u-k_,v-k_,v+w_-k_,u+w_-k_,edge,(u+v)/2+n,t+.28,False)
    n=unit(np.cross(P[-1]-W,A[0]-W)); s.ptri(W,rt,A[0],skin,n,t); 
def fwing(s,sx,o,c1,c2,g,k=1,trim=None,up=48,rows=(11,9,7),glow=True,sh=.5):
    """깃털 날개: 굵은 날개뼈 + 겹겹이 겹친 큰 깃털 3단 + 테두리"""
    O=V(*o)*V(sx,1,1); q=lambda x,y,z=0:O+V(x*sx,y,z)*k
    J=[q(0,0),q(3.6,4.6,.5),q(8,8.4,1.1),q(12.6,10.6,2)] 
    c=curve([tuple(j) for j in J],30); at=lambda t:c[int(round(t*30))]
    n0=V(-.15*sx,0,-1)
    def row(n,L0,L1,a0,a1,col,z,w,trim_,gl,t0=0,t1=1,th=.34):
        for i in range(n):
            t=i/(n-1); p=at(t0+(t1-t0)*t)+V(0,0,z)*k; ang=math.radians(a0+(a1-a0)*t**1.25); d=V(math.cos(ang)*sx,math.sin(ang),.12+.1*t); L=(L0+(L1-L0)*t)*k
            s.feather(p+V(0,0,-(i%2)*.1*k),p+d*L,w*k*(1+.15*t),th*k,col if i%2 else lt(col,.07) if col[0]!='*' else col,n0,trim=trim_,glow=gl,hook=.12*sx)
    row(rows[0],6.2,10.4,-96,34,c1,.55,2.2,trim,g if glow else None)
    row(rows[1],3.9,6.2,-92,30,c2,.0,2,None,None,0,.97)
    row(rows[2],2.3,3.4,-88,26,c1,-.45,1.9,trim,None,0,.94)
    s.loft([(J[0]+V(0,0,-.5)*k,2*k,1.7*k),(J[1]+V(0,0,-.5)*k,1.7*k,1.5*k),(J[2]+V(0,0,-.4)*k,1.3*k,1.2*k),(J[3],.5*k,.5*k)],trim or c2,ch=.25,hint=(0,0,-1),stud=trim is None)
    if trim: s.star(tuple(J[1]+V(0,0,-1.45)*k),1.8*k,3*k,.4*k,g); s.spike(J[3],J[3]+V(1.6*sx,2.6,.4)*k,.9*k,trim)
def ring(s,c,r,col,n=20,w=.45,t=.45,R=None):
    R=R if R is not None else np.eye(3)
    for i in range(n): a=i*2*math.pi/n; s.b((2*math.pi*r/n*1.08,w,t),V(*c)+R@V(math.sin(a)*r,math.cos(a)*r,0),col,R=R@rot(0,0,-math.degrees(a)),stud=False)
# ---------------------------------------------------------------- 드래곤
@pet('빙하룡 글라시온',6)
def _(s):
    c,c2,c3,g='5AB2EC','EEF9FF','2A6FB8','*7CF4FF'; d=dk(c,.12)
    s.grp('Body'); s.loft([((0,9.4,-4),3.6,4.2),((0,8.6,-2.2),5,5.6),((0,8.2,.6),5,5.2),((0,8.4,3.6),4.4,4.6),((0,8.9,5.6),3,3.2)],c,ch=.26,belly=c2,t=.6)
    N=[(0,9.6,-3.4),(0,12.4,-5),(0,15.6,-4.6),(0,18.2,-5)]; s.loft([(N[0],3.6,4),(N[1],2.9,3),(N[2],2.3,2.3),(N[3],2.1,2.1)],c,ch=.26,hint=(0,0,1),t=.5)
    for i in range(7): t=i/6; p=np.array(curve(N,12)[int(t*11)]); s.b((2.5-t*.9,1.35,.55),p+V(0,-.1,-1.55+t*.5),c2 if i%2 else 'CFE9F8',r=(-16 if t<.5 else 6,0,0))
    for i in range(8): p=np.array(curve(N,16)[2*i]); s.spike(p+V(0,.2,1),p+V(0,1.3,2.9),1.1-.05*i,g if i%2 else c2,d=1.3)
    for i in range(5): s.spike((0,10.7-i*.1,-1.2+i*1.5),(0,13-i*.25,.1+i*1.55),1.5-.12*i,g if i%2==0 else c2,d=1.7)
    for sx in (1,-1):
        for i in range(3): s.plate([(2.53*sx,10,-2.4+i*2.1),(2.62*sx,8.6,-1.4+i*2.1),(2.53*sx,6.9,-2+i*2.1),(2.62*sx,8.3,-2.9+i*2.1)],.2,c3,n=(sx,0,0),stud=True)
        s.grp('LegA' if sx>0 else 'LegB',(0,7.5,0)); s.loft([((1.9*sx,9.3,-2.2),1.7,2.8),((2.7*sx,7.2,-2),2.3,2.9),((2.9*sx,4.6,-1.4),1.7,1.9)],c,ch=.2,hint=(0,0,-1),cap=(False,True)); s.limb([(2.9*sx,5,-1.4),(2.9*sx,1,-2.5)],[(1.5,1.7),(1.5,1.5)],d); s.foot((2.9*sx,0,-3),2.4,1.1,2.8,c,claw=c2,cl=1.2); s.spike((2.9*sx,4.9,-.6),(3.1*sx,5.8,1),.9,g)
        s.grp('LegB' if sx>0 else 'LegA',(0,7.5,0)); s.loft([((1.9*sx,10,4),1.9,3.8),((2.7*sx,7.6,3.6),2.6,4.2),((2.8*sx,5.2,2.8),1.9,2.6)],c,ch=.2,hint=(0,0,-1),cap=(False,True)); s.limb([(2.8*sx,5.6,2.9),(2.8*sx,3,4.7),(2.8*sx,2.5,4.6)],[(1.6,2),(1.2,1.4),(1.2,1.3)],d); s.limb([(2.8*sx,3,4.8),(2.8*sx,.8,3.6)],[(1.2,1.3),(1.4,1.4)],c); s.foot((2.8*sx,0,2.9),2.4,1.1,2.8,c,claw=c2,cl=1.2)
    s.grp('Tail',(0,9,5)); q=[(0,8.9,5.2),(.6,7.6,8.6),(2,6.4,12),(4.4,6.2,15),(7,7.2,17)]; s.loft([(q[0],3.1,3.3),(q[1],2.4,2.5),(q[2],1.8,1.9),(q[3],1.2,1.3),(q[4],.6,.7)],c,ch=.26,belly=c2)
    for i in range(7): p=np.array(curve(q,14)[2*i]); s.spike(p+V(0,.9-.08*i,0),p+V(.2,2.7-.2*i,1),1.1-.08*i,g if i%2 else c2)
    e=V(*q[-1]); [s.spike(e+V(-.3,0,-.2),e+V(a,b,z),w,cc) for a,b,z,w,cc in ((3.6,1.6,2.2,1.4,g),(1.4,3.2,1,1.1,c2),(2.8,-1.2,1.4,1.1,c2),(1,1,3.4,1.1,g))]
    s.grp('Head',(0,18,-4.8)); s.M=(rot(4,0,0),V(0,19,-5.6))
    s.loft([((0,0,1.3),2.5,2.6),((0,.3,.2),3.7,3.1),((0,.2,-1.3),3.5,2.7),((0,-.05,-2.4),2.5,2),((0,-.1,-4.6),2.1,1.6),((0,-.2,-5.4),1.5,1.1)],c,ch=.24)
    s.loft([((0,-1.9,.2),2.6,1.1),((0,-2.5,-1.6),2.3,1),((0,-3.2,-4),1.7,.8),((0,-3.35,-4.7),1.2,.6)],d,ch=.22,belly=c2); s.b((1.6,.25,3.7),(0,-2.2,-2.6),'F0506E',r=(-17,0,0),stud=False); s.b((1.8,.25,3.6),(0,-1,-3.2),'93284A',stud=False)
    for sx in (1,-1):
        for i in range(5): z=-2-i*.72; x=(1.12-.07*i)*sx; L=(1.35,.85,1.3,.8,1.1)[i]; s.tooth((x,-.85,z),(x,-.85-L,z+.05),.6,W_,n=(1,0,0)); i<4 and s.tooth((x*.86,-2.2-i*.24,z),(x*.86,-1.4-i*.24,z),.48,W_,n=(1,0,0))
        s.evil((1.45*sx,.75,-1.95),1.5,1.05,g,sx,R=rot(0,-42*sx,0),rim='10304E'); s.loft([((.9*sx,1.25,-2.9),.7,.5),((1.5*sx,1.85,-1.6),1,.75),((1.7*sx,1.9,.2),.8,.6)],c3,ch=.2,t=.35)
        H=[(1.2*sx,1.3,.4),(2.3*sx,3.2,2.2),(2.6*sx,5.6,3.2),(2.1*sx,8,2.8)]; s.loft([(H[0],1.3,1.3),(H[1],1.05,1.05),(H[2],.7,.7),(H[3],.15,.15)],g if 0 else c2,ch=.25,hint=(0,0,-1),stud=False); s.spike(H[2],V(*H[3])+V(0,.5,-.1),.72,g)
        for (a,b,z),L in (((1.7,.2,.7),2.4),((1.6,-.8,.6),2),((1.5,1,.9),2.2)): s.spike((a*sx,b,z),((a+1.5)*sx,b+.5*(b+.5),z+L),.85,g if b==.2 else c2)
        s.cb((.6,.45,.8),(.6*sx,.75,-4.7),c3,(.15,.15,.15),stud=False)
    for i,k in enumerate((-.45,0,.45)): s.tooth((k,-.85,-5.3),(k,-1.7,-5.3),.45)
    s.spike((0,1.5,-2.6),(0,3.1,-2),.9,g); s.spike((0,1.7,-1),(0,4,.3),1.1,c2); s.M=(np.eye(3),V(0,0,0))
    for sx in (1,-1): s.grp('Wing'+('R' if sx>0 else 'L'),(1.9*sx,10.5,-.4)); mem(s,sx,(1.8,10.4,-.4),[(0,0,0),(4.6,5,2),(8.6,8.8,1.6)],[(21,14,4),(21.4,5.2,4.6),(17,-2.2,4.4),(10.6,-4.6,3.6)],(1,-1.6,3.4),c3,'3FA6F2',th=1.1,claw=c2,edge=g)
# ---------------------------------------------------------------- 대천사
@pet('대천사 세라피온',8)
def _(s):
    w,g,o,b='F4F1FA','*FFE65C',GOLD,'2A2740'; w2='D9D3E8'; y=11
    for sx in (1,-1):
        s.grp('LegA' if sx>0 else 'LegB',(1.5*sx,y,0)); s.loft([((1.5*sx,y+.4,0),2.5,2.5),((1.75*sx,y-2.6,-.1),2.1,2.2),((1.8*sx,y-4.6,0),1.5,1.6)],w,ch=.24,hint=(0,0,-1),cap=(False,True)); s.limb([(1.8*sx,y-4.2,.05),(1.9*sx,1.6,.3)],[(1.3,1.4),(1.1,1.2)],b,stud=False)
        s.loft([((1.85*sx,y-3.6,-.25),1.2,1.2),((1.85*sx,y-4.8,-.3),2.3,2.3),((1.9*sx,y-6.6,0),2.5,2.5),((1.9*sx,1.7,.1),1.7,1.7)],o,ch=.24,hint=(0,0,-1),stud=False); s.plate([(1.25*sx,y-5,-1.62),(1.85*sx,y-3.5,-1.7),(2.45*sx,y-5,-1.62),(1.88*sx,2,-1.5)],.3,w,stud=False); s.star((1.86*sx,y-5.6,-1.8),1.1,2.4,.3,g)
        s.spike((2.8*sx,y-5.2,0),(4*sx,y-3.2,.8),.9,o); s.loft([((1.9*sx,1.9,.3),1.7,1.7),((1.95*sx,.7,-.6),1.8,1.4),((2*sx,.4,-2.2),1.3,.8),((2*sx,.3,-3.2),.3,.4)],o,ch=.22,stud=False); s.spike((1.95*sx,1.3,1),(2.1*sx,2.4,2.4),.8,o)
    s.grp('Body'); s.loft([((0,y-.5,0),3.6,2.6),((0,y+1.6,0),2.9,2.2),((0,y+3.6,-.1),4.6,3.1),((0,y+5.8,0),5.2,3.3),((0,y+6.8,0),3,2.2)],w,ch=.26,hint=(0,0,-1))
    # 가슴 갑옷: 겹친 금테 판
    for sx in (1,-1):
        s.plate([(0,y+2.7,-2.15),(2.1*sx,y+3.7,-2.0),(2.9*sx,y+5.9,-1.75),(1.5*sx,y+6.6,-1.7),(0,y+5.9,-2.05)],.4,o,n=(.1*sx,0,-1)); s.plate([(.3*sx,y+3.3,-2.45),(1.75*sx,y+4,-2.3),(2.35*sx,y+5.6,-2.1),(1.4*sx,y+6.1,-2.05),(.3*sx,y+5.5,-2.35)],.35,w,n=(.1*sx,0,-1))
        for i in range(3): s.plate([(.1*sx,y+2.5-i*.95,-1.75+i*.1),(1.9*sx,y+2.9-i*.95,-1.45+i*.1),(1.7*sx,y+2.1-i*.95,-1.45+i*.1),(.1*sx,y+1.5-i*.95,-1.75+i*.1)],.35,o if i%2 else w2,n=(.15*sx,0,-1))
    s.star((0,y+4.5,-2.75),2.5,4.2,.5,o); s.star((0,y+4.5,-3),1.6,3,.5,g); s.cb((4.1,.9,3),(0,y-.1,0),o,(.3,.3,.3),stud=False); s.star((0,y-.1,-1.75),1.4,1.8,.4,g)
    # 치마 갑옷: 부채꼴로 겹친 긴 판
    for i in range(10):
        a=math.radians(-162+i*36); f_=i in (4,5); X,Z=math.sin(a),-math.cos(a); L=5.4 if i%2 else 4.4; n_=(X,0,Z); p0=V(X*1.8,y-.1,Z*1.4); p1=V(X*3.3,y-L,Z*2.9); s.feather(p0,p1,2.1,.34,w if i%2 else w2,n_,trim=o,tip=.28,base=.8); i%2 and s.star(tuple((p0*.45+p1*.55)+V(*n_)*.4),.7,1.8,.25,g,n=n_)
    s.feather((0,y-.3,-1.6),(0,y-6,-2.9),1.8,.4,w,(0,0,-1),trim=o,tip=.35,base=.8); s.star((0,y-2.8,-2.75),.95,3,.3,g)
    # 팔 + 어깨 갑옷
    for sx in (1,-1):
        s.grp('Arm'+('R' if sx>0 else 'L'),(3*sx,y+6,0)); E=(4.5*sx,y+1.6,.3); Hd=(4.9*sx,y-1.6,-1.2)
        s.limb([(3.1*sx,y+5.6,0),E],[(1.7,1.8),(1.25,1.35)],b,stud=False); s.loft([((4.5*sx,y+2.2,.3),1.5,1.5),((4.65*sx,y+.7,-.15),2.1,2.1),((4.85*sx,y-1,-.95),1.5,1.5)],w,ch=.24,hint=(0,0,-1)); s.plate([(4.1*sx,y+1.8,-1.05),(4.8*sx,y+2.4,-1.0),(5.4*sx,y+1.6,-.9),(4.9*sx,y-1,-1.9)],.3,o); s.spike((5.2*sx,y+1.3,.3),(6.7*sx,y+2.9,1.1),.8,o); s.cb((1.35,1.5,1.5),Hd,b,(.3,.3,.25),stud=False)
        for i,(r,yy,ww) in enumerate(((0,6.5,3.6),(1,5.6,3.2),(2,4.8,2.7))): s.loft([((2.7*sx+i*.15*sx,y+yy+.5-i*.1,0),ww*.75,1.2),((4.2*sx+i*.25*sx,y+yy+.1-i*.35,0),ww,1.2),((5.5*sx+i*.1*sx,y+yy-.9-i*.3,0),ww*.6,.5)],(w if i!=1 else o),ch=.25,hint=(0,1,0),stud=i!=1)
        s.spike((3.4*sx,y+7,0),(5*sx,y+10,.6),1.3,o); s.spike((4.5*sx,y+6.6,.1),(7*sx,y+8.6,.8),1.2,o); s.star((4.2*sx,y+6,-1.95),1.3,2.2,.35,g)
    # 머리 + 투구
    s.grp('Head',(0,y+7,0)); hy=y+8.7; s.limb([(0,y+6.5,0),(0,y+7.8,0)],[(1.4,1.4),(1.3,1.3)],b,stud=False)
    s.loft([((0,hy-1.3,-.1),1.5,1.6),((0,hy-.2,-.1),2.6,2.7),((0,hy+.9,0),2.6,2.7),((0,hy+1.6,.2),1.5,1.6)],w,ch=.26,hint=(0,0,-1)); s.plate([(0,hy-1.9,-1.55),(1.15*1,hy-.5,-1.5),(1.3,hy+.9,-1.45),(0,hy+.45,-1.75),(-1.3,hy+.9,-1.45),(-1.15,hy-.5,-1.5)],.35,o)
    for sx in (1,-1): s.plate([(.2*sx,hy-.15,-1.85),(1*sx,hy+.35,-1.75),(.85*sx,hy-.1,-1.8),(.35*sx,hy-.45,-1.85)],.2,g); [s.feather((1.2*sx,hy+.3-i*.45,.1),((3.1-.3*i)*sx,hy+2.6-i*1.15,1+.2*i),1,.35,w if i else o,(.3*sx,0,-1),trim=o if i else None) for i in range(3)]
    s.star((0,hy+2,-1.2),1.9,4.4,.45,o); s.star((0,hy+2,-1.45),1,2.8,.4,g); 
    for sx in (1,-1): s.spike((.7*sx,hy+1.2,-.9),(1.7*sx,hy+3.2,-.6),.7,o)
    s.grp('Halo',(0,hy+1,2)); ring(s,(0,hy+1.2,2.2),4.4,g,24,.55,.5); ring(s,(0,hy+1.2,2.4),5.1,o,24,.35,.4); [s.star((math.sin(a)*5.3,hy+1.2+math.cos(a)*5.3,2.2),1.5,(3.6 if i%2==0 else 2.3),.4,o if i%2 else g,up=(math.sin(a),math.cos(a),0)) for i,a in enumerate(np.arange(-2.2,2.3,.733))]
    for sx in (1,-1): s.grp('Wing'+('R' if sx>0 else 'L'),(1.4*sx,y+4.6,1.6)); fwing(s,sx,(1.4,y+4.4,1.9),w,'FFF3C4',g,k=1.28,trim=o,rows=(10,8,6))
    # 창
    s.grp('ArmR'); h=V(4.9,y-1.6,-1.2); d=unit(V(.3,-1,-.3)); A=h+d*8.5; B=h-d*6; s.limb([tuple(A),tuple(B)],[(.5,.5),(.5,.5)],o,stud=False); [s.cb((.9,.7,.9),h+d*t,o,(.2,.2,.2),R=frame(d),stud=False) for t in (-5.6,-2.4,2.4,7.4)]
    s.feather(A-d*.6,A+d*5.6,2.7,.6,w,(0,0,-1),trim=o,tip=.55); s.star(tuple(A+d*2.4+V(0,0,-.75)),1.1,4,.35,g,up=d); F=frame(d); ring(s,A+d*.2,2,g,14,.3,.3,R=F@rot(90,0,0)); ring(s,A-d*.9,1.4,o,12,.3,.3,R=F@rot(90,0,0))
    for sx in (1,-1): x_=F[:,0]*sx; s.spike(A-d*.2,A+x_*2.4-d*1.4,.8,o)
