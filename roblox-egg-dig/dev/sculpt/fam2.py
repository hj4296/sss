from fam import *
def bird(s,c,c2,c3,W=3.8,H=3.4,L=4,leg=1.5,hw=3.7,hh=3.1,hd=3.3,neck=0,fold=True,bc='F58A1F',bz=(1.9,1,1.3),nose='beak',foot=None,crest=None,tl='feather',wing=None,wk=1,g='*FFC23A',eye='cute',claw=None,belly=True,ear=None,horn=None,hc=BONE,armor=None,upright=False,teeth=None,bk=None,mark=None,iris=None,tk=.8,lid=None,cr=None,tuft=None):
    foot=foot or bc; zc=.6; yb=leg+H/2; T=leg+H
    s.grp('Body'); cx=min(.9,W*.22); s.cb((W,H,L),(0,yb,zc),c,(cx,min(.9,H*.25),cx*.7))
    if belly: s.fr((0,leg+.2,zc-L/2+.1),(W*.6,.4),(W*.7,.4),H*.78,c2)
    for sx in (1,-1):
        s.grp('LegA' if sx>0 else 'LegB',(0,leg,zc)); s.b((.55,leg+.3,.55),(W*.25*sx,leg/2+.15,zc),foot); s.fr((W*.25*sx,0,zc-.4),(1.4,1.7),(.6,.6),.5,foot,off=(0,.45))
        for k in (-1,0,1): s.spike((W*.25*sx+k*.4,.22,zc-1.1),(W*.25*sx+k*.6,.05,zc-1.9),.4,claw or dk(foot,.2))
        if fold and not wing:
            s.grp('Wing'+('R' if sx>0 else 'L'),(W/2*sx,T-.6,zc-.5)); s.fr((W/2*sx+.2*sx,T-.5,zc-.1),(.5,L*.62),(.35,L*.3),H*.72,c3,r=(180,0,-10*sx),off=(0,-L*.1)); s.blade((W/2*sx+.45*sx,T-H*.7,zc+.2),(W/2*sx+.6*sx,leg+.1,zc+L*.5),1.1,.3,dk(c3,.15),n=(sx,0,0))
    if armor: s.grp('Body'); s.cb((W+.4,H*.5,L*.6),(0,yb+H*.2,zc-L*.14),armor,(cx,cx*.8,.2),bot=False,stud=False); s.dia((0,yb+.2,zc-L/2-.15),W*.4,H*.72,.35,g)
    if bk: s.grp('Body'); back(s,bk,T,zc-L*.2,zc+L*.4,W,c,c2,c3,g,W/3.8)
    if tl: tail(s,tl,(0,T-H*.3,zc+L/2-.2),c,c2,c3,tk,g)
    hy=T+hh*.3+neck; hz=zc-L/2-hd*.02+(-.3 if not upright else .3)
    if neck>.3: s.grp('Body'); s.chain([(0,T-.6,zc-L*.3),(0,T+neck*.6,zc-L/2-.4),(0,hy-.3,hz+.3)],[W*.5,W*.36,W*.34],c,3)
    s.grp('Head',(0,hy-hh*.4,hz+.3)); face(s,(0,hy,hz),hw,hh,hd,c,c2,c3,mz=bz,mzc=bc,nose=nose,eye=eye,g=g,k=hw/4.2,my=-.15,ear=ear,horn=horn,hc=hc,teeth=teeth,mark=mark,iris=iris,lid=lid)
    top=hy+hh/2; cr=cr or c3
    if crest=='tuft': [s.spike((k*.3,top-.2,hz),(k*.9,top+1.3-abs(k)*.3,hz+.3),.5,cr,stud=True) for k in (-1,0,1)]
    elif crest=='comb': [s.cb((.5,1.1,.9),(0,top+.3-abs(i)*.12,hz-.6+i*.85+.6),cr,(.1,.25,.2),stud=False) for i in (-1,0,1)]; s.b((.5,.9,.3),(0,hy-hh*.5,hz-hd/2-.35),cr,stud=False)
    elif crest=='back': [s.blade((0,top-.3-i*.5,hz+hd*.3),(0,top+1.9-i*.9,hz+hd*.5+2.2+i*.2),1*hw/4,.4,cr,n=(1,0,0),mid=.4) for i in range(3)]
    elif crest=='flame': [s.blade((k*.5,top-.3,hz+.2),(k*1.1,top+3.3-abs(k)*1,hz+1),1.2,.5,g if k==0 else '*FF7A1F',mid=.35,stud=False) for k in (-1,0,1)]
    elif crest=='crown': crown(s,(0,top-.05,hz),hw*.56,hw/4)
    elif crest=='halo': s.grp('Halo',(0,top+1.5,hz)); halo(s,(0,top+1.5,hz),1.9,g,14,.35,.35,R=rot(80,0,0))
    if wing: wings(s,wing,(W*.36,T-.7,zc+.2),wk,c,c2,c3,g)
def fish(s,c,c2,c3,L=9,W=4,H=4.2,y=4.5,jaw='small',eye='cute',g='*6AF0FF',dors=1,tailv=True,side=1,pat=None,nose_=None,lure=None,wing=None,wk=1,whale=False,spk=False,armor=None,horn=None,mouthc='E5566B',tk=1,nk=None,crest=None,iris=None,bk=None):
    yb=y; s.grp('Body'); zc=.5
    s.cb((W,H,L*.46),(0,yb,zc),c,(W*.22,H*.22,.2)); s.fr((0,yb+.1,zc+L*.22),(W*.92,H*.86),(W*.34,H*.4),L*.34,c,r=(90,0,0),off=(0,0))
    s.b((W*.72,.5,L*.42),(0,yb-H/2+.1,zc),c2)
    if pat=='band': [s.b((W+.12,H*.78,.8),(0,yb,zc-L*.14+i*L*.26),c3) for i in range(2)]
    elif pat=='spot': [s.b((.14,.9,1),(sx*W/2,yb+a,zc+b),c3) for sx in (1,-1) for a,b in ((.7,-1),(.2,.6),(.8,1.7))]
    elif pat=='glow': [s.dia((sx*(W/2+.05),yb+a,zc+b),.8,1.5,.16,g,n=(sx,0,0)) for sx in (1,-1) for a,b in ((.3,-L*.13),(-.2,.3),(.4,L*.15))]
    elif pat=='star': [s.dia((sx*(W/2+.05),yb+a,zc+b),.9,1.6,.16,g,n=(sx,0,0)) for sx in (1,-1) for a,b in ((.6,-L*.15),(-.5,0),(.5,L*.14))]
    hl=L*.3; F=zc-L*.23
    s.grp('Head',(0,yb,F)) if jaw in('shark','mosa') else None
    if jaw=='small': s.fr((0,yb,F+.05),(W*.98,H*.95),(W*.62,H*.55),hl,c,r=(-90,0,0),off=(0,-H*.05)); s.b((W*.4,.2,.15),(0,yb-H*.16,F-hl),BK,stud=False); s.b((W*.55,H*.16,hl*.9),(0,yb-H*.36,F-hl*.45),c2)
    elif jaw=='flat': s.cb((W*1.02,H*.98,hl),(0,yb,F-hl*.4),c,(W*.2,H*.22,.5)); s.b((W*.8,H*.3,hl*.7),(0,yb-H*.34,F-hl*.52),c2); s.b((W*.82,.18,.2),(0,yb-H*.17,F-hl*.9-.02),BK,stud=False)
    else:
        up=H*.52 if jaw=='shark' else H*.5; ln=hl*(1 if jaw=='shark' else 1.45)
        s.fr((0,yb+H*.16,F+.1),(W*.98,up*1.25),(W*.6,up*.62),ln,c,r=(-90,0,0),off=(0,-.1)); s.fr((0,yb-H*.33,F+.3),(W*.9,H*.24),(W*.5,H*.16),ln*.95,c2,r=(-79,0,0)); s.b((W*.6,.25,ln*.8),(0,yb-H*.3,F-ln*.42),mouthc,r=(8,0,0),stud=False)
        n=5
        for i in range(n):
            for sx in (1,-1): x=(W*.44-i*W*.035)*sx; zz=F-ln*.18-i*ln*.19; s.tooth((x,yb-H*.1,zz),(x,yb-H*.1-.95,zz-.05),.7,n=(1,0,0)); s.tooth((x*.88,yb-H*.34-i*.12,zz+.15),(x*.88,yb-H*.34+.7-i*.12,zz),.55,n=(1,0,0))
        [s.tooth((k*W*.13,yb-H*.08,F-ln+.05),(k*W*.13,yb-H*.08-.85,F-ln),.6) for k in (-1,0,1)]
    for sx in (1,-1):
        X=(W*.5 if jaw!='flat' else W*.52)*sx; ez=F-hl*.18
        if eye in('cute','white'): s.eye((X*.95+.1*sx,yb+H*.13,ez),W*.24,W*.3,white=eye=='white',iris=iris,R=rot(0,-90*sx,0))
        else: s.glare((X*.96+.08*sx,yb+H*.17,ez),W*.36,W*.19,g,sx,R=rot(0,-90*sx,0)); s.b((.4,.45,W*.5),(X*.95,yb+H*.3,ez),dk(c,.35),r=(-12,0,0),stud=False)
        s.grp('Wing'+('R' if sx>0 else 'L'),(W/2*sx,yb-H*.2,zc-.6))
        if not wing: s.quad((W*.42*sx,yb-H*.16,zc-L*.14),(W*.42*sx,yb-H*.2,zc+L*.1),((W*.5+L*.22*side)*sx,yb-H*.55,zc+L*.24),((W*.5+L*.27*side)*sx,yb-H*.5,zc+L*.13),.5,c3)
        s.grp('Body')
    if horn: s.spike((0,yb+H*.15,F-hl+.2),(0,yb+H*.35,F-hl-L*.42),W*.17,horn); 
    if dors: s.quad((0,yb+H*.45,zc-L*.1),(0,yb+H*.45,zc+L*.14),(0,yb+H*.45+L*.19*dors,zc+L*.23),(0,yb+H*.45+L*.2*dors,zc+L*.15),.55,c3)
    if spk: [s.spike((math.cos(a)*W*.45,yb+math.sin(a)*H*.45,zc+b),(math.cos(a)*(W*.5+1.2),yb+math.sin(a)*(H*.5+1.2),zc+b+.2),.7,c3) for a in np.arange(0,6.28,.78) for b in (-L*.12,L*.1)]
    if armor: s.cb((W+.5,H*.62,L*.3),(0,yb+H*.24,zc-L*.08),armor,(W*.2,H*.2,.2),bot=False,stud=False); [s.spike((sx*W*.5,yb+H*.3,zc),(sx*(W*.5+1.8),yb+H*.72,zc+.8),1.1,armor) for sx in (1,-1)]
    if bk: back(s,bk,yb+H/2,zc-L*.2,zc+L*.3,W,c,c2,c3,g,W/4)
    if crest=='crown': crown(s,(0,yb+H*.46,F-.2),W*.42,W/4)
    if lure: s.grp('Head'); s.chain([(0,yb+H*.45,F-.2),(0,yb+H*.9,F-hl*.6),(0,yb+H*.75,F-hl*1.25)],[.35,.3],c3,4,stud=False); s.cb((1.1,1.1,1.1),(0,yb+H*.66,F-hl*1.35),g,(.3,.3,.3),stud=False)
    s.grp('Tail',(0,yb,zc+L*.5)); z0=zc+L*.52; t=L*.2*tk
    s.b((W*.3,H*.36,1.2),(0,yb+.1,z0),c)
    if tailv: s.quad((0,yb+.5,z0),(0,yb-.1,z0+.3),(0,yb+t*1.3,z0+t*1.25),(0,yb+t*1.45,z0+t*.85),.5,c3); s.quad((0,yb+.1,z0+.3),(0,yb-.6,z0),(0,yb-t*.95,z0+t*.7),(0,yb-t*.8,z0+t*1.05),.5,c3)
    else: [s.quad((0,yb,z0),(.1*sx,yb,z0+.9),(t*1.5*sx,yb+.25,z0+t*1.3),(t*1.5*sx,yb+.3,z0+t*.6),.5,c3) for sx in (1,-1)]
    if wing: wings(s,wing,(W*.42,yb+H*.2,zc),wk,c,c2,c3,g)
def tleg(s,g,sx,x,y,z,k,c,f,claw):
    s.grp(g,(0,y,z)); s.fr((x*sx,y-2.1*k,z),(1.5*k,1.9*k),(2.1*k,3*k),3*k,c,r=(14,0,0)); s.b((1.1*k,y-1.3*k,1.1*k),(x*sx,(y-1.3*k)/2+.3,z+.3*k),c,r=(-14,0,0)); s.paw((x*sx,0,z-.35*k),(2*k,1*k,2.5*k),f,claw,3,.8*k,.15)
def rex(s,c,c2,c3,k=1,hk=1,sn=3.6,eye='side',g='*FFC928',bk='spikes',armk=1,horn=None,hc=BONE,claw=W_,wing=None,wk=1,pat=None,foot=None,crest=None,armor=None,tl='spikelizard',teeth=True,neck=0,feather=None,tk=1):
    y=5.6*k; W=4.4*k; foot=foot or c3
    s.grp('Body'); s.cb((W,4.4*k,6.2*k),(0,y+1.8*k,1.2*k),c,(1*k,1*k,.7*k),r=(14,0,0)); s.fr((0,y-.5*k,-1.7*k),(2.6*k,.6),(3.1*k,.6),4*k,c2,r=(-6,0,0)); s.cb((3.4*k,(3.4+neck)*k,3.2*k),(0,y+(4+neck*.5)*k,-1.9*k),c,(.7*k,.7*k,.5*k),r=(30,0,0))
    if pat=='stripe': [s.b((W+.14,2.4*k,.75*k),(0,y+(3-i*.45)*k,(-.3+i*1.35)*k),c3,r=(14,0,0)) for i in range(4)]
    elif pat=='glow': [s.blade((sx*(W/2+.03),y+(.6-i*.2)*k,(-.4+i*1.5)*k),(sx*(W/2+.03),y+(3.4-i*.4)*k,(.2+i*1.5)*k),.6*k,.16,g,n=(sx,0,0),mid=.5,stud=False) for sx in (1,-1) for i in range(3)]
    if bk: back(s,bk,y+4*k,-1.3*k,3.8*k,W,c,c2,c3,g,k)
    if armor: s.cb((W+.5,2.6*k,3*k),(0,y+2.9*k,-.2*k),armor,(1*k,.9*k,.3),bot=False,r=(14,0,0),stud=False); s.dia((0,y+1.8*k,-2.25*k),1.6*k,3*k,.4,g)
    for sx in (1,-1):
        tleg(s,'LegA' if sx>0 else 'LegB',sx,2.3*k,y,2*k,1.15*k,c,foot,claw)
        s.grp('Arm'+('R' if sx>0 else 'L'),(1.9*k*sx,y+2.8*k,-2*k)); a=armk*k; s.b((.8*a,1.8*a,.8*a),(2.2*k*sx,y+2.5*k,-2.5*k),c,r=(35,0,0)); s.b((.7*a,.7*a,1.5*a),(2.2*k*sx,y+2.5*k-.8*a,-2.6*k-.8*a),c)
        [s.spike((2.2*k*sx+j*.25*a,y+2.5*k-.8*a,-2.6*k-1.5*a),(2.2*k*sx+j*.45*a,y+2.5*k-1.3*a,-2.6*k-2.5*a),.45*a,claw) for j in (-1,1)]
        if feather: [s.blade((2.5*k*sx,y+2.4*k,-2.2*k+i*.3),(4.6*k*sx,y+(1.6-i*.9)*k,-1.4*k+i*.8),.9*k,.2,feather if i%2 else c3,n=(0,0,-1),mid=.6) for i in range(3)]
    if tl: tail(s,tl,(0,y+1.9*k,4.2*k),c,c2,c3,1.25*k*tk,g)
    s.grp('Head',(0,y+(5+neck)*k,-2.8*k)); h=k*hk; H=V(0,y+(6.3+neck)*k,-4*k-.4*h); s.M=(np.eye(3),H)
    s.cb(q3(h,4,3,3.6),(0,0,0),c,q3(h,.65,.65,.4)); s.fr(q3(h,0,-.05,-1.6),q3(h,3.6,2.3),q3(h,2.7,1.8),sn*h,c,r=(-90,0,0),off=(0,.12*h)); s.fr(q3(h,0,-2,-.9),q3(h,3.3,1.2),q3(h,2.3,.9),(sn+.75)*h,c2,r=(-75,0,0)); s.b(q3(h,2.3,.3,sn*.95),q3(h,0,-1.75,-1.6-sn*.42),'F0506A',r=(13,0,0),stud=False)
    if teeth:
        for i in range(5):
            for sx in (1,-1): x=(1.6-i*.11)*sx*h; zz=(-1.9-i*(sn-.5)/4.4)*h; s.tooth((x,-1.05*h,zz),(x,(-2.1-(i%2)*-.35)*h,zz),.62*h,n=(1,0,0)); s.tooth((x*.88,(-1.95-i*.16)*h,zz+.1),(x*.88,(-1.15-i*.12)*h,zz),.5*h,n=(1,0,0))
    for sx in (1,-1):
        if eye=='side': s.glare((2.03*h*sx,.55*h,-.7*h),1.25*h,.72*h,g,sx,R=rot(0,-90*sx,0),tilt=14); s.b(q3(h,.5,.65,2.4),(1.9*h*sx,1.35*h,-.6*h),c3,r=(-16,0,0))
        else: s.eye((2.03*h*sx,.45*h,-.9*h),.95*h,1.1*h,R=rot(0,-90*sx,0))
        s.b(q3(h,.4,.3,.5),(.75*h*sx,.95*h,-(1.3+sn)*h),BK,stud=False)
    if horn: horns(s,horn,(0,0,0),4*h,3*h,3.6*h,hc,h)
    if crest=='fan': [s.blade((sx*.7*h,1.3*h,(-1.4+0)*h),(sx*1.5*h,3.3*h,.6*h),2.2*h,.35*h,g if g[0]!='*' else c3,n=(1,0,0),mid=.5) for sx in (1,-1)]
    elif crest=='frill':
        for i in range(8): a=math.radians(-105+i*30); d=V(math.sin(a),math.cos(a),.25); s.blade(V(0,-.2*h,1.2*h)+d*1.4*h,V(0,-.2*h,1.5*h)+d*4.1*h,1.9*h,.3*h,c3 if i%2 else g,mid=.55,stud=False)
    elif crest=='long': s.fr((0,1.2*h,.9*h),(1.2*h,1.4*h),(.7*h,.7*h),4*h,c3,r=(58,0,0))
    elif crest=='crown': crown(s,(0,1.45*h,.2*h),2.3*h,h*.95)
    s.M=(np.eye(3),V(0,0,0))
    if wing: wings(s,wing,(W*.36,y+3.6*k,0),wk,c,c2,c3,g)
def brute(s,c,c2,c3,k=1,arms=2,hw=3.5,hh=3.3,hd=3.3,hunch=1,fist=None,eye='glow',g='*48D9FF',nose='none',mz=(2.6,1.6,1),horn=None,hc=BONE,ear=None,teeth=None,bk=None,armor=None,wing=None,wk=1,weapon=None,pat=None,crest=None,claw=None,chest=True,skirt=None,shoulder=None,big=1,hoof=None,tl=None,mane=None,mark=None,lid=None,mzc=None,kk=None,tusk=None,fur=None,legc=None,stone=False):
    q=lambda *a:tuple(v*k for v in a); fist=fist or c2; yl=3.4; legc=legc or c; tilt=-12*hunch; zf=-.9*hunch
    s.grp('Body'); s.fr(q(0,yl-.5,.9),q(3.8,3),q(6,4),4.6*k,c,r=(tilt,0,0)); s.cb(q(6.6,2.4,4),q(0,yl+4.6,zf+.6),c,q(.9,.8,.5),r=(tilt,0,0))
    if chest: [s.cb(q(2.3,1.9,.8),q(1.25*sx,yl+4.1,zf-1.35),c2,q(.35,.35,0),r=(tilt,0,0)) for sx in (1,-1)]; [s.b(q(1.25,.85,.5),q(.72*sx,yl+2.5-i,zf-.75+i*.18),lt(c2,.08),r=(tilt,0,0)) for sx in (1,-1) for i in (0,1)]
    if pat=='glow': s.dia(q(0,yl+3.7,zf-2),1.6*k,3*k,.4*k,g); [s.blade(q(.5*sx,yl+3.5,zf-1.9),q(2.4*sx,yl+4.9-i*2.4,zf-1.5),.5*k,.25*k,g,mid=.4,stud=False) for sx in (1,-1) for i in (0,1)]
    elif pat=='crack': [s.blade(q(a,b,zf-1.85),q(a+u,b+v,zf-1.75),.5*k,.25*k,g,mid=.4,stud=False) for a,b,u,v in ((-2,yl+5,1.6,-1.6),(-.4,yl+3.4,1.2,-1.8),(2.2,yl+4.7,-1,-1.6),(-1.6,yl+2.6,.8,-1.6))]
    if skirt: s.b(q(4.4,.8,3.6),q(0,yl+.3,.7),GOLD if skirt!='fur' else c3,stud=False); [s.blade(q(x,yl+.1,zf*.3-1),q(x*1.15,yl-2.8+abs(x)*.5,zf*.3-1.2),1.6*k,.3*k,skirt if skirt!='fur' else c3) for x in (-1.2,0,1.2)]
    for sx in (1,-1):
        s.grp('LegA' if sx>0 else 'LegB',q(0,yl,1)); s.fr(q(1.7*sx,.5,1),q(1.8,2),q(2.3,2.6),3.2*k,legc)
        if hoof: s.fr(q(1.7*sx,0,.8),q(2.2,2.5),q(1.8,2),1.1*k,hoof)
        else: s.paw(q(1.7*sx,0,.7),q(2,.95,2.6),fist,claw or lt(fist,.3),3,.3*k if not claw else .8*k)
        if armor: s.fr(q(1.7*sx,.9,.75),q(2,2.3),q(2.5,2.8),1.5*k,armor,stud=False)
        for j in range(arms//2):
            s.grp('Arm'+('R' if sx>0 else 'L')+(str(j+1) if j else ''),q(3.5*sx,yl+4.9-j*2,zf+.4)); oy=-j*2.1; ox=.0; zz=zf+.3+j*.9; a=(0,0,(10+j*26)*sx)
            S0=V(*q(4.1*sx,yl+4.7+oy,zz)); bk_=big if j==0 else big*.82; R=rot(0,0,(6+j*34)*sx)
            s.cb(q(2.5*bk_,2.5*bk_,2.7*bk_),S0,c,q(.6,.7,.5)); D=R@V(0,-1,0); E=S0+D*2.9*k*bk_; s.fr(E+D*.6*k,q(1.7*bk_,1.9*bk_),q(2.3*bk_,2.5*bk_),3*k*bk_,legc if stone else lt(c,.06),R=R); Hd=E+D*2*k*bk_+V(0,0,-.5*k); s.cb(q(2.7*bk_,2.9*bk_,2.8*bk_),Hd,armor or c,q(.5,.5,.4),R=R,stud=armor is None)
            Fi=Hd+D*1.9*k*bk_; s.cb(q(2.3*bk_,1.3*bk_,2.3*bk_),Fi,fist,q(.35,.35,.3),R=R)
            for m in (-1,0,1):
                if claw: s.spike(Fi+R@V(m*.72*k*bk_,-.3*k,-.8*k*bk_),Fi+R@V(m*.9*k*bk_,-1.7*k*bk_,-1.3*k*bk_),.62*k*bk_,claw)
                else: s.b(q(.64*bk_,.9*bk_,.4),Fi+R@V(m*.74*k*bk_,-.1*k,-1.15*k*bk_),lt(fist,.12),R=R,stud=False)
            if shoulder=='spike' and j==0: [s.spike(S0+V((.2+i*.7)*sx,.8,(i-1)*.5)*k,S0+V((.9+i*1.3)*sx,3.2-i*.8,(i-1)*.9)*k,1*k,hc) for i in range(3)]
            elif shoulder=='crystal' and j==0: [s.spike(S0+V((i-1)*.7*sx,.8,(i%2)*.6)*k,S0+V((i-.6)*1.3*sx,3.6-abs(i-1)*.9,(i%2)*1)*k,1.1*k,g if i%2==0 else c2) for i in range(3)]
            elif shoulder=='plate' and j==0: s.cb(q(3.1,1.6,3.3),S0+V(.2*sx,.9,0)*k,armor or GOLD,q(.8,.6,.5),bot=False,r=(0,0,-14*sx),stud=False); s.spike(S0+V(.8*sx,1.4,0)*k,S0+V(2.3*sx,3.4,.2)*k,1.1*k,armor or GOLD); s.dia(S0+V(.5*sx,.4,-1.8)*k,.8*k,1.4*k,.25,g)
            elif shoulder=='fur' and j==0: [s.blade(S0+V(0,1.1,0)*k,S0+V(math.sin(t)*2.4*sx,1.5+math.cos(t)*1.4,(i%2)*.8-.4)*k,1.5*k,.9*k,fur or dk(c,.15),mid=.3) for i,t in enumerate((-.3,.3,.9,1.5,2.1))]
    if weapon:
        s.grp('ArmR'); Hx,Hy,Hz=q(4.4,yl-1.4*big,zf-.9); arm=weapon[0]; wc=weapon[1]
        a=V(Hx,Hy-2.6*k,Hz-1.2*k); b=V(Hx,Hy+5.5*k,Hz-2.2*k)
        if arm in('hammer','axe','staff','trident','scythe'): s.b((.6*k,np.linalg.norm(b-a),.6*k),(a+b)/2,'6B4426' if arm!='trident' else GOLD,R=frame(b-a),stud=False)
        if arm=='hammer': s.cb(q(4.6,2.8,2.8),b,wc,q(.4,.5,.4)); s.dia(b+V(0,0,-1.5*k),1.2*k,2*k,.3,g)
        elif arm=='axe': [s.fr(b+V(.3*sx*k,-.4*k,0),q(.6,1.2),q(.25,3.8),2.6*k,wc,R=frame(V(sx,0,0),(0,1,0)),stud=False) for sx in (1,-1)]; s.spike(b,b+V(0,2*k,0),.8*k,wc)
        elif arm=='staff': s.dia(b+V(0,1.5*k,0),1.7*k,3.4*k,1*k,g); [s.chain([b+V(.2*sx*k,0,0),b+V(1.6*sx*k,1.2*k,0),b+V(1*sx*k,2.8*k,0)],[.5*k,.4*k],wc,3,tip=.8*k,stud=False) for sx in (1,-1)]
        elif arm=='trident': [s.spike(b+V(x*k,0,0),b+V(x*1.05*k,(3.2-abs(x)*.5)*k,0),.7*k,wc) for x in (-1.3,0,1.3)]; s.b(q(3.2,.6,.6),b,wc,stud=False)
        elif arm=='sword': s.b(q(.5,1.8,.5),(Hx,Hy,Hz-.6*k),'4A3020',stud=False); s.b(q(2.4,.5,.8),(Hx,Hy+1.1*k,Hz-.6*k),GOLD,stud=False); s.blade((Hx,Hy+1.1*k,Hz-.6*k),(Hx,Hy+9.5*k,Hz-2*k),1.7*k,.4*k,wc,mid=.82,stud=False); s.blade((Hx,Hy+1.3*k,Hz-.85*k),(Hx,Hy+8.2*k,Hz-2*k),.5*k,.45*k,g,mid=.6,stud=False)
        elif arm=='scythe': s.chain([b+V(.3*k,0,0),b+V(-1.8*k,1.2*k,0),b+V(-4*k,.3*k,0)],[1*k,.8*k],wc,3,tip=2.4*k,stud=False,sec=(1,.35))
        elif arm=='club': s.fr((Hx,Hy-.6*k,Hz-.6*k),q(1,1),q(2.3,2.3),6*k,wc,r=(-10,0,0)); [s.spike((Hx+math.cos(t)*.9*k,Hy+(3.6+(i%2)*1)*k,Hz-1.4*k+math.sin(t)*.9*k),(Hx+math.cos(t)*2*k,Hy+(3.8+(i%2)*1)*k,Hz-1.4*k+math.sin(t)*2*k),.7*k,BONE) for i,t in enumerate(np.arange(0,6.2,1.05))]
    if bk: s.grp('Body'); back(s,bk,(yl+5.7)*k,(zf-.4)*k,(zf+2.4)*k,6*k,c,c2,c3,g,1.1*k)
    if tl: tail(s,tl,q(0,yl+.6,2.4),c,c2,c3,k,g)
    hy=yl+6.6+hh*.2; hz=zf-1.7*hunch-.2
    s.grp('Head',q(0,hy-1.4,hz+.8)); s.b(q(2.4,1.6,2.2),q(0,hy-1.7,hz+.9),c)
    if mane:
        for i in range(9): a=math.radians(-120+i*30); d=V(math.sin(a),math.cos(a),0); s.blade(V(*q(0,hy-.1,hz+.5))+d*hw*.4*k,V(*q(0,hy-.1,hz+.9))+d*hw*1.02*k,1.5*k,.8*k,mane if i%2 else dk(mane,.12))
    face(s,q(0,hy,hz),hw*k,hh*k,hd*k,c,c2,c3,mz=q(*mz),mzc=mzc or c2,nose=nose if nose!='ape' else 'none',eye=eye,g=g,k=(kk or hw/4.2)*k,horn=horn,hc=hc,ear=ear,teeth=teeth,mark=mark,lid=lid)
    if nose=='ape': s.fr(q(0,hy-hh*.42,hz-hd/2+.05),q(2.3,.5),q(2.9,.5),2.7*k,c2); s.cb(q(2.5,1.5,1),q(0,hy-hh*.24,hz-hd/2-.35),lt(c2,.1),q(.35,.35,.2)); s.b(q(1.4,.25,.15),q(0,hy-hh*.34,hz-hd/2-.9),'D9607A',stud=False); [s.b(q(.32,.32,.15),q(.34*sx,hy-hh*.08,hz-hd/2-.88),BK,stud=False) for sx in (1,-1)]; [s.glare(q(.8*sx,hy+hh*.14,hz-hd/2-.33),.95*k,.6*k,g,sx,lid=c,tilt=10) for sx in (1,-1)]
    if tusk: [s.spike(q(.85*sx,hy-hh*.4,hz-hd/2-.3),q(1.15*sx,hy+.1,hz-hd/2-.6),.55*k,BONE) for sx in (1,-1)]
    if crest=='crown': crown(s,q(0,hy+hh/2-.05,hz),hw*.62*k,k)
    elif crest=='flame': [s.blade(q(x*.7,hy+hh*.4,hz+.3),q(x*1.3,hy+hh*.4+3.2-abs(x)*.9,hz+.9),1.3*k,.6*k,g if x==0 else '*FFC23A',mid=.35,stud=False) for x in (-1,0,1)]
    elif crest=='mohawk': [s.spike(q(0,hy+hh*.42,hz-1+i*.8),q(0,hy+hh*.42+1.7,hz-.8+i*1),.9*k,c3) for i in range(4)]
    if wing: wings(s,wing,q(1.7,yl+4.6,zf+2.6),wk*k,c,c2,c3,g)
    return dict(hy=hy*k,hz=hz*k,zb=(zf+2.6)*k,T=(yl+6)*k)
