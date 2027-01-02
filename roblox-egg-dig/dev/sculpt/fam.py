"""펫 종류별 조립 함수. 색: c 몸 / c2 밝은 부분 / c3 진한 부분 / g 빛나는 색"""
from kit import *
W_='FFFFFF'; BK='15131F'; BONE='EFE6D0'; GOLD='F2AE1E'
def q3(k,*a): return tuple(v*k for v in a)
# ------------------------------------------------------------ 얼굴
def ears(s,t,H,w,h,d,c,c2,c3,k=1):
    x,y,z=H
    for sx in (1,-1):
        X=x+w/2*sx; T=y+h/2
        if t=='flop': s.fr((X+.1*sx,T-.5*k,z+.1),(.8*k,1.3*k),(.7*k,2*k),2.9*k,c3,r=(180,0,-9*sx)); s.b((1*k,.6*k,1.5*k),(X-.1*sx,T-.35*k,z+.1),c3)
        elif t=='cat': s.fr((X-.75*k*sx,T-.25*k,z),(1.4*k,.8*k),(.25*k,.3*k),1.6*k,c,off=(.3*k*sx,0)); s.blade((X-.72*k*sx,T-.05*k,z-.42*k),(X-.5*k*sx,T+1*k,z-.3*k),.8*k,.12,c2,stud=False)
        elif t=='fox': s.spike((X-.75*k*sx,T-.3*k,z+.1),(X-.25*k*sx,T+2.5*k,z+.3),1.6*k,c,d=.9*k,stud=True); s.blade((X-.72*k*sx,T,z-.36*k),(X-.35*k*sx,T+1.7*k,z-.1),.8*k,.14,c2,stud=False); s.blade((X-.4*k*sx,T+1.5*k,z+.15),(X-.25*k*sx,T+2.55*k,z+.3),.66*k,.5*k,c3,stud=False)
        elif t=='round': s.cb((1.5*k,1.4*k,.7*k),(X-.35*k*sx,T+.25*k,z+.2),c,(.4*k,.4*k,0)); s.b((.8*k,.7*k,.12),(X-.35*k*sx,T+.25*k,z-.18*k),c2,stud=False)
        elif t=='mouse': s.cb((2.3*k,2.3*k,.5*k),(X+.35*k*sx,T+.55*k,z+.3),c,(.65*k,.65*k,0)); s.cb((1.5*k,1.5*k,.14),(X+.35*k*sx,T+.55*k,z),c2,(.4*k,.4*k,0),stud=False)
        elif t=='bunny': s.cb((1*k,3.4*k,.6*k),(X-.85*k*sx,T+1.5*k,z+.3),c,(.25*k,.5*k,0),r=(6,0,-9*sx)); s.b((.5*k,2.2*k,.12),(X-.85*k*sx,T+1.4*k,z-.08),c2,r=(6,0,-9*sx),stud=False)
        elif t=='long': s.fr((X-.1*sx,T-.65*k,z+.3),(.9*k,.45*k),(.3*k,.3*k),2*k,c,r=(0,0,-72*sx)); s.b((1*k,.4*k,.12),(X+.75*k*sx,T-.55*k,z),c2,r=(0,0,14*sx),stud=False)
        elif t=='big': s.fr((X+.1*sx,y-.9*k,z+.7),(1.2*k,.4*k),(3*k,.5*k),1.7*k,c,r=(0,-20*sx,0),off=(.75*k*sx,0)); s.fr((X+.1*sx,y+.8*k,z+.7),(3*k,.5*k),(2.2*k,.4*k),1.3*k,c,r=(0,-20*sx,0),off=(-.3*k*sx,0)); s.b((1.7*k,1.9*k,.14),(X+1.2*k*sx,y+.5*k,z+.75),c2,r=(0,-20*sx,0),stud=False)
        elif t=='pig': s.fr((X-.7*k*sx,T-.1*k,z-.2),(1.2*k,.4*k),(.4*k,.3*k),1.1*k,c,r=(28,0,-10*sx)); 
        elif t=='spike': s.spike((X-.5*k*sx,T-.4*k,z),(X+.7*k*sx,T+2.1*k,z+1.3*k),1.2*k,c,d=.8*k); s.spike((X-.1*sx,T-1.2*k,z+.2),(X+1.5*k*sx,T-.3*k,z+1.6*k),1*k,c3)
        elif t=='fin': s.quad((X-.1*sx,y-1*k,z),(X+1.9*k*sx,y+.1*k,z+1.1*k),(X+1.6*k*sx,y+2.3*k,z+1.3*k),(X-.1*sx,y+1.1*k,z),.25,c2,stud=False)
def horns(s,t,H,w,h,d,hc,k=1,g=None):
    x,y,z=H; T=y+h/2; F=z-d/2
    if t=='uni': s.spike((x,T-.2,F+.7*k),(x,T+2.6*k,F-.3*k),.9*k,hc); s.b((1*k,.35*k,1*k),(x,T+.45*k,F+.55*k),lt(hc.strip('*'),.3),r=(20,0,0),stud=False); return
    if t=='rhino': s.spike((x,y+.1,F-1.5*k),(x,y+3.1*k,F-2.5*k),1.3*k,hc); s.spike((x,y+.7*k,F-.1*k),(x,y+2.1*k,F-.6*k),.9*k,hc); return
    for sx in (1,-1):
        X=x+w/2*sx
        if t=='bull': s.b((1.5*k,.9*k,.9*k),(X+.4*k*sx,T-.5*k,z),hc,stud=False); s.spike((X+1*k*sx,T-.6*k,z),(X+1.7*k*sx,T+2.2*k,z-.7*k),1*k,hc)
        elif t=='small': s.spike((X-.6*k*sx,T-.1,z),(X-.4*k*sx,T+1.1*k,z),.6*k,hc)
        elif t=='goat': s.chain([(X-.6*k*sx,T-.2,z),(X-.3*k*sx,T+1.5*k,z+.7*k),(X+.1*k*sx,T+1.9*k,z+2.2*k)],[.8*k,.6*k],hc,3,tip=1*k,stud=False)
        elif t=='ram': s.chain([(X-.3*sx,T-.2,z),(X+.8*k*sx,T+.3*k,z+1*k),(X+1.3*k*sx,T-1.3*k,z+1.5*k),(X+1.4*k*sx,T-2.3*k,z+.2*k),(X+1.5*k*sx,T-1.6*k,z-1*k)],[1.2*k,1.1*k,.9*k,.7*k],hc,6,tip=.8*k,stud=False)
        elif t=='antler':
            a=s.chain([(X-.6*k*sx,T-.2,z),(X+.3*k*sx,T+1.9*k,z+.4*k),(X+1.1*k*sx,T+3.9*k,z)],[.55*k,.45*k],hc,3,tip=1*k,stud=False)[0]
            for i,(ux,uy,uz) in ((1,(1.5,.7,-.3)),(2,(1.6,1.1,.3)),(1,(-.4,1.6,-.8))): s.spike(a[i],a[i]+V(ux*sx,uy,uz)*k,.45*k,hc)
        elif t=='devil': s.chain([(X-.5*k*sx,T-.3,z),(X+.5*k*sx,T+1*k,z-.2),(X+.5*k*sx,T+2.3*k,z-.5*k)],[1*k,.8*k],hc,2,tip=1.5*k,stud=False)
        elif t=='dragon': s.chain([(X-.5*k*sx,T-.3,z+.5*k),(X+.5*k*sx,T+1.1*k,z+2*k),(X+.6*k*sx,T+2.6*k,z+2.9*k)],[1.1*k,.9*k,.7*k],hc,3,tip=1.9*k,stud=False); s.spike((X-.1*sx,y,z+.6*k),(X+1.8*k*sx,y+.8*k,z+2.3*k),.9*k,hc)
        elif t=='crystal': 
            for (ux,uy,uz),wd in (((.3,3.2,.5),1),((1.3,2,.9),.8),((-.5,2,.9),.7)): s.spike((X-.5*k*sx,T-.3,z+.3),(X+(-.5+ux)*k*sx,T+uy*k,z+uz*k),wd*k,hc)
        elif t=='tri': s.spike((X-.5*k*sx,T-.3*k,F+.6*k),(X+.1*k*sx,T+1.8*k,F-3.2*k),1*k,hc)
        elif t=='blade': s.blade((X-.4*k*sx,T-.4*k,z),(X+1.4*k*sx,T+3.2*k,z+1*k),1.3*k,.5*k,hc,stud=False); s.blade((X-.1*sx,y,z+.2),(X+2*k*sx,y+1.5*k,z+1.2*k),1.1*k,.45*k,hc,stud=False)
def crown(s,c,w,k=1,col=GOLD,gem='*FF4A6A'):
    x,y,z=c; s.b((w,.7*k,w),(x,y+.35*k,z),col,stud=False)
    for i in range(8):
        a=i*math.pi/4; X,Z=(math.sin(a),-math.cos(a)); m=max(abs(X),abs(Z)); s.spike((x+X/m*w*.44,y+.5*k,z+Z/m*w*.44),(x+X/m*w*.56,y+(1.9 if i%2==0 else 1.4)*k,z+Z/m*w*.56),w*.3,col)
    s.dia((x,y+.45*k,z-w/2-.06),.6*k,.8*k,.2,gem)
def face(s,H,w,h,d,c,c2,c3,mz=(1.9,1.3,1.3),mzc=None,nose='dog',eye='cute',g='*FFC928',ear=None,horn=None,hc=BONE,teeth=None,k=1,lid=None,mark=None,cb_=(.6,.7,.35),my=-.62,iris=None,tongue=False,eyew=1.0):
    x,y,z=H; F=z-d/2; mzc=mzc or c2
    s.cb((w,h,d),H,c,tuple(v*k for v in cb_))
    mw,mh,md=mz; M=V(x,y+my*k,F-md/2+.15)
    if nose not in ('beak','bill','none'):
        s.cb((mw,mh,md),M,mzc,(.25*k,.3*k,.18*k))
        if nose=='dog': s.cb((mw*.42,mh*.45,.45*k),M+V(0,mh*.3,-md/2),BK,(.12*k,.12*k,0),stud=False); s.b((.14*k,mh*.45,.1),M+V(0,-mh*.15,-md/2-.02),BK,stud=False)
        elif nose=='cat': s.b((mw*.3,mh*.24,.25),M+V(0,mh*.25,-md/2),'F08098',stud=False); s.b((.14*k,mh*.3,.1),M+V(0,-mh*.02,-md/2-.02),BK,stud=False); [s.b((1.4*k,.1,.1),M+V(sx*(mw/2+.3*k),.1+j*.3,-md/2+.2),W_,r=(0,0,sx*(j*14)),stud=False) for sx in (1,-1) for j in (0,-1)]
        elif nose in('pig','cow'): [s.b((mw*.15,mh*.32,.12),M+V(sx*mw*.22,mh*.08,-md/2-.02),dk(mzc,.55),stud=False) for sx in (1,-1)]
        elif nose=='croc': [s.b((.4*k,.35*k,.5*k),M+V(sx*mw*.25,mh/2+.05,-md/2+.5),c3,stud=False) for sx in (1,-1)]
    elif nose=='beak': bc=mzc; s.fr((x,y+my*k,F+.1),(mw,mh),(mw*.35,mh*.4),md,bc,r=(-90,0,0),off=(0,mh*.18))
    elif nose=='bill': s.fr((x,y+my*k,F+.1),(mw,mh*.6),(mw*.85,mh*.5),md,mzc,r=(-90,0,0)); s.b((mw*.85,mh*.28,md*.75),(x,y+my*k-mh*.45,F-md*.35),dk(mzc,.15))
    if tongue: s.b((mw*.45,.25*k,mw*.4),M+V(0,-mh*.5-.08,-md*.3),'FF7C93',stud=False)
    if teeth=='fang': [s.tooth(M+V(sx*mw*.3,-mh*.35,-md/2-.05),M+V(sx*mw*.3,-mh*.35-.95*k,-md/2-.1),.45*k) for sx in (1,-1)]
    elif teeth=='sharp':
        n=5; [s.tooth(M+V((i-2)*mw*.2,-mh*.42,-md/2+.05),M+V((i-2)*mw*.2,-mh*.42-(.6 if i%2 else .9)*k,-md/2-.05),.42*k) for i in range(n)]
    elif teeth=='tusk': [s.spike(M+V(sx*mw*.42,-mh*.3,-md*.25),M+V(sx*mw*.62,mh*.55,-md*.75),.5*k,BONE) for sx in (1,-1)]
    elif teeth=='saber': [s.spike(M+V(sx*mw*.3,-mh*.25,-md*.4),M+V(sx*mw*.34,-mh*.3-2.3*k,-md*.25),.62*k,W_) for sx in (1,-1)]
    for sx in (1,-1):
        ex=w*.29*sx; ey=y+h*.13
        if eye in('cute','white'): s.eye((x+ex,ey,F-.04),eyew*k,1.25*eyew*k,white=eye=='white',iris=iris)
        elif eye=='angry': s.eye((x+ex,ey,F-.04),eyew*k,1.05*eyew*k,iris=iris); s.b((1.35*k,.42*k,.5*k),(x+ex,ey+.68*k,F-.08),lid or c3,r=(0,0,18*sx),stud=False)
        elif eye=='glow': s.glare((x+ex,ey,F-.06),1.35*k,.75*k,g,sx,lid=lid or dk(c,.3))
        elif eye=='pop': 
            s.cb((1.5*k,1.5*k,1.3*k),(x+ex*1.1,y+h/2+.4*k,z-d*.2),c,(.3*k,.3*k,0)); s.b((1.1*k,1.1*k,.12),(x+ex*1.1,y+h/2+.45*k,z-d*.2-.68*k),W_,stud=False); s.b((.7*k,.8*k,.16),(x+ex*1.05,y+h/2+.42*k,z-d*.2-.7*k),BK,stud=False); s.b((.28*k,.28*k,.2),(x+ex*1.05+.14*k,y+h/2+.64*k,z-d*.2-.72*k),W_,stud=False)
        elif eye=='side': s.glare((x+w/2*sx+.05*sx,ey,F+d*.35),1.4*k,.8*k,g,sx,R=rot(0,-90*sx,0),lid=None,tilt=14); s.b((.4*k,.5*k,2*k),(x+w/2*sx,ey+.65*k,F+d*.35),lid or c3,r=(-14,0,0),stud=False)
    if mark=='stripe': s.b((w*.24,h*.62,.16),(x,y+h*.2,F-.03),c2)
    elif mark=='mask': s.b((w*.9,h*.38,.12),(x,y+h*.13,F),c3)
    elif mark=='patch': s.b((w*.42,h*.5,.12),(x+w*.27,y+h*.17,F),c3)
    elif mark=='gem': s.dia((x,y+h*.42,F-.1),.9*k,1.5*k,.3,g)
    elif mark=='tiger': [s.b((.9*k,.24*k,d*.6),(x+sx*w*.34,y+h/2+.02,z-.1),c3,r=(0,sx*16,0),stud=False) for sx in (1,-1)]; s.b((.3*k,.1,d*.6),(x,y+h/2+.04,z-.2),c3,stud=False); [s.b((.14,.3*k,.9*k),(x+sx*w/2,y-.1+j*.7*k,z),c3,stud=False) for sx in (1,-1) for j in (0,1)]
    if ear: ears(s,ear,H,w,h,d,c,c2,c3,k)
    if horn: horns(s,horn,H,w,h,d,hc,k)
# ------------------------------------------------------------ 꼬리
def tail(s,t,p,c,c2,c3,k=1,g='*FF8A2A'):
    s.grp('Tail',p); x,y,z=p; P=lambda a,b,d:(x+a*k,y+b*k,z+d*k)
    if t=='up': s.chain([P(0,-.2,-.2),P(0,1.2,.8),P(0,2.5,.6)],[.75*k,.6*k],c,3,tip=.7*k); s.b((.7*k,.8*k,.7*k),P(0,2.5,.6),c2)
    elif t=='thin': s.chain([P(0,-.2,-.2),P(0,.2,1.5),P(0,1.9,2.5)],[.5*k,.42*k],c,4); s.b((.75*k,1.1*k,.75*k),P(0,2.4,2.55),c3)
    elif t=='curl': s.chain([P(0,0,-.2),P(.5,.6,.5),P(0,1.2,.7),P(-.4,.7,.9)],[.4*k],c3,4,stud=False)
    elif t=='puff': s.cb((1.4*k,1.3*k,1.2*k),P(0,.1,.3),c2,(.35*k,.35*k,.3*k))
    elif t=='fluff': s.chain([P(0,-.2,-.3),P(0,.3,1.2)],[1*k,1.3*k],c,2); s.fr(P(0,.3,1),(1.4*k,1.4*k),(2*k,2*k),1.7*k,c,r=(52,0,0)); s.fr(P(0,1.35,2.35),(2*k,2*k),(.2*k,.2*k),2.2*k,c2,r=(38,0,0))
    elif t=='ring': [s.b(((1.3-.05*i)*k,(1.3-.05*i)*k,.85*k),P(0,i*.35,.1+i*.7),c if i%2==0 else c3,r=(-26,0,0)) for i in range(5)]
    elif t in('lizard','spikelizard','club','blade'):
        q,r=s.chain([P(0,-.4,-.6),P(0,-1,2),P(.5,-1.5,4.4),P(1.4,-1.4,6.4)],[2.3*k,1.6*k,.9*k],c,5,hint=(0,1,0),tip=1.2*k if t!='club' else None)
        if t=='spikelizard': [s.spike((q[i]+q[i+1])/2+V(0,r[i]*.35,0),(q[i]+q[i+1])/2+V(0,r[i]*.45+1*k,.6*k),.8*k,c3) for i in range(5)]
        if t=='club': s.cb((2.4*k,1.8*k,2.2*k),q[-1],c3,(.5*k,.5*k,.4*k)); [s.spike(q[-1]+V(sx*.9*k,0,0),q[-1]+V(sx*2.1*k,.3*k,.2*k),1*k,c2) for sx in (1,-1)]
        if t=='blade': s.blade(q[-1]-unit(q[-1]-q[-2])*.5,q[-1]+unit(q[-1]-q[-2])*3.6*k,2.4*k,.6*k,g,n=(0,1,0),mid=.35,stud=False)
    elif t=='flame':
        s.chain([P(0,-.2,-.3),P(0,1.2,1.5),P(0,2.8,1.7)],[1*k,.8*k],c,3)
        for a,w,cc in (((0,6.4,1.4),1.8,g),((1.3,5,2.2),1.1,'*FFC23A'),((-1.3,4.8,2),1.1,'*FFC23A')): s.blade(P(0,2.5,1.7),P(*a),w*k,.6*k,cc,mid=.35,stud=False)
    elif t=='nine':
        for i in range(9):
            a=(i-4)*.27; d=V(math.sin(a)*1.25,1.05-abs(a)*.35,.85+(i%2)*.25); d=unit(d)*(1+(i%2)*.1); b=V(x,y,z); s.chain([b,b+d*2.3*k,b+d*4.3*k+V(0,.5*k,0)],[.7*k,1.25*k],c,3,tip=None); e=b+d*4.5*k+V(0,.5*k,0); s.spike(e,e+d*2.3*k+V(0,.5*k,0),1.3*k,c2 if c2[0]!='*' else c2)
    elif t=='feather': [s.blade(P(i*.25,0,-.2),P(i*1.1,-.3-abs(i)*.1,3.4-abs(i)*.4),.9*k,.25*k,c if i%2 else c3,n=(0,1,0),mid=.6) for i in (-2,-1,0,1,2)]
    elif t=='mane': s.fr(P(0,.3,-.2),(1*k,.8*k),(1.5*k,1.2*k),1.6*k,c2,r=(125,0,0)); s.fr(P(0,-.5,1.1),(1.5*k,1.2*k),(.5*k,.4*k),2.6*k,c2,r=(168,0,0))
    elif t=='fan':
        for i in range(-5,6): a=math.radians(i*15); d=V(math.sin(a),math.cos(a),.3); b=V(x,y,z); s.blade(b,b+d*7*k,1.7*k,.3*k,c if i%2 else c3,mid=.8); s.dia(b+d*5.3*k+V(0,0,-.25),.95*k,1.9*k,.3,g,up=d); s.dia(b+d*3*k+V(0,0,-.2),.6*k,1.2*k,.25,g,up=d)
# ------------------------------------------------------------ 등
def back(s,t,y,z0,z1,w,c,c2,c3,g='*FF8A2A',k=1):
    n=5; Z=lambda i,n=n:z0+(z1-z0)*i/(n-1)
    if t=='spikes': [s.spike((0,y-.3,Z(i)),(0,y+(1.5-abs(i-1.5)*.15)*k,Z(i)+.8*k),1.1*k,c3,d=1.4*k) for i in range(n)]
    elif t=='quills': [s.spike((j*w*.25,y-.3-abs(j)*.25,Z(i,6)),(j*w*.42,y+1.5*k-abs(j)*.3,Z(i,6)+1.1*k),.75*k,c3 if (i+j)%2 else c2) for i in range(6) for j in (-1.5,-.5,.5,1.5)]
    elif t=='plates':
        for i in range(6):
            h=(2.6-abs(i-2.3)*.45)*k; zz=Z(i,6); xx=.45*k*(1 if i%2 else -1); s.fr((xx,y-.3,zz),(.5*k,1.1*k),(.45*k,1.7*k),h*.45,c3); s.fr((xx,y-.3+h*.45,zz),(.45*k,1.7*k),(.2*k,0),h*.65,c3)
    elif t=='hump': s.fr((0,y-.3,(z0+z1)/2),(w*.8,(z1-z0)*.75),(w*.4,(z1-z0)*.3),2*k,c)
    elif t=='crystal': [s.spike((a*w*.4,y-.4,z0+(z1-z0)*b),(a*w*.75,y+h*k,z0+(z1-z0)*b+.4),wd*k,g if i%2==0 else c2,d=wd*k) for i,(a,b,h,wd) in enumerate(((0,.2,2.6,1.2),(.5,.4,2.1,1),(-.5,.35,2.3,1),(.1,.65,3,1.3),(-.55,.8,1.7,.9),(.55,.85,1.6,.9)))]
    elif t=='flame':
        for i in range(5):
            zz=Z(i); h=(3.4-.35*i)*k; s.blade((0,y-.4,zz),(0,y+h,zz+1.5*k),1.7*k,.6*k,g,n=(1,0,0),mid=.3,stud=False); [s.blade((sx*.45*k,y-.4,zz+.4),(sx*.9*k,y+h*.66,zz+1.5*k),1.1*k,.4*k,'*FFC23A',n=(1,0,0),mid=.3,stud=False) for sx in (1,-1)]
    elif t=='fin': s.quad((0,y-.3,z0+(z1-z0)*.3),(0,y-.3,z0+(z1-z0)*.75),(0,y+2.4*k,z0+(z1-z0)*.95),(0,y+2.6*k,z0+(z1-z0)*.75),.5*k,c3)
    elif t=='sail':
        n=7; pts=[(Z(i,n),y+(3.8-((i-3)**2)*.3)*k) for i in range(n)]
        for (a,b),(a2,b2) in zip(pts,pts[1:]): s.quad((0,y-.4,a),(0,y-.4,a2),(0,b2,a2),(0,b,a),.3*k,c2)
        [s.b((.5*k,b-y+.4,.3*k),(0,(b+y-.4)/2,a),c3,stud=False) for a,b in pts]
    elif t=='mane': [s.fr((0,y-.3,Z(i)),(.9*k,1.4*k),(.4*k,.5*k),1.3*k,c2,r=(-20,0,0)) for i in range(4)]
    elif t=='saddle': s.b((w+.25,1.6,2.4),(0,y-.7,(z0+z1)/2),c3); s.b((w+.35,.4,2.7),(0,y-1.5,(z0+z1)/2),GOLD,stud=False); s.cb((w*.7,.8,1.8),(0,y+.2,(z0+z1)/2),c3,(.3,.3,.3))
    elif t=='wool': [s.cb((w*.52,1.5,1.9),(sx*w*.25,y-.1,Z(i,3)),c,(.4,.45,.4)) for sx in (1,-1) for i in range(3)]
    elif t=='volcano': 
        zc=(z0+z1)/2; s.fr((0,y-.3,zc),(w*.95,w*.95),(w*.45,w*.45),3*k,c3); s.b((w*.4,.5,w*.4),(0,y+2.7*k,zc),g,stud=False); [s.blade((math.sin(a)*w*.24,y+2.7*k,zc-math.cos(a)*w*.24),(math.sin(a)*w*.46,y+.1,zc-math.cos(a)*w*.46),.8*k,.35,g,n=(math.sin(a),.4,-math.cos(a)),mid=.5,stud=False) for a in (0,1.57,3.14,4.71,.8)]
# ------------------------------------------------------------ 네발동물
def quad(s,c,c2,c3,W=3.4,H=3.2,L=5,leg=2,lw=1.3,claw=None,hoof=None,foot=None,neck=0,hw=4.2,hh=3.5,hd=3.3,tl='up',bk=None,belly=True,pat=None,armor=None,g='*FF8A2A',wing=None,wk=1,hx=0,heads=1,chest=None,mane=None,hump=None,hz=0,tk=1,**f):
    zc=L*.24; yb=leg+H/2; T=leg+H
    z1,z2=zc-L*.34,zc+L*.34; x=W/2-lw*.42
    for sx in (1,-1):
        for z,gn in ((z1,'LegA' if sx>0 else 'LegB'),(z2,'LegB' if sx>0 else 'LegA')):
            s.grp(gn,(0,leg,zc)); s.fr((x*sx,.45,z),(lw*.82,lw*.9),(lw*1.08,lw*1.3),leg+.5,c)
            fc=foot or c2
            if hoof: s.fr((x*sx,0,z),(lw*1.05,lw*1.15),(lw*.9,lw*.95),.75,hoof)
            else: s.paw((x*sx,0,z-.15),(lw*1.1,.45+lw*.25,lw*1.35),fc,claw,3,.45+lw*.2,.08)
            if armor: s.fr((x*sx,leg*.35,z),(lw*.98,lw*1.05),(lw*1.25,lw*1.4),leg*.42,armor,stud=False); s.dia((x*sx,leg*.6,z-lw*.66),.5*lw,1*lw,.2,g)
    s.grp('Body'); cx=min(.8,W*.18); s.cb((W,H,L),(0,yb,zc),c,(cx,cx,cx*.8))
    if belly: s.fr((0,leg-.05,zc-L/2+.1),(W*.55,.4),(W*.74,.4),H*.72,chest or c2,off=(0,-.12)); 
    if pat=='stripe': [s.b((W+.12,H*.62,.5),(0,yb+H*.14,zc-L*.28+i*L*.19),c3) for i in range(4)]
    elif pat=='spot': [s.b((.12,.9,.9),(sx*W/2,yb+a,zc+b*L),c3) for sx in (1,-1) for a,b in ((.5,-.28),(-.4,-.06),(.6,.12),(-.2,.3))]; [s.b((.9,.12,.9),(a*W,T,zc+b*L),c3) for a,b in ((.15,-.25),(-.18,.02),(.12,.28))]
    elif pat=='patch': s.cb((W+.14,H*.6,L*.42),(0,yb+H*.24,zc+L*.16),c3,(cx,cx,.2),bot=False); 
    elif pat=='cow': s.b((W*.55,H*.55,L*.3),(W*.25,yb+H*.25,zc-L*.16),c3); s.b((W*.5,H*.5,L*.28),(-W*.28,yb+H*.1,zc+L*.25),c3)
    elif pat=='glow': [s.blade((sx*(W/2+.02),yb-H*.3,zc+(i-1)*L*.24),(sx*(W/2+.02),yb+H*.35,zc+(i-1)*L*.24+.8),.55,.16,g,n=(sx,0,0),mid=.5,stud=False) for sx in (1,-1) for i in range(3)]
    elif pat=='star': [s.dia((sx*(W/2+.04),yb+a,zc+b*L),.9,1.5,.18,g,n=(sx,0,0)) for sx in (1,-1) for a,b in ((.5,-.25),(-.3,.02),(.6,.25))]
    elif pat=='plate': [s.cb((W+.3,H*.5,L*.24),(0,T-H*.2,zc-L*.3+i*L*.27),c3,(cx,cx*.8,.15),bot=False) for i in range(3)]
    elif pat=='scale': [s.b((W*.8-j*.02,.4,L*.9),(0,leg+.1+j*.02,zc),c2) for j in (0,)]
    if armor: s.cb((W+.45,H*.62,L*.36),(0,yb+H*.22,zc-L*.3),armor,(cx,cx,.3),bot=False,stud=False); s.dia((0,yb+.1,zc-L/2-.35),W*.38,H*.7,.4,g); [s.spike((sx*(W/2+.1),T-.6,zc-L*.3),(sx*(W/2+1.9),T+1.2,zc-L*.15),1.3,armor) for sx in (1,-1)]
    if bk: back(s,bk,T,zc-L*.32,zc+L*.38,W,c,c2,c3,g,max(1,W/3.6))
    hy=T+hh*.28+neck; hzz=zc-L/2-hd*.3-neck*.22+hz
    if neck>.3: s.b((W*.52,neck+2.2,W*.55),(0,T+neck*.45,zc-L/2+.35-neck*.1),c,r=(10,0,0)); 
    if mane: 
        m=mane; s.fr((0,hy-hh*.75,hzz+hd*.25),(hw*.95,1.7),(hw*1.45,2),hh*.9,m); s.fr((0,hy+hh*.15,hzz+hd*.25),(hw*1.45,2),(hw*.8,1.6),hh*.62,m)
        for i in range(9): a=math.radians(-120+i*30); d=V(math.sin(a),math.cos(a),0); s.blade(V(0,hy-.1,hzz+hd*.1)+d*hw*.55,V(0,hy-.1,hzz+hd*.25)+d*hw*.95,1.6,.8,dk(m,.12) if i%2 else m)
    hk=hw/4.2; f.setdefault('k',hk); f['g']=f.get('eg',g); f.pop('eg',None)
    s.grp('Head',(0,hy-hh*.4,hzz+hd*.4))
    if heads==1: face(s,(hx,hy,hzz),hw,hh,hd,c,c2,c3,**f)
    else:
        for i in range(heads):
            j=i-(heads-1)/2; a=-j*24; kk=1 if abs(j)<.6 and heads%2 else .88; H0=V(j*hw*.98,hy+(1.1 if abs(j)<.6 and heads%2 else 0),hzz-.4+abs(j)*.5)
            s.b((hw*.55,hh*1.1,hd*.9),(j*hw*.62,hy-hh*.5,hzz+hd*.65),c); s.M=(rot(0,a,0),H0); face(s,(0,0,0),hw*kk,hh*kk,hd*kk,c,c2,c3,**f); s.M=(np.eye(3),V(0,0,0))
    if tl: tail(s,tl,(0,T-H*.25,zc+L/2-.1),c,c2,c3,max(.8,W/3.6)*tk,g)
    if wing: wings(s,wing,(W*.35,T-.6,zc-L*.05),wk,c,c2,c3,g)
    return dict(T=T,zc=zc,hy=hy,hz=hzz,hw=hw,hh=hh,hd=hd)
# ------------------------------------------------------------ 날개
def membrane(s,sx,root,elbow,tips,bone,skin,t=.35,bw=.9,claw=None):
    f=lambda p:V(p[0]*sx,p[1],p[2]); R_,E=f(root),f(elbow); T=[f(t_) for t_ in tips]
    s.b((bw*1.25,np.linalg.norm(E-R_)*1.05,bw*1.1),(R_+E)/2,bone,R=frame(E-R_))
    for p in T: s.b((bw*.6,np.linalg.norm(p-E),bw*.6),(E+p)/2+V(0,0,-.1),bone,R=frame(p-E)); s.spike(p,p+unit(p-E)*bw*1.5,bw*.6,claw or bone)
    pts=T+[f((root[0],root[1]-2.2,root[2]))]
    for a,b in zip(pts,pts[1:]): m=(a+b)/2; m=m+(E-m)*.2; s.tri(E,a,m,t,skin); s.tri(E,m,b,t,skin)
    s.tri(E,pts[-1],R_,t,skin)
    if claw: s.spike(E,E+V(.4*sx,2.4*bw,-.3),bw,claw)
def blades(s,sx,root,L,main,trim,glow,rows=3,n=7,up=46,sweep=.28,k=1,hot=False):
    R0=V(root[0]*sx,root[1],root[2]); a=math.radians(up)
    E=R0+V(math.cos(a)*L*.42*sx,math.sin(a)*L*.42,L*sweep*.2); T=E+V(math.cos(a*.9)*L*.5*sx,math.sin(a*1.05)*L*.5,L*sweep*.4)
    s.b((1.3*k,np.linalg.norm(E-R0)*1.08,1.2*k),(R0+E)/2,main,R=frame(E-R0)); s.b((1.1*k,np.linalg.norm(T-E)*1.05,1*k),(T+E)/2,main,R=frame(T-E))
    if trim: s.b((.6*k,np.linalg.norm(T-R0)*.96,.5*k),(T+R0)/2+V(0,0,-.75*k),trim,R=frame(T-R0),stud=False); s.spike(T,T+unit(T-E)*L*.16,1.1*k,trim)
    if glow and trim: s.dia(E+V(0,0,-.95*k),1.3*k,2.4*k,.4,glow,up=E-R0)
    for i in range(n):
        t=(i+.35)/n; p=(R0+(E-R0)*t/.45) if t<.45 else (E+(T-E)*(t-.45)/.55)
        ang=math.radians(-78+t*104); d=V(math.cos(ang)*sx,math.sin(ang),.16); l=L*(.34+.34*t); w=L*(1.28 if glow else 1.5)/(n+1.5)
        s.blade(p+V(0,0,.25),p+d*l,w,.3*k,(glow if hot and i%2 else main) if i%2 else (trim if hot else lt(main,.12)),mid=.62,stud=not hot)
        if glow: s.blade(p+d*l*.55+V(0,0,.05),p+d*l*1.02+V(0,0,-.02),w*.72,.32*k,glow,mid=.45,stud=False)
        if rows>1: s.blade(p+V(0,0,-.15),p+d*l*.55+V(0,0,-.2),w*.9,.3*k,trim if trim and rows>2 and i%2==0 else lt(main,.2),mid=.6,stud=trim is None or i%2==1)
def wings(s,t,root,k,c,c2,c3,g):
    rx,ry,rz=root
    for sx in (1,-1):
        s.grp('Wing'+('R' if sx>0 else 'L'),(rx*sx,ry,rz))
        f=lambda *a:(rx+a[0]*k,ry+a[1]*k,rz+a[2]*k)
        if t=='dragon': membrane(s,sx,root,f(6,7.6,1.4),[f(16.5,9.6,4),f(15.6,3.6,4),f(11.4,-1.2,3.2),f(6.4,-3,2)],dk(c,.15),c3,.3*k,.95*k,BONE)
        elif t=='bat': membrane(s,sx,root,f(4,4.6,1),[f(10.5,5.2,2.4),f(9.4,1,2.4),f(6,-1.6,1.8)],dk(c,.2),c3,.25*k,.7*k,BONE)
        elif t=='glowdragon': membrane(s,sx,root,f(6,7.6,1.4),[f(16.5,9.6,4),f(15.6,3.6,4),f(11.4,-1.2,3.2),f(6.4,-3,2)],dk(c,.15),g,.3*k,.95*k,c2)
        elif t=='feather': blades(s,sx,root,11*k,c2,None,None,2,8,46,k=.8*k)
        elif t=='gold': blades(s,sx,root,13*k,c2,GOLD,g,3,7,48,k=.9*k)
        elif t=='gold4': blades(s,sx,root,15*k,c2,GOLD,g,3,8,52,k=k); blades(s,sx,(rx*.9,ry-2*k,rz+.3),10*k,c2,GOLD,g,2,5,6,k=.9*k)
        elif t=='dark4': blades(s,sx,root,15*k,c,c3,g,3,8,52,k=k); blades(s,sx,(rx*.9,ry-2*k,rz+.3),10*k,c,c3,g,2,5,6,k=.9*k)
        elif t=='dark': blades(s,sx,root,13*k,c,c3,g,3,7,48,k=.9*k)
        elif t=='fire': blades(s,sx,root,13*k,c,c2,g,2,9,44,k=.8*k,hot=True)
        elif t=='ice': 
            for i in range(6): a=math.radians(70-i*24); d=V(math.cos(a)*sx,math.sin(a),.25); l=(9-i*.9)*k; s.spike(V(rx*sx,ry,rz),V(rx*sx,ry,rz)+d*l,1.5*k,g if i%2 else c2,d=.7*k)
        elif t=='butterfly': 
            a=V(rx*sx,ry,rz); q=lambda x_,y_,z_:a+V(x_*sx*k,y_*k,z_*k)
            s.quad(a,q(2.6,5.6,.9),q(7,6.4,2.2),q(6.6,1.6,1.8),.25,c2); s.tri(a,q(6.6,1.6,1.8),q(2,-.4,.4),.25,c2); s.quad(q(.4,-.3,0),q(5.2,.2,1.4),q(5,-3.6,1.4),q(2,-4,.6),.25,c3)
            s.quad(q(1.4,1.4,.1),q(3,4.6,.75),q(5.8,5.2,1.6),q(5.2,2.1,1.2),.34,g,stud=False); s.dia(q(3.6,-1.9,.7),1.5*k,2*k,.4,g)
        elif t=='bee': s.fr((rx*sx,ry,rz),(.8*k,.14),(1.9*k,.14),2.6*k,c2,r=(-14,0,-48*sx)); s.fr((rx*sx,ry,rz+.8),(.7*k,.14),(1.5*k,.14),2*k,c2,r=(-20,0,-68*sx))
def halo(s,c,r,col,n=18,w=.45,t=.45,R=None):
    R=R if R is not None else np.eye(3)
    for i in range(n): a=i*2*math.pi/n; s.b((2*math.pi*r/n*1.06,w,t),V(*c)+R@V(math.sin(a)*r,math.cos(a)*r,0),col,R=R@rot(0,0,-math.degrees(a)),stud=False)
def rays(s,c,r,c1,g,n=8,k=1):
    s.grp('Rays',c); halo(s,c,r,g,18,.5*k,.4*k); halo(s,V(*c)+V(0,0,.2),r+.7*k,c1,18,.4*k,.3*k)
    for i in range(n): a=i*2*math.pi/n; d=V(math.sin(a),math.cos(a),0); s.blade(V(*c)+d*(r+.7*k),V(*c)+d*(r+(3.2 if i%2==0 else 2.1)*k),.95*k,.3*k,c1 if i%2 else g,mid=.3,stud=False)
def orbit(s,c,r,y,n,f):
    s.grp('Orbit',(c[0],y,c[1]))
    for i in range(n): a=i*2*math.pi/n; f(V(c[0]+math.sin(a)*r,y+(.8 if i%2 else -.5),c[1]-math.cos(a)*r),i)
