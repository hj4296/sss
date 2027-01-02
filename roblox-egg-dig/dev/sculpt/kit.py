"""펫 제작 도구: 로블록스 기본 파트(Block / Wedge / CornerWedge)만으로 모양을 만든다.
단위 = 스터드, y 위, 앞 = -z. 로블록스 웨지: 수직면이 +z / 코너웨지: 꼭짓점이 (+x,+y,-z)"""
import numpy as np, math
V=lambda *a:np.array(a,float)
def rot(rx=0,ry=0,rz=0):
    a,b,c=[math.radians(v) for v in (rx,ry,rz)]
    Rx=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
    Ry=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]])
    Rz=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]])
    return Ry@Rx@Rz
def unit(v):
    n=np.linalg.norm(v); return v/n if n>1e-9 else v
def mix(a,b,t):
    a,b=a.strip('*'),b.strip('*'); return ''.join('%02X'%round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t) for i in (0,2,4))
def dk(c,t=.25): return ('*' if c[0]=='*' else '')+mix(c,'0C0A1C',t)
def lt(c,t=.25): return ('*' if c[0]=='*' else '')+mix(c,'FFFFFF',t)
def curve(pts,n):
    p=[V(*q) for q in pts]
    if len(p)==2: return [p[0]+(p[1]-p[0])*i/n for i in range(n+1)]
    p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; out=[]; m=len(p)-3
    for i in range(n+1):
        t=i/n*m; k=min(int(t),m-1); t-=k; a,b,c,d=p[k:k+4]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return out
def frame(y,hint=(0,0,-1)):
    """로컬 y축 = y, 로컬 -z 가 hint 쪽을 향함"""
    y=unit(V(*y)); z=-V(*hint); z=z-y*(z@y)
    if np.linalg.norm(z)<.05: z=V(1,0,0)-y*y[0]
    z=unit(z); x=np.cross(y,z); return np.stack([x,y,z],1)
class K:
    def __init__(s): s.parts=[]; s.g='Body'; s.pivots={'Body':None}; s.M=(np.eye(3),V(0,0,0)); s.flip=None
    # 그룹 (움직이는 부위)
    def grp(s,g,pivot=None,parent='Body'):
        s.g=g
        if g not in s.pivots: s.pivots[g]=(list(map(float,pivot)) if pivot is not None else None,parent)
        return s
    def add(s,sh,size,pos,R,col,stud=True,t=0):
        size=[max(.06,float(v)) for v in size]
        R0,p0=s.M; s.parts.append(dict(sh=sh,s=size,p=R0@V(*pos)+p0,R=R0@R,c=col,g=s.g,st=stud and col[0]!='*',t=t))
    def b(s,size,pos,col,r=(0,0,0),stud=True,R=None,t=0): s.add('Block',size,pos,R if R is not None else rot(*r),col,stud,t)
    def m(s,f):
        """좌우 대칭: f(1), f(-1). f 안에서 x 에 sx 를 곱해서 사용"""
        for sx in (1,-1): f(sx)
    def side(s,g,sx): return g+('R' if sx>0 else 'L')
    def w(s,size,pos,col,R,stud=True): s.add('Wedge',size,pos,R,col,stud)
    # 사다리꼴 덩어리: 아래 (w,d) 위 (w,d) 높이 h. off = 윗면 중심이 밀린 정도. pos = 아래면 중심
    def fr(s,pos,bot,top,h,col,r=(0,0,0),off=(0,0),R=None,stud=True):
        R=R if R is not None else rot(*r); pos=V(*pos)
        bx=(-bot[0]/2,bot[0]/2); bz=(-bot[1]/2,bot[1]/2); tx=(off[0]-top[0]/2,off[0]+top[0]/2); tz=(off[1]-top[1]/2,off[1]+top[1]/2)
        x0,x1,z0,z1=max(bx[0],tx[0]),min(bx[1],tx[1]),max(bz[0],tz[0]),min(bz[1],tz[1])
        def put(sh,size,c,Rl): s.add(sh,size,pos+R@V(*c),R@Rl,col,stud)
        if x1-x0>.05 and z1-z0>.05: put('Block',(x1-x0,h,z1-z0),((x0+x1)/2,h/2,(z0+z1)/2),np.eye(3))
        ex={ 'x+':(bx[1]-x1,tx[1]-x1),'x-':(x0-bx[0],x0-tx[0]),'z+':(bz[1]-z1,tz[1]-z1),'z-':(z0-bz[0],z0-tz[0])}
        e={}
        for k,(a,b_) in ex.items():
            e[k]=(a,0) if a>.03 else ((b_,1) if b_>.03 else (0,0))
        inv=lambda Rl:Rl@rot(0,0,180)
        for k,ry in (('x+',-90),('x-',90),('z+',180),('z-',0)):
            d,up=e[k]
            if d<=0: continue
            L=(z1-z0) if k[0]=='x' else (x1-x0)
            if L<=.05: continue
            c={'x+':(x1+d/2,h/2,(z0+z1)/2),'x-':(x0-d/2,h/2,(z0+z1)/2),'z+':((x0+x1)/2,h/2,z1+d/2),'z-':((x0+x1)/2,h/2,z0-d/2)}[k]
            Rl=rot(0,ry,0); put('Wedge',(L,h,d),c,inv(Rl) if up else Rl)
        # 코너: (x부호, z부호) -> 회전
        for kx,kz,ry in (('x-','z+',0),('x+','z+',90),('x+','z-',180),('x-','z-',270)):
            (dx,ux),(dz,uz)=e[kx],e[kz]
            if dx<=0 or dz<=0 or ux!=uz: continue
            c=(x1+dx/2 if kx=='x+' else x0-dx/2,h/2,z1+dz/2 if kz=='z+' else z0-dz/2)
            sz=(dx,h,dz) if ry%180==0 else (dz,h,dx)
            if not ux: put('CornerWedge',sz,c,rot(0,ry,0))
            else:
                # 뒤집기: z축 180도 -> 꼭짓점이 (-x,-y,-z) 이므로 추가로 90도 돌려 맞춤
                ry2=(ry-90)%360; sz=(dx,h,dz) if ry2%180==0 else (dz,h,dx); put('CornerWedge',sz,c,rot(0,ry2,0)@rot(0,0,180))
    # 모서리를 깎은 상자. c=(좌우 깎기, 높이 깎기, 앞뒤 깎기[0이면 앞뒤는 평평])
    def cb(s,size,pos,col,c=(.6,.6,0),r=(0,0,0),R=None,top=True,bot=True,stud=True):
        R=R if R is not None else rot(*r); pos=V(*pos); w,h,d=size; cx,cy,cz=c
        h0=-h/2+(cy if bot else 0); h1=h/2-(cy if top else 0)
        s.b((w,h1-h0,d),pos+R@V(0,(h0+h1)/2,0),col,R=R,stud=stud)
        if top: s.fr(pos+R@V(0,h1,0),(w,d),(w-2*cx,d-2*cz),cy,col,R=R,stud=stud)
        if bot: s.fr(pos+R@V(0,-h/2,0),(w-2*cx,d-2*cz),(w,d),cy,col,R=R,stud=stud)
    # 삼각판 (두께 t)
    def tri(s,a,b,c,t,col,stud=True):
        a,b,c=V(*a),V(*b),V(*c); L=[np.linalg.norm(b-c),np.linalg.norm(c-a),np.linalg.norm(a-b)]; k=int(np.argmax(L))
        if k==0: a,b,c=b,c,a
        elif k==1: a,b,c=c,a,b
        ab=unit(b-a); d=a+ab*((c-a)@ab); y=c-d; h=np.linalg.norm(y)
        if h<.05: return
        y/=h
        for p,q in ((a,d),(b,d)):
            l=np.linalg.norm(q-p)
            if l<.05: continue
            z=(q-p)/l; x=np.cross(y,z); s.add('Wedge',(t,h,l),(p+c)/2,np.stack([x,y,z],1),col,stud)
    def quad(s,a,b,c,d,t,col,stud=True): s.tri(a,b,c,t,col,stud); s.tri(a,c,d,t,col,stud)
    # 칼날(납작한 뾰족이): a 밑동 -> b 끝, n = 넓은 면이 향하는 방향
    def blade(s,a,b,w,t,col,n=(0,0,-1),mid=0,stud=True):
        a,b=V(*a),V(*b); F=frame(b-a,n); x=F[:,0]; L=np.linalg.norm(b-a)
        if mid: m=a+(b-a)*mid; s.tri(m-x*w/2,m+x*w/2,a,t,col,stud); s.tri(m-x*w/2,m+x*w/2,b,t,col,stud)
        else: s.tri(a-x*w/2,a+x*w/2,b,t,col,stud)
    def dia(s,pos,w,h,t,col,n=(0,0,-1),up=(0,1,0),stud=False):
        p=V(*pos); u=unit(V(*up)); s.blade(p-u*h/2,p+u*h/2,w,t,col,n,mid=.5,stud=stud)
    # 네모뿔(뿔, 발톱, 가시)
    def spike(s,a,b,w,col,d=None,hint=(0,0,-1),stud=False):
        a,b=V(*a),V(*b); L=np.linalg.norm(b-a); F=frame(b-a,hint); d=d or w; s.fr(a,(w,d),(0,0),L,col,R=F,stud=stud)
    def tooth(s,a,b,w,col='FFFFFF',n=(0,0,-1)): s.blade(a,b,w,w*.6,col,n,stud=False)
    # 휘어진 사슬(목, 꼬리, 촉수). r=두께 목록, sec=(가로배율,세로배율)
    def chain(s,pts,r,col,n=6,sec=(1,1),hint=(0,0,-1),tip=None,over=1.25,col2=None,stud=True):
        q=curve(pts,n); rr=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r)
        for i in range(n):
            a,b=q[i],q[i+1]; L=np.linalg.norm(b-a); F=frame(b-a,hint); s.b((rr[i]*sec[0],L*over,rr[i]*sec[1]),(a+b)/2,(col2 if col2 and i%2 else col),R=F,stud=stud)
        if tip: s.spike(q[-1],q[-1]+unit(q[-1]-q[-2])*tip,rr[-1]*.95,col,hint=hint,stud=stud)
        return q,rr
    # 눈: 검은 네모 + 흰 하이라이트 두 개. n=바라보는 방향
    def eye(s,pos,w=1,h=1.15,white=False,iris=None,R=None,sx=1,col='15131F'):
        R=R if R is not None else np.eye(3); p=V(*pos); f=lambda x,y,z:p+R@V(x,y,z)
        if white: s.b((w*1.35,h*1.25,.1),f(0,0,0),'FFFFFF',R=R,stud=False)
        s.b((w,h,.16),f(0,0,-.03),col,R=R,stud=False)
        if iris: s.b((w*.62,h*.66,.18),f(0,-.06,-.05),iris,R=R,stud=False)
        s.b((w*.42,h*.4,.2),f(w*.2,h*.22,-.07),'FFFFFF',R=R,stud=False); s.b((w*.2,h*.18,.2),f(-w*.2,-h*.24,-.07),'FFFFFF',R=R,stud=False)
    def glare(s,pos,w,h,col,sx,R=None,lid=None,tilt=18):
        """화난 눈: 기울어진 빛나는 칼날 + 눈꺼풀"""
        R=(R if R is not None else np.eye(3)); p=V(*pos); u=V(math.cos(math.radians(tilt))*sx,math.sin(math.radians(tilt)),0)
        s.blade(p-R@u*w/2,p+R@u*w/2,h,.22,col,n=R@V(0,0,-1),mid=.42,stud=False)
        if lid: s.b((w*1.15,h*.5,.5),p+R@V(0,h*.52,-.02),lid,R=R@rot(0,0,tilt*sx),stud=False)
    def hoof(s): pass
    # 발 + 발톱
    def paw(s,pos,size,col,claw=None,n=3,cl=.7,spread=0):
        x,y,z=pos; w,h,d=size; s.fr((x,y,z),(w,d),(w*.82,d*.72),h,col,off=(0,d*.08))
        if claw:
            for i in range(n):
                k=(i-(n-1)/2); cx=x+k*w/n*1.02; s.spike((cx,y+h*.42,z-d*.42),(cx+k*spread,y+.05,z-d/2-cl),w/n*.78,claw)
    def bake(s): return s.parts
def to_json(parts):
    return [dict(s=[round(v,4) for v in q['s']],m=[float(round(v,4)) for v in q['p']]+[float(round(v,5)) for v in q['R'].reshape(-1)],c=q['c'].strip('*'),t=q['t'],n=q['c'][0]=='*',st=bool(q['st']),sh=q['sh']) for q in parts]
