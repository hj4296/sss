import json,sys,math,numpy as np
from core import *
PETS=[]
def pet(name,rar):
    def d(f): PETS.append((name,rar,f)); return f
    return d
def legs(s,x,zs,h,r,c,foot=None,toe=None,top=None):
    for i,z in enumerate(zs):
        for sx in (1,-1):
            g='LegA' if (i%2==0)==(sx>0) else 'LegB'
            s.cap((x*sx,(top or h)+r*.6,z),(x*sx,r*.5,z),r*1.25,r,c,g)
            s.box((x*sx-r,0,z-r-.6),(x*sx+r,1.1,z+r),foot or c,g)
            if toe:
                for k in (-1,0,1): s.fb((.55,.7,.7),(x*sx+k*r*.62,.4,z-r-.75),toe,g=g)
def tri(s,a,b,w,c,**k): s.cap(a,b,w,.35,c,**k)

@pet('시바견',1)
def _(s):
    O,W,D='E59A45','FFF3E0','C97B2C'
    s.e((0,6.4,2),(3.4,3.2,5),O); s.e((0,7,-1.8),(3.3,3.5,2.8),O)
    s.paint(Y<5.2,W); s.paint_e((0,5.6,-4.4),(2.4,3.2,2),W)
    legs(s,2.1,(-2.2,5.2),4,1.15,O,W)
    s.path([(0,8.5,6.6),(0,11,8),(0,13,6.4),(0,12,4.6)],[1.5,1.7,1.5,.9],lambda t:O if t<.6 else W,'Tail')
    h='Head'
    s.e((0,12,-4.2),(4.3,3.7,3.5),O,h,p=3); s.e((0,10.6,-7.2),(1.9,1.6,1.9),W,h,p=3)
    s.e((2.6,10.6,-5.4),(1.9,1.9,2.2),W,h,m=True); s.paint_e((0,15,-4),(5,1.2,5),O)
    s.cap((2.9,14.6,-4),(3.4,17.4,-3.6),1.5,.6,O,h,m=True); s.fb((1.2,1.7,.4),(3.1,15.6,-5.45),'FFC9B0',rot=(0,0,-8),g=h,m=True)
    s.fb((1.3,.85,.5),(0,11.7,-9.1),'1B1A24',g=h); s.fb((.3,.7,.3),(0,10.9,-9.1),'1B1A24',g=h)
    s.eye(2.1,12.9,1.5,2.1); s.fb((1,.55,.3),(2.3,15.2,-7.3),W,g=h,m=True)
    s.box((-3,8.6,-5),(3,9.6,-.5),'E0413B'); s.fb((1.1,1.1,1),(0,8.6,-5.4),'*FFD23F')

@pet('카피바라',2)
def _(s):
    B,D,L='A9713F','7E4F29','C79159'
    s.e((0,7,2.5),(4.4,4,6.8),B,p=3); s.paint(Y<4.8,L)
    legs(s,2.7,(-2.2,7),3.4,1.25,B,D)
    h='Head'; s.e((0,11.2,-5),(3.7,3.5,4),B,h,p=3.2); s.box((-2.8,8,-11),(2.8,12.4,-6),B,h); s.box((-2.9,8,-11.5),(2.9,10,-9.5),D,h)
    s.fb((.6,.6,.3),(1,11.6,-11.1),'2A1A12',g=h,m=True); s.e((3,14.4,-3.2),(1,1.2,1),D,h,m=True)
    s.fb((.3,1.5,1.5),(3.55,12.9,-5.6),'1B1A24',g=h,m=True); s.fb((.34,.55,.6),(3.6,13.3,-6),'FFFFFF',g=h,m=True)
    s.e((0,16.4,-4.5),(2,1.8,2),'FF9A2B',h); s.fb((.5,.9,.5),(0,18.4,-4.5),'4C8A34',g=h); s.fb((1.6,.35,.9),(.9,18.5,-4.5),'6CBF4B',rot=(0,0,14),g=h)

@pet('백상아리',3)
def _(s):
    G,W='5F7C96','F3F7FA'
    s.path([(0,9,-10),(0,9.4,-4),(0,9.4,3),(0,9.2,9),(0,9.6,15)],[2.6,4.3,4.5,3,1.2],G,n=8)
    s.e((0,9,-9),(2.9,2.6,4),G,p=2.2)
    s.paint(Y<8.3,W)
    s.poly([(-3,13),(3.5,13),(3,18.5),(1.5,18.5)],0,1.4,G,plane='zy',m=False); s.paint((Y>17)&(np.abs(X)<1),dark(G))
    s.poly([(3,8.5),(9.5,5),(10.5,5),(6,9.5)],lambda u,w:-1+(np.abs(u)-3)*.55,1.6+1.6,G,'Wing#')
    s.grp='Tail'; s.poly([(14,9),(16,9),(21,17),(18.5,17)],0,1.3,G,plane='zy',m=False); s.poly([(14,10),(16,10),(19.5,4),(17.5,4)],0,1.3,G,plane='zy',m=False); s.grp='Body'
    s.box((-2.4,5.6,-13),(2.4,7.2,-7),'8E1F2C'); s.box((-2.6,4.6,-11.6),(2.6,5.7,-5),W)
    for i in range(5):
        x=-2+i; s.fb((.62,1,.5),(x,7.1,-12.5+abs(x)*.5),'FFFFFF'); s.fb((.6,.8,.5),(x,5.9,-11.3+abs(x)*.4),'FFFFFF')
    s.fb((.4,1.1,1.1),(3.05,10.3,-8.6),'12121A',m=True); s.fb((.45,.4,.4),(3.1,10.6,-8.9),'FFFFFF',m=True)
    for k in range(3): s.fb((.3,2.6,.5),(4.1,9.6,-4.2+k*1.3),dark(G,.4),rot=(14,0,0),m=True)

@pet('킹코브라',3)
def _(s):
    G,D,Yl='3E8E4A','256234','F0DC7A'
    s.path([(0,1.6,9),(5,1.7,6),(5.5,1.8,0),(0,1.9,-3),(-4.5,2,0),(-3.5,2.2,4.5),(1,3,4),(1.2,6,1.5),(0,10,1),(0,14,0)],[.5,1.3,1.8,1.9,1.9,1.9,1.9,2,2.1,2],G,n=7)
    s.paint(((np.floor((X+Z)/2)%3)==0)&(Y<5)&(Y>2.4),D)
    h='Head'; s.poly([(0,7.5),(3.2,8.5),(5.6,12.5),(5.2,16),(2.5,18.5),(0,19)],.4,1.9,G,h); s.poly([(0,8.4),(2.3,9),(4,12.5),(3.8,15),(1.8,17),(0,17)],-.7,1,Yl,h)
    for k in range(5): s.fb((3.2-abs(k-1.5)*.3,.35,.3),(0,9+k*1.5,-1.35),dark(Yl,.3),g=h)
    s.e((0,18,-1.8),(2.7,2,3.4),G,h,p=3); s.box((-2,16,-4.6),(2,16.9,-1),Yl,h)
    s.eye(1.35,18.6,1.1,1.1,'fierce','*FFB52B')
    s.fb((.45,1.5,.45),(1,15.7,-4.3),'FFFFFF',g=h,m=True); s.fb((.35,.2,2.4),(0,16.4,-6),'E0304A',g=h); s.fb((.3,.2,1),(.35,16.4,-7.4),'E0304A',rot=(0,-28,0),g=h,m=True)
    s.paint((Z>.6)&(np.abs(np.abs(X)-2.6)<1)&(np.abs(Y-14)<1.6),Yl)

@pet('트리케라톱스',4)
def _(s):
    B,L,D='4F8F8A','D9C79A','C8643A'
    s.e((0,10.5,4.5),(5.9,5.5,9),B,p=2.7); s.paint(Y<7.5,L)
    legs(s,3.9,(-1.6,10),6,1.9,B,dark(B),'EFE6CF')
    s.path([(0,10,12),(0,8.5,17),(0,6.5,21.5)],[3.6,2.2,.7],B,'Tail')
    for z in (0,3.4,6.8,10.2): s.e((0,16.2-abs(z-4)*.18,z),(1,1.2,1.3),D)
    h='Head'
    s.poly([(0,10),(5.5,10.5),(8.3,15),(8,20),(5,23),(0,24)],-4.4,2,B,h); s.poly([(1.4,12),(5,12.4),(6.6,15.5),(6.3,19),(4,21),(1.4,21)],-5.4,1,D,h)
    for a in (-10,20,50,78,102,130,160,190):
        r=math.radians(a); s.fb((1.5,1.5,1.2),(8.1*math.cos(r),16.3+7.6*math.sin(r),-4.3),'F4ECD6',rot=(0,0,a+45),g=h)
    s.e((0,12,-8.5),(3.9,3.8,4.6),B,h,p=3); s.e((0,10,-12.6),(2.4,2.2,2),L,h,p=3); s.box((-1.1,8,-15),(1.1,9.9,-12),'E8D9AE',h)
    s.cap((2.5,15,-8.6),(3.7,18.5,-16),1.3,.5,'F4ECD6',h,m=True); s.cap((0,12.4,-13.4),(0,14.8,-15),1.1,.45,'F4ECD6',h)
    s.fb((.4,1.7,1.8),(3.85,13.3,-9.2),'17161F',g=h,m=True); s.fb((.45,.6,.7),(3.9,13.8,-9.7),'FFFFFF',g=h,m=True); s.fb((.6,.4,2),(3.9,14.2,-9.3),dark(B,.4),rot=(-14,0,0),g=h,m=True)

@pet('매머드',4)
def _(s):
    B,D,L='7A4B2C','5B351D','9A6640'
    s.e((0,12.5,4),(6.4,6.2,8),B,p=2.7); s.e((0,16.5,-.5),(5,4.4,4.5),B)
    legs(s,4,(-1.2,9),7,2.2,B,D,'D9CBB0')
    rng=np.random.default_rng(3)
    for z in np.arange(-3.5,12,1.5):
        for sx in (1,-1): L0=3+rng.integers(0,3); s.box((min(6.2*sx,4.4*sx),10-L0,z-.75),(max(6.2*sx,4.4*sx),11,z+.75),D if int(z*2)%2 else B)
    h='Head'; s.e((0,18.5,-7),(4.9,5.3,4.5),B,h,p=2.8); s.e((0,23.4,-6.4),(3.4,2.2,3.2),L,h)
    for x in (-1.8,0,1.8): s.fb((1.5,2.6,1.2),(x,21.6,-11),L,rot=(12,0,x*6),g=h)
    s.path([(0,17,-11),(0,12,-13.4),(0,7.5,-13.6),(0,5,-15.6),(0,6.4,-17.6)],[2.3,1.9,1.5,1.2,1],lambda t:B if int(t*14)%2 else L,h,n=8)
    s.path([(2.9,14.5,-10.5),(4.9,10.5,-15),(4.6,10.5,-20),(2.6,14,-22.5)],[1.2,1.15,.95,.4],'F7EFDC',h,m=True,n=7)
    s.poly([(4,16),(7.6,15),(8.4,19),(7.2,21.6),(4,21.5)],-5.2,1.4,B,h); s.poly([(5,16.8),(7,16.4),(7.4,19),(6.6,20.4),(5,20)],-6,.9,'C98D6C',h)
    s.eye(2.7,18.4,1.5,2.1)
    s.path([(0,14,11.6),(0,10,13.4)],[1,.6],D,'Tail')

def featherwing(s,x0,y0,z0,L,cols,g='Wing#',n=7,up=52,th=1.4,sweep=.35,drop=1.0):
    """관절 뼈대 + 깃털 줄"""
    a=math.radians(up); ex,ey=x0+L*.45*math.cos(a),y0+L*.45*math.sin(a); tx,ty=ex+L*.62*math.cos(a*.35),ey+L*.62*math.sin(a*.35)
    bone=spline([(x0,y0,z0),(ex,ey,z0+L*sweep*.3),(tx,ty,z0+L*sweep)],6)
    N=n*2
    for i in range(N+1):
        t=i/N; q=bone[min(len(bone)-1,int(t*(len(bone)-1)))]
        ang=-90+t*88; l=L*(.34+.36*t)*drop
        for row,(f,c) in enumerate(zip((1,.66,.36),cols)):
            e=(q[0]+l*f*math.cos(math.radians(ang)),q[1]+l*f*math.sin(math.radians(ang)),q[2]+.8-row*.7+l*f*.12)
            col=c if i%2 else dark(c,.1)
            s.cap(tuple(q),e,th*.75,th*.55,col,g,m=True)
    s.path([tuple(q) for q in bone[::3]]+[tuple(bone[-1])],[th*1.35,th*1.2,th*.8],cols[-1],g,m=True)
def membwing(s,x0,y0,z0,L,bone,skin,g='Wing#',up=58,fingers=4,sweep=.3,claw=None,drop=1,th=1.0):
    a=math.radians(up); e=np.array([x0+L*.5*math.cos(a),y0+L*.5*math.sin(a)])
    zf=lambda u,w:z0+np.maximum(0,np.abs(u)-x0)*sweep
    tips=[]; 
    for i in range(fingers):
        t=i/(fingers-1); ang=math.radians(24-t*104); l=L*(1-.3*t)*(drop if t>.4 else 1); tips.append(e+l*np.array([math.cos(ang),math.sin(ang)]))
    root=np.array([x0,y0-L*.18]); pts=[(x0,y0),tuple(e)]
    seq=tips+[root]
    for i,t in enumerate(tips):
        pts.append(tuple(t)); nx=seq[i+1]; md=(t+nx)/2; md=md+(e-md)*.24; pts.append(tuple(md))
    pts.append(tuple(root)); s.poly(pts,zf,1.15+sweep,skin,g)
    def p3(q): return (q[0],q[1],z0+max(0,q[0]-x0)*sweep-.6)
    s.cap((x0,y0,z0),p3(e),th*1.7,th*1.25,bone,g,m=True)
    for t in tips: s.cap(p3(e),p3(t),th*1.05,th*.5,bone,g,m=True)
    if claw: s.cap(p3(e),p3(e+np.array([.5,L*.16])),th*.9,.35,claw,g,m=True)

@pet('그리핀',5)
def _(s):
    B,W,G='B9792F','FFF8EA','F2B52C'
    s.e((0,11,5),(4.2,4.3,7.6),B); s.e((0,12.5,-1.5),(4.5,5,4.4),W)
    for a in range(-3,4): s.fb((1.5,2.6,1),(a*1.15,9.2+abs(a)*.5,-5.4+abs(a)*.45),light(B,.55) if a%2 else W,rot=(18,0,a*7))
    for sx in (1,-1):
        g='LegA' if sx>0 else 'LegB'; s.cap((2.7*sx,9,-2.5),(2.8*sx,2,-3.5),1.8,1,G,g); s.box((2.8*sx-1.4,0,-6),(2.8*sx+1.4,1.1,-2.6),G,g)
        for k in (-1,0,1): s.fb((.5,.8,1.1),(2.8*sx+k*.95,.45,-6.4),'2A2530',g=g)
        g='LegB' if sx>0 else 'LegA'; s.e((3.1*sx,8,9),(2,3.4,2.9),B,g); s.cap((3.2*sx,6,10),(3.2*sx,1.2,10.4),1.3,1.1,B,g); s.box((3.2*sx-1.4,0,7.6),(3.2*sx+1.4,1.2,11.4),light(B,.35),g)
    s.path([(0,12,12),(0,10,16.5),(0,13,20),(0,16,20.5)],[1,.8,.8,.8],B,'Tail'); s.e((0,17.5,20.5),(1.5,2.3,1.5),dark(B,.45),'Tail')
    h='Head'; s.path([(0,15,-2.5),(0,19,-4.5)],[3.4,3],W,h); s.e((0,21,-5.2),(3.2,3,3.5),W,h,p=2.8)
    s.cap((0,20.6,-8),(0,20,-10.2),1.6,1.2,G,h); s.cap((0,20,-10.2),(0,18,-10.9),1.1,.4,dark(G,.15),h)
    s.cap((2,23.4,-4),(3.2,26.4,-2.2),1.1,.4,B,h,m=True)
    for k in range(4): s.fb((1,2.2,1.2),(0,22.6-k*2.2,-1.6+k*.5),B if k%2 else light(B,.4),rot=(-35,0,0),g=h)
    s.eye(1.9,21.6,1,1.4,'fierce','*FFC93A','Head')
    featherwing(s,3.2,15,1.5,19,('FFF8EA','E9C98A','B9792F'))

@pet('케르베로스',5)
def _(s):
    B,D,R='2C2733','1A1720','*FF5A1F'
    s.e((0,11.5,5),(4.9,4.9,8),B); s.e((0,13,-1.5),(6,5.8,4.6),B)
    legs(s,4,(-3,10.4),7.5,1.9,B,D,'E8E0D0')
    for z,y in ((-3,18),(0,18.4),(3,17.4),(6,16.4),(9,15.4)): s.cap((0,y-1.5,z),(0,y+1.5,z+1.4),1.2,.4,R)
    for a in ((4.8,13,2),(4.9,10.5,6),(4.3,9,10)): s.fb((.4,.5,3),(a[0]+.15,a[1],a[2]),R,rot=(38,0,0),m=True); s.fb((.4,.5,2),(a[0]+.15,a[1]+.9,a[2]+1.8),R,rot=(-30,0,0),m=True)
    s.path([(0,13,12),(0,15.5,16),(0,20,17.5)],[1.3,1.1,.9],B,'Tail'); s.cap((0,20,17.5),(0,25,16.5),1.9,.4,R,'Tail'); s.cap((0,20,17.5),(0,23,19.5),1.4,.4,'*FFC93A','Tail')
    def head(cx,cy,cz,ry):
        h='Head'; R0=rotm(0,ry,0); w=lambda p:tuple(R0@np.array(p,float)+np.array([cx,cy,cz]))
        s.cap((cx*.55,14,-2.5),w((0,-1,2.4)),3.3,2.7,B,h)
        s.e((cx,cy,cz),(3.3,2.9,3.3),B,h,rot=(0,ry,0),p=2.8); s.cap(w((0,-.5,-2.6)),w((0,-.9,-5.6)),2.1,1.7,B,h); s.cap(w((0,-2.9,-1.6)),w((0,-3.2,-4.9)),1.5,1.2,D,h)
        for sx in (1,-1):
            s.cap(w((2*sx,2.2,.6)),w((2.8*sx,5.6,1.8)),1.2,.4,B,h)
            s.fb((1.5,.75,.4),w((1.55*sx,.95,-3.3)),R,rot=(0,ry,15*sx),g=h); s.fb((1.9,.5,.8),w((1.5*sx,1.65,-3.25)),D,rot=(0,ry,15*sx),g=h)
            s.fb((.5,1.3,.5),w((1.05*sx,-2.4,-6.6)),'FFFFFF',rot=(0,ry,0),g=h); s.fb((.45,.9,.45),w((.9*sx,-2.2,-5.9)),'FFFFFF',rot=(0,ry,0),g=h)
        s.fb((1.4,.9,.7),w((0,.1,-7.2)),D,rot=(0,ry,0),g=h); s.fb((1.9,.5,1.5),w((0,-2.25,-5)),R,rot=(0,ry,0),g=h)
        for k in range(-2,3): s.cap(w((k*1.3,-3.4+abs(k)*.9,1.2)),w((k*1.9,-4.4+abs(k)*1.2,.1)),.75,.35,'D9A62C',h)
    head(6.2,17.5,-5.4,-30); head(-6.2,17.5,-5.4,30); head(0,20.5,-7,0)

@pet('본 드래곤',6)
def _(s):
    W,D,G='EFE8D2','BDB296','*4DFFA6'
    sp=[(0,15,18),(0,15.5,10),(0,18,3),(0,22,-3),(0,28,-7),(0,33,-9.5)]
    q,_r=s.path(sp,[1.1,1.3,1.5,1.5,1.3,1.2],W,n=7)
    for i,k in enumerate(q[::3]): s.fb((1.1,2.6,1.1),(k[0],k[1]+1.9,k[2]+.6),D,rot=(-25,0,0)); s.fb((3.6,1,1),(k[0],k[1],k[2]),D)
    for i in range(6):
        z=10.5-i*2.6; r=5.8-abs(i-3.2)*.5; y=16+i*.8
        s.path([(0,y,z),(r*.9,y-1,z),(r,y-5.5,z-.8),(r*.35,y-9+i*.4,z-1.3)],[.75,.75,.65,.45],W,m=True,n=6)
    s.e((0,13.5,2),(2.2,2.4,3.4),G); s.fb((5.6,.6,.6),(0,13.5,2),G,rot=(0,0,45)); s.fb((5.6,.6,.6),(0,13.5,2),G,rot=(0,0,-45))
    for sx in (1,-1):
        for g,z,kx in (('LegA' if sx>0 else 'LegB',-3.5,5.4),('LegB' if sx>0 else 'LegA',11,5.8)):
            s.e((3.4*sx,16,z),(2,1.8,2),W,g); s.cap((3.6*sx,15.6,z),(kx*sx,8.5,z+2.2),1,.9,W,g); s.e((kx*sx,8.4,z+2.2),(1.4,1.4,1.4),D,g); s.cap((kx*sx,8.2,z+2.2),(kx*sx,1.8,z-.6),.9,.8,W,g)
            for k in (-1,0,1): s.cap((kx*sx,1.4,z-.6),(kx*sx+k*1.7,.7,z-3.9),.75,.5,W,g); s.fb((.55,.8,1.3),(kx*sx+k*1.8,.55,z-4.7),'2A2833',g=g)
    s.path([(0,15,18),(0,12,24),(2,8,30),(4.5,7,36)],[1.1,1,.9,.5],W,'Tail',n=8)
    for i in range(5): t=i/4; s.fb((2.6-t*1.4,.8,.8),(t*t*3.6,14-t*6,20+t*13),D,g='Tail')
    h='Head'; s.e((0,35.5,-11),(3.7,3.1,3.9),W,h,p=2.8); s.box((-2.5,33.2,-20),(2.5,36,-12),W,h); s.box((-2.1,35.5,-19),(2.1,36.9,-14),W,h); s.box((-2.2,29.8,-18.4),(2.2,31.2,-10),W,h)
    s.fb((3.4,.9,6),(0,32.2,-14.5),G,g=h)
    for i in range(5):
        for sx in (1,-1): s.fb((.55,1.4,.7),(2.1*sx,32.6,-19.2+i*1.6),'FFFFFF',g=h); s.fb((.5,1,.6),(1.8*sx,31.6,-17.6+i*1.6),'FFFFFF',g=h)
    s.cut_e((2.2,35.8,-14),(1.2,1.3,1.6),m=True); s.fb((1.6,1.5,1.4),(2,35.8,-13.6),G,g=h,m=True); s.fb((.8,.8,.5),(1,35.2,-20),'2A2833',g=h,m=True)
    s.path([(2.6,37.6,-9.5),(4.6,40.5,-6),(5.4,44.5,-4.2)],[1.3,1,.4],D,h,m=True); s.path([(3.4,35,-8.5),(6.2,35.5,-5)],[1,.4],D,h,m=True); s.fb((.8,2,.8),(0,38.8,-12),D,rot=(-25,0,0),g=h)
    # 찢어진 뼈 날개
    L=27;x0,y0,z0=3,21,2
    e=np.array([14,38]); zf=lambda p:z0+(p[0]-x0)*.28
    P3=lambda p:(p[0],p[1],zf(p))
    s.cap((x0,y0,z0),P3(e),1.7,1.2,W,'Wing#',m=True); s.e(P3(e),(1.9,1.9,1.9),D,'Wing#',m=True); s.cap(P3(e),P3((15,43)),1,.35,'2A2833','Wing#',m=True)
    tips=[(40,41),(37,28),(30,17),(20,10)]
    for t in tips: s.cap(P3(e),P3(t),.95,.5,W,'Wing#',m=True)
    for a,b in zip(tips,tips[1:]):
        a,b=np.array(a),np.array(b); m1=e+(a-e)*.86; m2=e+(b-e)*.86
        s.poly([tuple(e),tuple(m1),tuple((m1+m2)/2+(e-(m1+m2)/2)*.3),tuple(m2)],lambda u,w:z0+(np.abs(u)-x0)*.28+.5,1.5,'2E8C66','Wing#')

@pet('크라켄',6)
def _(s):
    P_,D,L,W='7A2F8F','571F6B','F08CC0','8A5A34'
    s.e((0,25,3),(8.2,10.5,8),P_,p=2.4); s.e((0,34,5),(5.6,5.5,5.6),P_); s.e((0,16,0),(8.6,6,7),P_)
    for a in ((3.5,35,-.3),(-4.5,31,-4),(5.8,28,-2.5),(-1,38.5,2.5),(6.2,34,3)): s.paint_e(a,(1.8,1.6,2),D)
    h='Body'
    for sx in (1,-1):
        s.e((4.6*sx,19,-5.4),(2.8,2.9,1.8),D,h); s.fb((3.9,3.1,.5),(4.6*sx,19,-7.4),'*FFD23A'); s.fb((.95,2.9,.5),(4.6*sx,19,-7.7),'14121E'); s.fb((5,1.4,1.6),(4.6*sx,21.1,-7.1),D,rot=(0,0,16*sx))
    s.e((0,13,-5.6),(2.5,2.2,1.6),'2A1030'); 
    for k in range(6): a=k*math.pi/3; s.fb((.8,1.4,.7),(1.7*math.cos(a),13+1.5*math.sin(a),-7.2),'FFF4DC',rot=(0,0,math.degrees(a)+90))
    def tent(pts,r,g):
        q,rr=s.path(pts,r,P_,g,n=9)
        for i in range(2,len(q)-1,3):
            d=q[i]-q[i-1]; d=d/np.linalg.norm(d); inn=np.cross(d,[1,0,0]); 
            c=q[i]+np.array([0,-.2,-rr[i]*.95]); s.fb((rr[i]*.9,rr[i]*.9,.5),c,L,g=g)
    tent([(7,12,0),(14,6,-2),(21,8,-4),(25,18,-5),(21,27,-6),(16,26,-6.5)],[3,2.8,2.5,2.1,1.6,.9],'ArmR')
    tent([(-7,12,0),(-15,6,-2),(-22,10,-3),(-25,21,-4),(-27,31,-4),(-22,36,-5)],[3,2.8,2.5,2.1,1.6,.9],'ArmL')
    tent([(4,11,-4),(7,4,-9),(13,2,-13),(18,3.5,-17),(16,8,-19)],[2.8,2.5,2.1,1.6,.9],'LegA')
    tent([(-4,11,-4),(-7,4,-9),(-13,2,-13),(-19,3,-15),(-22,7,-14)],[2.8,2.5,2.1,1.6,.9],'LegB')
    tent([(6,11,5),(12,4,9),(19,2,12),(25,5,13)],[2.8,2.4,1.8,.9],'LegB'); tent([(-6,11,5),(-12,4,9),(-19,2,12),(-25,6,13)],[2.8,2.4,1.8,.9],'LegA')
    # 부서진 배를 들고 있음
    g='ArmR'
    def ship(cx,cy,cz):
        s.path([(cx-7,cy+2,cz),(cx-3,cy-.6,cz),(cx+3,cy-.6,cz),(cx+7,cy+2.4,cz)],[1.2,2.7,2.7,1.2],W,g,n=7); s.paint((Y>cy+1.2)&(Y<cy+2.2)&(np.abs(X-cx)<8)&(np.abs(Z-cz)<4),'C98E55',[W])
        s.cap((cx,cy,cz),(cx+1,cy+11,cz),.7,.55,'6B4426',g); s.poly([(cx-3.6,cy+4),(cx+4.4,cy+4),(cx+3.8,cy+9.5),(cx-2.6,cy+9.5)],cz-1,1,'F5EEDC',g,m=False); s.fb((2.4,2.4,.4),(cx+.5,cy+6.8,cz-1.7),'1B1A24',rot=(0,0,45),g=g)
    ship(17,26.5,-9.5)

@pet('리바이어던',7)
def _(s):
    B,D,L,N='1E6FB8','12477F','BFEFFF','*52F0FF'
    def seg(pts,r,g='Body'):
        q,rr=s.path(pts,r,B,g,n=10)
        for i in range(1,len(q)-1,2):
            d=q[min(i+1,len(q)-1)]-q[i-1]; d/=np.linalg.norm(d); up=np.array([0,1,0])-d*d[1]; 
            if np.linalg.norm(up)<.35: up=np.array([0,0,1.])
            up/=np.linalg.norm(up); c=q[i]+up*rr[i]*.8; s.cap(c,c+up*rr[i]*.9+d*.6,rr[i]*.36,.4,N if i%4==1 else D,g)
        return q,rr
    seg([(-26,1,8),(-25,10,7),(-18,18,6),(-11,13,5),(-9,2,5)],[2.2,2.9,3.5,3.8,3.9],'Tail')
    seg([(22,1,9),(21,12,9),(14,19,9),(8,12,8),(7,2,8)],[3,3.6,4,4.1,4.1])
    q,rr=seg([(0,1,4),(0,12,7),(0,23,7),(0,33,2),(0,38,-5)],[4.8,4.9,4.6,4.1,3.7])
    # 배 비늘
    for i,k in enumerate(q):
        t=i/len(q); n=np.array([0,-.15-.5*t,-1]);n/=np.linalg.norm(n); c=k+n*rr[i]*.72; s.e(tuple(c),(rr[i]*.66,1.1,rr[i]*.42),L if i%2 else light(B,.55))
    s.path([(-26,2,8),(-29,11,9),(-27,18,9)],[2,1.5,1],B,'Tail'); s.poly([(-27,16),(-35,26),(-29,23.5),(-26,29),(-24,22.5),(-19,24),(-25,16)],9,1.3,N,'Tail',m=False)
    h='Head'; s.e((0,40,-9),(5.4,4.3,5.6),B,h,p=2.8); s.cap((0,39.6,-13),(0,38.6,-21.5),3.7,2.6,B,h); s.cap((0,34.6,-10),(0,32.6,-19.5),2.9,1.8,D,h); s.paint((Z<-12)&(Y>40.8),D,[B])
    s.fb((4.6,1.2,7),(0,36,-15.5),'C8243C',g=h); s.fb((2.3,.7,6),(0,35.3,-17),'FF7C93',rot=(6,0,0),g=h)
    for i in range(6):
        for sx in (1,-1): s.fb((.75,2.2 if i%2==0 else 1.5,.85),((2.9-i*.06)*sx,36.5,-21.8+i*1.8),'FFFFFF',g=h); s.fb((.65,1.5,.7),((2.1)*sx,35,-19.8+i*1.8),'FFFFFF',g=h)
    for sx in (1,-1): s.fb((.6,1.4,2.4),(4.75*sx,41,-11.5),N,rot=(18,0,0),g=h); s.fb((1.4,1,4.2),(4.8*sx,42.4,-11.2),D,rot=(18,0,0),g=h)
    s.path([(3.6,43,-7),(6.5,47,-2),(6.6,52.5,0)],[1.7,1.3,.45],'F6EBCB',h,m=True); s.path([(0,44,-9),(0,48.5,-6.5)],[1.5,.45],'F6EBCB',h)
    s.poly([(4,35),(9,31.5),(10,37),(14,38),(11,42),(13.5,46),(8,45),(4,43)],lambda u,w:-5+(np.abs(u)-4)*.55,1.9,N,h); 
    for t in ((9,32),(13.5,38),(13,45.5)): s.cap((4.5,39,-5),(t[0],t[1],-5+(t[0]-4)*.55-.6),1,.5,D,h,m=True)
    s.path([(2.2,37,-21.5),(5.5,34,-24),(7.5,36,-27)],[.65,.6,.35],L,h,m=True)
    # 바다 물결 받침
    s.grp='Base'
    for a in range(0,360,12):
        r=math.radians(a); wob=1+.12*math.sin(r*5); R0=27*wob
    m=((X/33)**2+(Z/17)**2)<1+.1*np.sin(np.arctan2(Z,X)*7); s.put(m&(Y<1.2),'2F8FD6','Base',False)
    for c in ((0,4),(-9,5),(-26,8),(22,9),(7,8)): s.put((np.hypot(X-c[0],Z-c[1])<6.8+.8*np.sin(np.arctan2(Z-c[1],X-c[0])*5))&(Y<2.2),'E9FBFF','Base',False)

@pet('볼케이노 타이탄',7)
def _(s):
    R,D,G,F,H='5B4A4C','3A2E33','5E9B45','*FF6A1A','*FFC23A'
    s.e((0,12,3),(17,7.5,18),D,p=2.8); s.e((0,16.5,3),(18.5,6.5,19.5),R,p=2.6); s.paint((Y>20.5),G)
    for a in range(0,360,30):
        r=math.radians(a); s.cap((16.5*math.cos(r),15.5,3+17.5*math.sin(r)),(19.6*math.cos(r),17.5,3+20.6*math.sin(r)),2.4,1,D)
    # 화산
    for y in range(0,20): s.put((np.hypot(X,Z-5)<11.5-y*.43+.7*np.sin(np.arctan2(Z-5,X)*6))&(np.abs(Y-22.5-y)<.51),R if y%5 else dark(R,.12))
    s.cut_e((0,43,5),(2.5,3.5,2.5)); s.put((np.hypot(X,Z-5)<2.6)&(Y>38)&(Y<41),H)
    for a,l in ((-90,17),(-40,11),(-140,13),(30,14),(150,10),(90,12)):
        q=[]; 
        for k in range(6): t=k/5; r=math.radians(a+math.sin(k*1.9)*7); rr=3+t*(l*.5); q.append((rr*math.cos(r),41.5-t*l*1.05,5+rr*math.sin(r)))
        s.path(q,[1,1.1,.9,1.2],F); s.path(q[:3],[.6,.6],H)
    for x,y,z,k in ((0,46,5,3),(1.8,50,6.4,3.8),(-1.6,54.6,5,4.6)): s.e((x,y,z),(k,k*.72,k),'55505E' if y<48 else '76717F','Orbit')
    for x,z in ((11,-6),(-12,-3),(13,9),(-13,11),(7,18),(-6,19)):
        s.cap((x,21,z),(x,24.5,z),.8,.7,'6B4426'); s.e((x,26.5,z),(2.4,2.6,2.4),'3F8F3C'); s.e((x,28.6,z),(1.5,1.5,1.5),'5DB54C')
    for sx in (1,-1):
        for z,g in ((-10,'LegA' if sx>0 else 'LegB'),(16,'LegB' if sx>0 else 'LegA')):
            s.cap((13*sx,10,z),(15*sx,3,z-1),4.6,4.4,R,g); s.box((15*sx-4.6,0,z-6),(15*sx+4.6,2.4,z+3.4),D,g)
            for k in (-1,0,1): s.fb((1.9,2,2.2),(15*sx+k*3,1,z-6.6),F,g=g)
            s.fb((.9,5,.6),(13.6*sx,6,z-5),F,rot=(0,0,18),g=g)
    h='Head'; s.cap((0,13,-13),(0,16,-20),6.4,5.6,R,h); s.e((0,18,-23.5),(6.8,5.8,6.2),R,h,p=2.9); s.cap((0,16.6,-27),(0,15,-32),4.9,3.8,R,h); s.cap((0,11.6,-24),(0,10.4,-31),4.2,3,D,h); s.fb((7,1.2,7.5),(0,13,-28),F,g=h)
    for i in range(4):
        for sx in (1,-1): s.fb((1.1,2 if i%2 else 2.8,1.1),(3.5*sx,12.8,-33+i*2.1),'F3E6CC',g=h)
    s.fb((2.4,3,2),(0,16.5,-35.6),'F3E6CC',rot=(25,0,0),g=h)
    for sx in (1,-1): s.fb((3,1.5,.7),(3.7*sx,19.2,-29.3),H,rot=(0,-14*sx,16*sx),g=h); s.fb((4,1.5,2.2),(3.8*sx,20.9,-29),D,rot=(0,-14*sx,16*sx),g=h)
    s.path([(4.5,22,-22),(8.5,25.5,-22),(9.5,30.5,-25)],[2,1.5,.5],D,h,m=True); s.cap((9.4,28.5,-24),(9.5,31.5,-25.6),1,.4,F,h,m=True)
    for k in range(3): s.cap((0,23,-25+k*3.4),(0,26.5,-23.4+k*3.4),1.4,.4,F,h)
    s.path([(0,13,20),(0,11,27),(0,13,32)],[3.8,2.6,1],R,'Tail')

@pet('솔라리스',8)
def _(s):
    G,D,L,N,F='F2A71B','A8550F','FFF3C4','*FFD84A','*FF7A1F'
    c0=np.array([0,25,0.])
    s.e(c0,(9.6,9.6,9.6),N,'Sun',p=2); s.paint_e((3.5,29,-8),(4.4,3,4),'*FFF2B4'); s.paint_e((-5,23,-7),(3.6,2,4),F); s.paint_e((5.5,20,-5),(3.4,1.6,4),F); s.paint_e((-3,31.5,-6),(3,1.2,4),F)
    for k in range(18):
        a=k*2*math.pi/18; big=k%2==0; d=np.array([math.cos(a),math.sin(a),0]); s.cap(c0+d*13+[0,0,9],c0+d*(22 if big else 17.5)+[0,0,9],2 if big else 1.3,.4,N if big else F,'Rays')
    for k in range(40):
        a=k*2*math.pi/40; s.fb((2.5,.9,.9),(c0[0]+12.6*math.cos(a),c0[1]+12.6*math.sin(a),8.6),L,rot=(0,0,math.degrees(a)+90),g='Rays')
    pts=[]
    for i in range(33):
        th=math.radians(-118+i*9.2); R0=13.6; pts.append((R0*math.sin(th),25-10.5*math.cos(th)+ (0 if i else -1),0-R0*math.cos(th)))
    pts=[(-9,33,11),(-13,31,8)]+pts[1:]+[(3,42,10),(0,45,3),(0,45,-4)]
    q,rr=s.path(pts,[.5,1.2,1.8,2.3,2.7,3,3.2,3.3,3.3,3.2,3],G,n=3)
    for i in range(3,len(q)-3):
        o=q[i]-c0; o=o/np.linalg.norm(o); 
        s.e(tuple(q[i]-o*rr[i]*.62),(rr[i]*.72,rr[i]*.6,rr[i]*.72),L if i%2 else light(G,.45))
        if i%3==0: s.cap(q[i]+o*rr[i]*.8,q[i]+o*rr[i]*2,rr[i]*.5,.4,F)
    for i,sx in ((12,-1),(24,1)):
        b=q[i]; 
        for k in (-1,0,1): s.cap(b+np.array([k*.6,-1.5,-1.5]),b+np.array([k*2.2,-5,-3.4]),1,.5,L); s.fb((.8,1.7,.8),tuple(b+np.array([k*2.4,-6.2,-3.9])),D)
    h='Head'; H=np.array([0,45.5,-9]); w=lambda *p:tuple(H+np.array(p,float))
    s.e(w(0,0,0),(5.2,4.4,5),G,h,p=2.8); s.cap(w(0,-.6,-4),w(0,-1.4,-10.4),3.6,2.7,G,h); s.e(w(0,.7,-10.4),(2.9,1.6,1.9),G,h); s.cap(w(0,-5,-2),w(0,-6.8,-9),2.6,1.8,L,h); s.fb((4.6,1.1,6.4),w(0,-4.1,-6.4),F,g=h)
    for i in range(5):
        for sx in (1,-1): s.fb((.8,2.3 if i%2==0 else 1.5,.9),w(2.9*sx,-4,-11.3+i*1.8),'FFFFFF',g=h)
    for sx in (1,-1): s.fb((2.8,1.4,.6),w(3*sx,1.3,-5),'*FFFFFF',rot=(0,-20*sx,16*sx),g=h); s.fb((3.7,1.2,2),w(3.1*sx,2.7,-4.6),D,rot=(0,-20*sx,16*sx),g=h); s.fb((1,1,.5),w(1.2*sx,1,-12.1),D,g=h)
    s.path([w(3,3.4,1),w(6,8,4),w(6.6,14.5,5)],[1.6,1.3,.5],L,h,m=True); s.cap(w(6,8.6,4),w(10,11.5,3),1,.45,L,h,m=True); s.cap(w(6.5,12,4.8),w(9.6,16,4.5),.9,.4,L,h,m=True)
    for k in range(9):
        a=-50+k*35; r=math.radians(a); s.cap(w(4.4*math.cos(r),4.2*math.sin(r),3.4),w(9*math.cos(r),8.6*math.sin(r),7),1.8,.45,F if k%2 else N,h)
    s.path([w(2.8,-1,-11),w(8,-4,-14),w(12.5,0,-14.5)],[.75,.65,.35],L,h,m=True); s.path([w(0,-7.6,-8),w(0,-11,-7.4),w(0,-13.6,-9)],[1.5,1.1,.4],N,h)
    membwing(s,7,36,12,23,D,F,up=40,fingers=5,sweep=.16,claw=L,th=1.25)
    s.grp='Base'
    for cx,cz,r in ((0,2,9),(-9,3,7),(9,3,7),(-15,5,4.6),(15,5,4.6),(-5,-5,6),(5,-5,6)): s.e((cx,2.6,cz),(r,3.1,r*.75),'FFFFFF','Base')
    s.paint((Y<1.6)&(s.g==s.gi('Base')),'FFE3A8')

@pet('아틀라스',8)
def _(s):
    R,D,L,G,N='C9B79C','8F7F68','E6D8BF','E8B23A','*FFC94A'
    # 지구
    c=np.array([0,47,0.]); s.e(c,(13,13,13),'2C7FD0','Orbit',p=2); g=s.g==s.gi('Orbit')
    rng=np.random.default_rng(11)
    for (a,b,r1,r2) in ((-.6,.5,6,4.4),(-.2,-.5,4,5),(.9,.35,6.5,5),(1.1,-.4,3.5,3),(2.4,.3,6,5),(3.6,-.1,5,6),(4.6,.45,5,4),(.3,1,4,3)):
        d=np.array([math.sin(a)*math.cos(b),math.sin(b),-math.cos(a)*math.cos(b)])*13; s.paint_e(tuple(c+d),(r1,r2,r1),'4FB84C')
    s.paint(g&(Y>57.2),'FFFFFF'); s.paint(g&(Y<36.3),'FFFFFF')
    for k,(a,y) in enumerate(((.3,52),(1.9,45),(3.3,50),(4.6,43),(5.5,47))):
        q=c+np.array([math.sin(a)*14.6,y-47,-math.cos(a)*14.6]); s.e(tuple(q),(4,1.1,2.6),'FFFFFF','Orbit')
    # 몸
    s.e((0,24,1),(9,7,5.2),R,p=2.8); s.e((0,16.5,1),(6,5,4),R); 
    s.e((4,25.6,-3.6),(3.9,3,1.7),L,m=True); 
    for y in (20.6,18,15.6): s.e((1.8,y,-3),(1.6,1.1,1),L,m=True)
    s.fb((2.6,2.6,.8),(0,23.4,-4.9),N,rot=(0,0,45))
    for a,b in (((3,21),(7,17)),((-4,27),(-8,23)),((-2,18),(-5,13))): pass
    # 천 / 벨트
    s.box((-6.4,11.4,-3.8),(6.4,13.4,5.6),G); s.poly([(-5.8,12),(5.8,12),(4.4,3.5),(-4.4,3.5)],-2.8,1.6,'B8323C',m=False); s.box((-6,6,2),(6,12,4.6),'B8323C'); s.fb((2.8,2.8,1),(0,12.4,-4.3),N,rot=(0,0,45))
    # 한쪽 무릎 꿇기
    s.cap((3.4,12,0),(6,11,-7.6),3.4,3,R,'LegA'); s.cap((6,11,-7.6),(6,2,-7),2.8,2.3,R,'LegA'); s.box((3,0,-11.6),(9,2.3,-4.6),D,'LegA'); s.e((6,11.4,-9),(2.6,2.4,1.8),G,'LegA')
    s.cap((-3.4,12,1),(-6.4,3.4,0),3.4,3,R,'LegB'); s.cap((-6.4,2.8,0),(-6.4,2.4,10),2.8,2.2,R,'LegB'); s.e((-6.4,3,-2.4),(2.6,2.4,1.6),G,'LegB')
    # 팔로 지구를 받침
    s.e((10.4,28.5,.6),(4.3,4,4),R,m=True); s.e((11,31,.6),(4.4,1.9,4.2),G,m=True)
    s.cap((11.2,28,.4),(17.5,33.5,-1),3.1,2.8,R,m=True); s.cap((17.5,33.5,-1),(13.4,42,-3.4),2.7,2.3,R,m=True); s.cap((16.8,35.5,-1.6),(14.8,39.5,-2.8),3.05,2.8,G,m=True); s.e((12.2,43.8,-4),(2.9,2.7,3.3),L,m=True)
    # 머리
    h='Head'; s.cap((0,28,-2),(0,31,-4),2.8,2.6,R,h); s.e((0,32,-5.6),(3.4,3.5,3.3),R,h,p=3); s.e((0,28.6,-7.6),(3.2,3.4,1.8),'F4EFE2',h); s.cap((0,27,-8),(0,23.5,-8),2.2,.6,'F4EFE2',h); s.e((0,34.4,-4.6),(3.8,2,3.4),'F4EFE2',h)
    s.eye(1.6,32.2,1.3,1.5,'fierce',N,'Head'); s.fb((1,1.7,.9),(0,31,-9),L,g=h); s.box((-3.9,33.4,-8.8),(3.9,34.4,-2),G,h)
    for k in range(-2,3): s.fb((.9,2.2-abs(k)*.3,.7),(k*1.5,35,-9+abs(k)*.5),N,g=h)
    # 바위 받침 + 금 균열
    s.grp='Base'; s.put(((X/17)**2+((Z-.5)/15)**2<1)&(Y<1.01)&(s.c==0),D,'Base')
    # 행성 고리
    for k in range(28):
        a=k*2*math.pi/28; s.fb((3.1,.5,1.5),(20*math.cos(a),47+5.5*math.cos(a+.6),20*math.sin(a)),N if k%2 else '*FFF2B0',rot=(0,-math.degrees(a)-90,0),g='Ring1')

def run(i):
    n,r,f=PETS[i]; s=S(); f(s); p=s.merge(); return dict(name=n,rarity=r,parts=to_json(p))
if __name__=='__main__':
    from multiprocessing import Pool
    sel=sys.argv[1:]; ids=[i for i,p in enumerate(PETS) if not sel or p[0] in sel]
    with Pool(4) as pool: out=pool.map(run,ids,chunksize=1)
    for o in out: print(o['name'],len(o['parts']))
    json.dump(out,open('../../out/pets2.json','w'))
